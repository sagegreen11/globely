"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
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
  destination: { name: string; country: string; photo: string } | null;
  compatibility: { tone: string };
};

export default function GroupHome() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Dash | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Dash>(`/api/groups/${id}`).then(setData).catch((err: Error) => setError(err.message));
  }, [id]);

  if (!data) return <Shell><main className="page">{error || "Opening the trip…"}</main></Shell>;
  const goal = Number(data.group.savings_goal) || 0;
  const budget = Number(data.group.trip_budget) || 0;
  const days = data.group.trip_start ? Math.ceil((new Date(data.group.trip_start).getTime() - Date.now()) / 86400000) : null;
  const spentPct = budget > 0 ? Math.min(100, Math.round((data.spent / budget) * 100)) : 0;

  return (
    <Shell>
      <main className="page stack">
        <section className="cover" style={data.group.cover_id ? { backgroundImage: `linear-gradient(180deg, rgba(30,58,76,.2), rgba(30,58,76,.7)), url(${photoUrl(data.group.cover_id)})`, backgroundSize: "cover" } : undefined}>
          <p className="kicker" style={{ color: "#d5e6ef" }}>trip journal</p>
          <h1>{data.group.name}</h1>
          <p>{data.group.description}</p>
        </section>
        <GroupNav id={id} />
        <section className="dash-grid">
          <article className="spread">
            <p className="kicker">destination</p>
            {data.destination ? (
              <>
                <figure className="polaroid" style={{ maxWidth: 320 }}>
                  <img src={data.destination.photo} alt="" />
                  <figcaption>{data.destination.name}, {data.destination.country}</figcaption>
                </figure>
              </>
            ) : <p className="muted">No destination chosen yet.</p>}
            <p className="hand" style={{ marginTop: 16 }}>{data.compatibility.tone}</p>
          </article>
          <article className="paper-note stack">
            <p className="kicker">countdown</p>
            <h2>{days === null ? "Set the dates" : days > 0 ? `${days} days` : "Underway"}</h2>
            <p>{days === null ? "Add trip dates on the plan page." : "Until the first morning."}</p>
            <p>Packed {data.packing.packed}/{data.packing.total || 0} · stamps {data.stamps.stamped}/{data.stamps.total || 0}</p>
            <Link href={`/g/${id}/plan`}>Open the plan</Link>
          </article>
        </section>
        <section className="spread">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <div>
              <p className="kicker">budget snapshot</p>
              <h2>${Number(data.spent).toFixed(0)} spent{budget ? ` of $${budget.toFixed(0)}` : ""}</h2>
              <p>Savings ${Number(data.contributed).toFixed(0)} of ${goal.toFixed(0)}</p>
            </div>
            <svg className="donut" viewBox="0 0 42 42" aria-label={`${spentPct} percent of trip budget used`}>
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#d5e6ef" strokeWidth="6" />
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#3d7ea6" strokeWidth="6" strokeDasharray={`${spentPct} ${100 - spentPct}`} strokeDashoffset="25" />
              <text x="21" y="23" textAnchor="middle" fontSize="8" fill="#1e3a4c">{spentPct}%</text>
            </svg>
          </div>
          <div className="chart">
            {data.categories.map((row) => (
              <div key={row.category}>
                <div className="row" style={{ justifyContent: "space-between" }}><span>{row.category}</span><span>${row.total.toFixed(0)}</span></div>
                <div className="bar"><span style={{ width: `${budget ? Math.min(100, (row.total / budget) * 100) : 8}%` }} /></div>
              </div>
            ))}
          </div>
          <Link className="btn secondary" href={`/g/${id}/budget`}>Open the budget pages</Link>
        </section>
        <section className="grid cards">
          <article className="paper-note">
            <h2>Members</h2>
            <div className="row">
              {data.members.map((member) => (
                <span className="row" key={member.sub}>
                  {photoUrl(member.photo_id) ? <img className="avatar" src={photoUrl(member.photo_id)!} alt="" /> : <span className="avatar">{member.display_name.slice(0, 1)}</span>}
                  {member.display_name}{member.role === "creator" ? " · host" : ""}
                </span>
              ))}
            </div>
            <p className="muted">Invite code {data.group.invite_code}</p>
          </article>
          <article className="paper-note"><h2>Coming up</h2>{data.itinerary.length ? data.itinerary.map((item) => <p key={item.id}>{item.title}</p>) : <p className="muted">No activities yet.</p>}</article>
          <article className="paper-note"><h2>Recent messages</h2>{data.messages.map((message) => <p key={message.id}><strong>{message.display_name}:</strong> {message.body}</p>)}</article>
          <article className="paper-note">
            <h2>Scrapbook</h2>
            <Link className="btn" href={data.scrapbook ? `/g/${id}/scrapbook/${data.scrapbook.id}` : `/g/${id}/scrapbook`}>Open the pages</Link>
          </article>
        </section>
      </main>
    </Shell>
  );
}
