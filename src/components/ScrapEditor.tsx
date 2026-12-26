"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { STICKERS, stickerById } from "@/data/stickers";
import { api, photoUrl, uploadPhoto } from "@/lib/client";

export type ScrapObject = {
  id: string;
  kind: "sticker" | "photo" | "caption" | "note" | "tape" | "shape";
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  z: number;
  stickerId?: string;
  photoId?: string;
  frame?: "polaroid" | "plain" | "postcard" | "stamp";
  text?: string;
  font?: string;
  fontSize?: number;
  color?: string;
  align?: "left" | "center" | "right";
  bold?: boolean;
  italic?: boolean;
  bg?: string;
};

type Page = {
  id: string;
  title: string;
  trip_day: number | null;
  page_date: string | null;
  background: string;
  objects: ScrapObject[];
  version: number;
};

const BACKGROUNDS = [
  ["cream", "Plain cream", "bg-cream"],
  ["lined", "Lined notebook", "bg-lined"],
  ["graph", "Graph paper", "bg-graph"],
  ["dots", "Dotted paper", "bg-dots"],
  ["torn", "Torn paper", "bg-torn"],
  ["postcard", "Vintage postcard", "bg-postcard"],
  ["sand", "Sandy beige", "bg-sand"],
  ["pale", "Pale ocean", "bg-pale"],
  ["sky", "Sky blue", "bg-sky"],
  ["deep", "Deep ocean", "bg-deep"],
  ["foam", "Seafoam", "bg-foam"],
] as const;

const COLORS = ["#493528", "#ffffff", "#4c91b8", "#1b3a4b", "#e8d6b5", "#7ea8bc"];

function uid() {
  return crypto.randomUUID();
}

export function ScrapEditor({ groupId, pageId }: { groupId: string; pageId: string }) {
  const [page, setPage] = useState<Page | null>(null);
  const [objects, setObjects] = useState<ScrapObject[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [past, setPast] = useState<ScrapObject[][]>([]);
  const [future, setFuture] = useState<ScrapObject[][]>([]);
  const [status, setStatus] = useState("Loading page…");
  const [conflict, setConflict] = useState<Page | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; mode: "move" | "resize" | "rotate"; ox: number; oy: number; start: ScrapObject } | null>(null);
  const objectsRef = useRef(objects);
  objectsRef.current = objects;
  const pageRef = useRef(page);
  pageRef.current = page;
  const versionRef = useRef(1);
  const saveChain = useRef(Promise.resolve());
  const dirty = useRef(false);

  const selectedObject = objects.find((object) => object.id === selected) ?? null;
  const backgroundClass = BACKGROUNDS.find((item) => item[0] === page?.background)?.[2] ?? "bg-cream";

  async function load() {
    const data = await api<{ page: Page & { objects: ScrapObject[] | string } }>(`/api/groups/${groupId}/scrapbook/${pageId}`);
    const next = { ...data.page, objects: typeof data.page.objects === "string" ? JSON.parse(data.page.objects) : data.page.objects };
    setPage(next);
    setObjects(next.objects ?? []);
    versionRef.current = next.version;
    dirty.current = false;
    setStatus("Saved");
  }

  useEffect(() => { load().catch((error: Error) => setStatus(error.message)); }, [groupId, pageId]);

  function commit(next: ScrapObject[]) {
    setPast((stack) => [...stack.slice(-30), objectsRef.current]);
    setFuture([]);
    setObjects(next);
  }

  async function save(force = false) {
    const run = async () => {
      const current = pageRef.current;
      if (!current) return;
      setStatus("Saving…");
      try {
        const data = await api<{ page: Page }>(`/api/groups/${groupId}/scrapbook/${pageId}`, {
          method: "PUT",
          body: JSON.stringify({
            title: current.title,
            tripDay: current.trip_day,
            pageDate: current.page_date,
            background: current.background,
            objects: objectsRef.current,
            version: versionRef.current,
            force,
          }),
        });
        versionRef.current = data.page.version;
        setPage((latest) => latest ? { ...latest, version: data.page.version } : latest);
        setConflict(null);
        dirty.current = false;
        setStatus("Saved");
      } catch (error) {
        const err = error as Error & { status?: number; data?: { page?: Page } };
        if (err.status === 409 && err.data?.page) {
          setConflict(err.data.page);
          setStatus("A friend saved first");
        } else setStatus(err.message);
      }
    };
    saveChain.current = saveChain.current.then(run, run);
    await saveChain.current;
  }

  useEffect(() => {
    if (!page) return;
    if (!dirty.current) {
      dirty.current = true;
      return;
    }
    const timer = setTimeout(() => { save().catch(() => undefined); }, 900);
    return () => clearTimeout(timer);
    // Autosave the latest objects and page fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [objects, page?.title, page?.background, page?.trip_day, page?.page_date]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!page || drag.current) return;
      api<{ page: Page }>(`/api/groups/${groupId}/scrapbook/${pageId}`).then((data) => {
        if (data.page.version !== versionRef.current && status === "Saved" && !dirty.current) {
          const nextObjects = typeof data.page.objects === "string" ? JSON.parse(data.page.objects as unknown as string) : data.page.objects;
          setPage({ ...data.page, objects: nextObjects });
          setObjects(nextObjects ?? []);
          setStatus("Updated from the group");
        }
      }).catch(() => undefined);
    }, 4000);
    return () => clearInterval(timer);
  }, [groupId, pageId, page, status]);

  function point(event: React.PointerEvent) {
    const rect = board.current!.getBoundingClientRect();
    const scaleX = 720 / rect.width;
    const scaleY = 960 / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!drag.current) return;
    const current = point(event);
    const { id, mode, ox, oy, start } = drag.current;
    setObjects((list) => list.map((object) => {
      if (object.id !== id) return object;
      if (mode === "move") return { ...object, x: start.x + (current.x - ox), y: start.y + (current.y - oy) };
      if (mode === "resize") return { ...object, w: Math.max(36, start.w + (current.x - ox)), h: Math.max(28, start.h + (current.y - oy)) };
      const cx = start.x + start.w / 2;
      const cy = start.y + start.h / 2;
      const angle = Math.atan2(current.y - cy, current.x - cx) * (180 / Math.PI) + 90;
      return { ...object, rotation: angle };
    }));
  }

  function endDrag() {
    if (!drag.current) return;
    setPast((stack) => [...stack.slice(-30), objectsRef.current]);
    drag.current = null;
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.key === "Delete" || event.key === "Backspace") && selected && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLTextAreaElement)) {
        event.preventDefault();
        commit(objectsRef.current.filter((object) => object.id !== selected));
        setSelected(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  function add(partial: Partial<ScrapObject> & { kind: ScrapObject["kind"] }) {
    const next: ScrapObject = {
      id: uid(),
      x: 80 + objects.length * 8,
      y: 90 + objects.length * 8,
      w: partial.kind === "caption" ? 220 : 120,
      h: partial.kind === "caption" ? 64 : 120,
      rotation: partial.kind === "tape" ? -8 : 0,
      z: (objects.at(-1)?.z ?? 0) + 1,
      ...partial,
    };
    commit([...objects, next]);
    setSelected(next.id);
  }

  const groups = useMemo(() => [...new Set(STICKERS.map((sticker) => sticker.group))], []);

  if (!page) return <p>{status}</p>;

  return (
    <div className="stack">
      <div className="row">
        <input className="plain" style={{ maxWidth: 240 }} value={page.title} onChange={(e) => setPage({ ...page, title: e.target.value })} />
        <input className="plain" style={{ width: 90 }} type="number" value={page.trip_day ?? ""} onChange={(e) => setPage({ ...page, trip_day: Number(e.target.value) || null })} placeholder="Day" />
        <button className="btn" onClick={() => save()}>Save</button>
        <button className="btn secondary" onClick={() => { const previous = past.at(-1); if (!previous) return; setFuture([objects, ...future]); setObjects(previous); setPast(past.slice(0, -1)); }}>Undo</button>
        <button className="btn secondary" onClick={() => { const next = future[0]; if (!next) return; setPast([...past, objects]); setObjects(next); setFuture(future.slice(1)); }}>Redo</button>
        <span className="muted">{status}</span>
      </div>
      {conflict ? (
        <div className="notice">
          Someone else saved this page.
          <button className="btn" onClick={() => save(true)}>Keep mine</button>
          <button className="btn secondary" onClick={() => {
            const nextObjects = typeof conflict.objects === "string" ? JSON.parse(conflict.objects as unknown as string) : conflict.objects;
            setPage(conflict);
            setObjects(nextObjects ?? []);
            setConflict(null);
            setStatus("Loaded their page");
          }}>Load theirs</button>
        </div>
      ) : null}
      <div className="chips">
        {BACKGROUNDS.map(([value, label]) => (
          <button key={value} className={`chip ${page.background === value ? "on" : ""}`} onClick={() => setPage({ ...page, background: value })}>{label}</button>
        ))}
      </div>
      <div className="toolbar">
        <button className="btn secondary" onClick={() => add({ kind: "caption", text: "write here", font: "hand", fontSize: 28, color: "#493528", align: "center", bg: "rgba(255,253,247,0.88)", w: 240, h: 72 })}>Caption</button>
        <button className="btn secondary" onClick={() => add({ kind: "note", text: "remember this", w: 160, h: 120, bg: "#fffdf7" })}>Note</button>
        <button className="btn secondary" onClick={() => add({ kind: "tape", w: 140, h: 28 })}>Tape</button>
        <button className="btn secondary" onClick={() => add({ kind: "shape", w: 160, h: 110, frame: "polaroid" })}>Frame</button>
        <label className="btn secondary">Photo
          <input hidden type="file" accept="image/*" onChange={async (event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const photo = await uploadPhoto(file, groupId);
            add({ kind: "photo", photoId: photo.id, frame: "polaroid", w: 180, h: 210, text: "" });
          }} />
        </label>
        {selectedObject ? <>
          <button className="btn ghost" onClick={() => commit([...objects, { ...selectedObject, id: uid(), x: selectedObject.x + 16, y: selectedObject.y + 16, z: selectedObject.z + 1 }])}>Duplicate</button>
          <button className="btn ghost" onClick={() => commit(objects.filter((object) => object.id !== selectedObject.id))}>Delete</button>
          <button className="btn ghost" onClick={() => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, z: object.z + 1 } : object))}>Bring forward</button>
          <button className="btn ghost" onClick={() => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, z: object.z - 1 } : object))}>Send back</button>
        </> : null}
      </div>
      {selectedObject?.kind === "caption" || selectedObject?.kind === "note" || selectedObject?.kind === "photo" ? (
        <div className="card padded row">
          <input className="plain" value={selectedObject.text ?? ""} onChange={(e) => setObjects(objects.map((object) => object.id === selectedObject.id ? { ...object, text: e.target.value } : object))} />
          <select value={selectedObject.font ?? "hand"} onChange={(e) => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, font: e.target.value } : object))}>
            <option value="hand">Handwritten</option>
            <option value="serif">Serif</option>
            <option value="sans">Sans</option>
          </select>
          <input type="range" min={14} max={64} value={selectedObject.fontSize ?? 24} onChange={(e) => setObjects(objects.map((object) => object.id === selectedObject.id ? { ...object, fontSize: Number(e.target.value) } : object))} />
          {COLORS.map((color) => <button key={color} className="chip" style={{ background: color }} onClick={() => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, color } : object))} />)}
          <button className="chip" onClick={() => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, bold: !object.bold } : object))}>Bold</button>
          <button className="chip" onClick={() => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, italic: !object.italic } : object))}>Italic</button>
          <select value={selectedObject.align ?? "left"} onChange={(e) => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, align: e.target.value as ScrapObject["align"] } : object))}>
            <option value="left">Left</option>
            <option value="center">Center</option>
            <option value="right">Right</option>
          </select>
          <input type="color" value={selectedObject.bg ?? "#fffdf7"} onChange={(e) => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, bg: e.target.value } : object))} />
          {selectedObject.kind === "photo" ? (
            <select value={selectedObject.frame ?? "polaroid"} onChange={(e) => commit(objects.map((object) => object.id === selectedObject.id ? { ...object, frame: e.target.value as ScrapObject["frame"] } : object))}>
              <option value="polaroid">Polaroid</option>
              <option value="plain">Plain</option>
              <option value="postcard">Postcard</option>
              <option value="stamp">Stamp</option>
            </select>
          ) : null}
        </div>
      ) : null}
      <div className="editor-layout">
        <aside className="card padded stack" style={{ maxHeight: 720, overflow: "auto" }}>
          {groups.map((group) => (
            <div key={group}>
              <p className="kicker">{group}</p>
              <div className="chips">
                {STICKERS.filter((sticker) => sticker.group === group).map((sticker) => (
                  <button key={sticker.id} className="sticker-pick" title={sticker.label} aria-label={sticker.label} onClick={() => add({ kind: "sticker", stickerId: sticker.id, w: 108, h: 108 })} dangerouslySetInnerHTML={{ __html: sticker.svg }} />
                ))}
              </div>
            </div>
          ))}
        </aside>
        <div className="board-wrap">
          <div
            className={`board ${backgroundClass}`}
            ref={board}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerDown={() => setSelected(null)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={async (event) => {
              event.preventDefault();
              const file = event.dataTransfer.files?.[0];
              if (!file || !file.type.startsWith("image/")) return;
              const photo = await uploadPhoto(file, groupId);
              add({ kind: "photo", photoId: photo.id, frame: "polaroid", w: 180, h: 210, text: "" });
            }}
          >
            {[...objects].sort((a, b) => a.z - b.z).map((object) => {
              const sticker = object.stickerId ? stickerById(object.stickerId) : null;
              return (
                <div
                  key={object.id}
                  className={`obj ${selected === object.id ? "selected" : ""}`}
                  style={{ left: object.x, top: object.y, width: object.w, height: object.h, transform: `rotate(${object.rotation}deg)`, zIndex: object.z }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    event.preventDefault();
                    board.current?.setPointerCapture(event.pointerId);
                    setSelected(object.id);
                    const start = point(event);
                    drag.current = { id: object.id, mode: "move", ox: start.x, oy: start.y, start: { ...object } };
                  }}
                >
                  {object.kind === "sticker" && sticker ? <span dangerouslySetInnerHTML={{ __html: sticker.svg }} /> : null}
                  {object.kind === "photo" && object.photoId ? (
                    <figure style={{ margin: 0, height: "100%", background: object.frame === "plain" ? "transparent" : "#fffdf7", padding: object.frame === "polaroid" ? "8px 8px 28px" : 6, border: object.frame === "stamp" ? "6px dashed #245a78" : object.frame === "postcard" ? "8px solid #e8d6b5" : undefined }}>
                      <img src={photoUrl(object.photoId)!} alt="" style={{ width: "100%", height: object.frame === "polaroid" ? "78%" : "100%", objectFit: "cover" }} />
                      {object.text ? <figcaption style={{ fontFamily: "var(--hand)", textAlign: "center" }}>{object.text}</figcaption> : null}
                    </figure>
                  ) : null}
                  {object.kind === "caption" || object.kind === "note" ? (
                    <div style={{
                      width: "100%", height: "100%", padding: 8, background: object.bg ?? "rgba(255,253,247,0.92)",
                      color: object.color ?? "#493528", fontSize: object.fontSize ?? 24, fontWeight: object.bold ? 700 : 400, fontStyle: object.italic ? "italic" : "normal",
                      textAlign: object.align ?? "left", fontFamily: object.font === "serif" ? "var(--display)" : object.font === "sans" ? "var(--sans)" : "var(--hand)",
                      boxShadow: object.kind === "note" ? "0 8px 16px rgba(73,53,40,.12)" : undefined,
                    }}>{object.text}</div>
                  ) : null}
                  {object.kind === "tape" ? <div style={{ width: "100%", height: "100%", background: "repeating-linear-gradient(90deg, rgba(199,227,232,.92), rgba(199,227,232,.92) 10px, rgba(169,213,232,.75) 10px, rgba(169,213,232,.75) 14px)", boxShadow: "0 2px 4px rgba(73,53,40,.12)" }} /> : null}
                  {object.kind === "shape" ? <div style={{ width: "100%", height: "100%", background: "#fffdf7", padding: 10, boxShadow: "0 10px 18px rgba(73,53,40,.16)", border: "1px solid #e8d6b5" }}><div style={{ width: "100%", height: "100%", background: "#e7f1f4" }} /></div> : null}
                  {selected === object.id ? <>
                    <span className="handle" onPointerDown={(event) => { event.stopPropagation(); event.preventDefault(); board.current?.setPointerCapture(event.pointerId); const start = point(event); drag.current = { id: object.id, mode: "resize", ox: start.x, oy: start.y, start: { ...object } }; }} />
                    <span className="rotator" onPointerDown={(event) => { event.stopPropagation(); event.preventDefault(); board.current?.setPointerCapture(event.pointerId); const start = point(event); drag.current = { id: object.id, mode: "rotate", ox: start.x, oy: start.y, start: { ...object } }; }} />
                  </> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
