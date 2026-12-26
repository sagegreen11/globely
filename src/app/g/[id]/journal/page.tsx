"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Entry = { id: string; body: string; entry_date: string; location: string; caption: string; photo_id: string | null; display_name: string };

export default function JournalPage() {
  const { id } = useParams<{ id: string }>();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [prompts, setPrompts] = useState<string[]>([]);
  const [body, setBody] = useState("");
  const [location, setLocation] = useState("");
  const [caption, setCaption] = useState("");
  const [photoId, setPhotoId] = useState<string>();

  async function load() {
    const data = await api<{ entries: Entry[]; prompts: string[] }>(`/api/groups/${id}/journal`);
    setEntries(data.entries);
    setPrompts(data.prompts);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <h1>Journal</h1>
        <div className="card padded">
          <p className="kicker">today’s prompts, if you want them</p>
          {prompts.map((prompt) => <button key={prompt} className="chip" onClick={() => setBody(prompt)}>{prompt}</button>)}
        </div>
        <form className="card padded stack" onSubmit={async (event) => {
          event.preventDefault();
          await api(`/api/groups/${id}/journal`, { method: "POST", body: JSON.stringify({ body, location, caption, photoId }) });
          setBody("");
          await load();
        }}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="A few lines from the day" />
          <input className="plain" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
          <input className="plain" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo caption" />
          <input type="file" accept="image/*" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setPhotoId((await uploadPhoto(file, id)).id); }} />
          <button className="btn">Save entry</button>
        </form>
        {entries.map((entry) => (
          <article className="card padded" key={entry.id}>
            <p className="kicker">{entry.display_name} · {String(entry.entry_date).slice(0, 10)} {entry.location}</p>
            <p>{entry.body}</p>
            {entry.photo_id ? <img className="photo" src={photoUrl(entry.photo_id)!} alt="" /> : null}
            {entry.caption ? <p style={{ fontFamily: "var(--hand)" }}>{entry.caption}</p> : null}
          </article>
        ))}
      </main>
    </Shell>
  );
}
