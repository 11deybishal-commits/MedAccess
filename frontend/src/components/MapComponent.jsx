import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const createPinIcon = (bg, label, ring = false) =>
  L.divIcon({
    className: 'medaccess-leaflet-pin',
    html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;">
      ${ring ? `<span style="position:absolute;width:36px;height:36px;border-radius:9999px;background:${bg};opacity:0.25;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>` : ''}
      <div style="background:${bg};color:#fff;font-family:Inter,sans-serif;font-weight:700;font-size:10px;padding:4px 8px;border-radius:9999px;border:2px solid #fff;box-shadow:0 6px 16px rgba(15,23,42,0.25);white-space:nowrap;">${label}</div>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  });

const MapComponent = ({
  hospitals = [],
  pharmacies = [],
  donors = [],
  ambulances = [],
  center = null,
  routeCoords = [],
  onSelectHospital,
  onDispatchAmbulance,
  height = '440px',
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const routeLayerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initial = center?.lat ? [center.lat, center.lng] : [28.6139, 77.209];
    const map = L.map(containerRef.current, {
      center: initial,
      zoom: 13,
      zoomControl: true,
    });

    // 100% free OpenStreetMap standard tiles (zero API key, no Carto watermark)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Ensure Leaflet recalculates container size after layout/animations
    const resizeTimer = setTimeout(() => map.invalidateSize(), 180);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => map.invalidateSize()) : null;
    if (resizeObserver && containerRef.current) resizeObserver.observe(containerRef.current);

    return () => {
      clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Re-center when center changes
  useEffect(() => {
    if (mapRef.current && center?.lat && center?.lng) {
      mapRef.current.setView([center.lat, center.lng], Math.max(mapRef.current.getZoom(), 12), {
        animate: true,
      });
    }
  }, [center?.lat, center?.lng]);

  // Update markers
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group || !mapRef.current) return;
    group.clearLayers();

    if (center?.lat && center?.lng) {
      L.marker([center.lat, center.lng], {
        icon: createPinIcon('#0066FF', 'You', true),
      })
        .bindPopup('<strong>Your Current Location</strong>')
        .addTo(group);
    }

    hospitals.forEach((h) => {
      if (!h.lat || !h.lng) return;
      const bedPrefix = h.availabilityVerified ? '' : '~';
      const bedSuffix = h.availabilityVerified ? 'beds' : 'est.';
      const badge = h.availableBeds !== undefined ? `H • ${bedPrefix}${h.availableBeds} ${bedSuffix}` : 'H';
      const marker = L.marker([h.lat, h.lng], {
        icon: createPinIcon(h.availabilityVerified ? '#0F2958' : '#EF233C', badge, false),
      });

      const popupEl = document.createElement('div');
      popupEl.style.fontFamily = 'Inter, sans-serif';
      popupEl.style.minWidth = '195px';
      popupEl.innerHTML = `
        <div style="font-weight:700;font-size:13px;color:#111315;margin-bottom:4px;">${h.name}</div>
        <div style="font-size:11px;color:#5A6270;margin-bottom:6px;">${h.address || ''}</div>
        <div style="display:flex;gap:8px;font-size:11px;margin-bottom:6px;">
          ${h.availableBeds !== undefined ? `<span style="background:#EFF6FF;color:#0F2958;padding:2px 7px;border-radius:999px;font-weight:600;">${bedPrefix}${h.availableBeds} ${h.availabilityVerified ? 'Verified' : 'Est.'} Beds</span>` : ''}
          ${h.icuAvailable !== undefined ? `<span style="background:#FEF2F2;color:#DC2626;padding:2px 7px;border-radius:999px;font-weight:600;">${bedPrefix}${h.icuAvailable} ICU</span>` : ''}
        </div>
        ${h.phone ? `<div style="font-size:11px;color:#0066FF;font-weight:600;margin-bottom:6px;">Tel: ${h.phone}</div>` : ''}
        <div style="font-size:10px;color:#64748B;">${h.availabilitySource || 'OpenStreetMap Live (Location Verified)'}</div>
      `;
      if (onSelectHospital) {
        const btn = document.createElement('button');
        btn.textContent = 'Show Live Road Route';
        btn.style.cssText = 'margin-top:8px;width:100%;padding:6px 10px;border-radius:999px;background:#0066FF;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;';
        btn.onclick = () => onSelectHospital(h);
        popupEl.appendChild(btn);
      }
      marker.bindPopup(popupEl).addTo(group);
    });

    pharmacies.forEach((p) => {
      if (!p.lat || !p.lng) return;
      L.marker([p.lat, p.lng], {
        icon: createPinIcon('#0D7377', 'Rx', false),
      })
        .bindPopup(
          `<div style="font-family:Inter,sans-serif;">
            <strong style="font-size:12px;">${p.name}</strong>
            <div style="font-size:11px;color:#64748B;">${p.address || ''}</div>
            ${p.openingHours ? `<div style="font-size:10px;color:#0D7377;margin-top:4px;">Hours: ${p.openingHours}</div>` : ''}
          </div>`
        )
        .addTo(group);
    });

    donors.forEach((d) => {
      if (!d.latitude || !d.longitude) return;
      L.marker([d.latitude, d.longitude], {
        icon: createPinIcon('#B91C1C', d.bloodGroup || 'Blood', false),
      })
        .bindPopup(`<strong>${d.name}</strong><div>Blood Group: ${d.bloodGroup}</div>`)
        .addTo(group);
    });

    ambulances.forEach((a) => {
      const lat = a.currentLocation?.latitude ?? a.lat;
      const lng = a.currentLocation?.longitude ?? a.lng;
      if (!lat || !lng) return;
      const inTransit = a.status === 'in-transit';
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(inTransit ? '#D97706' : '#111315', inTransit ? `AMB • ${a.etaMin || '?'}m` : 'AMB', inTransit),
      });
      const el = document.createElement('div');
      el.style.fontFamily = 'Inter, sans-serif';
      el.innerHTML = `
        <div style="font-weight:700;font-size:12px;">${a.ambulanceNumber || 'EMS Unit'}</div>
        <div style="font-size:11px;color:#5A6270;">${a.hospital || ''}</div>
        <div style="font-size:11px;margin-top:4px;font-weight:600;color:${inTransit ? '#D97706' : '#059669'};">Status: ${a.status} • ETA ${a.etaMin || '?'} min</div>
      `;
      if (onDispatchAmbulance && !inTransit) {
        const btn = document.createElement('button');
        btn.textContent = 'Dispatch This Ambulance';
        btn.style.cssText = 'margin-top:8px;width:100%;padding:6px 10px;border-radius:999px;background:#EF233C;color:#fff;font-size:11px;font-weight:600;border:none;cursor:pointer;';
        btn.onclick = () => onDispatchAmbulance(a);
        el.appendChild(btn);
      }
      marker.bindPopup(el).addTo(group);
    });
  }, [hospitals, pharmacies, donors, ambulances, center, onSelectHospital, onDispatchAmbulance]);

  // Draw live OSRM road route polyline
  useEffect(() => {
    const routeGroup = routeLayerRef.current;
    if (!routeGroup || !mapRef.current) return;
    routeGroup.clearLayers();

    if (routeCoords && routeCoords.length > 1) {
      const polyline = L.polyline(routeCoords, {
        color: '#0066FF',
        weight: 5,
        opacity: 0.88,
        dashArray: '10 6',
      }).addTo(routeGroup);
      mapRef.current.fitBounds(polyline.getBounds(), { padding: [45, 45] });
    }
  }, [routeCoords]);

  return (
    <div className="relative isolate z-0 w-full rounded-[24px] overflow-hidden border border-slate-200/80 shadow-sm bg-[#EEF2F6]">
      <style>{`@keyframes ping{75%,100%{transform:scale(1.8);opacity:0}}`}</style>
      <div ref={containerRef} style={{ width: '100%', height, zIndex: 1 }} />

      {/* Clean Legend Pill */}
      <div className="absolute bottom-3 left-3 z-[400] bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-full border border-slate-200 shadow-md flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-700">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0066FF]" /> You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF233C]" /> Hospitals
        </span>
        {pharmacies.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0D7377]" /> Pharmacies
          </span>
        )}
        {ambulances.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#111315]" /> Ambulances
          </span>
        )}
        <span className="text-[10px] text-slate-400">OpenStreetMap • Free Live</span>
      </div>
    </div>
  );
};

export default MapComponent;
