"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

type Item = { id: string; title: string; day: string | null; start_time: string; location: string; notes: string };
type Pack = { id: string; label: string; packed: boolean };
type Stamp = { id: string; label: string; stamped: boolean };

export default function PlanPage() {
  const { id } = useParams<{ id: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const [packing, setPacking] = useState<Pack[]>([]);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [packLabel, setPackLabel] = useState("");
  const [stampLabel, setStampLabel] = useState("");
  const [tripStart, setTripStart] = useState("");
  const [tripEnd, setTripEnd] = useState("");
  const [role, setRole] = useState("");

  async function load() {
    const data = await api<{ items: Item[] }>(`/api/groups/${id}/itinerary`);
    setItems(data.items);
    const kit = await api<{ packing: Pack[]; stamps: Stamp[] }>(`/api/groups/${id}/kit`);
    setPacking(kit.packing);
    setStamps(kit.stamps);
    const dash = await api<{ role: string; group: { trip_start: string | null; trip_end: string | null } }>(`/api/groups/${id}`);
    setRole(dash.role);
    setTripStart(dash.group.trip_start?.slice(0, 10) ?? "");
    setTripEnd(dash.group.trip_end?.slice(0, 10) ?? "");
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  const days = tripStart ? Math.ceil((new Date(tripStart).getTime() - Date.now()) / 86400000) : null;

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <p className="kicker">the days ahead</p>
        <h1>Plan and pack</h1>
        <section className="dash-grid">
          <article className="paper-note">
            <p className="kicker">countdown</p>
            <h2>{days === null ? "Dates still open" : days > 0 ? `${days} days to go` : "The trip is here"}</h2>
          </article>
          {role === "creator" ? (
            <form className="paper-note row" onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}`, { method: "PATCH", body: JSON.stringify({ tripStart: tripStart || null, tripEnd: tripEnd || null }) });
              await load();
            }}>
              <label className="field">Trip start<input type="date" value={tripStart} onChange={(e) => setTripStart(e.target.value)} /></label>
              <label className="field">Trip end<input type="date" value={tripEnd} onChange={(e) => setTripEnd(e.target.value)} /></label>
              <button className="btn secondary">Save dates</button>
            </form>
          ) : null}
        </section>
        <form className="spread stack" onSubmit={async (event) => {
          event.preventDefault();
          await api(`/api/groups/${id}/itinerary`, { method: "POST", body: JSON.stringify({ action: editing ? "edit" : undefined, id: editing, title, day, startTime: start, location, notes }) });
          setTitle("");
          setNotes("");
          setEditing(null);
          await load();
        }}>
          <h2>{editing ? "Edit activity" : "Add to the itinerary"}</h2>
          <label className="field">Activity<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="row">
            <label className="field">Day<input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
            <label className="field">Time<input value={start} onChange={(e) => setStart(e.target.value)} placeholder="16:30" /></label>
            <label className="field">Place<input value={location} onChange={(e) => setLocation(e.target.value)} /></label>
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes" />
          <button className="btn">{editing ? "Save activity" : "Add to itinerary"}</button>
        </form>
        {items.map((item) => (
          <article className="paper-note row" key={item.id} style={{ justifyContent: "space-between" }}>
            <div>
              <h3>{item.title}</h3>
              <p className="muted">{item.day?.slice(0, 10) || "Unscheduled"} {item.start_time} {item.location}</p>
              {item.notes ? <p className="hand">{item.notes}</p> : null}
            </div>
            <div className="row">
              <button className="btn ghost" onClick={() => {
                setEditing(item.id);
                setTitle(item.title);
                setDay(item.day?.slice(0, 10) ?? "");
                setStart(item.start_time);
                setLocation(item.location);
                setNotes(item.notes);
              }}>Edit</button>
              <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/itinerary`, { method: "POST", body: JSON.stringify({ action: "delete", id: item.id }) }); await load(); }}>Remove</button>
            </div>
          </article>
        ))}
        <section className="spread">
          <h2>Packing list</h2>
          <form className="row" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "pack", label: packLabel }) });
            setPackLabel("");
            await load();
          }}>
            <input className="plain" value={packLabel} onChange={(e) => setPackLabel(e.target.value)} placeholder="Passport, linen shirt…" />
            <button className="btn secondary">Add item</button>
          </form>
          {packing.map((item) => (
            <label className={`checkline ${item.packed ? "done" : ""}`} key={item.id}>
              <input type="checkbox" checked={item.packed} onChange={async () => {
                setPacking((list) => list.map((row) => row.id === item.id ? { ...row, packed: !row.packed } : row));
                await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "togglePack", id: item.id }) });
                await load();
              }} />
              <span>{item.label}</span>
              <button type="button" className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "deletePack", id: item.id }) }); await load(); }}>Remove</button>
            </label>
          ))}
        </section>
        <section className="spread">
          <h2>Passport stamps</h2>
          <p className="muted">Click a stamp when the group reaches it.</p>
          <form className="row" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "stamp", label: stampLabel }) });
            setStampLabel("");
            await load();
          }}>
            <input className="plain" value={stampLabel} onChange={(e) => setStampLabel(e.target.value)} placeholder="Arrived in Amalfi" />
            <button className="btn secondary">Add stamp</button>
          </form>
          <div className="row">
            {stamps.map((stamp) => (
              <button key={stamp.id} className={`stamp-btn ${stamp.stamped ? "on" : ""}`} onClick={async () => {
                setStamps((list) => list.map((row) => row.id === stamp.id ? { ...row, stamped: !row.stamped } : row));
                await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "toggleStamp", id: stamp.id }) });
                await load();
              }}>{stamp.label}</button>
            ))}
          </div>
        </section>
      </main>
    </Shell>
  );
}
