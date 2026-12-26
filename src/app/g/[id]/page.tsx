"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl } from "@/lib/client";

type Dash = {
  group: { name: string; description: string; invite_code: string; savings_goal: number; trip_start: string | null; cover_id: string | null; picture_id: string | null };
  role: string;
  members: { sub: string; display_name: string; photo_id: string | null; role: string }[];
  polls: { id: string; title: string; status: string }[];
  messages: { id: string; body: string; display_name: string }[];
  itinerary: { id: string; title: string; day: string | null }[];
  contributed: number;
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
  const days = data.group.trip_start ? Math.ceil((new Date(data.group.trip_start).getTime() - Date.now()) / 86400000) : null;

  return (
    <Shell>
      <main className="page stack">
        <section className="cover" style={data.group.cover_id ? { backgroundImage: `linear-gradient(180deg, rgba(36,90,120,.2), rgba(36,90,120,.62)), url(${photoUrl(data.group.cover_id)})`, backgroundSize: "cover" } : undefined}>
          <p className="kicker" style={{ color: "#fffdf7" }}>trip homepage</p>
          <h1>{data.group.name}</h1>
          <p>{data.group.description}</p>
        </section>
        <GroupNav id={id} />
        <section className="grid cards">
          <article className="card padded">
            <h2>Destination</h2>
            {data.destination ? <><img className="photo" src={data.destination.photo} alt="" /><p>{data.destination.name}, {data.destination.country}</p></> : <p className="muted">No destination chosen yet.</p>}
          </article>
          <article className="card padded">
            <h2>Countdown</h2>
            <p>{days === null ? "Set trip dates in the plan." : days > 0 ? `${days} days to go` : "The trip is underway or just finished."}</p>
          </article>
          <article className="card padded">
            <h2>Voting</h2>
            <p>{data.polls[0] ? `${data.polls[0].title} · ${data.polls[0].status}` : "No poll yet."}</p>
            <Link href={`/g/${id}/vote`}>Open polls</Link>
          </article>
          <article className="card padded">
            <h2>Savings</h2>
            <p>${Number(data.contributed).toFixed(0)} of ${goal.toFixed(0)}</p>
            <Link href={`/g/${id}/budget`}>See the sand bucket</Link>
          </article>
        </section>
        <section className="card padded">
          <h2>Members</h2>
          <div className="row">
            {data.members.map((member) => (
              <span className="row" key={member.sub}>
                {photoUrl(member.photo_id) ? <img className="avatar" src={photoUrl(member.photo_id)!} alt="" /> : <span className="avatar">{member.display_name.slice(0, 1)}</span>}
                {member.display_name}{member.role === "creator" ? " · host" : ""}
              </span>
            ))}
          </div>
          <p className="muted">Invite code {data.group.invite_code} · link /join/{data.group.invite_code}</p>
          {data.role === "creator" ? <p className="muted">You are the host and can set dates, the savings goal, and close polls.</p> : null}
        </section>
        <section className="grid cards">
          <article className="card padded"><h2>Coming up</h2>{data.itinerary.length ? data.itinerary.map((item) => <p key={item.id}>{item.title}</p>) : <p className="muted">No activities yet.</p>}</article>
          <article className="card padded"><h2>Recent messages</h2>{data.messages.map((message) => <p key={message.id}><strong>{message.display_name}:</strong> {message.body}</p>)}</article>
          <article className="card padded"><h2>Notes</h2>{data.notifications.map((note) => <p key={note.id}>{note.body}</p>)}</article>
          <article className="card padded">
            <h2>Scrapbook</h2>
            <p>{data.compatibility.tone}</p>
            <Link className="btn" href={data.scrapbook ? `/g/${id}/scrapbook/${data.scrapbook.id}` : `/g/${id}/scrapbook`}>Open the pages</Link>
          </article>
        </section>
      </main>
    </Shell>
  );
}
