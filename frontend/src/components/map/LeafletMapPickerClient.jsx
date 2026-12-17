'use client';

import { useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';
import { DEFAULT_MAP_CENTER } from '@/lib/constants';

function createOrganicPinIcon() {
  return L.divIcon({
    className: 'bgm-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:#22543D;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(28,36,30,0.3);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function ClickHandler({ onSelect }) {
  useMapEvents({
    click(event) {
      onSelect?.({
        latitude: Number(event.latlng.lat.toFixed(7)),
        longitude: Number(event.latlng.lng.toFixed(7)),
      });
    },
  });
  return null;
}

export default function LeafletMapPickerClient({
  latitude,
  longitude,
  onChange,
  heightClass = 'h-64',
}) {
  const lat = Number(latitude) || DEFAULT_MAP_CENTER.lat;
  const lng = Number(longitude) || DEFAULT_MAP_CENTER.lng;
  const pinIcon = useMemo(() => createOrganicPinIcon(), []);

  return (
    <div className="overflow-hidden rounded-xl border border-border-default bg-surface">
      <div className={['w-full', heightClass].join(' ')}>
        <MapContainer center={[lat, lng]} zoom={14} scrollWheelZoom={false} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onSelect={onChange} />
          <Marker
            position={[lat, lng]}
            icon={pinIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                const pos = event.target.getLatLng();
                onChange?.({
                  latitude: Number(pos.lat.toFixed(7)),
                  longitude: Number(pos.lng.toFixed(7)),
                });
              },
            }}
          />
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-default bg-surface-subtle px-3.5 py-2 text-xs text-ink-secondary">
        <span>Klik peta atau geser pin untuk menentukan lokasi pengambilan di Kota Banjarmasin</span>
        <span className="tabular-nums text-ink-muted">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
      </div>
    </div>
  );
}
