"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api, photoUrl } from "@/lib/client";

type Dash = {
  group: { name: string; description: string; invite_code: string; savings_goal: number; trip_budget?: number; trip_start: string | null; cover_id: string | null; picture_id: string | null };
  role: string;
  members: { sub: string; display_name: string; photo_id: string | null; role: string }[];
  polls: { id: string; title: string; status: string }[];
  messages: { id: string; body: string; display_name: string }[];
  itinerary: { id: string; title: string; day: string | null }[];
  contributed: number;
  spent: number;
  packing: { packed: number; total: number };
  stamps: { stamped: number; total: number };
  categories: { category: string; total: number }[];
  scrapbook: { id: string; title: string } | null;
  notifications: { id: string; body: string }[];
  destination: { name: string; country: string; photo: string; photo2?: string; photo3?: string } | null;
  compatibility: { tone: string };
};

export default function GroupHome() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Dash | null>(null);
  const [gallery, setGallery] = useState<{ photo_id: string; caption: string }[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Dash>(`/api/groups/${id}`).then(setData).catch((err: Error) => setError(err.message));
    api<{ gallery: { photo_id: string; caption: string }[] }>(`/api/groups/${id}/kit`)
      .then((kit) => setGallery(kit.gallery))
      .catch(() => undefined);
  }, [id]);

  if (!data) return <Shell><main className="page">{error || "Opening the trip…"}</main></Shell>;
  const goal = Number(data.group.savings_goal) || 0;
  const budget = Number(data.group.trip_budget) || 0;
  const days = data.group.trip_start ? Math.ceil((new Date(data.group.trip_start).getTime() - Date.now()) / 86400000) : null;
  const spentPct = budget > 0 ? Math.min(100, Math.round((data.spent / budget) * 100)) : 0;
  const left = budget ? Math.max(0, budget - data.spent) : 0;
  const notes = data.messages.filter((message, index, list) => list.findIndex((item) => item.body === message.body) === index).slice(0, 3);
  const shot = (index: number) => gallery[index];
  const maxCat = Math.max(1, ...data.categories.map((row) => row.total));
  const place = data.destination ? DESTINATIONS.find((item) => item.name === data.destination?.name) : undefined;
  const fallback = data.destination?.photo2 || place?.photo2 || data.destination?.photo;
  const extra = data.destination?.photo3 || place?.photo3 || fallback;
  const gallerySrc = (index: number, otherwise?: string | null) => {
    const item = shot(index);
    return item ? photoUrl(item.photo_id) : otherwise ?? null;
  };
  const prints = {
    main: data.destination?.photo ?? gallerySrc(0, extra),
    side: fallback ?? gallerySrc(1, extra),
    low: extra ?? gallerySrc(2, fallback),
    tucked: gallerySrc(0, data.destination?.photo ?? extra),
    foot: gallerySrc(1, fallback),
    footSide: gallerySrc(2, extra),
    peek: gallerySrc(1, fallback),
    peekAlt: gallerySrc(2, extra),
    peekThird: gallerySrc(0, data.destination?.photo ?? fallback),
    peekFourth: fallback ?? extra,
  };

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <section className="open-book journal-home">
          <span className="book-rings" aria-hidden="true" />
          <article className="book-page spread-left">
            <span className="tape-bit" style={{ top: 10, left: 28 }} />
            <span className="tape-bit tape-alt" style={{ top: 18, right: 42 }} />
            <p className="kicker">trip journal</p>
            <h1 className="hand spread-title">{data.group.name}</h1>
            <p className="editorial">{data.group.description}</p>
            <div className="spread-collage home-pack">
              <div className="home-print-row">
                {prints.main ? (
                  <figure className="print-scrap main torn-print">
                    <img src={prints.main} alt="" />
                    <figcaption>{data.destination ? `${data.destination.name}, ${data.destination.country}` : "the first photograph"}</figcaption>
                  </figure>
                ) : <p className="muted">No destination chosen yet.</p>}
                {prints.side ? (
                  <figure className="print-scrap side torn-print">
                    <img src={prints.side} alt="" style={{ objectPosition: "70% 40%" }} />
                    <figcaption>the long way down</figcaption>
                  </figure>
                ) : null}
              </div>
              <div className="home-scrap-row">
                <span className="stamp home-stamp">{data.destination?.country ?? "open"}</span>
                <p className="ticket home-ticket">day one · ferry at four</p>
                <p className="hand sticky-scrap home-sticky-left">keep the ferry ticket</p>
                <span className="stamp home-post-stamp">posted</span>
                <span className="round-sticker home-round">go</span>
              </div>
              <div className="home-print-row low-row">
                {prints.tucked ? (
                  <figure className="print-scrap tucked">
                    <img src={prints.tucked} alt="" />
                    <figcaption>{shot(0)?.caption || "late light on the cliff"}</figcaption>
                  </figure>
                ) : null}
                {prints.low ? (
                  <figure className="print-scrap low torn-print">
                    <img src={prints.low} alt="" style={{ objectPosition: "30% 70%" }} />
                    <figcaption>another afternoon</figcaption>
                  </figure>
                ) : null}
              </div>
              <p className="hand sticky-scrap spread-sticky">lemons, late boats, and a long lunch</p>
            </div>
            <p className="hand home-hand">{data.compatibility.tone}</p>
            <div className="home-left-foot">
              <div className="home-print-row">
                {prints.foot ? (
                  <figure className="print-scrap foot-print torn-print">
                    <img src={prints.foot} alt="" />
                    <figcaption>{shot(1)?.caption || "the afternoon after the ferry"}</figcaption>
                  </figure>
                ) : null}
                {prints.footSide ? (
                  <figure className="print-scrap foot-side torn-print">
                    <img src={prints.footSide} alt="" />
                    <figcaption>{shot(2)?.caption || "one more turn of the coast"}</figcaption>
                  </figure>
                ) : null}
              </div>
              {prints.peekFourth ? (
                <figure className="print-scrap foot-tuck torn-print">
                  <img src={prints.peekFourth} alt="" style={{ objectPosition: "62% 38%" }} />
                  <figcaption>keep this light</figcaption>
                </figure>
              ) : null}
              <div className="home-scrap-row">
                <p className="ticket">invite {data.group.invite_code}</p>
                <p className="hand sticky-scrap">ferry at four, cameras ready</p>
                <p className="hand sticky-scrap home-foot-note">write the afternoon before it fades</p>
                <span className="stamp home-kept">kept</span>
                <span className="round-sticker home-foot-round">stay</span>
              </div>
            </div>
            <div className="member-stamps">
              {data.members.map((member) => (
                <span className="member-stamp" key={member.sub}>
                  {photoUrl(member.photo_id) ? <img className="avatar" src={photoUrl(member.photo_id)!} alt="" /> : <span className="avatar">{member.display_name.slice(0, 1)}</span>}
                  <span className="hand">{member.display_name}{member.role === "creator" ? " · host" : ""}</span>
                </span>
              ))}
            </div>
            <div className="home-left-close">
              <div className="home-print-row">
                {prints.foot || prints.low ? (
                  <figure className="print-scrap close-main torn-print">
                    <img src={prints.foot || prints.low || ""} alt="" style={{ objectPosition: "48% 58%" }} />
                    <figcaption>the last light on the water</figcaption>
                  </figure>
                ) : null}
                {prints.tucked || prints.side ? (
                  <figure className="print-scrap close-side torn-print">
                    <img src={prints.tucked || prints.side || ""} alt="" style={{ objectPosition: "46% 42%" }} />
                    <figcaption>one more turn of the coast</figcaption>
                  </figure>
                ) : null}
              </div>
              <div className="home-scrap-row">
                <p className="ticket">posted from the coast</p>
                <p className="hand sticky-scrap">one more page before we go</p>
                <span className="stamp">arrive</span>
              </div>
            </div>
          </article>
          <article className="book-page right lined-page spread-right">
            <span className="tape-bit" style={{ top: 14, left: 36 }} />
            <span className="tape-bit tape-alt" style={{ top: 28, right: 28 }} />
            <p className="kicker">the days ahead</p>
            <div className="home-right-top">
              <div className="countdown-stamp">
                <div>
                  <strong>{days === null ? "—" : days > 0 ? days : "now"}</strong>
                  <div className="hand">{days === null ? "set the dates" : days > 0 ? "days to go" : "underway"}</div>
                </div>
              </div>
              <div className="pack-scraps">
                <p className="ticket pack-ticket">packed {data.packing.packed}/{data.packing.total || 0}</p>
                <p className="ticket pack-ticket alt">stamps {data.stamps.stamped}/{data.stamps.total || 0}</p>
                <p><Link className="hand" href={`/g/${id}/plan`}>open the plan</Link></p>
              </div>
            </div>
            <div className="home-journal-page">
              <div className="home-print-row">
                {prints.peek ? (
                  <figure className="print-scrap peek-photo torn-print">
                    <img src={prints.peek} alt="" />
                    <figcaption>{shot(1)?.caption || "from the trip"}</figcaption>
                  </figure>
                ) : null}
                {prints.peekAlt ? (
                  <figure className="print-scrap peek-photo alt torn-print">
                    <img src={prints.peekAlt} alt="" />
                    <figcaption>{shot(2)?.caption || "one more afternoon"}</figcaption>
                  </figure>
                ) : null}
              </div>
              <div className="home-scrap-row">
                <span className="stamp home-arrive-stamp">arrive</span>
                <article className="paper-note sticky-a home-coming">
                  <h2>Coming up</h2>
                  {data.itinerary.length ? data.itinerary.slice(0, 3).map((item) => <p className="hand" key={item.id}>{item.title}</p>) : <p className="muted">No activities yet.</p>}
                </article>
                <p className="hand sticky-scrap home-sticky-right">pack the linen, leave the rest</p>
              </div>
              <div className="home-print-row low-row">
                {prints.peekThird ? (
                  <figure className="print-scrap peek-photo third">
                    <img src={prints.peekThird} alt="" />
                    <figcaption>{shot(0)?.caption || "the next morning"}</figcaption>
                  </figure>
                ) : null}
                {prints.peekFourth ? (
                  <figure className="print-scrap peek-photo fourth torn-print">
                    <img src={prints.peekFourth} alt="" style={{ objectPosition: "40% 30%" }} />
                    <figcaption>{data.destination?.name || "the coast"}</figcaption>
                  </figure>
                ) : null}
              </div>
              <div className="home-scrap-row">
                <p className="ticket home-bottom-ticket">ferry ticket · keep with the photos</p>
                <span className="round-sticker home-round-page">stay</span>
              </div>
            </div>
            <div className="paper-note ledger-scrap receipt">
              <p className="kicker">trip budget</p>
              <div className="funds">
                <svg className="donut" viewBox="0 0 42 42" aria-label={`${spentPct} percent of trip budget used`}>
                  <circle cx="21" cy="21" r="15.9" fill="none" stroke="#c5d5de" strokeWidth="7" />
                  <circle cx="21" cy="21" r="15.9" fill="none" stroke="#1e3a4c" strokeWidth="7" strokeDasharray={`${spentPct} ${100 - spentPct}`} strokeDashoffset="25" />
                  <text x="21" y="23" textAnchor="middle" fontSize="8" fill="#1e3a4c">{spentPct}%</text>
                </svg>
                <div>
                  <h2>${left.toFixed(0)} left</h2>
                  <p>${Number(data.spent).toFixed(0)} spent{budget ? ` of $${budget.toFixed(0)}` : ""}</p>
                  <p className="hand">saved ${Number(data.contributed).toFixed(0)} of ${goal.toFixed(0)}</p>
                </div>
              </div>
              <div className="home-cats" aria-label="Spending by category">
                {data.categories.length ? data.categories.slice(0, 3).map((row) => (
                  <div className="mini-cat" key={row.category}>
                    <span>{row.category}</span>
                    <div className="bar split"><span style={{ width: `${row.total > 0 ? Math.max(10, (row.total / maxCat) * 100) : 0}%` }} /><i style={{ width: `${Math.max(0, 100 - (row.total / maxCat) * 100)}%` }} /></div>
                    <strong>${row.total.toFixed(0)}</strong>
                  </div>
                )) : <p className="hand">No category spending yet.</p>}
              </div>
              <Link className="hand" href={`/g/${id}/budget`}>budget pages</Link>
            </div>
            <article className="paper-note sticky-b home-notes">
              <h2>Recent notes</h2>
              {notes.length ? notes.map((message) => <p key={message.id}><span className="hand">{message.display_name}:</span> {message.body}</p>) : <p className="muted">No notes yet.</p>}
            </article>
            <div className="home-right-foot">
              {prints.low ? (
                <figure className="print-scrap torn-print">
                  <img src={prints.low} alt="" style={{ objectPosition: "60% 40%" }} />
                  <figcaption>keep this afternoon</figcaption>
                </figure>
              ) : null}
              <div className="home-scrap-row">
                <p className="ticket">day two · garden walk</p>
                <p className="hand sticky-scrap">write the day before it fades</p>
                <span className="stamp home-kept">kept</span>
              </div>
            </div>
            {data.scrapbook ? (
              <Link className="scrap-peek" href={`/g/${id}/scrapbook/${data.scrapbook.id}`}>
                <span className="tape-bit" style={{ top: -8, left: 24 }} />
                <span className="hand">open the scrapbook pages</span>
              </Link>
            ) : (
              <p className="hand scrap-link"><Link href={`/g/${id}/scrapbook`}>open the scrapbook pages</Link></p>
            )}
          </article>
        </section>
      </main>
    </Shell>
  );
}
