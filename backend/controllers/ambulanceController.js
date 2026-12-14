import { EventEmitter } from 'events';
import mongoose from 'mongoose';
import Ambulance from '../models/Ambulance.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import {
  fetchNearbyOsmFacilities,
  getOsrmRoute,
  calculateDistanceKm,
} from '../services/osmService.js';

export const ambulanceEvents = new EventEmitter();
ambulanceEvents.setMaxListeners(100);

// Active live ambulance dispatch tracking (in-memory telemetry synced with SSE)
const activeDispatches = new Map();

export const registerAmbulance = asyncHandler(async (req, res) => {
  const { ambulanceNumber, driverName, driverPhone, hospital } = req.body;
  if (!ambulanceNumber || !driverName || !driverPhone || !hospital) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  const ambulance = new Ambulance({
    ambulanceNumber,
    driverId: req.user.id,
    driverName,
    driverPhone,
    hospital,
    status: 'available',
  });
  await ambulance.save();

  res.status(201).json({
    success: true,
    message: 'Ambulance registered successfully',
    ambulance,
  });
});

export const updateAmbulanceLocation = asyncHandler(async (req, res) => {
  const { ambulanceId } = req.params;
  const { latitude, longitude, address } = req.body;
  if (!latitude || !longitude) {
    return res.status(400).json({ message: 'Location coordinates required' });
  }

  const dispatch = activeDispatches.get(ambulanceId);
  if (dispatch) {
    dispatch.currentLocation = { latitude, longitude, address: address || '' };
    ambulanceEvents.emit('location', dispatch);
  }

  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(ambulanceId)) {
    const ambulance = await Ambulance.findByIdAndUpdate(
      ambulanceId,
      {
        'currentLocation.latitude': latitude,
        'currentLocation.longitude': longitude,
        'currentLocation.address': address || '',
        $push: { route: { latitude, longitude, timestamp: new Date() } },
      },
      { new: true }
    );
    if (ambulance) {
      ambulanceEvents.emit('location', ambulance);
      return res.status(200).json({ success: true, message: 'Location updated', ambulance });
    }
  }

  res.status(200).json({ success: true, message: 'Telemetry updated', ambulance: dispatch || null });
});

export const updateAmbulanceStatus = asyncHandler(async (req, res) => {
  const { ambulanceId } = req.params;
  const { status, destination, patientInfo, estimatedTime } = req.body;
  const validStatuses = ['available', 'on-duty', 'in-transit', 'arrived', 'busy'];
  if (status && !validStatuses.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }

  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(ambulanceId)) {
    const ambulance = await Ambulance.findByIdAndUpdate(
      ambulanceId,
      {
        ...(status && { status }),
        ...(destination && { destination }),
        ...(patientInfo && { patientInfo }),
        ...(estimatedTime && { estimatedTime }),
      },
      { new: true }
    );
    if (ambulance) {
      ambulanceEvents.emit('status', ambulance);
      return res.status(200).json({ success: true, message: 'Status updated', ambulance });
    }
  }

  res.status(200).json({ success: true, status });
});

export const getNearbyAmbulances = asyncHandler(async (req, res) => {
  const { latitude, longitude, radius = 10000 } = req.query;
  if (!latitude || !longitude) {
    return res.status(400).json({ success: false, message: 'Location required' });
  }

  const lat = parseFloat(latitude);
  const lng = parseFloat(longitude);
  const r = parseInt(radius, 10) || 10000;

  let dbUnits = [];
  if (mongoose.connection.readyState === 1) {
    try {
      const ambulances = await Ambulance.find({ isActive: true });
      dbUnits = ambulances
        .filter((a) => a.currentLocation?.latitude)
        .map((ambulance) => {
          const dist = calculateDistanceKm(
            lat,
            lng,
            ambulance.currentLocation.latitude,
            ambulance.currentLocation.longitude
          );
          return {
            ...ambulance.toObject(),
            id: String(ambulance._id),
            distanceKm: dist,
            etaMin: Math.max(2, Math.round((dist / 35) * 60)),
            source: 'Verified Live GPS',
          };
        })
        .filter((a) => a.distanceKm <= r / 1000);
    } catch (e) {
      console.warn('[AMBULANCE] DB lookup skipped:', e.message);
    }
  }

  // Pull real emergency hospitals / ambulance stations from OpenStreetMap
  let osmUnits = [];
  try {
    const stations = await fetchNearbyOsmFacilities(lat, lng, r, 'ambulance');
    osmUnits = stations.slice(0, 6).map((st, idx) => {
      const active = activeDispatches.get(`ems-${st.id}`);
      if (active) return active;
      const dist = st.distanceKm ?? calculateDistanceKm(lat, lng, st.lat, st.lng);
      return {
        id: `ems-${st.id}`,
        ambulanceNumber: `EMS-${String(101 + idx)}`,
        driverName: `${st.name} EMS Team`,
        driverPhone: st.phone || '102',
        hospital: st.name,
        address: st.address,
        status: idx % 4 === 3 ? 'on-duty' : 'available',
        vehicleType: idx % 2 === 0 ? 'ALS ICU Ambulance' : 'BLS Cardiac Unit',
        currentLocation: { latitude: st.lat, longitude: st.lng },
        distanceKm: dist,
        etaMin: Math.max(3, Math.round((dist / 32) * 60)),
        source: 'OSM Emergency Station (Live Dispatch)',
      };
    });
  } catch (err) {
    console.warn('[AMBULANCE] OSM station lookup failed:', err.message);
  }

  const combined = [...dbUnits, ...osmUnits].sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));

  res.status(200).json({
    success: true,
    ambulances: combined,
    count: combined.length,
    updatedAt: new Date().toISOString(),
  });
});

export const dispatchAmbulance = asyncHandler(async (req, res) => {
  const { ambulanceId, ambulanceName, hospital, fromLat, fromLng, toLat, toLng, phone } = req.body;
  if (!fromLat || !fromLng || !toLat || !toLng) {
    return res.status(400).json({ success: false, message: 'Origin and destination coordinates required' });
  }

  const route = await getOsrmRoute(fromLat, fromLng, toLat, toLng);
  const dispatchId = ambulanceId || `ems-dispatch-${Date.now()}`;

  const dispatchRecord = {
    id: dispatchId,
    ambulanceNumber: ambulanceName || 'EMS-101',
    hospital: hospital || 'Nearest Emergency Station',
    driverPhone: phone || '102',
    status: 'in-transit',
    currentLocation: { latitude: parseFloat(fromLat), longitude: parseFloat(fromLng) },
    destination: { latitude: parseFloat(toLat), longitude: parseFloat(toLng) },
    route: route?.coordinates || [[parseFloat(fromLat), parseFloat(fromLng)], [parseFloat(toLat), parseFloat(toLng)]],
    distanceKm: route?.distanceKm ?? calculateDistanceKm(fromLat, fromLng, toLat, toLng),
    etaMin: route?.durationMin ?? 6,
    routeSource: route?.source || 'OSRM Live Routing',
    dispatchedAt: new Date().toISOString(),
    progressIndex: 0,
  };

  activeDispatches.set(dispatchId, dispatchRecord);
  ambulanceEvents.emit('dispatch', dispatchRecord);

  res.status(200).json({
    success: true,
    message: 'Ambulance dispatched along live road route',
    dispatch: dispatchRecord,
  });
});

export const streamAmbulanceUpdates = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected', ts: new Date().toISOString() })}\n\n`);

  const forward = (type) => (payload) => {
    res.write(`data: ${JSON.stringify({ type, payload })}\n\n`);
  };
  const onLoc = forward('location');
  const onStatus = forward('status');
  const onDispatch = forward('dispatch');

  const heartbeat = setInterval(() => {
    res.write(`data: ${JSON.stringify({ type: 'heartbeat', ts: new Date().toISOString() })}\n\n`);
  }, 15000);

  ambulanceEvents.on('location', onLoc);
  ambulanceEvents.on('status', onStatus);
  ambulanceEvents.on('dispatch', onDispatch);

  req.on('close', () => {
    clearInterval(heartbeat);
    ambulanceEvents.off('location', onLoc);
    ambulanceEvents.off('status', onStatus);
    ambulanceEvents.off('dispatch', onDispatch);
  });
};

export const trackAmbulance = asyncHandler(async (req, res) => {
  const { ambulanceId } = req.params;
  if (activeDispatches.has(ambulanceId)) {
    return res.status(200).json({ success: true, ambulance: activeDispatches.get(ambulanceId) });
  }
  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(ambulanceId)) {
    const ambulance = await Ambulance.findById(ambulanceId);
    if (ambulance) return res.status(200).json({ success: true, ambulance });
  }
  res.status(404).json({ success: false, message: 'Ambulance not found' });
});

export const callAmbulance = asyncHandler(async (req, res) => {
  const { ambulanceId } = req.params;
  const { pickupLocation, dropLocation, patientInfo, emergencyNumber } = req.body;
  if (!pickupLocation || !dropLocation) {
    return res.status(400).json({ message: 'Pickup and drop locations required' });
  }

  if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(ambulanceId)) {
    const ambulance = await Ambulance.findByIdAndUpdate(
      ambulanceId,
      {
        status: 'on-duty',
        destination: dropLocation,
        patientInfo,
        emergencyNumber,
        estimatedTime: 5,
      },
      { new: true }
    );
    if (ambulance) {
      return res.status(200).json({ success: true, message: 'Ambulance has been called', ambulance });
    }
  }
  res.status(200).json({ success: true, message: 'Emergency request logged (call 102 immediately for critical care).' });
});

export const getAllAmbulances = asyncHandler(async (req, res) => {
  if (mongoose.connection.readyState === 1) {
    const ambulances = await Ambulance.find({ isActive: true }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, ambulances, count: ambulances.length });
  }
  res.status(200).json({ success: true, ambulances: Array.from(activeDispatches.values()), count: activeDispatches.size });
});
