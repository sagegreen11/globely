"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api, photoUrl } from "@/lib/client";

type Dash = {
  group: { name: string; description: string; invite_code: string; savings_goal: number; trip_budget?: number; trip_start: string | null; cover_id: string | null; picture_id: string | null };
  role: string;
  members: { sub: string; display_name: string; photo_id: string | null; role: string }[];
  polls: { id: string; title: string; status: string }[];
  messages: { id: string; body: string; display_name: string }[];
  itinerary: { id: string; title: string; day: string | null }[];
  contributed: number;
  spent: number;
  packing: { packed: number; total: number };
  stamps: { stamped: number; total: number };
  categories: { category: string; total: number }[];
  scrapbook: { id: string; title: string } | null;
  notifications: { id: string; body: string }[];
  destination: { name: string; country: string; photo: string; photo2?: string; photo3?: string } | null;
  compatibility: { tone: string };
};

export default function GroupHome() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Dash | null>(null);
  const [gallery, setGallery] = useState<{ photo_id: string; caption: string }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Dash>(`/api/groups/${id}`).then(setData).catch((err: Error) => setError(err.message));
    api<{ gallery: { photo_id: string; caption: string }[] }>(`/api/groups/${id}/kit`)
      .then((kit) => setGallery(kit.gallery))
      .catch(() => undefined);
  }, [id]);

  if (!data) return <Shell><main className="page">{error || "Opening the trip…"}</main></Shell>;
  const goal = Number(data.group.savings_goal) || 0;
  const budget = Number(data.group.trip_budget) || 0;
  const days = data.group.trip_start ? Math.ceil((new Date(data.group.trip_start).getTime() - Date.now()) / 86400000) : null;
  const spentPct = budget > 0 ? Math.min(100, Math.round((data.spent / budget) * 100)) : 0;
  const left = budget ? Math.max(0, budget - data.spent) : 0;
  const notes = data.messages.filter((message, index, list) => list.findIndex((item) => item.body === message.body) === index).slice(0, 3);
  const place = data.destination ? DESTINATIONS.find((item) => item.name === data.destination?.name) : undefined;
  const mainPhoto = data.destination?.photo ?? (gallery[0] ? photoUrl(gallery[0].photo_id) : null);
  const sidePhoto = data.destination?.photo2 || place?.photo2 || (gallery[1] ? photoUrl(gallery[1].photo_id) : mainPhoto);
  const maxCat = Math.max(1, ...data.categories.map((row) => row.total));

  return (
    <Shell>
      <main className="page trip-home">
        <GroupNav id={id} />
        <section className="trip-hero">
          <div className="trip-hero-photos">
            {mainPhoto ? (
              <figure className="shot shot-main">
                <span className="washi" aria-hidden="true" />
                <img src={mainPhoto} alt="" />
                <figcaption>{data.destination ? `${data.destination.name}, ${data.destination.country}` : gallery[0]?.caption || "the first photograph"}</figcaption>
              </figure>
            ) : <p className="muted">No destination chosen yet.</p>}
            {sidePhoto ? (
              <figure className="shot shot-side">
                <img src={sidePhoto} alt="" style={{ objectPosition: "70% 40%" }} />
                <figcaption>the long way down</figcaption>
              </figure>
            ) : null}
          </div>
          <div className="trip-hero-copy">
            <p className="kicker">trip journal</p>
            <h1>{data.group.name}</h1>
            <p className="lede">{data.group.description || data.compatibility.tone}</p>
            <p className="annotation">invite {data.group.invite_code}</p>
            <div className="member-row">
              {data.members.map((member) => (
                <span className="member-chip" key={member.sub}>
                  {photoUrl(member.photo_id) ? <img className="avatar" src={photoUrl(member.photo_id)!} alt="" /> : <span className="avatar">{member.display_name.slice(0, 1)}</span>}
                  {member.display_name}{member.role === "creator" ? " · host" : ""}
                </span>
              ))}
            </div>
          </div>
        </section>
        <section className="trip-dash">
          <article className="lined-sheet">
            <p className="kicker">the days ahead</p>
            <p className="countdown-line"><strong>{days === null ? "—" : days > 0 ? days : "now"}</strong> {days === null ? "set the dates" : days > 0 ? "days to go" : "underway"}</p>
            <p>Packed {data.packing.packed}/{data.packing.total || 0} · stamps {data.stamps.stamped}/{data.stamps.total || 0}</p>
            <p><Link className="text-link" href={`/g/${id}/plan`}>Open the plan</Link></p>
            <h2>Coming up</h2>
            {data.itinerary.length ? data.itinerary.slice(0, 3).map((item) => <p key={item.id}>{item.title}</p>) : <p className="muted">No activities yet.</p>}
          </article>
          <article className="graph-sheet">
            <p className="kicker">trip budget</p>
            <div className="funds">
              <svg className="donut" viewBox="0 0 42 42" aria-label={`${spentPct} percent of trip budget used`}>
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#c5d5de" strokeWidth="7" />
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#1e3a4c" strokeWidth="7" strokeDasharray={`${spentPct} ${100 - spentPct}`} strokeDashoffset="25" />
                <text x="21" y="23" textAnchor="middle" fontSize="8" fill="#1e3a4c">{spentPct}%</text>
              </svg>
              <div>
                <h2>${left.toFixed(0)} left</h2>
                <p>${Number(data.spent).toFixed(0)} spent{budget ? ` of $${budget.toFixed(0)}` : ""}</p>
                <p>Saved ${Number(data.contributed).toFixed(0)} of ${goal.toFixed(0)}</p>
              </div>
            </div>
            <div className="home-cats" aria-label="Spending by category">
              {data.categories.length ? data.categories.slice(0, 3).map((row) => (
                <div className="mini-cat" key={row.category}>
                  <span>{row.category}</span>
                  <div className="bar split"><span style={{ width: `${row.total > 0 ? Math.max(10, (row.total / maxCat) * 100) : 0}%` }} /><i style={{ width: `${Math.max(0, 100 - (row.total / maxCat) * 100)}%` }} /></div>
                  <strong>${row.total.toFixed(0)}</strong>
                </div>
              )) : <p className="muted">No category spending yet.</p>}
            </div>
            <Link className="text-link" href={`/g/${id}/budget`}>Budget pages</Link>
          </article>
          <article className="lined-sheet">
            <p className="kicker">recent notes</p>
            {notes.length ? notes.map((message) => <p key={message.id}><strong>{message.display_name}:</strong> {message.body}</p>) : <p className="muted">No notes yet.</p>}
            {data.scrapbook ? (
              <Link className="text-link" href={`/g/${id}/scrapbook/${data.scrapbook.id}`}>Open the scrapbook</Link>
            ) : (
              <Link className="text-link" href={`/g/${id}/scrapbook`}>Open the scrapbook</Link>
            )}
          </article>
        </section>
      </main>
    </Shell>
  );
}
