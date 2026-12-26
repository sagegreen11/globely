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
        <section className="journal-spread open-book">
          <form className="stack lined book-page" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/journal`, { method: "POST", body: JSON.stringify({ body, location, caption, photoId }) });
            setBody("");
            setPhotoId(undefined);
            await load();
          }}>
            <span className="tape-bit" style={{ top: 12, left: 24 }} />
            <span className="stamp home-stamp">today</span>
            <p className="kicker">lined pages</p>
            <h1 className="spread-title">Journal</h1>
            <p className="hand sticky-scrap">write the day before it fades</p>
            <p className="kicker">today’s prompts, if you want them</p>
            <div className="chips">{prompts.map((prompt) => <button type="button" key={prompt} className="stamp-filter" onClick={() => setBody(prompt)}>{prompt}</button>)}</div>
            <textarea className="hand journal-compose" value={body} onChange={(e) => setBody(e.target.value)} placeholder="A few lines from the day" />
            <input className="plain" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
            <input className="plain" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo caption" />
            <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setPhotoId((await uploadPhoto(file, id)).id); }} />
            <button className="keep-stamp">save</button>
          </form>
          <div className="stack lined book-page right">
            <span className="tape-bit tape-alt" style={{ top: 16, right: 28 }} />
            <span className="round-sticker home-round">kept</span>
            <p className="kicker">pages already written</p>
            <p className="hand sticky-scrap journal-sticky">evening on the steps</p>
            {entries.length === 0 ? <p className="hand">The first page is still blank.</p> : null}
            {entries.map((entry, index) => (
              <article className="paper-note sticky-a journal-entry" key={entry.id}>
                <span className="tape-bit" style={{ top: -8, left: 22 }} />
                <p className="kicker">{entry.display_name} · {String(entry.entry_date).slice(0, 10)} {entry.location}</p>
                <p className="hand" style={{ fontSize: "1.45rem" }}>{entry.body}</p>
                {entry.photo_id ? <figure className="polaroid torn-print journal-print" style={{ width: "min(460px, 100%)", margin: "10px 0", transform: index % 2 ? "rotate(4deg)" : "rotate(-3deg)" }}><img src={photoUrl(entry.photo_id)!} alt="" /><figcaption>{entry.caption || "from the day"}</figcaption></figure> : null}
                {entry.caption ? <p className="hand">{entry.caption}</p> : null}
                <span className="round-sticker journal-round">{index % 2 ? "go" : "kept"}</span>
              </article>
            ))}
            <p className="ticket journal-ticket">kept from the ferry</p>
          </div>
        </section>
        <section className="spread stack lined-page">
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
