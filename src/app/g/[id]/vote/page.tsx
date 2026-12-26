"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

type Poll = {
  id: string;
  title: string;
  status: string;
  anonymous: boolean;
  allow_change: boolean;
  deadline: string | null;
  total: number;
  myVote: string | null;
  winner: { name: string; photo: string; votes: number; destination: { facts: string[]; id: string } | null } | null;
  options: { id: string; name: string; photo: string; description: string; votes: number }[];
};

export default function VotePage() {
  const { id } = useParams<{ id: string }>();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [title, setTitle] = useState("Where should our summer trip be?");
  const [picked, setPicked] = useState<string[]>(["amalfi", "lisbon", "kyoto"]);
  const [deadline, setDeadline] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [reveal, setReveal] = useState<Poll | null>(null);
  const [role, setRole] = useState("");

  async function load() {
    const data = await api<{ polls: Poll[] }>(`/api/groups/${id}/polls`);
    setPolls(data.polls);
    const dash = await api<{ role: string }>(`/api/groups/${id}`);
    setRole(dash.role);
    const closed = data.polls.find((poll) => poll.status === "closed" && poll.winner);
    if (closed && !sessionStorage.getItem(`reveal-${closed.id}`)) setReveal(closed);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  return (
    <Shell>
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <section className="trip-panel">
        <span className="tape-bit tape-secure" style={{ top: 14, left: 28 }} />
        <span className="stamp trip-stamp">vote</span>
        <p className="kicker">choose a coast</p>
        <h1>Destination voting</h1>
        <form className="stack" onSubmit={async (event) => {
          event.preventDefault();
          await api(`/api/groups/${id}/polls`, { method: "POST", body: JSON.stringify({ title, destinationIds: picked, deadline: deadline || null, anonymous }) });
          await load();
        }}>
          <label className="field">Poll title<input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="vote-picks" role="group" aria-label="Places to vote on">
            {DESTINATIONS.map((destination) => (
              <button
                type="button"
                key={destination.id}
                className={`vote-pick ${picked.includes(destination.id) ? "on" : ""}`}
                onClick={() => setPicked(picked.includes(destination.id) ? picked.filter((item) => item !== destination.id) : [...picked, destination.id])}
              >
                <img src={destination.photo} alt="" />
                <span>
                  <small>{destination.country}</small>
                  <strong>{destination.name}</strong>
                </span>
              </button>
            ))}
          </div>
          <label className="field">Deadline<input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></label>
          <label><input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} /> Anonymous votes</label>
          <button className="btn">Create poll</button>
        </form>
        </section>
        {polls.map((poll) => (
          <article className="card padded stack" key={poll.id}>
            <h2>{poll.title}</h2>
            <p className="muted">{poll.status} · {poll.total} votes{poll.deadline ? ` · closes ${new Date(poll.deadline).toLocaleString()}` : ""}</p>
            <div className="grid cards">
              {poll.options.map((option) => (
                <button key={option.id} className="card" onClick={async () => {
                  if (poll.status !== "open") return;
                  await api(`/api/groups/${id}/polls`, { method: "POST", body: JSON.stringify({ action: "vote", pollId: poll.id, optionId: option.id }) });
                  await load();
                }}>
                  <img className="photo" src={option.photo} alt="" />
                  <div className="padded">
                    <h3>{option.name}</h3>
                    <p>{option.description}</p>
                    <p className="muted">{option.votes} votes{poll.myVote === option.id ? " · your vote" : ""}</p>
                  </div>
                </button>
              ))}
            </div>
            {role === "creator" && poll.status === "open" ? <button className="btn secondary" onClick={async () => { await api(`/api/groups/${id}/polls`, { method: "POST", body: JSON.stringify({ action: "close", pollId: poll.id }) }); await load(); }}>Close poll</button> : null}
            {poll.status === "closed" && poll.winner ? <button className="btn" onClick={() => setReveal(poll)}>See the postcard</button> : null}
          </article>
        ))}
      </main>
      {reveal?.winner ? (
        <div className="reveal">
          <div className="confetti">{Array.from({ length: 18 }).map((_, index) => <span key={index} style={{ left: `${(index * 17) % 100}%`, background: index % 2 ? "#a9d5e8" : "#e8d6b5", animationDelay: `${index * 0.08}s` }} />)}</div>
          <article className="postcard">
            <img src={reveal.winner.photo} alt="" />
            <div className="padded stack">
              <p className="kicker">the group chose</p>
              <h1>{reveal.winner.name}</h1>
              <p>{reveal.total ? Math.round((reveal.winner.votes / reveal.total) * 100) : 0}% of the votes</p>
              {(reveal.winner.destination?.facts ?? []).slice(0, 3).map((fact) => <p className="fact" key={fact}>{fact}</p>)}
              <p>Pack the postcards. The planning starts here.</p>
              <button className="btn" onClick={async () => {
                const destinationId = reveal.winner?.destination?.id;
                if (destinationId) await api(`/api/groups/${id}`, { method: "PATCH", body: JSON.stringify({ destinationId }) }).catch(() => undefined);
                sessionStorage.setItem(`reveal-${reveal.id}`, "1");
                setReveal(null);
                window.location.href = `/g/${id}/plan`;
              }}>Start Planning Our Trip</button>
            </div>
          </article>
        </div>
      ) : null}
    </Shell>
  );
}
