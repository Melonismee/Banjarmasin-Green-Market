'use client';

import { useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { ExternalLink, MapPin } from 'lucide-react';
import { DEFAULT_MAP_CENTER } from '@/lib/constants';

function createOrganicPinIcon() {
  return L.divIcon({
    className: 'bgm-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#22543D;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(28,36,30,0.3);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

export default function LeafletMapViewClient({
  latitude,
  longitude,
  label = 'Titik temu pengambilan',
  address = '',
  heightClass = 'h-64',
}) {
  const lat = Number(latitude) || DEFAULT_MAP_CENTER.lat;
  const lng = Number(longitude) || DEFAULT_MAP_CENTER.lng;
  const pinIcon = useMemo(() => createOrganicPinIcon(), []);
  const osmUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;

  return (
    <div className="overflow-hidden rounded-xl border border-border-default bg-surface">
      <div className={['w-full', heightClass].join(' ')}>
        <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom={false} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[lat, lng]} icon={pinIcon}>
            <Popup>
              <div className="text-xs leading-relaxed text-ink-primary">
                <p className="font-semibold">{label}</p>
                {address && <p className="mt-0.5 text-ink-secondary">{address}</p>}
              </div>
            </Popup>
          </Marker>
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default bg-surface-subtle px-3.5 py-2 text-xs text-ink-secondary">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-brand-primary" strokeWidth={1.75} aria-hidden="true" />
          <span className="truncate">{address || label}</span>
        </span>
        <a
          href={osmUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-brand-ink hover:underline"
        >
          <span>Buka di peta</span>
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
