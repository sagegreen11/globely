import { destinationById } from "@/data/destinations";
import { json, memberRole, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const groups = await sql<{ name: string; destination_id: string | null; trip_start: string | null; trip_end: string | null }>(
    "select name, destination_id, trip_start, trip_end from groups where id = $1",
    [id],
  );
  const pages = await sql("select id, title, trip_day, background, updated_at from scrapbook_pages where group_id = $1 order by trip_day nulls last", [id]);
  const journals = await sql(
    `select j.body, j.entry_date, j.location, j.caption, p.display_name
     from journal_entries j join profiles p on p.sub = j.sub and p.stage = $2
     where j.group_id = $1 order by j.entry_date`,
    [id, viewer.stage],
  );
  const itinerary = await sql("select title, day, location from itinerary_items where group_id = $1 order by day nulls last", [id]);
  const photos = await sql<{ id: string }>("select id from photos where group_id = $1 order by created_at desc limit 12", [id]);
  const destinationId = groups[0]?.destination_id;
  return json({
    group: groups[0],
    destination: destinationId ? destinationById(destinationId) ?? null : null,
    pages,
    journals,
    itinerary,
    photos: photos.map((photo) => photo.id),
  });
}
