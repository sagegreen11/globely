import { json, memberRole, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const items = await sql(
    "select * from itinerary_items where group_id = $1 order by day nulls last, start_time, created_at",
    [id],
  );
  return json({ items });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as {
    action?: string;
    id?: string;
    title?: string;
    day?: string;
    startTime?: string;
    location?: string;
    notes?: string;
  };
  if (body.action === "delete" && body.id) {
    await sql("delete from itinerary_items where id = $1 and group_id = $2", [body.id, id]);
    return json({ ok: true });
  }
  if (body.action === "edit" && body.id) {
    const title = body.title?.trim() ?? "";
    if (!title) return json({ error: "Name the activity." }, 400);
    await sql(
      `update itinerary_items set title = $3, day = $4, start_time = $5, location = $6, notes = $7
       where id = $1 and group_id = $2`,
      [body.id, id, title, body.day || null, body.startTime ?? "", body.location ?? "", body.notes ?? ""],
    );
    return json({ ok: true });
  }
  const title = body.title?.trim() ?? "";
  if (!title) return json({ error: "Name the activity." }, 400);
  const itemId = newId();
  await sql(
    `insert into itinerary_items (id, group_id, title, day, start_time, location, notes, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [itemId, id, title, body.day || null, body.startTime ?? "", body.location ?? "", body.notes ?? "", viewer.sub],
  );
  return json({ id: itemId });
}
