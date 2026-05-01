"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";

type Agency = {
  id: string;
  name: string;
  position: [number, number];
};

export default function Map({ agencies }: { agencies: Agency[] }) {
  return (
    <MapContainer
      center={[36.8065, 10.1815]} // Tunisia center
      zoom={7}
      className="h-full w-full"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />

      {agencies.map((a) => (
        <Marker key={a.id} position={a.position}>
          <Popup>{a.name}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
