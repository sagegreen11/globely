import { json, memberRole, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const packing = await sql("select * from packing_items where group_id = $1 order by created_at", [id]);
  const stamps = await sql("select * from trip_stamps where group_id = $1 order by created_at", [id]);
  const gallery = await sql("select * from gallery_photos where group_id = $1 order by created_at desc", [id]);
  const notes = await sql("select * from trip_notes where group_id = $1 order by updated_at desc", [id]);
  const groups = await sql<{ trip_start: string | null; trip_end: string | null; destination_id: string | null }>(
    "select trip_start, trip_end, destination_id from groups where id = $1",
    [id],
  );
  return json({ packing, stamps, gallery, notes, tripStart: groups[0]?.trip_start ?? null, tripEnd: groups[0]?.trip_end ?? null, destinationId: groups[0]?.destination_id ?? null });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as Record<string, unknown>;
  const action = String(body.action ?? "");

  if (action === "pack") {
    const label = String(body.label ?? "").trim();
    if (!label) return json({ error: "Name the item." }, 400);
    const itemId = newId();
    await sql("insert into packing_items (id, group_id, label, created_by) values ($1,$2,$3,$4)", [itemId, id, label, viewer.sub]);
    return json({ id: itemId });
  }
  if (action === "togglePack") {
    await sql("update packing_items set packed = not packed where id = $1 and group_id = $2", [String(body.id), id]);
    return json({ ok: true });
  }
  if (action === "deletePack") {
    await sql("delete from packing_items where id = $1 and group_id = $2", [String(body.id), id]);
    return json({ ok: true });
  }
  if (action === "stamp") {
    const label = String(body.label ?? "").trim();
    if (!label) return json({ error: "Name the stamp." }, 400);
    const stampId = newId();
    await sql(
      "insert into trip_stamps (id, group_id, label, destination_id, created_by) values ($1,$2,$3,$4,$5)",
      [stampId, id, label, body.destinationId ? String(body.destinationId) : null, viewer.sub],
    );
    return json({ id: stampId });
  }
  if (action === "toggleStamp") {
    await sql("update trip_stamps set stamped = not stamped where id = $1 and group_id = $2", [String(body.id), id]);
    return json({ ok: true });
  }
  if (action === "deleteStamp") {
    await sql("delete from trip_stamps where id = $1 and group_id = $2", [String(body.id), id]);
    return json({ ok: true });
  }
  if (action === "gallery") {
    const photoId = String(body.photoId ?? "");
    if (!photoId) return json({ error: "Add a photo." }, 400);
    const galleryId = newId();
    await sql(
      "insert into gallery_photos (id, group_id, photo_id, caption, created_by) values ($1,$2,$3,$4,$5)",
      [galleryId, id, photoId, String(body.caption ?? ""), viewer.sub],
    );
    return json({ id: galleryId });
  }
  if (action === "caption") {
    await sql("update gallery_photos set caption = $3 where id = $1 and group_id = $2", [String(body.id), id, String(body.caption ?? "")]);
    return json({ ok: true });
  }
  if (action === "deletePhoto") {
    await sql("delete from gallery_photos where id = $1 and group_id = $2", [String(body.id), id]);
    return json({ ok: true });
  }
  if (action === "note") {
    const title = String(body.title ?? "").trim() || "Note";
    const noteId = newId();
    await sql(
      "insert into trip_notes (id, group_id, title, body, created_by) values ($1,$2,$3,$4,$5)",
      [noteId, id, title, String(body.body ?? ""), viewer.sub],
    );
    return json({ id: noteId });
  }
  if (action === "editNote") {
    await sql(
      "update trip_notes set title = $3, body = $4, expanded = $5, updated_at = now() where id = $1 and group_id = $2",
      [String(body.id), id, String(body.title ?? "Note"), String(body.body ?? ""), body.expanded !== false],
    );
    return json({ ok: true });
  }
  if (action === "deleteNote") {
    await sql("delete from trip_notes where id = $1 and group_id = $2", [String(body.id), id]);
    return json({ ok: true });
  }
  return json({ error: "Unknown action." }, 400);
}
