import { compatibilityReport } from "@/lib/compat";
import { destinationById } from "@/data/destinations";
import { json, memberRole, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const role = await memberRole(id, viewer.sub, viewer.stage);
  if (!role) return json({ error: "You are not in this group." }, 403);
  const groups = await sql<Record<string, unknown>>("select * from groups where id = $1 and stage = $2", [
    id,
    viewer.stage,
  ]);
  const group = groups[0];
  if (!group) return json({ error: "Group not found." }, 404);
  const members = await sql<{
    sub: string;
    role: string;
    display_name: string;
    username: string;
    photo_id: string | null;
    preferences: Record<string, unknown>;
    bio: string;
  }>(
    `select m.sub, m.role, p.display_name, p.username, p.photo_id, p.preferences, p.bio
     from group_members m
     join profiles p on p.sub = m.sub and p.stage = $2
     where m.group_id = $1
     order by m.joined_at`,
    [id, viewer.stage],
  );
  const polls = await sql(
    "select id, title, status, deadline, anonymous from polls where group_id = $1 order by created_at desc",
    [id],
  );
  const messages = await sql(
    `select m.id, m.body, m.kind, m.created_at, m.sender_sub, p.display_name
     from messages m join profiles p on p.sub = m.sender_sub and p.stage = $2
     where m.group_id = $1 and m.deleted_at is null
     order by m.created_at desc limit 4`,
    [id, viewer.stage],
  );
  const itinerary = await sql(
    "select id, title, day, start_time, location from itinerary_items where group_id = $1 order by day nulls last, start_time limit 5",
    [id],
  );
  const contributions = await sql<{ total: string }>(
    "select coalesce(sum(amount),0)::text as total from contributions where group_id = $1",
    [id],
  );
  const pages = await sql("select id, title from scrapbook_pages where group_id = $1 order by updated_at desc limit 1", [
    id,
  ]);
  const notifications = await sql(
    `select id, kind, body, created_at from notifications
     where stage = $1 and sub = $2 and group_id = $3
     order by created_at desc limit 5`,
    [viewer.stage, viewer.sub, id],
  );
  const destinationId = typeof group.destination_id === "string" ? group.destination_id : null;
  const spent = await sql<{ total: string }>(
    "select coalesce(sum(amount),0)::text as total from expenses where group_id = $1",
    [id],
  );
  const packing = await sql<{ packed: string; total: string }>(
    "select count(*) filter (where packed)::text as packed, count(*)::text as total from packing_items where group_id = $1",
    [id],
  );
  const stamps = await sql<{ stamped: string; total: string }>(
    "select count(*) filter (where stamped)::text as stamped, count(*)::text as total from trip_stamps where group_id = $1",
    [id],
  );
  const categories = await sql<{ category: string; total: string }>(
    "select category, coalesce(sum(amount),0)::text as total from expenses where group_id = $1 group by category",
    [id],
  );
  return json({
    group,
    role,
    members,
    polls,
    messages,
    itinerary,
    contributed: Number(contributions[0]?.total ?? 0),
    scrapbook: pages[0] ?? null,
    notifications,
    destination: destinationId ? destinationById(destinationId) ?? null : null,
    spent: Number(spent[0]?.total ?? 0),
    packing: { packed: Number(packing[0]?.packed ?? 0), total: Number(packing[0]?.total ?? 0) },
    stamps: { stamped: Number(stamps[0]?.stamped ?? 0), total: Number(stamps[0]?.total ?? 0) },
    categories: categories.map((row) => ({ category: row.category, total: Number(row.total) })),
    compatibility: compatibilityReport(
      members.map((member) => ({ name: member.display_name, preferences: member.preferences ?? {} })),
    ),
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const role = await memberRole(id, viewer.sub, viewer.stage);
  if (role !== "creator") return json({ error: "Only the creator can change group settings." }, 403);
  const body = (await request.json()) as {
    name?: string;
    description?: string;
    destinationId?: string | null;
    tripStart?: string | null;
    tripEnd?: string | null;
    savingsGoal?: number;
    coverTone?: string;
    pictureId?: string | null;
    coverId?: string | null;
    removeSub?: string;
  };
  if (body.removeSub && body.removeSub !== viewer.sub) {
    await sql("delete from group_members where group_id = $1 and sub = $2", [id, body.removeSub]);
  }
  await sql(
    `update groups set
      name = coalesce($3, name),
      description = coalesce($4, description),
      destination_id = case when $5::boolean then $6 else destination_id end,
      trip_start = case when $7::boolean then $8::date else trip_start end,
      trip_end = case when $9::boolean then $10::date else trip_end end,
      savings_goal = coalesce($11, savings_goal),
      cover_tone = coalesce($12, cover_tone),
      picture_id = case when $13::boolean then $14 else picture_id end,
      cover_id = case when $15::boolean then $16 else cover_id end
     where id = $1 and stage = $2`,
    [
      id,
      viewer.stage,
      body.name?.trim() || null,
      body.description ?? null,
      body.destinationId !== undefined,
      body.destinationId,
      body.tripStart !== undefined,
      body.tripStart,
      body.tripEnd !== undefined,
      body.tripEnd,
      body.savingsGoal ?? null,
      body.coverTone ?? null,
      body.pictureId !== undefined,
      body.pictureId,
      body.coverId !== undefined,
      body.coverId,
    ],
  );
  return json({ ok: true });
}
