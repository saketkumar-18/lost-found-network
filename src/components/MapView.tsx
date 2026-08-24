'use client';

import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ReportCardData } from '@/components/ReportCard';
import Link from 'next/link';

const lostIcon = L.divIcon({
  className: '',
  html: '<div style="background:#dc2626;color:white;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.3)">L</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});
const foundIcon = L.divIcon({
  className: '',
  html: '<div style="background:#059669;color:white;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;border:2px solid white;box-shadow:0 1px 4px rgba(0,0,0,.3)">F</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

export default function MapView({
  reports,
  center,
  myPos,
}: {
  reports: ReportCardData[];
  center: [number, number];
  myPos: [number, number] | null;
}) {
  return (
    <MapContainer center={center} zoom={13} className="h-full w-full" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {myPos && (
        <Circle center={myPos} radius={1000} pathOptions={{ color: '#0d9488', fillOpacity: 0.08 }} />
      )}
      {reports.map((r) => (
        <Marker key={r.id} position={[r.approxLat, r.approxLng]} icon={r.kind === 'LOST' ? lostIcon : foundIcon}>
          <Popup>
            <div className="min-w-40">
              <p className="font-semibold">
                {r.kind === 'LOST' ? 'Lost' : 'Found'}: {r.title}
              </p>
              <p className="text-xs text-slate-500">
                {r.placeName}, {r.city}
              </p>
              <Link href={`/reports/${r.id}`} className="text-xs font-medium text-brand-700 underline">
                View report
              </Link>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
