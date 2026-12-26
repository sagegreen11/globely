"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

type Note = { id: string; body: string; kind: string; group_id: string | null; created_at: string; read: boolean };

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => {
    api<{ notifications: Note[] }>("/api/notifications").then((data) => setNotes(data.notifications));
    api("/api/notifications", { method: "POST", body: "{}" }).catch(() => undefined);
  }, []);
  return (
    <Shell>
      <main className="page notes-page">
        <header className="places-head">
          <div>
            <p className="kicker">loose notes</p>
            <h1>What the group left for you</h1>
            <p className="lede">Votes, joins, and messages land here as paper slips.</p>
          </div>
        </header>
        {notes.length === 0 ? <p className="notice lined-sheet">Nothing new. When someone votes, writes, or joins, it lands here.</p> : null}
        <div className="notes-stack">
          {notes.map((note) => (
            <article className="lined-sheet note-slip" key={note.id}>
              <p className="kicker">{note.kind}</p>
              <p>{note.body}</p>
              {note.group_id ? <a href={`/g/${note.group_id}`}>Open trip</a> : null}
            </article>
          ))}
        </div>
        <div className="notes-photos">
          {[DESTINATIONS[0], DESTINATIONS[8], DESTINATIONS[1]].map((destination) => (
            <figure key={destination.id}>
              <img src={destination.photo} alt={destination.name} />
              <figcaption>{destination.name}</figcaption>
            </figure>
          ))}
        </div>
      </main>
    </Shell>
  );
}
