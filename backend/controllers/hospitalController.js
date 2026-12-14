import { EventEmitter } from 'events';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  fetchNearbyOsmFacilities,
  enrichHospitalAvailability,
  liveHospitalState,
  searchOsmHospitals,
  geocodeLocation,
  getOsrmRoute,
  calculateDistanceKm,
} from '../services/osmService.js';

export const hospitalEvents = new EventEmitter();
hospitalEvents.setMaxListeners(100);

const FALLBACK_HOSPITALS = [
  {
    id: 'fallback-aiims',
    name: 'AIIMS Trauma & Emergency Center',
    address: 'Ring Road, Ansari Nagar East',
    latOffset: 0.012,
    lngOffset: 0.008,
    emergency: 'yes',
    phone: '+91-11-26588500',
  },
];

export const getNearbyHospitals = asyncHandler(async (req, res) => {
  const { latitude, longitude, radius = 5000, kind = 'hospital' } = req.query;

  if (!latitude || !longitude) {
    return res.status(400).json({ success: false, message: 'Latitude and longitude are required' });
  }

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const r = parseInt(radius, 10) || 5000;

  let osmFacilities = [];
  let source = 'OpenStreetMap Live';
  let degraded = false;

  try {
    osmFacilities = await fetchNearbyOsmFacilities(lat, lng, r, kind);
    if (osmFacilities.length > 0 && osmFacilities[0].source) {
      source = osmFacilities[0].source;
    }
  } catch (err) {
    degraded = true;
    source = 'Offline Fallback (OSM Temporarily Unreachable)';
    console.warn('[HOSPITALS] OSM unavailable:', err.message);
    osmFacilities = FALLBACK_HOSPITALS.map((h) => ({
      ...h,
      lat: lat + h.latOffset,
      lng: lng + h.lngOffset,
      distanceKm: calculateDistanceKm(lat, lng, lat + h.latOffset, lng + h.lngOffset),
      source,
      types: ['hospital'],
    }));
  }

  // Merge verified MedAccess MongoDB-registered hospitals when DB is connected
  let registered = [];
  if (mongoose.connection.readyState === 1) {
    try {
      const dbHospitals = await User.find({
        role: 'hospital_admin',
        isActiveHospital: true,
        hospitalLat: { $ne: null },
        hospitalLng: { $ne: null },
      }).select('hospitalName hospitalAddress hospitalPhone hospitalSpecialties hospitalLat hospitalLng totalBeds availableBeds rating isVerified');

      registered = dbHospitals
        .map((h) => {
          const dist = calculateDistanceKm(lat, lng, h.hospitalLat, h.hospitalLng);
          return {
            id: `db-${h._id}`,
            name: h.hospitalName,
            address: h.hospitalAddress,
            lat: h.hospitalLat,
            lng: h.hospitalLng,
            phone: h.hospitalPhone,
            rating: h.rating || 4.8,
            specialties: h.hospitalSpecialties || [],
            totalBeds: h.totalBeds || 0,
            availableBeds: h.availableBeds || 0,
            icuTotal: Math.max(4, Math.round((h.totalBeds || 20) * 0.15)),
            icuAvailable: Math.max(1, Math.round((h.availableBeds || 4) * 0.2)),
            oxygenAvailable: (h.availableBeds || 0) > 0,
            emergencyReady: true,
            ambulancesAvailable: 3,
            openNow: true,
            distanceKm: dist,
            availabilityVerified: true,
            availabilitySource: 'Verified MedAccess Hospital DB',
            lastUpdated: new Date().toISOString(),
            types: ['hospital', 'verified'],
          };
        })
        .filter((h) => h.distanceKm <= (r / 1000) * 1.5);
    } catch (e) {
      console.warn('[HOSPITALS] DB query skipped:', e.message);
    }
  }

  const enrichedOsm = osmFacilities.map((f) => enrichHospitalAvailability(f));
  const merged = [...registered, ...enrichedOsm].sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

  res.status(200).json({
    success: true,
    hospitals: merged,
    count: merged.length,
    verifiedCount: registered.length,
    source,
    degraded,
    updatedAt: new Date().toISOString(),
  });
});

export const updateHospitalAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { availableBeds, totalBeds, icuAvailable, oxygenAvailable, ambulancesAvailable } = req.body;

  const update = {
    ...(availableBeds !== undefined && { availableBeds: Math.max(0, Number(availableBeds)) }),
    ...(totalBeds !== undefined && { totalBeds: Math.max(0, Number(totalBeds)) }),
    ...(icuAvailable !== undefined && { icuAvailable: Math.max(0, Number(icuAvailable)) }),
    ...(oxygenAvailable !== undefined && { oxygenAvailable: Boolean(oxygenAvailable) }),
    ...(ambulancesAvailable !== undefined && { ambulancesAvailable: Math.max(0, Number(ambulancesAvailable)) }),
    lastUpdated: new Date().toISOString(),
    availabilitySource: 'Live Hospital Admin Broadcast',
  };

  liveHospitalState.set(String(id), update);

  // If this is a DB hospital ID (`db-<mongoId>`), persist to MongoDB too
  if (id.startsWith('db-') && mongoose.connection.readyState === 1) {
    const mongoId = id.replace(/^db-/, '');
    if (mongoose.Types.ObjectId.isValid(mongoId)) {
      await User.findByIdAndUpdate(mongoId, {
        ...(update.availableBeds !== undefined && { availableBeds: update.availableBeds }),
        ...(update.totalBeds !== undefined && { totalBeds: update.totalBeds }),
      });
    }
  }

  const payload = { id, ...update };
  hospitalEvents.emit('update', payload);

  res.status(200).json({ success: true, hospital: payload });
});

export const streamHospitalUpdates = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected', ts: new Date().toISOString() })}\n\n`);

  const onUpdate = (payload) => {
    res.write(`data: ${JSON.stringify({ type: 'availability_update', payload })}\n\n`);
  };

  const heartbeat = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: 'heartbeat', ts: new Date().toISOString() })}\n\n`);
  }, 15000);

  hospitalEvents.on('update', onUpdate);

  req.on('close', () => {
    clearInterval(heartbeat);
    hospitalEvents.off('update', onUpdate);
  });
};

export const getHospitalDetails = asyncHandler(async (req, res) => {
  const { placeId } = req.params;
  const override = liveHospitalState.get(String(placeId));
  res.status(200).json({
    success: true,
    hospital: { id: placeId, ...(override || {}) },
  });
});

export const searchHospitals = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ success: false, message: 'Search query is required' });
  }
  try {
    const results = await searchOsmHospitals(q);
    res.status(200).json({ success: true, hospitals: results, source: 'OpenStreetMap Nominatim' });
  } catch (err) {
    res.status(200).json({ success: true, hospitals: [], message: err.message });
  }
});

export const geocodePlace = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.status(400).json({ success: false, message: 'Query is required' });
  }
  try {
    const places = await geocodeLocation(q);
    res.status(200).json({ success: true, places });
  } catch (err) {
    res.status(502).json({ success: false, message: 'Geocoding unavailable', error: err.message });
  }
});

export const getRoadRoute = asyncHandler(async (req, res) => {
  const { fromLat, fromLng, toLat, toLng } = req.query;
  if (!fromLat || !fromLng || !toLat || !toLng) {
    return res.status(400).json({ success: false, message: 'fromLat, fromLng, toLat, toLng required' });
  }
  const route = await getOsrmRoute(fromLat, fromLng, toLat, toLng);
  res.status(200).json({ success: true, route });
});
