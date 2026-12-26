"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

type MapData = {
  destination: { name: string; lat: number; lng: number } | null;
  pins: { id: string; lat: number; lng: number; label: string }[];
  locations: { sub: string; lat: number; lng: number; display_name: string }[];
};

export default function MapPage() {
  const { id } = useParams<{ id: string }>();
  const mapNode = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<MapData | null>(null);
  const [label, setLabel] = useState("Meet here");

  async function load() {
    setData(await api<MapData>(`/api/groups/${id}/map`));
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  useEffect(() => {
    if (!data || !mapNode.current) return;
    let cancelled = false;
    let map: { remove: () => void } | null = null;
    import("leaflet").then((leaflet) => {
      if (cancelled || !mapNode.current) return;
      const L = leaflet.default;
      const center: [number, number] = data.destination ? [data.destination.lat, data.destination.lng] : [20, 0];
      const instance = L.map(mapNode.current).setView(center, data.destination ? 11 : 2);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(instance);
      if (data.destination) L.marker(center).addTo(instance).bindPopup(data.destination.name);
      for (const pin of data.pins) L.marker([pin.lat, pin.lng]).addTo(instance).bindPopup(pin.label);
      for (const person of data.locations) L.circleMarker([person.lat, person.lng], { radius: 8, color: "#245a78" }).addTo(instance).bindPopup(person.display_name);
      instance.on("click", async (event: { latlng: { lat: number; lng: number } }) => {
        const name = prompt("Pin label", label);
        if (!name) return;
        await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ lat: event.latlng.lat, lng: event.latlng.lng, label: name }) });
        instance.remove();
        await load();
      });
      map = instance;
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [data, id, label]);

  return (
    <Shell>
      <main className="page stack">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <GroupNav id={id} />
        <h1>Shared group map</h1>
        <p className="lede">Pins and optional live locations for this group. Click the map to drop a labeled pin.</p>
        <div className="row">
          <input className="plain" value={label} onChange={(e) => setLabel(e.target.value)} />
          <button className="btn secondary" onClick={() => {
            navigator.geolocation.getCurrentPosition(async (position) => {
              await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "share", lat: position.coords.latitude, lng: position.coords.longitude }) });
              await load();
            });
          }}>Share my location</button>
          <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "share", sharing: false }) }); await load(); }}>Stop sharing</button>
        </div>
        <div className="map" ref={mapNode} />
        {data?.pins.map((pin) => (
          <p key={pin.id}>{pin.label} <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "delete", pinId: pin.id }) }); await load(); }}>Remove</button></p>
        ))}
      </main>
    </Shell>
  );
}
