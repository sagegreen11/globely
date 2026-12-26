import { destinationById } from "@/data/destinations";
import { json, memberRole, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const groups = await sql<{ destination_id: string | null; name: string }>(
    "select destination_id, name from groups where id = $1",
    [id],
  );
  const pins = await sql("select * from map_pins where group_id = $1 order by created_at", [id]);
  const locations = await sql(
    `select l.sub, l.lat, l.lng, l.updated_at, p.display_name
     from location_shares l
     join profiles p on p.sub = l.sub and p.stage = $2
     where l.group_id = $1 and l.sharing = true and l.updated_at > now() - interval '2 hours'`,
    [id, viewer.stage],
  );
  const destinationId = groups[0]?.destination_id;
  return json({
    groupName: groups[0]?.name ?? "",
    destination: destinationId ? destinationById(destinationId) ?? null : null,
    pins,
    locations,
    me: viewer.sub,
  });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as {
    action?: string;
    lat?: number;
    lng?: number;
    label?: string;
    kind?: string;
    pinId?: string;
    sharing?: boolean;
  };
  if (body.action === "share") {
    if (body.sharing === false) {
      await sql("update location_shares set sharing = false, updated_at = now() where group_id = $1 and sub = $2", [
        id,
        viewer.sub,
      ]);
      return json({ ok: true });
    }
    if (!Number.isFinite(body.lat) || !Number.isFinite(body.lng)) return json({ error: "Location missing." }, 400);
    await sql(
      `insert into location_shares (group_id, sub, lat, lng, sharing, updated_at)
       values ($1,$2,$3,$4,true,now())
       on conflict (group_id, sub) do update set lat = excluded.lat, lng = excluded.lng, sharing = true, updated_at = now()`,
      [id, viewer.sub, body.lat, body.lng],
    );
    return json({ ok: true });
  }
  if (body.action === "delete" && body.pinId) {
    await sql("delete from map_pins where id = $1 and group_id = $2 and sub = $3", [body.pinId, id, viewer.sub]);
    return json({ ok: true });
  }
  if (!Number.isFinite(body.lat) || !Number.isFinite(body.lng) || !body.label?.trim()) {
    return json({ error: "Drop a pin with a label." }, 400);
  }
  const pinId = newId();
  await sql(
    "insert into map_pins (id, group_id, sub, lat, lng, label, kind) values ($1,$2,$3,$4,$5,$6,$7)",
    [pinId, id, viewer.sub, body.lat, body.lng, body.label.trim(), body.kind || "place"],
  );
  return json({ id: pinId });
}
