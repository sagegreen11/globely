"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

type Report = {
  tone: string;
  sharedInterests: { label: string; count: number }[];
  commonPreferences: { label: string; count: number }[];
  differences: string[];
  popularActivities: { label: string; count: number }[];
  suggestedDestinations: { id: string; name: string; photo: string; country: string }[];
  suggestedExperiences: string[];
};

export default function TogetherPage() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  useEffect(() => {
    api<{ compatibility: Report }>(`/api/groups/${id}`).then((data) => setReport(data.compatibility));
  }, [id]);
  return (
    <Shell>
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <section className="trip-panel">
        <span className="tape-bit tape-secure" style={{ top: 14, left: 28 }} />
        <p className="kicker">compatibility</p>
        <h1>How this group travels</h1>
        {!report ? <p>Reading preferences…</p> : (
          <>
            <p className="lede">{report.tone}</p>
            <section className="grid cards">
              <article className="card padded"><h2>Shared interests</h2>{report.sharedInterests.map((item) => <p key={item.label}>{item.label} · {item.count}</p>)}</article>
              <article className="card padded"><h2>Common preferences</h2>{report.commonPreferences.map((item) => <p key={item.label}>{item.label}</p>)}</article>
              <article className="card padded"><h2>Differences</h2>{report.differences.length ? report.differences.map((item) => <p key={item}>{item}</p>) : <p className="muted">No sharp splits yet.</p>}</article>
              <article className="card padded"><h2>Popular activities</h2>{report.popularActivities.map((item) => <p key={item.label}>{item.label}</p>)}</article>
            </section>
            <h2>Suggested destinations</h2>
            <p className="muted">Suggestions, not restrictions.</p>
            <section className="grid cards">
              {report.suggestedDestinations.map((destination) => (
                <Link className="travel-card square" key={destination.id} href={`/discover/${destination.id}`}>
                  <img src={destination.photo} alt="" />
                  <h3>{destination.name}</h3>
                  <p className="muted">{destination.country}</p>
                </Link>
              ))}
            </section>
            <article className="card padded"><h2>Suggested experiences</h2>{report.suggestedExperiences.map((item) => <p key={item}>{item}</p>)}</article>
          </>
        )}
        </section>
      </main>
    </Shell>
  );
}
