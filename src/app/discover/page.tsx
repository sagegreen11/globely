"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

const FILTERS = ["all", "beach", "city", "adventure", "cultural", "nature", "coastal"];

export default function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [saved, setSaved] = useState<string[]>([]);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    api<{ saved: string[] }>("/api/saved").then((data) => setSaved(data.saved)).catch(() => undefined);
    api<{ groups: { id: string; name: string }[] }>("/api/groups").then((data) => setGroups(data.groups)).catch(() => undefined);
  }, []);

  const shown = useMemo(() => DESTINATIONS.filter((destination) => {
    const text = `${destination.name} ${destination.country} ${destination.blurb}`.toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const matchesFilter = filter === "all" || destination.categories.includes(filter);
    return matchesQuery && matchesFilter;
  }), [query, filter]);

  return (
    <Shell>
      <main className="page discover-page">
        <section className="discover-journal">
          <div className="discover-head">
            <p className="kicker">collected places</p>
            <h1>Places to keep</h1>
            <p className="hand discover-lede">A journal of cities and coasts, three pages to a row.</p>
            <div className="row scrap-tools">
              <input className="plain lined-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="find a city or coast" />
              {FILTERS.map((item) => (
                <button key={item} className={`stamp-filter ${filter === item ? "on" : ""}`} onClick={() => setFilter(item)}>{item}</button>
              ))}
            </div>
          </div>
          <div className="place-grid">
            {shown.map((destination, index) => {
              const kept = saved.includes(destination.id);
              return (
                <article className="place-frame" key={destination.id}>
                  {index % 5 === 0 ? <span className="place-stamp" aria-hidden="true">{destination.country}</span> : null}
                  <Link className="place-photo" href={`/discover/${destination.id}`}>
                    <img src={destination.photo} alt={destination.name} />
                  </Link>
                  <div className="place-meta">
                    <Link href={`/discover/${destination.id}`}>
                      <h2>{destination.name}</h2>
                      <p className="place-country">{destination.country}</p>
                    </Link>
                    <div className="place-actions">
                      <button
                        className={`keep-stamp leaf-keep ${kept ? "on" : ""}`}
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
                      {groups[0] ? (
                        <button
                          className="send-hand"
                          onClick={() => api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id, groupId: groups[0].id }) })}
                        >
                          add to trip
                        </button>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </Shell>
  );
}
