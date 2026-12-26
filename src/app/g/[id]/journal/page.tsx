"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Entry = { id: string; body: string; entry_date: string; location: string; caption: string; photo_id: string | null; display_name: string };
type Note = { id: string; title: string; body: string; expanded: boolean };

export default function JournalPage() {
  const { id } = useParams<{ id: string }>();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [prompts, setPrompts] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [location, setLocation] = useState("");
  const [caption, setCaption] = useState("");
  const [photoId, setPhotoId] = useState<string>();
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  async function load() {
    const data = await api<{ entries: Entry[]; prompts: string[] }>(`/api/groups/${id}/journal`);
    setEntries(data.entries);
    setPrompts(data.prompts);
    const kit = await api<{ notes: Note[] }>(`/api/groups/${id}/kit`);
    setNotes(kit.notes);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <p className="kicker">lined pages</p>
        <h1>Journal</h1>
        <div className="paper-note">
          <p className="kicker">today’s prompts, if you want them</p>
          <div className="chips">{prompts.map((prompt) => <button key={prompt} className="chip" onClick={() => setBody(prompt)}>{prompt}</button>)}</div>
        </div>
        <form className="spread stack" onSubmit={async (event) => {
          event.preventDefault();
          await api(`/api/groups/${id}/journal`, { method: "POST", body: JSON.stringify({ body, location, caption, photoId }) });
          setBody("");
          setPhotoId(undefined);
          await load();
        }}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="A few lines from the day" />
          <input className="plain" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
          <input className="plain" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo caption" />
          <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setPhotoId((await uploadPhoto(file, id)).id); }} />
          <button className="btn">Save entry</button>
        </form>
        {entries.map((entry) => (
          <article className="spread" key={entry.id}>
            <p className="kicker">{entry.display_name} · {String(entry.entry_date).slice(0, 10)} {entry.location}</p>
            <p>{entry.body}</p>
            {entry.photo_id ? <img className="photo" src={photoUrl(entry.photo_id)!} alt="" /> : null}
            {entry.caption ? <p className="hand">{entry.caption}</p> : null}
          </article>
        ))}
        <section className="spread stack">
          <h2>Expandable notes</h2>
          <form className="stack" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "note", title: noteTitle, body: noteBody }) });
            setNoteTitle("");
            setNoteBody("");
            await load();
          }}>
            <input className="plain" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Note title" />
            <textarea value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Keep this for later" />
            <button className="btn secondary">Add note</button>
          </form>
          {notes.map((note) => (
            <article className="note-card" key={note.id}>
              <button className="btn ghost" onClick={async () => {
                setNotes((list) => list.map((row) => row.id === note.id ? { ...row, expanded: !row.expanded } : row));
                await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "editNote", id: note.id, title: note.title, body: note.body, expanded: !note.expanded }) });
                await load();
              }}>{note.expanded ? "Collapse" : "Expand"} · {note.title}</button>
              {note.expanded ? (
                <>
                  <textarea className="plain" defaultValue={note.body} onBlur={async (event) => {
                    await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "editNote", id: note.id, title: note.title, body: event.target.value, expanded: true }) });
                  }} />
                  <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "deleteNote", id: note.id }) }); await load(); }}>Delete</button>
                </>
              ) : <p className="muted">{note.body.slice(0, 80)}</p>}
            </article>
          ))}
        </section>
      </main>
    </Shell>
  );
}
