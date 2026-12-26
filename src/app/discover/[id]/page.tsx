"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import { DESTINATIONS, destinationById } from "@/data/destinations";

export default function DestinationPage() {
  const params = useParams<{ id: string }>();
  const destination = destinationById(params.id);
  if (!destination) {
    return <Shell><main className="page"><h1>That place is not in the book.</h1></main></Shell>;
  }
  const nearby = DESTINATIONS.filter((item) => item.id !== destination.id).slice(0, 2);
  return (
    <Shell>
      <main className="page">
        <article className="open-book">
          <section className="book-page">
            <span className="tape-bit" style={{ top: 12, left: 24 }} />
            <span className="tape-bit tape-alt" style={{ top: 28, right: 40 }} />
            <p className="kicker">{destination.country}</p>
            <h1 className="hand spread-title">{destination.name}</h1>
            <p className="lede editorial">{destination.overview}</p>
            <div className="spread-collage dest-collage">
              <figure className="print-scrap main torn-print">
                <img src={destination.photo} alt={destination.name} />
                <figcaption>{destination.blurb}</figcaption>
              </figure>
              <figure className="print-scrap side"><img src={destination.photo2} alt="" /><figcaption>{destination.attractions[0]}</figcaption></figure>
              <figure className="print-scrap low torn-print"><img src={destination.photo3} alt="" style={{ objectPosition: "80% 70%" }} /><figcaption>{destination.attractions[1]}</figcaption></figure>
              <figure className="print-scrap tucked"><img src={destination.photo3} alt="" style={{ objectPosition: "40% 20%" }} /><figcaption>{destination.food[0]}</figcaption></figure>
              <span className="stamp home-stamp">{destination.country}</span>
              <span className="round-sticker home-round">look</span>
              <p className="ticket home-ticket">{destination.budget}</p>
              <p className="hand sticky-scrap spread-sticky">tape this page in</p>
            </div>
            <p className="hand">{destination.categories.join(" · ")}</p>
            <p className="hand sticky-scrap">{destination.facts[0]}</p>
          </section>
          <section className="book-page right lined-page">
            <p className="kicker">travel notes</p>
            <p className="hand" style={{ fontSize: "1.55rem" }}>{destination.travel}</p>
            <div className="note-grid">
              <article className="paper-note sticky-a"><h2>Attractions</h2>{destination.attractions.map((item) => <p className="hand" key={item}>{item}</p>)}</article>
              <article className="paper-note sticky-b"><h2>Food</h2>{destination.food.map((item) => <p className="hand" key={item}>{item}</p>)}</article>
              <article className="paper-note"><h2>Culture</h2>{destination.culture.map((item) => <p className="hand" key={item}>{item}</p>)}</article>
              <article className="paper-note sticky-a"><h2>Activities</h2>{destination.activities.map((item) => <p className="hand" key={item}>{item}</p>)}</article>
            </div>
            <article className="note-card" style={{ marginTop: 16 }}>
              <h2>Fun facts</h2>
              {destination.facts.map((item) => <p className="hand" key={item}>{item}</p>)}
            </article>
            <p style={{ marginTop: 16 }}><Link className="hand" href="/discover">back to the spread</Link></p>
          </section>
        </article>
      </main>
    </Shell>
  );
}
