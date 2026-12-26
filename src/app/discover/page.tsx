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
  const [groups, setGroups] = useState<{ id: string; name: string; destination_id?: string | null }[]>([]);
  const trip = groups.find((group) => group.destination_id) ?? groups[0];

  useEffect(() => {
    api<{ saved: string[] }>("/api/saved").then((data) => setSaved(data.saved)).catch(() => undefined);
    api<{ groups: { id: string; name: string; destination_id?: string | null }[] }>("/api/groups").then((data) => setGroups(data.groups)).catch(() => undefined);
  }, []);

  const shown = useMemo(() => DESTINATIONS.filter((destination) => {
    const text = `${destination.name} ${destination.country} ${destination.blurb}`.toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const matchesFilter = filter === "all" || destination.categories.includes(filter);
    return matchesQuery && matchesFilter;
  }), [query, filter]);

  return (
    <Shell>
      <main className="page places-page">
        <header className="places-head">
          <div>
            <p className="kicker">collected places</p>
            <h1>Places worth keeping</h1>
            <p className="lede">Photographs first. Keep a coast, or send it to the trip you already started.</p>
          </div>
          <input className="plain places-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a city or coast" />
        </header>
        <div className="filter-row" role="group" aria-label="Place filters">
          {FILTERS.map((item) => (
            <button key={item} className={`stamp-filter ${filter === item ? "on" : ""}`} onClick={() => setFilter(item)}>{item}</button>
          ))}
        </div>
        <div className="places-mosaic">
          {shown.map((destination, index) => {
            const kept = saved.includes(destination.id);
            return (
              <article className={`place-wide ${index === 0 ? "lead" : ""}`} key={destination.id}>
                <div className="place-wide-photo">
                  <Link href={`/discover/${destination.id}`}>
                    <img src={destination.photo} alt={destination.name} />
                    <span className="place-wide-copy">
                      <small>{destination.country}</small>
                      <strong>{destination.name}</strong>
                      <em>{destination.blurb}</em>
                    </span>
                  </Link>
                  <div className="place-actions">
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
                        onClick={() => api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id, groupId: trip.id }) })}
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
      </main>
    </Shell>
  );
}
