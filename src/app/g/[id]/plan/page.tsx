"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

type Item = { id: string; title: string; day: string | null; start_time: string; location: string; notes: string };

export default function PlanPage() {
  const { id } = useParams<{ id: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [location, setLocation] = useState("");
  const [tripStart, setTripStart] = useState("");
  const [tripEnd, setTripEnd] = useState("");
  const [role, setRole] = useState("");

  async function load() {
    const data = await api<{ items: Item[] }>(`/api/groups/${id}/itinerary`);
    setItems(data.items);
    const dash = await api<{ role: string; group: { trip_start: string | null; trip_end: string | null } }>(`/api/groups/${id}`);
    setRole(dash.role);
    setTripStart(dash.group.trip_start?.slice(0, 10) ?? "");
    setTripEnd(dash.group.trip_end?.slice(0, 10) ?? "");
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <h1>Itinerary</h1>
        {role === "creator" ? (
          <form className="card padded row" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}`, { method: "PATCH", body: JSON.stringify({ tripStart: tripStart || null, tripEnd: tripEnd || null }) });
          }}>
            <label className="field">Trip start<input type="date" value={tripStart} onChange={(e) => setTripStart(e.target.value)} /></label>
            <label className="field">Trip end<input type="date" value={tripEnd} onChange={(e) => setTripEnd(e.target.value)} /></label>
            <button className="btn secondary">Save dates</button>
          </form>
        ) : null}
        <form className="card padded stack" onSubmit={async (event) => {
          event.preventDefault();
          await api(`/api/groups/${id}/itinerary`, { method: "POST", body: JSON.stringify({ title, day, startTime: start, location }) });
          setTitle("");
          await load();
        }}>
          <label className="field">Activity<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="row">
            <label className="field">Day<input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></label>
            <label className="field">Time<input value={start} onChange={(e) => setStart(e.target.value)} placeholder="16:30" /></label>
            <label className="field">Place<input value={location} onChange={(e) => setLocation(e.target.value)} /></label>
          </div>
          <button className="btn">Add to itinerary</button>
        </form>
        {items.map((item) => (
          <article className="card padded row" key={item.id}>
            <div>
              <h3>{item.title}</h3>
              <p className="muted">{item.day?.slice(0, 10) || "Unscheduled"} {item.start_time} {item.location}</p>
            </div>
            <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/itinerary`, { method: "POST", body: JSON.stringify({ action: "delete", id: item.id }) }); await load(); }}>Remove</button>
          </article>
        ))}
      </main>
    </Shell>
  );
}
