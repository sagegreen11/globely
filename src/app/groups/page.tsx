"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

export default function GroupsPage() {
  const [groups, setGroups] = useState<{ id: string; name: string; description: string; member_count: number; invite_code: string; destination_id: string | null }[]>([]);
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ groups: typeof groups }>("/api/groups")
      .then((data) => setGroups(data.groups))
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, []);

  return (
    <Shell>
      <main className="page trips-page">
        <header className="places-head">
          <div>
            <p className="kicker">your people</p>
            <h1>Trips in progress</h1>
            <p className="lede">Open a trip to plan, vote, spend, and keep the photographs.</p>
          </div>
          <Link className="btn" href="/groups/new">Create a group</Link>
        </header>
        <section className="trip-list">
          {!ready ? <p className="annotation">opening the trips already underway</p> : null}
          {ready && groups.length === 0 ? <p className="annotation">No trips yet. Create a group, then keep the photographs.</p> : null}
          {groups.map((group) => {
            const place = DESTINATIONS.find((item) => item.id === group.destination_id);
            return (
              <Link className="trip-wide" key={group.id} href={`/g/${group.id}`}>
                {place ? <img src={place.photo} alt="" style={{ objectPosition: "center 62%" }} /> : <span className="trip-wide-empty" aria-hidden="true" />}
                <span>
                  <small>{place ? `${place.name}, ${place.country}` : "destination still open"}</small>
                  <strong>{group.name}</strong>
                  <em>{group.description || (place ? place.blurb : "Choose a coast, then keep the photographs.")}</em>
                  <span className="muted">{group.member_count} members · code {group.invite_code}</span>
                </span>
              </Link>
            );
          })}
        </section>
        <form className="join-strip" onSubmit={async (event) => {
          event.preventDefault();
          try {
            const joined = await api<{ id: string }>("/api/join", { method: "POST", body: JSON.stringify({ code }) });
            window.location.href = `/g/${joined.id}`;
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not join.");
          }
        }}>
          <input className="plain" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Invitation code" />
          <button className="btn secondary">Join</button>
          {error ? <span className="muted">{error}</span> : null}
        </form>
      </main>
    </Shell>
  );
}
