"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { DESTINATIONS, destinationById } from "@/data/destinations";
import { api } from "@/lib/client";

export default function DestinationPage() {
  const params = useParams<{ id: string }>();
  const destination = destinationById(params.id);
  const [saved, setSaved] = useState<string[]>([]);
  const [groups, setGroups] = useState<{ id: string; name: string; destination_id?: string | null }[]>([]);
  const [groupsReady, setGroupsReady] = useState(false);
  const [added, setAdded] = useState("");

  useEffect(() => {
    api<{ saved: string[] }>("/api/saved").then((data) => setSaved(data.saved)).catch(() => undefined);
    api<{ groups: { id: string; name: string; destination_id?: string | null }[] }>("/api/groups")
      .then((data) => setGroups(data.groups))
      .catch(() => undefined)
      .finally(() => setGroupsReady(true));
  }, []);

  if (!destination) {
    return <Shell><main className="page"><h1>That place is not in the collection.</h1></main></Shell>;
  }
  const nearby = DESTINATIONS.filter((item) => item.id !== destination.id).slice(0, 3);
  const kept = saved.includes(destination.id);
  const trip = groups.find((group) => group.destination_id) ?? groups[0];
  return (
    <Shell>
      <main className="page dest-page">
        <article className="dest-story">
          <figure className="dest-hero">
            <span className="washi" aria-hidden="true" />
            <img src={destination.photo} alt={destination.name} />
            <span className="dest-hero-print">
              <img src={destination.photo3} alt="" />
              <em>{destination.attractions[1]}</em>
            </span>
            <figcaption>{destination.blurb}</figcaption>
          </figure>
          <div className="dest-copy">
            <p className="kicker">{destination.country}</p>
            <h1>{destination.name}</h1>
            <div className="place-actions dest-actions">
              <button
                className={`keep-stamp ${kept ? "on" : ""}`}
                aria-label={kept ? `Release ${destination.name}` : `Keep ${destination.name}`}
                onClick={async () => {
                  if (kept) {
                    await api("/api/saved", { method: "DELETE", body: JSON.stringify({ destinationId: destination.id }) });
                    setSaved(saved.filter((id) => id !== destination.id));
                  } else {
                    await api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id }) });
                    setSaved([...saved, destination.id]);
                  }
                }}
              >
                {kept ? "kept" : "keep"}
              </button>
              {trip ? (
                <button
                  className="send-hand"
                  onClick={async () => {
                    await api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id, groupId: trip.id }) });
                    setAdded(`Added to ${trip.name}`);
                  }}
                >
                  add to trip
                </button>
              ) : groupsReady ? (
                <a className="send-hand" href="/groups/new">start a trip</a>
              ) : (
                <span className="annotation">finding your trip</span>
              )}
              {added ? <span className="annotation">{added}</span> : null}
            </div>
            <p className="lede">{destination.overview}</p>
            <p className="dest-facts-line">{destination.categories.join(" · ")} · {destination.budget}</p>
            <p className="annotation">{destination.facts[0]}</p>
          </div>
          <div className="dest-shots">
            <figure>
              <img src={destination.photo2} alt="" />
              <figcaption>{destination.attractions[0]}</figcaption>
            </figure>
            <figure>
              <img src={destination.photo3} alt="" />
              <figcaption>{destination.attractions[1]}</figcaption>
            </figure>
          </div>
          <aside className="graph-sheet dest-notes">
            <p className="kicker">travel notes</p>
            <p>{destination.travel}</p>
            <div className="dest-note-grid">
              <section>
                <h2>Attractions</h2>
                {destination.attractions.map((item) => <p key={item}>{item}</p>)}
              </section>
              <section>
                <h2>Food</h2>
                {destination.food.map((item) => <p key={item}>{item}</p>)}
              </section>
              <section>
                <h2>Culture</h2>
                {destination.culture.map((item) => <p key={item}>{item}</p>)}
              </section>
              <section>
                <h2>Activities</h2>
                {destination.activities.map((item) => <p key={item}>{item}</p>)}
              </section>
            </div>
            <h2>Fun facts</h2>
            {destination.facts.map((item) => <p key={item}>{item}</p>)}
          </aside>
          {nearby.length ? (
            <p className="nearby-line">
              Nearby in the collection: {nearby.map((item, index) => (
                <span key={item.id}>{index ? " · " : ""}<Link href={`/discover/${item.id}`}>{item.name}</Link></span>
              ))}
            </p>
          ) : null}
          <p><Link className="text-link" href="/discover">Back to places</Link></p>
        </article>
      </main>
    </Shell>
  );
}
