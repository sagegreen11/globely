"use client";

import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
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
  const mapNode = useRef<HTMLDivElement>(null);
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
      const route = data.pins.filter((pin) => pin.route_order).sort((a, b) => (a.route_order ?? 0) - (b.route_order ?? 0));
      if (route.length > 1) L.polyline(route.map((pin) => [pin.lat, pin.lng] as [number, number]), { color: "#1e3a4c", weight: 3, dashArray: "6 8" }).addTo(instance);
      for (const pin of data.pins) {
        const marker = L.circleMarker([pin.lat, pin.lng], { radius: 10, color: pin.color || "#1e3a4c", fillColor: pin.color || "#3d7ea6", fillOpacity: 0.9 }).addTo(instance);
        marker.bindPopup(`<strong>${pin.label}</strong><br/>${pin.note || ""}`);
        marker.on("click", () => setSelected(pin));
      }
      for (const person of data.locations) L.circleMarker([person.lat, person.lng], { radius: 8, color: "#245a78" }).addTo(instance).bindPopup(person.display_name);
      instance.on("click", async (event: { latlng: { lat: number; lng: number } }) => {
        await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ lat: event.latlng.lat, lng: event.latlng.lng, label, note, color, icon, kind: "place" }) });
        instance.remove();
        await load();
      });
      map = instance;
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [data, id, label, note, color, icon]);

  const shareUrl = data?.shareToken ? `${typeof window !== "undefined" ? window.location.origin : ""}/share/${data.shareToken}` : "";

  return (
    <Shell>
      <main className="page stack">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <GroupNav id={id} />
        <p className="kicker">folded map</p>
        <h1>Places on this trip</h1>
        <p className="lede">Click the map to drop a pin. Open a pin to add a note or photo. Connect a route when the days have an order.</p>
        <div className="spread stack">
          <div className="row">
            <input className="plain" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Pin label" />
            <input className="plain" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note for the next pin" />
            <select className="plain" value={icon} onChange={(e) => setIcon(e.target.value)}>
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
            <button className="btn secondary" onClick={() => {
              navigator.geolocation.getCurrentPosition(async (position) => {
                await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "share", lat: position.coords.latitude, lng: position.coords.longitude }) });
                await load();
              });
            }}>Share my location</button>
            <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "share", sharing: false }) }); await load(); }}>Stop sharing</button>
          </div>
          <div className={`map ${data?.style ?? "paper"}`} ref={mapNode} />
        </div>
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
        <section className="stack">
          {data?.pins.map((pin) => (
            <article className="paper-note" key={pin.id}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <button className="btn ghost" onClick={() => setSelected(pin)}>{pin.route_order ? `${pin.route_order}. ` : ""}{pin.label}</button>
                <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "delete", pinId: pin.id }) }); await load(); }}>Remove</button>
              </div>
            </article>
          ))}
        </section>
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
            <button className="btn" onClick={async () => {
              await api(`/api/groups/${id}/map`, { method: "POST", body: JSON.stringify({ action: "update", pinId: selected.id, label: selected.label, note: selected.note, photoId: selected.photo_id, color: selected.color, icon: selected.icon }) });
              setSelected(null);
              await load();
            }}>Save pin</button>
          </section>
        ) : null}
        <section className="spread stack">
          <h2>Route and sharing</h2>
          <button className="btn secondary" onClick={async () => {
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
              <button className="btn" onClick={async () => { await navigator.clipboard.writeText(shareUrl); setCopied("Link copied"); }}>Copy link</button>
              {copied ? <span className="hand">{copied}</span> : null}
            </div>
          ) : <p className="muted">Turn on link sharing to copy a map that keeps pins, photos, and notes.</p>}
        </section>
      </main>
    </Shell>
  );
}
