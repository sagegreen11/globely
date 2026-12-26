"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";

export default function GroupsPage() {
  const [groups, setGroups] = useState<{ id: string; name: string; description: string; member_count: number; invite_code: string }[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ groups: typeof groups }>("/api/groups").then((data) => setGroups(data.groups));
  }, []);

  return (
    <Shell>
      <main className="page stack">
        <div className="row">
          <div>
            <p className="kicker">your people</p>
            <h1>Trips in progress</h1>
          </div>
          <Link className="btn" href="/groups/new">Create a group</Link>
        </div>
        <form className="spread row" onSubmit={async (event) => {
          event.preventDefault();
          try {
            const joined = await api<{ id: string }>("/api/join", { method: "POST", body: JSON.stringify({ code }) });
            window.location.href = `/g/${joined.id}`;
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not join.");
          }
        }}>
          <input className="plain" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Invitation code" />
          <button className="btn secondary">Join</button>
          {error ? <span className="muted">{error}</span> : null}
        </form>
        <section className="grid cards">
          {groups.map((group) => (
            <Link className="travel-card" key={group.id} href={`/g/${group.id}`}>
              <h2>{group.name}</h2>
              <p>{group.description || "No description yet."}</p>
              <p className="muted">{group.member_count} members · code {group.invite_code}</p>
            </Link>
          ))}
        </section>
      </main>
    </Shell>
  );
}
