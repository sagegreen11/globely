"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Shell } from "@/components/Shell";
import { destinationById } from "@/data/destinations";

export default function DestinationPage() {
  const params = useParams<{ id: string }>();
  const destination = destinationById(params.id);
  if (!destination) {
    return <Shell><main className="page"><h1>That place is not in the book.</h1></main></Shell>;
  }
  return (
    <Shell>
      <main className="page">
        <article className="spread">
          <p className="kicker">{destination.country}</p>
          <h1>{destination.name}</h1>
          <p className="lede editorial">{destination.overview}</p>
          <div className="hero" style={{ marginTop: 18 }}>
            <figure className="polaroid">
              <img src={destination.photo} alt={destination.name} />
              <figcaption>{destination.blurb}</figcaption>
            </figure>
            <div className="stack">
              <p>{destination.budget} · {destination.categories.join(" · ")}</p>
              <h2>Travel notes</h2>
              <p className="hand">{destination.travel}</p>
              <Link className="btn secondary" href="/discover">Back to the spread</Link>
            </div>
          </div>
          <section className="grid cards" style={{ marginTop: 22 }}>
            <article className="paper-note"><h2>Attractions</h2>{destination.attractions.map((item) => <p key={item}>{item}</p>)}</article>
            <article className="paper-note"><h2>Culture</h2>{destination.culture.map((item) => <p key={item}>{item}</p>)}</article>
            <article className="paper-note"><h2>Activities</h2>{destination.activities.map((item) => <p key={item}>{item}</p>)}</article>
            <article className="paper-note"><h2>Food</h2>{destination.food.map((item) => <p key={item}>{item}</p>)}</article>
          </section>
          <article className="note-card" style={{ marginTop: 18 }}>
            <h2>Fun facts</h2>
            {destination.facts.map((item) => <p className="hand" key={item}>{item}</p>)}
          </article>
        </article>
      </main>
    </Shell>
  );
}
