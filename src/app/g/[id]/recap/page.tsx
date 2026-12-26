"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl } from "@/lib/client";

export default function RecapPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{
    group: { name: string };
    destination: { name: string; photo: string } | null;
    pages: { id: string; title: string }[];
    journals: { body: string; display_name: string; entry_date: string }[];
    itinerary: { title: string }[];
    photos: string[];
  } | null>(null);
  useEffect(() => { api<NonNullable<typeof data>>(`/api/groups/${id}/recap`).then(setData); }, [id]);
  return (
    <Shell>
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <section className="trip-panel">
        <span className="tape-bit tape-secure" style={{ top: 14, left: 28 }} />
        <span className="stamp trip-stamp">kept</span>
        <p className="kicker">after the trip</p>
        <h1>Trip recap</h1>
        {!data ? <p>Gathering the pages…</p> : (
          <>
            <p className="lede">{data.group.name}{data.destination ? ` · ${data.destination.name}` : ""}</p>
            {data.destination ? <img className="photo" style={{ height: 280 }} src={data.destination.photo} alt="" /> : null}
            <section className="card padded"><h2>Scrapbook pages</h2>{data.pages.map((page) => <p key={page.id}><a href={`/g/${id}/scrapbook/${page.id}`}>{page.title}</a></p>)}</section>
            <section className="card padded"><h2>Journal</h2>{data.journals.map((entry, index) => <p key={index}><strong>{entry.display_name}:</strong> {entry.body}</p>)}</section>
            <section className="card padded"><h2>Itinerary highlights</h2>{data.itinerary.map((item, index) => <p key={index}>{item.title}</p>)}</section>
            <section className="grid cards">{data.photos.map((photo) => <img key={photo} className="photo" src={photoUrl(photo)!} alt="" />)}</section>
            <button className="btn secondary" onClick={() => window.print()}>Print or save this recap</button>
          </>
        )}
        </section>
      </main>
    </Shell>
  );
}
