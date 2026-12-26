"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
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
  const [ready, setReady] = useState(false);
  const [place, setPlace] = useState<{ name: string; photo: string; photo2?: string } | null>(null);

  async function load() {
    const data = await api<{ entries: Entry[]; prompts: string[] }>(`/api/groups/${id}/journal`);
    setEntries(data.entries);
    setPrompts(data.prompts);
    const kit = await api<{ notes: Note[]; destinationId: string | null }>(`/api/groups/${id}/kit`);
    setNotes(kit.notes);
    const found = kit.destinationId ? DESTINATIONS.find((item) => item.id === kit.destinationId) : undefined;
    if (found) setPlace(found);
    setReady(true);
  }
  useEffect(() => {
    load().catch(() => undefined);
    api<{ destination: { name: string; photo: string; photo2?: string } | null }>(`/api/groups/${id}`)
      .then((dash) => { if (dash.destination) setPlace(dash.destination); })
      .catch(() => undefined);
  }, [id]);

  return (
    <Shell>
      <main className="page stack trip-leaf journal-coast">
        <GroupNav id={id} />
        <header className="journal-intro">
          <div>
            <p className="kicker">kept pages</p>
            <h1 className="spread-title">Journal</h1>
            <p className="annotation">write the day before it fades</p>
          </div>
          <div className="journal-intro-photos">
            <figure className="shot">
              <span className="washi" aria-hidden="true" />
              <img src={place?.photo ?? DESTINATIONS[0].photo} alt="" />
              <figcaption>{place?.name ?? DESTINATIONS[0].name}</figcaption>
            </figure>
            <figure className="shot journal-shot-side">
              <img src={place?.photo2 ?? DESTINATIONS[0].photo2} alt="" />
              <figcaption>later light</figcaption>
            </figure>
          </div>
        </header>
        <section className="journal-write">
          <form className="stack graph-sheet" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/journal`, { method: "POST", body: JSON.stringify({ body, location, caption, photoId }) });
            setBody("");
            setPhotoId(undefined);
            await load();
          }}>
            <p className="kicker">today’s prompts, if you want them</p>
            <div className="chips">{prompts.map((prompt) => <button type="button" key={prompt} className="stamp-filter" onClick={() => setBody(prompt)}>{prompt}</button>)}</div>
            <textarea className="journal-compose" value={body} onChange={(e) => setBody(e.target.value)} placeholder="A few lines from the day" />
            <input className="plain" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
            <input className="plain" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo caption" />
            <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setPhotoId((await uploadPhoto(file, id)).id); }} />
            <button className="keep-stamp">save</button>
          </form>
          <div className="journal-kept">
            <p className="kicker">pages already written</p>
            {ready && entries.length === 0 ? <p className="annotation">The first page is still blank.</p> : null}
            {entries.map((entry, index) => (
              <article className={`paper-note journal-entry ${index % 2 ? "tilt-right" : "tilt-left"}`} key={entry.id}>
                <span className="tape-bit" style={{ top: -8, left: 22 }} />
                <p className="kicker">{entry.display_name} · {String(entry.entry_date).slice(0, 10)} {entry.location}</p>
                <p>{entry.body}</p>
                {entry.photo_id ? <figure className="polaroid torn-print journal-print"><img src={photoUrl(entry.photo_id)!} alt="" /><figcaption>{entry.caption || "from the day"}</figcaption></figure> : null}
                {entry.caption && !entry.photo_id ? <p className="annotation">{entry.caption}</p> : null}
              </article>
            ))}
          </div>
        </section>
        <section className="graph-sheet stack lined-page">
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
