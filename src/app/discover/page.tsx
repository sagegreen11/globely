"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

export default function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [saved, setSaved] = useState<string[]>([]);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const filters = ["all", "beach", "city", "adventure", "cultural", "nature", "coastal"];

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
      <main className="page stack">
        <p className="kicker">pinned places</p>
        <h1>A spread of coasts and cities</h1>
        <div className="row">
          <input className="plain" style={{ maxWidth: 320 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a city or coast" />
          {filters.map((item) => <button key={item} className={`chip ${filter === item ? "on" : ""}`} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
        <section className="masonry">
          {shown.map((destination, index) => (
            <article className={`travel-card ${index % 3 === 0 ? "tall" : index % 3 === 1 ? "wide" : "square"}`} key={destination.id}>
              <span className="tape-bit" style={{ top: -6, left: 18 }} />
              <span className="stamp">{saved.includes(destination.id) ? "saved" : destination.country}</span>
              <Link href={`/discover/${destination.id}`}>
                <img src={destination.photo} alt={destination.name} />
                <h3>{destination.name}</h3>
                <p className="muted">{destination.country} · {destination.budget}</p>
                <p className="hand">{destination.blurb}</p>
              </Link>
              <div className="row">
                <button className="btn secondary" onClick={async () => {
                  if (saved.includes(destination.id)) {
                    await api("/api/saved", { method: "DELETE", body: JSON.stringify({ destinationId: destination.id }) });
                    setSaved(saved.filter((id) => id !== destination.id));
                  } else {
                    await api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id }) });
                    setSaved([...saved, destination.id]);
                  }
                }}>{saved.includes(destination.id) ? "Saved" : "Save"}</button>
                {groups[0] ? <button className="btn ghost" onClick={() => api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id, groupId: groups[0].id }) })}>Share with {groups[0].name}</button> : null}
              </div>
            </article>
          ))}
        </section>
      </main>
    </Shell>
  );
}
