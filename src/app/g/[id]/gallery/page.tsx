"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Shot = { id: string; photo_id: string; caption: string };

export default function GalleryPage() {
  const { id } = useParams<{ id: string }>();
  const [shots, setShots] = useState<Shot[]>([]);
  const [over, setOver] = useState(false);

  async function load() {
    const data = await api<{ gallery: Shot[] }>(`/api/groups/${id}/kit`);
    setShots(data.gallery);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  async function addFiles(files: FileList | File[]) {
    for (const file of Array.from(files)) {
      if (!file.type.startsWith("image/")) continue;
      const photo = await uploadPhoto(file, id);
      await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "gallery", photoId: photo.id, caption: "" }) });
    }
    await load();
  }

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <p className="kicker">loose photographs</p>
        <h1>Gallery</h1>
        <div
          className={`dropzone ${over ? "on" : ""}`}
          onDragOver={(event) => { event.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={async (event) => {
            event.preventDefault();
            setOver(false);
            await addFiles(event.dataTransfer.files);
          }}
        >
          Drop photos here, or
          <label className="btn secondary" style={{ marginLeft: 8 }}>
            choose files
            <input hidden type="file" accept="image/*" multiple onChange={async (event) => { if (event.target.files) await addFiles(event.target.files); }} />
          </label>
        </div>
        <section className="masonry">
          {shots.map((shot, index) => (
            <article className={`travel-card ${index % 3 === 0 ? "tall" : "square"}`} key={shot.id}>
              <span className="tape-bit" style={{ top: -6, left: 20 }} />
              <img src={photoUrl(shot.photo_id)!} alt="" />
              <input className="plain" defaultValue={shot.caption} placeholder="Write a caption" onBlur={async (event) => {
                await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "caption", id: shot.id, caption: event.target.value }) });
              }} />
              <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "deletePhoto", id: shot.id }) }); await load(); }}>Remove</button>
            </article>
          ))}
        </section>
      </main>
    </Shell>
  );
}
