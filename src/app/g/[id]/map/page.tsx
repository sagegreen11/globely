"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { TripMap } from "@/components/TripMap";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Pin = {
  id: string;
  lat: number;
  lng: number;
  label: string;
  note: string;
  photo_id: string | null;
  color: string;
  icon: string;
  kind: string;
  route_order: number | null;
};

type MapData = {
  destination: { name: string; lat: number; lng: number } | null;
  places: { id: string; name: string; lat: number; lng: number }[];
  pins: Pin[];
  locations: { sub: string; lat: number; lng: number; display_name: string }[];
  style: string;
  privacy: string;
  shareToken: string | null;
};

const COLORS = ["#1e3a4c", "#3d7ea6", "#c45c4a", "#2f6f62", "#c4a882"];

export default function MapPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<MapData | null>(null);
  const [label, setLabel] = useState("Meet here");
  const [note, setNote] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [icon, setIcon] = useState("pin");
  const [selected, setSelected] = useState<Pin | null>(null);
  const [copied, setCopied] = useState("");

  async function load() {
    setData(await api<MapData>(`/api/groups/${id}/map`));
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  const shareUrl = data?.shareToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/share/${data.shareToken}` : "";
  const route = (data?.pins ?? []).filter((pin) => pin.route_order).sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));

  return (
    <Shell>
      <main className="page stack">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <GroupNav id={id} />
        <section className="map-stage journal-map">
          <div className="map-mast">
            <p className="kicker">folded map</p>
            <h1 className="hand">Places on this trip</h1>
            <p className="hand">Pins, notes, photographs, and the route stay on this page. Click the paper to drop another stop.</p>
          </div>
          <span className="stamp map-stamp">{data?.destination?.name ?? "this trip"}</span>
          <span className="tape-bit" style={{ top: 8, left: 36 }} />
          <span className="tape-bit tape-alt" style={{ top: 18, right: 120 }} />
          <div className="map-compass" aria-hidden="true">
            <svg viewBox="0 0 80 80">
              <circle cx="40" cy="40" r="28" fill="#fffdf7" stroke="#1e3a4c" strokeWidth="2" />
              <path d="M40 16l7 24-7 24-7-24z" fill="#c45c4a" />
              <path d="M16 40l24-7 24 7-24 7z" fill="#3d7ea6" />
              <text x="40" y="14" textAnchor="middle" fontSize="8" fill="#1e3a4c">N</text>
            </svg>
          </div>
          <div className="map-frame atlas-frame">
            <span className="atlas-fold" aria-hidden="true" />
            <span className="tape-bit map-tape-a" />
            <span className="tape-bit tape-alt map-tape-b" />
            <p className="ticket map-route-ticket">{route.length ? `${route.length} stops on the coast road` : "drop the first pin"}</p>
            {data ? (
              <TripMap
                pins={data.pins}
                destination={data.destination}
                locations={data.locations}
                style={data.style}
                onSelect={(pin) => setSelected(data.pins.find((item) => item.id === pin.id) ?? null)}
                onDrop={async (lat, lng) => {
                  await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ lat, lng, label, note, color, icon, kind: "place" }) });
                  await load();
                }}
              />
            ) : <div className="map paper" />}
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
          ) : <p className="hand" style={{ marginTop: 12 }}>Connect the pins to draw the route across the map.</p>}
        </section>
        <section className="pin-collage">
          {(data?.pins ?? []).map((pin) => (
            <button className="pin-card" key={pin.id} onClick={() => setSelected(pin)}>
              <span className="tape-bit" style={{ top: -6, left: 22 }} />
              <span className="stamp">{pin.route_order ? `stop ${pin.route_order}` : pin.icon}</span>
              {pin.photo_id ? <img src={photoUrl(pin.photo_id)!} alt="" /> : <div className="photo" />}
              <h3>{pin.label}</h3>
              <p className="hand">{pin.note || "No note yet."}</p>
            </button>
          ))}
        </section>
        <section className="paper-note stack map-tools">
          <p className="kicker">drop the next pin</p>
          <div className="row">
            <input className="plain" style={{ maxWidth: 180 }} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Pin label" />
            <input className="plain" style={{ maxWidth: 240 }} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the next pin" />
            <select className="plain" style={{ maxWidth: 120 }} value={icon} onChange={(e) => setIcon(e.target.value)}>
              <option value="pin">Pin</option>
              <option value="star">Star</option>
              <option value="food">Food</option>
              <option value="stay">Stay</option>
            </select>
            {COLORS.map((item) => <button key={item} className="pin-swatch" style={{ background: item, outline: color === item ? "2px solid #1e3a4c" : undefined }} onClick={() => setColor(item)} />)}
          </div>
          <div className="row">
            {["paper", "ocean", "night", "plain"].map((style) => (
              <button key={style} className={`chip ${data?.style === style ? "on" : ""}`} onClick={async () => {
                await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "style", style }) });
                await load();
              }}>{style}</button>
            ))}
            <button className="send-hand" onClick={() => {
              navigator.geolocation.getCurrentPosition(async (position) => {
                await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "share", lat: position.coords.latitude, lng: position.coords.longitude }) });
                await load();
              });
            }}>Share my location</button>
            <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "share", sharing: false }) }); await load(); }}>stop sharing</button>
          </div>
        </section>
        {data?.places.length ? (
          <section className="paper-note">
            <h2>Trip places</h2>
            <div className="row">
              {data.places.map((place) => (
                <button key={place.id} className="chip" onClick={async () => {
                  await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ lat: place.lat, lng: place.lng, label: place.name, kind: "destination", color, icon: "star" }) });
                  await load();
                }}>{place.name}</button>
              ))}
            </div>
          </section>
        ) : null}
        {selected ? (
          <section className="spread stack">
            <h2>{selected.label}</h2>
            <input className="plain" value={selected.label} onChange={(e) => setSelected({ ...selected, label: e.target.value })} />
            <textarea value={selected.note ?? ""} onChange={(e) => setSelected({ ...selected, note: e.target.value })} placeholder="What happened here?" />
            {selected.photo_id ? <img className="photo" src={photoUrl(selected.photo_id)!} alt="" /> : null}
            <input type="file" accept="image/*" onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const photo = await uploadPhoto(file, id);
              setSelected({ ...selected, photo_id: photo.id });
            }} />
            <div className="row">
              <button className="keep-stamp" onClick={async () => {
                await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "update", pinId: selected.id, label: selected.label, note: selected.note, photoId: selected.photo_id, color: selected.color, icon: selected.icon }) });
                setSelected(null);
                await load();
              }}>Save pin</button>
              <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "delete", pinId: selected.id }) }); setSelected(null); await load(); }}>lift this pin</button>
            </div>
          </section>
        ) : null}
        <section className="spread stack">
          <h2>Route and sharing</h2>
          <button className="send-hand" onClick={async () => {
            await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "route", pinIds: data?.pins.map((pin) => pin.id) ?? [] }) });
            await load();
          }}>Connect pins in this order</button>
          <div className="row">
            <button className={`chip ${data?.privacy === "group" ? "on" : ""}`} onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "privacy", privacy: "group" }) }); await load(); }}>Group only</button>
            <button className={`chip ${data?.privacy === "link" ? "on" : ""}`} onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "privacy", privacy: "link" }) }); await load(); }}>Anyone with the link</button>
          </div>
          {data?.privacy === "link" && shareUrl ? (
            <div className="row">
              <input className="plain" readOnly value={shareUrl} />
              <button className="keep-stamp" onClick={async () => { await navigator.clipboard.writeText(shareUrl); setCopied("Link copied"); }}>copy link</button>
              {copied ? <span className="hand">{copied}</span> : null}
            </div>
          ) : <p className="muted">Turn on link sharing to copy a map that keeps pins, photos, and notes.</p>}
        </section>
      </main>
    </Shell>
  );
}
