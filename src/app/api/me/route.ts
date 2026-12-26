import { json, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const groups = await sql<{ id: string; name: string; cover_tone: string; destination_id: string | null }>(
    `select g.id, g.name, g.cover_tone, g.destination_id
     from groups g join group_members m on m.group_id = g.id
     where m.sub = $1 and g.stage = $2
     order by g.created_at desc`,
    [viewer.sub, viewer.stage],
  );
  const unread = await sql<{ count: string }>(
    "select count(*)::text as count from notifications where stage = $1 and sub = $2 and read = false",
    [viewer.stage, viewer.sub],
  );
  return json({ profile: viewer.profile, groups, unread: Number(unread[0]?.count ?? 0), simulated: false });
}

export async function PATCH(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json()) as {
    displayName?: string;
    username?: string;
    bio?: string;
    photoId?: string | null;
    preferences?: unknown;
    onboarded?: boolean;
  };
  const username = body.username?.trim().toLowerCase();
  if (username) {
    if (!/^[a-z0-9_]{3,24}$/.test(username)) {
      return json({ error: "Username must be 3–24 letters, numbers, or underscores." }, 400);
    }
    const clash = await sql(
      "select 1 from profiles where stage = $1 and username = $2 and sub <> $3",
      [viewer.stage, username, viewer.sub],
    );
    if (clash.length) return json({ error: "That username is taken." }, 409);
  }
  await sql(
    `update profiles set
      display_name = coalesce($3, display_name),
      username = coalesce($4, username),
      bio = coalesce($5, bio),
      photo_id = case when $6::boolean then $7 else photo_id end,
      preferences = coalesce($8::jsonb, preferences),
      onboarded = coalesce($9, onboarded),
      updated_at = now()
     where sub = $1 and stage = $2`,
    [
      viewer.sub,
      viewer.stage,
      body.displayName?.trim() || null,
      username || null,
      body.bio ?? null,
      body.photoId !== undefined,
      body.photoId ?? null,
      body.preferences ? JSON.stringify(body.preferences) : null,
      body.onboarded ?? null,
    ],
  );
  const profile = await sql(
    "select sub, stage, username, display_name, bio, photo_id, preferences, onboarded from profiles where sub = $1 and stage = $2",
    [viewer.sub, viewer.stage],
  );
  return json({ profile: profile[0] });
}
