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
  const [ready, setReady] = useState(false);
  const [over, setOver] = useState(false);

  async function load() {
    const data = await api<{ gallery: Shot[] }>(`/api/groups/${id}/kit`);
    setShots(data.gallery);
    setReady(true);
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
      <main className="page stack trip-leaf">
        <GroupNav id={id} />
        <section className="trip-panel gallery-leaf">
          <span className="tape-bit tape-secure" style={{ top: 16, left: 28 }} />
          <span className="stamp trip-stamp">kept</span>
          <p className="kicker">loose photographs</p>
          <h1 className="board-title">The trip, taped down</h1>
          <p className="annotation">late boats, painted houses, one more swim</p>
          <div
            className={`dropzone gallery-drop ${over ? "on" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={async (event) => {
              event.preventDefault();
              setOver(false);
              await addFiles(event.dataTransfer.files);
            }}
          >
            Drop photos onto the page, or
            <label className="keep-stamp" style={{ marginLeft: 8 }}>
              add
              <input hidden type="file" accept="image/*" multiple onChange={async (event) => { if (event.target.files) await addFiles(event.target.files); }} />
            </label>
          </div>
          {ready && shots.length === 0 ? <p className="annotation">The first photograph is still waiting.</p> : null}
          <div className="gallery-grid">
            {shots.map((shot) => (
              <article className="print-scrap taped-print gallery-print" key={shot.id}>
                <span className="tape-bit" style={{ top: -10, left: 28 }} />
                <img src={photoUrl(shot.photo_id)!} alt="" />
                <input className="caption-hand" defaultValue={shot.caption} placeholder="write a caption" onBlur={async (event) => {
                  await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "caption", id: shot.id, caption: event.target.value }) });
                }} />
                <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "deletePhoto", id: shot.id }) }); await load(); }}>lift this photo</button>
              </article>
            ))}
          </div>
        </section>
      </main>
    </Shell>
  );
}
