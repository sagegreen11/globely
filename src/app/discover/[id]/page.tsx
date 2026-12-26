"use client";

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
      <main className="page stack">
        <img className="photo" style={{ height: 360, borderRadius: 28 }} src={destination.photo} alt={destination.name} />
        <p className="kicker">{destination.country}</p>
        <h1>{destination.name}</h1>
        <p className="lede">{destination.overview}</p>
        <p className="muted">{destination.budget} · {destination.categories.join(" · ")}</p>
        <section className="grid cards">
          <article className="card padded"><h2>Attractions</h2>{destination.attractions.map((item) => <p key={item}>{item}</p>)}</article>
          <article className="card padded"><h2>Culture</h2>{destination.culture.map((item) => <p key={item}>{item}</p>)}</article>
          <article className="card padded"><h2>Activities</h2>{destination.activities.map((item) => <p key={item}>{item}</p>)}</article>
          <article className="card padded"><h2>Food</h2>{destination.food.map((item) => <p key={item}>{item}</p>)}</article>
        </section>
        <article className="card padded"><h2>Travel notes</h2><p>{destination.travel}</p></article>
        <article className="card padded"><h2>Fun facts</h2>{destination.facts.map((item) => <p key={item}>{item}</p>)}</article>
      </main>
    </Shell>
  );
}
