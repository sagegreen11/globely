"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";
import { DESTINATIONS } from "@/data/destinations";

export default function HomePage() {
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [name, setName] = useState("");

  useEffect(() => {
    api<{ profile: { display_name: string }; groups: { id: string; name: string }[] }>("/api/me")
      .then((data) => {
        setName(data.profile.display_name);
        setGroups(data.groups);
      })
      .catch(() => undefined);
  }, []);

  return (
    <Shell>
      <main className="page stack">
        <section className="hero">
          <div>
            <p className="kicker">a coastal trip journal</p>
            <h1>Plan the days you will still talk about.</h1>
            <p className="lede">
              Globe keeps the practical pieces — votes, budgets, the shared map — inside a scrapbook your group actually wants to open.
            </p>
            <div className="row">
              <Link className="btn" href="/groups/new">Start a group</Link>
              <Link className="btn secondary" href="/discover">Browse places</Link>
            </div>
            <p className="muted">Signed in as {name || "a traveler"}. Your account comes from the app sign-in, so there is no separate Globe password.</p>
          </div>
          <figure className="polaroid">
            <img src={DESTINATIONS[0].photo} alt="Amalfi Coast" />
            <figcaption>save the afternoon light</figcaption>
          </figure>
        </section>
        <section className="grid cards">
          {groups.map((group) => (
            <Link className="card padded" key={group.id} href={`/g/${group.id}`}>
              <p className="kicker">your group</p>
              <h2>{group.name}</h2>
              <p className="muted">Open the trip homepage</p>
            </Link>
          ))}
          {DESTINATIONS.slice(1, 4).map((destination) => (
            <Link className="card" key={destination.id} href={`/discover/${destination.id}`}>
              <img className="photo" src={destination.photo} alt={destination.name} />
              <div className="padded">
                <h3>{destination.name}</h3>
                <p className="muted">{destination.country}</p>
              </div>
            </Link>
          ))}
        </section>
      </main>
    </Shell>
  );
}
