"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shell } from "@/components/Shell";
import { preferenceLists } from "@/lib/compat";
import { api } from "@/lib/client";

const lists = preferenceLists();

export default function OnboardingPage() {
  const router = useRouter();
  const [vacationTypes, setVacationTypes] = useState<string[]>([]);
  const [environments, setEnvironments] = useState<string[]>([]);
  const [activities, setActivities] = useState<string[]>([]);
  const [pace, setPace] = useState("balanced");
  const [accommodation, setAccommodation] = useState("a mix");
  const [budget, setBudget] = useState("mid-range");
  const [destinations, setDestinations] = useState("");
  const [travelScope, setTravelScope] = useState("either");
  const [error, setError] = useState("");

  function toggle(list: string[], value: string, set: (next: string[]) => void) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function save() {
    try {
      await api("/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          onboarded: true,
          preferences: { vacationTypes, environments, activities, pace, accommodation, budget, destinations, travelScope },
        }),
      });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  return (
    <Shell>
      <main className="page stack">
        <p className="kicker">travel preferences</p>
        <h1>What kind of trip feels like you?</h1>
        <p className="lede">These answers stay on your profile. You can change them later, and groups use them for suggestions, not rules.</p>
        {error ? <p className="notice error">{error}</p> : null}
        <section className="card padded stack">
          <h2>Vacation type</h2>
          <div className="chips">{lists.vacationTypes.map((item) => <button key={item} className={`chip ${vacationTypes.includes(item) ? "on" : ""}`} onClick={() => toggle(vacationTypes, item, setVacationTypes)}>{item}</button>)}</div>
          <h2>Environment</h2>
          <div className="chips">{lists.environments.map((item) => <button key={item} className={`chip ${environments.includes(item) ? "on" : ""}`} onClick={() => toggle(environments, item, setEnvironments)}>{item}</button>)}</div>
          <h2>Activities</h2>
          <div className="chips">{lists.activities.map((item) => <button key={item} className={`chip ${activities.includes(item) ? "on" : ""}`} onClick={() => toggle(activities, item, setActivities)}>{item}</button>)}</div>
          <label className="field">Pace<select value={pace} onChange={(e) => setPace(e.target.value)}>{lists.paces.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field">Accommodation<select value={accommodation} onChange={(e) => setAccommodation(e.target.value)}>{lists.accommodations.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field">Budget range<select value={budget} onChange={(e) => setBudget(e.target.value)}>{lists.budgets.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="field">Destinations of interest<input value={destinations} onChange={(e) => setDestinations(e.target.value)} placeholder="Lisbon, a mountain lake, anywhere coastal" /></label>
          <label className="field">International or domestic<select value={travelScope} onChange={(e) => setTravelScope(e.target.value)}>{lists.scopes.map((item) => <option key={item}>{item}</option>)}</select></label>
          <button className="btn" onClick={save}>Save preferences</button>
        </section>
      </main>
    </Shell>
  );
}
