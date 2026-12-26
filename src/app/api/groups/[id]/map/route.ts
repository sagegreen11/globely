import { DESTINATIONS, destinationById } from "@/data/destinations";
import { json, memberRole, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

function shareToken() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const groups = await sql<{
    destination_id: string | null;
    name: string;
    map_style: string;
    map_privacy: string;
    map_share_token: string | null;
  }>("select destination_id, name, map_style, map_privacy, map_share_token from groups where id = $1", [id]);
  const pins = await sql("select * from map_pins where group_id = $1 order by coalesce(route_order, 999), created_at", [id]);
  const locations = await sql(
    `select l.sub, l.lat, l.lng, l.updated_at, p.display_name
     from location_shares l
     join profiles p on p.sub = l.sub and p.stage = $2
     where l.group_id = $1 and l.sharing = true and l.updated_at > now() - interval '2 hours'`,
    [id, viewer.stage],
  );
  const shared = await sql<{ destination_id: string }>(
    "select destination_id from group_destinations where group_id = $1",
    [id],
  );
  const destinationId = groups[0]?.destination_id;
  return json({
    groupName: groups[0]?.name ?? "",
    destination: destinationId ? destinationById(destinationId) ?? null : null,
    places: DESTINATIONS.filter((item) => item.id === destinationId || shared.some((row) => row.destination_id === item.id)),
    pins,
    locations,
    style: groups[0]?.map_style ?? "paper",
    privacy: groups[0]?.map_privacy ?? "group",
    shareToken: groups[0]?.map_share_token ?? null,
    me: viewer.sub,
  });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as Record<string, unknown>;
  const action = String(body.action ?? "pin");

  if (action === "share") {
    if (body.sharing === false) {
      await sql("update location_shares set sharing = false, updated_at = now() where group_id = $1 and sub = $2", [id, viewer.sub]);
      return json({ ok: true });
    }
    if (!Number.isFinite(Number(body.lat)) || !Number.isFinite(Number(body.lng))) return json({ error: "Location missing." }, 400);
    await sql(
      `insert into location_shares (group_id, sub, lat, lng, sharing, updated_at)
       values ($1,$2,$3,$4,true,now())
       on conflict (group_id, sub) do update set lat = excluded.lat, lng = excluded.lng, sharing = true, updated_at = now()`,
      [id, viewer.sub, body.lat, body.lng],
    );
    return json({ ok: true });
  }
  if (action === "delete" && body.pinId) {
    await sql("delete from map_pins where id = $1 and group_id = $2", [String(body.pinId), id]);
    return json({ ok: true });
  }
  if (action === "update" && body.pinId) {
    await sql(
      `update map_pins set
        label = coalesce($3, label),
        note = coalesce($4, note),
        photo_id = case when $5::boolean then $6 else photo_id end,
        color = coalesce($7, color),
        icon = coalesce($8, icon),
        kind = coalesce($9, kind),
        route_order = case when $10::boolean then $11 else route_order end,
        lat = coalesce($12, lat),
        lng = coalesce($13, lng)
       where id = $1 and group_id = $2`,
      [
        String(body.pinId),
        id,
        typeof body.label === "string" ? body.label : null,
        typeof body.note === "string" ? body.note : null,
        body.photoId !== undefined,
        body.photoId ? String(body.photoId) : null,
        typeof body.color === "string" ? body.color : null,
        typeof body.icon === "string" ? body.icon : null,
        typeof body.kind === "string" ? body.kind : null,
        body.routeOrder !== undefined,
        body.routeOrder === undefined || body.routeOrder === null ? null : Number(body.routeOrder),
        body.lat !== undefined && Number.isFinite(Number(body.lat)) ? Number(body.lat) : null,
        body.lng !== undefined && Number.isFinite(Number(body.lng)) ? Number(body.lng) : null,
      ],
    );
    return json({ ok: true });
  }
  if (action === "style") {
    const style = ["paper", "ocean", "night", "plain"].includes(String(body.style)) ? String(body.style) : "paper";
    await sql("update groups set map_style = $2 where id = $1", [id, style]);
    return json({ ok: true });
  }
  if (action === "privacy") {
    const privacy = body.privacy === "link" ? "link" : "group";
    const current = await sql<{ map_share_token: string | null }>("select map_share_token from groups where id = $1", [id]);
    const token = privacy === "link" ? current[0]?.map_share_token || shareToken() : current[0]?.map_share_token;
    await sql("update groups set map_privacy = $2, map_share_token = $3 where id = $1", [id, privacy, token]);
    return json({ privacy, shareToken: token });
  }
  if (action === "route") {
    const order = Array.isArray(body.pinIds) ? body.pinIds.map(String) : [];
    await sql("update map_pins set route_order = null where group_id = $1", [id]);
    for (const [index, pinId] of order.entries()) {
      await sql("update map_pins set route_order = $3 where id = $1 and group_id = $2", [pinId, id, index + 1]);
    }
    return json({ ok: true });
  }
  if (!Number.isFinite(Number(body.lat)) || !Number.isFinite(Number(body.lng)) || !String(body.label ?? "").trim()) {
    return json({ error: "Drop a pin with a label." }, 400);
  }
  const pinId = newId();
  await sql(
    `insert into map_pins (id, group_id, sub, lat, lng, label, kind, note, photo_id, color, icon, route_order)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
    [
      pinId,
      id,
      viewer.sub,
      Number(body.lat),
      Number(body.lng),
      String(body.label).trim(),
      String(body.kind || "place"),
      String(body.note ?? ""),
      body.photoId ? String(body.photoId) : null,
      String(body.color || "#1e3a4c"),
      String(body.icon || "pin"),
      Number.isFinite(Number(body.routeOrder)) ? Number(body.routeOrder) : null,
    ],
  );
  return json({ id: pinId });
}
