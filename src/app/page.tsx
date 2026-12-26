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
        <section className="open-book">
          <article className="book-page">
            <span className="tape-bit" style={{ top: 14, left: 28 }} />
            <p className="kicker">a shared travel journal</p>
            <h1 className="hand spread-title">Keep the trip in paper, tape, and tide.</h1>
            <p className="lede editorial">
              Votes, budgets, maps, and the pages after. Globe is a scrapbook your group actually wants to open.
            </p>
            <div className="row" style={{ marginTop: 18 }}>
              <Link className="keep-stamp" href="/groups/new">start</Link>
              <Link className="hand" href="/discover">browse the places</Link>
            </div>
            <p className="hand" style={{ marginTop: 16 }}>signed in with the app — no extra password</p>
            <p className="ticket" style={{ marginTop: 18 }}>open a page · tape a photograph</p>
          </article>
          <article className="book-page right">
            <div className="collage-stack home-collage">
              <figure className="polaroid main torn-print">
                <img src={DESTINATIONS[0].photo} alt="Amalfi Coast" />
                <figcaption>save the afternoon light</figcaption>
              </figure>
              <figure className="polaroid side">
                <img src={DESTINATIONS[2].photo} alt="Kyoto" />
                <figcaption>temple morning</figcaption>
              </figure>
              <figure className="polaroid low">
                <img src={DESTINATIONS[8].photo} alt="Santorini" />
                <figcaption>white walls, blue water</figcaption>
              </figure>
              <span className="stamp home-stamp">keep</span>
            </div>
          </article>
        </section>
        <section className="collage-board home-places" style={{ marginTop: 28 }}>
          <div className="place-spread">
            {groups.map((group) => (
              <Link className="scrap-cut place-page square" key={group.id} href={`/g/${group.id}`}>
                <span className="paper-under" />
                <span className="tape-bit" style={{ top: 4, left: 24 }} />
                <span className="stamp">open trip</span>
                <span className="print">
                  <img src={DESTINATIONS[0].photo} alt="" />
                  <span className="photo-label">{group.name}</span>
                </span>
                <p className="hand place-note">Continue the journal</p>
              </Link>
            ))}
            {DESTINATIONS.slice(0, 6).map((destination, index) => (
              <Link className={`scrap-cut place-page ${["tall", "wide", "poster", "square", "wide", "tall"][index % 6]}`} key={destination.id} href={`/discover/${destination.id}`}>
                <span className="paper-under" />
                <span className="tape-bit tape-alt" style={{ top: 10, right: 18 }} />
                <span className="stamp">{destination.country}</span>
                <span className="print print-stack">
                  <img className="shot-main" src={destination.photo} alt={destination.name} />
                  <img className="shot-crop" src={destination.photo2} alt="" style={{ objectPosition: index % 2 ? "78% 32%" : "20% 68%" }} />
                  <span className="photo-label">{destination.name}</span>
                </span>
                <p className="hand place-note">{destination.blurb}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </Shell>
  );
}
