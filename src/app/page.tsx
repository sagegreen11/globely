"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";
import { DESTINATIONS } from "@/data/destinations";

export default function HomePage() {
  const [groups, setGroups] = useState<{ id: string; name: string; destination_id: string | null }[]>([]);
  const [tripsReady, setTripsReady] = useState(false);

  useEffect(() => {
    api<{ groups: { id: string; name: string; destination_id: string | null }[] }>("/api/me")
      .then((data) => setGroups(data.groups))
      .catch(() => undefined)
      .finally(() => setTripsReady(true));
  }, []);

  const featured = [DESTINATIONS[0], DESTINATIONS[1], DESTINATIONS[8], DESTINATIONS[2], DESTINATIONS[4]].filter(Boolean);

  return (
    <Shell>
      <main className="page coast-home">
        <section className="coast-cover">
          <div className="coast-cover-stage">
            <figure className="cover-print cover-main">
              <span className="washi" aria-hidden="true" />
              <Link href={`/discover/${DESTINATIONS[0].id}`}>
                <img src={DESTINATIONS[0].photo} alt="Amalfi Coast" />
              </Link>
              <figcaption>the long way down, Amalfi</figcaption>
            </figure>
            <figure className="cover-print cover-side">
              <span className="washi washi-sand" aria-hidden="true" />
              <Link href={`/discover/${DESTINATIONS[8].id}`}>
                <img src={DESTINATIONS[8].photo} alt="Santorini" />
              </Link>
              <figcaption>white walls, blue water</figcaption>
            </figure>
            <figure className="cover-print cover-low">
              <Link href={`/discover/${DESTINATIONS[1].id}`}>
                <img src={DESTINATIONS[1].photo2} alt="Lisbon" />
              </Link>
              <figcaption>river light</figcaption>
            </figure>
            <div className="cover-scrap lined-sheet">
              <p className="kicker">shared travel journal</p>
              <h1>
                <span className="cover-line">Keep the coast,</span>
                <span className="cover-line">the vote, and</span>
                <span className="cover-line">the photographs.</span>
              </h1>
              <p className="lede">
                Plan the days with the group, then keep the pages. Maps, budgets, chat, and a scrapbook that still takes tape.
              </p>
              <div className="row coast-actions">
                <Link className="btn" href="/groups/new">Start a trip</Link>
                <Link className="text-link" href="/discover">Browse places</Link>
              </div>
              <p className="annotation">write the ferry time in the margin</p>
            </div>
          </div>
        </section>

        <nav className="coast-index" aria-label="Journal shortcuts">
          <Link className="coast-index-slip" href="/discover">
            <small>places</small>
            <strong>Keep a coast</strong>
            <em>photographs first</em>
          </Link>
          <Link className="coast-index-slip" href="/groups">
            <small>trips</small>
            <strong>Open the plan</strong>
            <em>vote, spend, and map</em>
          </Link>
          <Link className="coast-index-slip" href="/notes">
            <small>notes</small>
            <strong>Read the slips</strong>
            <em>what the group left</em>
          </Link>
        </nav>

        {tripsReady && groups.length ? (
          <section className="coast-section">
            <div className="coast-section-head">
              <p className="kicker">open now</p>
              <h2>Trips in progress</h2>
              <Link className="text-link" href="/groups">All trips</Link>
            </div>
            <div className="trip-list home-trips">
              {groups.map((group) => {
                const place = DESTINATIONS.find((item) => item.id === group.destination_id);
                return (
                  <Link className="trip-wide" key={group.id} href={`/g/${group.id}`}>
                    {place ? (
                      <img src={place.photo} alt="" style={{ objectPosition: "center 58%" }} />
                    ) : (
                      <span className="trip-wide-empty" aria-hidden="true" />
                    )}
                    <span>
                      <small>{place ? `${place.name}, ${place.country}` : "destination still open"}</small>
                      <strong>{group.name}</strong>
                      <em>{place ? place.blurb : "Choose a coast, then keep the photographs."}</em>
                      <span className="annotation">open the trip journal</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        ) : !tripsReady ? (
          <section className="coast-section">
            <p className="annotation">opening the trips already underway</p>
          </section>
        ) : (
          <section className="coast-section">
            <div className="cover-scrap lined-sheet">
              <p className="kicker">no trip yet</p>
              <h2>Start with one coast</h2>
              <p className="lede">Create a group, send the invite, and keep the photographs on the same page.</p>
              <Link className="btn" href="/groups/new">Start a trip</Link>
            </div>
          </section>
        )}

        <section className="coast-section">
          <div className="coast-section-head">
            <p className="kicker">places to keep</p>
            <h2>Coasts, cities, and the long way there</h2>
            <Link className="text-link" href="/discover">All places</Link>
          </div>
          <div className="editorial-places home-places">
            {featured.map((destination, index) => (
              <Link className={`editorial-card ${index === 0 ? "lead" : ""}`} key={destination.id} href={`/discover/${destination.id}`}>
                <img src={destination.photo} alt={destination.name} />
                <span className="editorial-card-copy">
                  <small>{destination.country}</small>
                  <strong>{destination.name}</strong>
                  <em>{destination.blurb}</em>
                </span>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </Shell>
  );
}
