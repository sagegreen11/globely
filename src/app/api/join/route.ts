import { json, notifyGroup, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json()) as { code?: string };
  const code = body.code?.trim().toUpperCase() ?? "";
  const groups = await sql<{ id: string; name: string }>(
    "select id, name from groups where stage = $1 and invite_code = $2",
    [viewer.stage, code],
  );
  const group = groups[0];
  if (!group) return json({ error: "No group matches that code." }, 404);
  await sql(
    `insert into group_members (group_id, sub, role) values ($1, $2, 'member')
     on conflict do nothing`,
    [group.id, viewer.sub],
  );
  await notifyGroup(viewer.stage, group.id, viewer.sub, "member", `${viewer.profile.display_name} joined ${group.name}.`);
  return json({ id: group.id, name: group.name });
}
