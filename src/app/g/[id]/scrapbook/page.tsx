"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

type Page = { id: string; title: string; trip_day: number | null; page_date: string | null; background: string };

export default function ScrapbookIndex() {
  const { id } = useParams<{ id: string }>();
  const [pages, setPages] = useState<Page[]>([]);
  async function load() {
    const data = await api<{ pages: Page[] }>(`/api/groups/${id}/scrapbook`);
    setPages(data.pages);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);
  return (
    <Shell>
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <div className="row trip-panel">
          <div>
            <p className="kicker">bound pages</p>
            <h1>Scrapbook</h1>
          </div>
          <button className="btn" onClick={async () => {
            const created = await api<{ id: string }>(`/api/groups/${id}/scrapbook`, { method: "POST", body: JSON.stringify({ title: "New page", tripDay: pages.length + 1, background: "lined" }) });
            window.location.href = `/g/${id}/scrapbook/${created.id}`;
          }}>New page</button>
        </div>
        <section className="masonry">
          {pages.map((page, index) => (
            <article className={`travel-card ${index % 2 ? "wide" : "square"}`} key={page.id}>
              <span className="tape-bit" style={{ top: -8, left: 28 }} />
              <p className="kicker">{page.trip_day ? `Day ${page.trip_day}` : "Undated"} · {page.background}</p>
              <h2>{page.title}</h2>
              <Link className="btn secondary" href={`/g/${id}/scrapbook/${page.id}`}>Open page</Link>
              <button className="btn ghost" onClick={async () => {
                if (!confirm("Delete this page? This cannot be undone.")) return;
                await api(`/api/groups/${id}/scrapbook/${page.id}`, { method: "DELETE" });
                await load();
              }}>Delete</button>
            </article>
          ))}
        </section>
      </main>
    </Shell>
  );
}
