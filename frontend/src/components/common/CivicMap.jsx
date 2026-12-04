import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

const PRIORITY_COLOR = {
  High: '#e11d48',
  Medium: '#d97706',
  Low: '#0d9488',
};

export default function CivicMap({
  complaints = [],
  center = [18.5204, 73.8567],
  zoom = 12,
  height = '360px',
  pickerMode = false,
  selectedPosition = null,
  onSelectLocation = null,
  onSelectComplaint = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const pickerMarkerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      pickerMarkerRef.current = null;
    };
  }, []);

  // Handle picker mode clicks
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode) return;

    const handleClick = (e) => {
      const { lat, lng } = e.latlng;
      if (onSelectLocation) {
        onSelectLocation(Number(lat.toFixed(6)), Number(lng.toFixed(6)));
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onSelectLocation]);

  // Update picker pin when selectedPosition changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode) return;

    if (selectedPosition && selectedPosition.latitude && selectedPosition.longitude) {
      const latlng = [Number(selectedPosition.latitude), Number(selectedPosition.longitude)];
      if (pickerMarkerRef.current) {
        pickerMarkerRef.current.setLatLng(latlng);
      } else {
        pickerMarkerRef.current = L.circleMarker(latlng, {
          radius: 10,
          color: '#0f172a',
          weight: 3,
          fillColor: '#14b8a6',
          fillOpacity: 0.9,
        })
          .bindPopup('Selected Issue Location')
          .addTo(map);
      }
      map.setView(latlng, Math.max(map.getZoom(), 14));
    }
  }, [pickerMode, selectedPosition]);

  // Render complaint markers
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group || pickerMode) return;

    group.clearLayers();

    const validPoints = [];
    complaints.forEach((c) => {
      const lat = c.location?.latitude;
      const lng = c.location?.longitude;
      if (typeof lat !== 'number' || typeof lng !== 'number') return;
      validPoints.push([lat, lng]);

      const color = c.status === 'Resolved' ? '#059669' : PRIORITY_COLOR[c.priority] || '#2563eb';
      const marker = L.circleMarker([lat, lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: color,
        fillOpacity: 0.92,
      });

      const popupHtml = `
        <div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-size:11px;font-weight:700;color:#0d9488;">${c.complaintId || ''}</div>
          <div style="font-size:13px;font-weight:700;color:#0f172a;margin:2px 0;">${c.title}</div>
          <div style="font-size:11px;color:#475569;margin-bottom:4px;">${c.category} • <b>${c.priority}</b> • ${c.status}</div>
          <div style="font-size:11px;color:#64748b;">${c.location?.address || ''}</div>
        </div>
      `;
      marker.bindPopup(popupHtml);
      if (onSelectComplaint) {
        marker.on('click', () => onSelectComplaint(c));
      }
      marker.addTo(group);
    });

    if (validPoints.length > 0) {
      const bounds = L.latLngBounds(validPoints);
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
    }
  }, [complaints, pickerMode, onSelectComplaint]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div ref={containerRef} style={{ height, width: '100%' }} />
      {!pickerMode && (
        <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap items-center gap-3 rounded-lg bg-white/95 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur border border-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> High
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Medium
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Low
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Resolved
          </span>
        </div>
      )}
    </div>
  );
}
