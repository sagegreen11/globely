"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Shell } from "@/components/Shell";
import { api, photoUrl } from "@/lib/client";

type Pin = { id: string; lat: number; lng: number; label: string; note: string; photo_id: string | null; color: string; route_order: number | null };
type Shared = {
  groupName: string;
  destination: { name: string; lat: number; lng: number } | null;
  pins: Pin[];
  style: string;
};

export default function SharedMapPage() {
  const { token } = useParams<{ token: string }>();
  const mapNode = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Shared | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Pin | null>(null);

  useEffect(() => {
    api<Shared>(`/api/share/${token}`).then(setData).catch((err: Error) => setError(err.message));
  }, [token]);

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
      const route = data.pins.filter((pin) => pin.route_order).sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));
      if (route.length > 1) L.polyline(route.map((pin) => [pin.lat, pin.lng] as [number, number]), { color: "#1e3a4c", weight: 3, dashArray: "6 8" }).addTo(instance);
      for (const pin of data.pins) {
        const marker = L.circleMarker([pin.lat, pin.lng], { radius: 10, color: pin.color || "#1e3a4c", fillColor: pin.color || "#3d7ea6", fillOpacity: 0.9 }).addTo(instance);
        marker.bindPopup(pin.label);
        marker.on("click", () => setSelected(pin));
      }
      map = instance;
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [data]);

  return (
    <Shell>
      <main className="page stack">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        {error ? <p className="notice error">{error}</p> : null}
        <p className="kicker">shared map</p>
        <h1>{data?.groupName ?? "Opening the map…"}</h1>
        {data?.destination ? <p className="lede">{data.destination.name}</p> : null}
        <div className={`map ${data?.style ?? "paper"}`} ref={mapNode} />
        {selected ? (
          <article className="spread">
            <h2>{selected.label}</h2>
            <p>{selected.note}</p>
            {selected.photo_id ? <img className="photo" src={photoUrl(selected.photo_id)!} alt="" /> : null}
          </article>
        ) : data?.pins[0] ? (
          <article className="spread">
            <h2>{data.pins[0].label}</h2>
            <p>{data.pins[0].note}</p>
            {data.pins[0].photo_id ? <img className="photo" src={photoUrl(data.pins[0].photo_id)!} alt="" /> : null}
          </article>
        ) : null}
      </main>
    </Shell>
  );
}
