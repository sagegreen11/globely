"use client";

import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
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
      <main className="page stack">
        <p className="kicker">notifications</p>
        <h1>What the group left for you</h1>
        {notes.length === 0 ? <p className="notice">Nothing new. When someone votes, writes, or joins, it lands here.</p> : null}
        {notes.map((note) => (
          <article className="card padded" key={note.id}>
            <p className="kicker">{note.kind}</p>
            <p>{note.body}</p>
            {note.group_id ? <a href={`/g/${note.group_id}`}>Open group</a> : null}
          </article>
        ))}
      </main>
    </Shell>
  );
}
