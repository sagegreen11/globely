"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";
import { DESTINATIONS } from "@/data/destinations";

export default function HomePage() {
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    api<{ groups: { id: string; name: string }[] }>("/api/me")
      .then((data) => setGroups(data.groups))
      .catch(() => undefined);
  }, []);

  return (
    <Shell>
      <main className="page">
        <section className="spread">
          <div className="hero">
            <div>
              <p className="kicker">a shared travel journal</p>
              <h1>Keep the trip in paper, tape, and tide.</h1>
              <p className="lede editorial">
                Votes, budgets, maps, and the pages after. Globe is a scrapbook your group actually wants to open.
              </p>
              <div className="row" style={{ marginTop: 18 }}>
                <Link className="btn" href="/groups/new">Start a trip</Link>
                <Link className="btn secondary" href="/discover">Browse places</Link>
              </div>
              <p className="hand" style={{ marginTop: 16 }}>signed in with the app — no extra password</p>
            </div>
            <div className="collage">
              <figure className="polaroid">
                <img src={DESTINATIONS[0].photo} alt="Amalfi Coast" />
                <figcaption>save the afternoon light</figcaption>
              </figure>
              <figure className="polaroid">
                <img src={DESTINATIONS[2].photo} alt="Kyoto" />
                <figcaption>temple morning</figcaption>
              </figure>
              <figure className="polaroid">
                <img src={DESTINATIONS[8].photo} alt="Santorini" />
                <figcaption>white walls, blue water</figcaption>
              </figure>
            </div>
          </div>
        </section>
        <section className="masonry" style={{ marginTop: 28 }}>
          {groups.map((group, index) => (
            <Link className={`travel-card ${index % 2 ? "wide" : "square"}`} key={group.id} href={`/g/${group.id}`}>
              <span className="tape-bit" style={{ top: -8, left: 24 }} />
              <p className="kicker">open trip</p>
              <h2>{group.name}</h2>
              <p className="muted">Continue the journal</p>
            </Link>
          ))}
          {DESTINATIONS.slice(0, 6).map((destination, index) => (
            <Link className={`travel-card ${index % 3 === 0 ? "tall" : index % 3 === 1 ? "wide" : "square"}`} key={destination.id} href={`/discover/${destination.id}`}>
              <span className="stamp">{destination.country}</span>
              <img src={destination.photo} alt={destination.name} />
              <h3>{destination.name}</h3>
              <p className="hand">{destination.blurb}</p>
            </Link>
          ))}
        </section>
      </main>
    </Shell>
  );
}
