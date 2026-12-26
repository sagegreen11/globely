"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

type Shot = { id: string; photo_id: string; caption: string };

const PLACES = [
  { left: "3%", top: 168, width: "48%", tilt: -6 },
  { left: "48%", top: 196, width: "46%", tilt: 5 },
  { left: "16%", top: 470, width: "52%", tilt: -3 },
  { left: "52%", top: 500, width: "42%", tilt: 7 },
  { left: "4%", top: 760, width: "46%", tilt: 4 },
  { left: "48%", top: 790, width: "48%", tilt: -5 },
];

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
        <section className="collage-board photo-heap gallery-heap" style={{ minHeight: Math.max(760, 280 + Math.ceil(Math.max(shots.length, 1) / 2) * 420) }}>
          <div className="board-head">
            <span className="tape-bit" style={{ top: -8, left: 24 }} />
            <span className="tape-bit tape-alt" style={{ top: 6, right: 36 }} />
            <p className="kicker">loose photographs</p>
            <h1 className="hand board-title">the trip, taped down</h1>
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
          </div>
          <span className="stamp gallery-stamp">kept</span>
          <p className="hand sticky-scrap gallery-note">late boats, painted houses, one more swim</p>
          {shots.map((shot, index) => {
            const place = PLACES[index % PLACES.length];
            const row = Math.floor(index / PLACES.length);
            return (
              <article
                className={`scrap-cut place-page ${index % 3 === 0 ? "tall" : index % 3 === 1 ? "wide" : "poster"}`}
                key={shot.id}
                style={{
                  position: "absolute",
                  width: place.width,
                  left: place.left,
                  top: place.top + row * 760,
                  zIndex: index + 2,
                  transform: `rotate(${place.tilt}deg)`,
                }}
              >
                <span className="paper-under" />
                <span className="tape-bit" style={{ top: -2, left: 28 }} />
                <span className="tape-bit tape-alt" style={{ top: 8, right: 22 }} />
                <div className="print">
                  <img src={photoUrl(shot.photo_id)!} alt="" />
                </div>
                <input className="caption-hand" defaultValue={shot.caption} placeholder="write a caption" onBlur={async (event) => {
                  await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "caption", id: shot.id, caption: event.target.value }) });
                }} />
                <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/kit`, { method: "POST", body: JSON.stringify({ action: "deletePhoto", id: shot.id }) }); await load(); }}>lift this photo</button>
              </article>
            );
          })}
        </section>
      </main>
    </Shell>
  );
}
