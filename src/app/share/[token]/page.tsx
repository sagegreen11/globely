"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { TripMap } from "@/components/TripMap";
import { api, photoUrl } from "@/lib/client";

type Pin = { id: string; lat: number; lng: number; label: string; note: string; photo_id: string | null; color: string; icon?: string; route_order: number | null };
type Shared = {
  groupName: string;
  destination: { name: string; lat: number; lng: number } | null;
  pins: Pin[];
  style: string;
};

export default function SharedMapPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Shared | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Pin | null>(null);

  useEffect(() => {
    api<Shared>(`/api/share/${token}`).then(setData).catch((err: Error) => setError(err.message));
  }, [token]);

  const route = (data?.pins ?? []).filter((pin) => pin.route_order).sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));
  const open = selected ?? data?.pins[0] ?? null;

  return (
    <Shell>
      <main className="page stack trip-leaf">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        {error ? <p className="notice error">{error}</p> : null}
        <section className="map-stage journal-map">
          <div className="map-mast">
            <p className="kicker">shared map</p>
            <h1 className="spread-title">{data?.groupName ?? "Opening the map…"}</h1>
            {data?.destination ? <p>{data.destination.name} · pins, photographs, notes, and the route stay on this page</p> : null}
          </div>
          <span className="stamp map-stamp">{route.length ? `${route.length} stops` : "shared"}</span>
          <span className="tape-bit" style={{ top: 8, left: 36 }} />
          <span className="tape-bit tape-alt" style={{ top: 18, right: 120 }} />
          <div className="map-compass" aria-hidden="true">
            <svg viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="28" fill="#fffdf7" stroke="#1e3a4c" strokeWidth="2" />
              <path d="M40 16l7 24-7 24-7-24z" fill="#c45c4a" />
              <path d="M16 40l24-7 24 7-24 7z" fill="#3d7ea6" />
            </svg>
          </div>
          <div className="map-frame atlas-frame">
            <span className="atlas-fold" aria-hidden="true" />
            <span className="tape-bit map-tape-a" />
            <span className="tape-bit tape-alt map-tape-b" />
            <p className="annotation map-route-ticket">{route.length ? `${route.length} stops kept on this map` : "shared map"}</p>
            {data ? <TripMap pins={data.pins} destination={data.destination} style={data.style || "paper"} onSelect={(pin) => setSelected(data.pins.find((item) => item.id === pin.id) ?? null)} /> : <div className="map paper" />}
          </div>
          {route.length > 1 ? (
            <p className="route-strip map-legend">
              {route.map((pin, index) => (
                <span key={pin.id}>
                  {index ? "→ " : ""}
                  {pin.route_order}. {pin.label}
                  {pin.note ? <em> · {pin.note}</em> : null}
                </span>
              ))}
            </p>
          ) : null}
        </section>
        <section className="pin-collage">
          {(data?.pins ?? []).map((pin) => (
            <button className="pin-card" key={pin.id} onClick={() => setSelected(pin)}>
              <span className="tape-bit" style={{ top: -6, left: 22 }} />
              <span className="stamp">{pin.route_order ? `stop ${pin.route_order}` : "pin"}</span>
              {pin.photo_id ? <img src={photoUrl(pin.photo_id)!} alt="" /> : <div className="photo" />}
              <h3>{pin.label}</h3>
              <p className="hand">{pin.note || "No note yet."}</p>
            </button>
          ))}
        </section>
        {open ? (
          <article className="spread map-open">
            <span className="tape-bit" style={{ top: -8, left: 28 }} />
            <h2>{open.label}</h2>
            <p className="hand">{open.note}</p>
            {open.photo_id ? <img className="photo tall-photo" src={photoUrl(open.photo_id)!} alt="" /> : null}
          </article>
        ) : null}
      </main>
    </Shell>
  );
}
