import { destinationById } from "@/data/destinations";
import { json, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { token } = await context.params;
  const groups = await sql<{
    id: string;
    name: string;
    destination_id: string | null;
    map_style: string;
    map_privacy: string;
    stage: string;
  }>(
    "select id, name, destination_id, map_style, map_privacy, stage from groups where map_share_token = $1",
    [token],
  );
  const group = groups[0];
  if (!group || group.stage !== viewer.stage) return json({ error: "This map is not available." }, 404);
  if (group.map_privacy !== "link") {
    const member = await sql("select 1 from group_members where group_id = $1 and sub = $2", [group.id, viewer.sub]);
    if (!member.length) return json({ error: "This map is private to the group." }, 403);
  }
  const pins = await sql("select * from map_pins where group_id = $1 order by coalesce(route_order, 999), created_at", [group.id]);
  return json({
    groupId: group.id,
    groupName: group.name,
    destination: group.destination_id ? destinationById(group.destination_id) ?? null : null,
    pins,
    style: group.map_style,
    privacy: group.map_privacy,
  });
}
