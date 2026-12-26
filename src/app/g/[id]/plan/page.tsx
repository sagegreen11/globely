"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl } from "@/lib/client";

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
  const [shots, setShots] = useState<{ photo_id: string; caption: string }[]>([]);
  const [place, setPlace] = useState<{ name: string; photo: string; photo2?: string } | null>(null);

  async function load() {
    const data = await api<{ items: Item[] }>(`/api/groups/${id}/itinerary`);
    setItems(data.items);
    const kit = await api<{ packing: Pack[]; stamps: Stamp[]; gallery: { photo_id: string; caption: string }[] }>(`/api/groups/${id}/kit`);
    setPacking(kit.packing);
    setStamps(kit.stamps);
    setShots(kit.gallery ?? []);
    const dash = await api<{ role: string; group: { trip_start: string | null; trip_end: string | null }; destination: { name: string; photo: string; photo2?: string } | null }>(`/api/groups/${id}`);
    setRole(dash.role);
    setTripStart(dash.group.trip_start?.slice(0, 10) ?? "");
    setTripEnd(dash.group.trip_end?.slice(0, 10) ?? "");
    setPlace(dash.destination);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  const days = tripStart ? Math.ceil((new Date(tripStart).getTime() - Date.now()) / 86400000) : null;

  return (
    <Shell>
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <section className="coastal-spread">
          <article className="coastal-sheet">
            <span className="tape-bit" style={{ top: 12, left: 24 }} />
            <span className="tape-bit tape-alt" style={{ top: 22, right: 36 }} />
            <span className="stamp home-stamp">days</span>
            <p className="kicker">the days ahead</p>
            <h1 className="spread-title">Plan and pack</h1>
            <p className="annotation">one page for the days, one for the bag</p>
            <p className="kicker">countdown</p>
            <div className="countdown-stamp">
              <div>
                <strong>{days === null ? "—" : days > 0 ? days : "now"}</strong>
                <div className="hand">{days === null ? "dates still open" : days > 0 ? "days to go" : "the trip is here"}</div>
              </div>
            </div>
            {role === "creator" ? (
              <form className="stack" onSubmit={async (event) => {
                event.preventDefault();
                await api(`/api/groups/${id}`, { method: "PATCH", body: JSON.stringify({ tripStart: tripStart || null, tripEnd: tripEnd || null }) });
                await load();
              }}>
                <label className="field">Trip start<input type="date" value={tripStart} onChange={(e) => setTripStart(e.target.value)} /></label>
                <label className="field">Trip end<input type="date" value={tripEnd} onChange={(e) => setTripEnd(e.target.value)} /></label>
                <button className="btn secondary">Save dates</button>
              </form>
            ) : null}
            <div className="plan-shots">
              {(shots.length ? shots.slice(0, 2).map((shot) => ({ src: photoUrl(shot.photo_id)!, caption: shot.caption || "from the trip" })) : place ? [{ src: place.photo, caption: place.name }, ...(place.photo2 ? [{ src: place.photo2, caption: "the long way there" }] : [])] : []).map((shot) => (
                <figure key={shot.src}>
                  <img src={shot.src} alt="" />
                  <figcaption>{shot.caption}</figcaption>
                </figure>
              ))}
            </div>
            <div className="stack" style={{ marginTop: 18 }}>
              {items.length === 0 ? <p className="plan-empty">No activities yet. Add the first day below.</p> : null}
              {items.map((item) => (
                <article className="paper-note sticky-a" key={item.id}>
                  <h3>{item.title}</h3>
                  <p className="muted">{item.day?.slice(0, 10) || "Unscheduled"} {item.start_time} {item.location}</p>
                  {item.notes ? <p className="hand">{item.notes}</p> : null}
                  <div className="row">
                    <button className="send-hand" onClick={() => {
                      setEditing(item.id);
                      setTitle(item.title);
                      setDay(item.day?.slice(0, 10) ?? "");
                      setStart(item.start_time);
                      setLocation(item.location);
                      setNotes(item.notes);
                    }}>rewrite</button>
                    <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/itinerary`, { method: "POST", body: JSON.stringify({ action: "delete", id: item.id }) }); await load(); }}>lift</button>
                  </div>
                </article>
              ))}
            </div>
          </article>
          <article className="coastal-sheet right">
            <span className="tape-bit" style={{ top: 16, left: 28 }} />
            <span className="round-sticker home-round">pack</span>
            <p className="kicker">what to bring</p>
            <h2>Packing and stamps</h2>
            <p className="annotation">fold the list into the bag</p>
            {shots[0] ? (
              <figure className="print-scrap taped-print">
                <span className="tape-bit tape-alt" style={{ top: -8, right: 22 }} />
                <img src={photoUrl(shots[0].photo_id)!} alt="" />
                <figcaption>{shots[0].caption || "from the bag"}</figcaption>
              </figure>
            ) : null}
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
                <span className="hand">{item.label}</span>
                <button type="button" className="send-hand" onClick={async () => { await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "deletePack", id: item.id }) }); await load(); }}>remove</button>
              </label>
            ))}
            <h2 style={{ marginTop: 22 }}>Passport stamps</h2>
            <p className="hand">Click a stamp when the group reaches it.</p>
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
          </article>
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
        {editing ? <p className="hand">Rewriting an activity. Save it below to keep the change.</p> : null}
      </main>
    </Shell>
  );
}
