"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

const TILTS = ["-5.2deg", "3.8deg", "-2.6deg", "4.1deg", "-3.4deg", "2.2deg"];
const SENDS = ["tape in", "clip this", "save a page", "keep near", "pin it", "tuck in"];
const CUTS = ["18% 72%", "84% 24%", "36% 18%", "72% 82%"];
const FOCUS = ["50% 42%", "50% 46%", "48% 40%", "55% 38%", "42% 48%", "60% 42%"];
const TORN = [
  "polygon(2% 4%, 18% 0, 41% 5%, 63% 1%, 86% 6%, 100% 2%, 98% 28%, 100% 54%, 97% 78%, 100% 96%, 74% 100%, 49% 96%, 22% 100%, 0 94%, 3% 68%, 0 41%, 4% 18%)",
  "polygon(0 6%, 22% 1%, 48% 7%, 71% 0, 100% 5%, 96% 31%, 100% 58%, 94% 82%, 100% 98%, 68% 94%, 39% 100%, 12% 95%, 0 100%, 4% 72%, 1% 39%)",
  "polygon(3% 1%, 29% 6%, 55% 0, 81% 5%, 100% 0, 97% 26%, 100% 61%, 95% 88%, 100% 97%, 70% 100%, 42% 94%, 16% 100%, 0 92%, 5% 64%, 0 33%)",
];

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
      <main className="page">
        <section className="discover-desk torn-desk">
          <div className="desk-head">
            <span className="tape-bit" style={{ top: 8, left: 18 }} />
            <span className="tape-bit tape-alt" style={{ top: 14, right: 22 }} />
            <p className="kicker">pinned places</p>
            <h1 className="hand board-title">torn pages from the trip book</h1>
            <div className="row scrap-tools">
              <input className="plain lined-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="find a city or coast" />
              {filters.map((item) => <button key={item} className={`stamp-filter ${filter === item ? "on" : ""}`} onClick={() => setFilter(item)}>{item}</button>)}
            </div>
          </div>
          <div className="torn-heap">
            <div className="collage-bed" aria-hidden="true">
              {DESTINATIONS.slice(0, 8).map((destination, index) => (
                <img key={destination.id} className={`bed-shot bed-${index}`} src={index % 2 ? destination.photo2 : destination.photo3} alt="" />
              ))}
            </div>
            {shown.map((destination, index) => {
              const kept = saved.includes(destination.id);
              const detail = destination.photo2 || destination.photo;
              const extra = destination.photo3 || detail;
              const focus = FOCUS[index % FOCUS.length];
              const torn = TORN[index % TORN.length];
              return (
                <article
                  className={`torn-page cut-${index % 6}`}
                  key={destination.id}
                  style={{ ["--tilt" as string]: TILTS[index % TILTS.length] }}
                >
                  <span className="paper-under" />
                  <span className="paper-scrap" />
                  <span className="paper-scrap scrap-b" />
                  <span className="washi-strip" />
                  <span className="tape-bit" style={{ top: 6, left: 36 }} />
                  <span className="tape-bit tape-alt" style={{ top: 18, right: 28 }} />
                  <span className="stamp">{destination.country}</span>
                  <span className="page-ink">{destination.country.toLowerCase()}</span>
                  <Link className="torn-prints" href={`/discover/${destination.id}`}>
                    <img className="shot-main" src={destination.photo} alt={destination.name} style={{ objectPosition: focus, clipPath: torn }} />
                    <img className="shot-crop" src={detail} alt="" style={{ objectPosition: CUTS[index % CUTS.length], clipPath: TORN[(index + 1) % TORN.length] }} />
                    <img className="shot-extra" src={extra} alt="" style={{ objectPosition: CUTS[(index + 1) % CUTS.length], clipPath: TORN[(index + 2) % TORN.length] }} />
                    <img className="shot-slip" src={index % 2 ? extra : detail} alt="" style={{ objectPosition: CUTS[(index + 2) % CUTS.length] }} />
                    <span className="photo-label">{destination.name}</span>
                    <span className="ticket page-ticket">{destination.budget}</span>
                    <span className="hand photo-blurb">{destination.blurb}</span>
                  </Link>
                  <button className={`keep-stamp leaf-keep ${kept ? "on" : ""}`} aria-label={kept ? `Release ${destination.name}` : `Keep ${destination.name}`} onClick={async () => {
                    if (kept) {
                      await api("/api/saved", { method: "DELETE", body: JSON.stringify({ destinationId: destination.id }) });
                      setSaved(saved.filter((id) => id !== destination.id));
                    } else {
                      await api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id }) });
                      setSaved([...saved, destination.id]);
                    }
                  }}>{kept ? "kept" : "keep"}</button>
                  {groups[0] ? <button className="send-hand leaf-send" onClick={() => api("/api/saved", { method: "POST", body: JSON.stringify({ destinationId: destination.id, groupId: groups[0].id }) })}>{SENDS[index % SENDS.length]}</button> : null}
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </Shell>
  );
}
