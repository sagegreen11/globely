import { json, memberRole, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const pages = await sql(
    `select id, title, trip_day, page_date, background, version, updated_by, updated_at, created_at
     from scrapbook_pages where group_id = $1
     order by trip_day nulls last, page_date nulls last, created_at`,
    [id],
  );
  return json({ pages });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as { title?: string; tripDay?: number; pageDate?: string; background?: string };
  const pageId = newId();
  await sql(
    `insert into scrapbook_pages (id, group_id, title, trip_day, page_date, background, objects, updated_by)
     values ($1,$2,$3,$4,$5,$6,'[]'::jsonb,$7)`,
    [
      pageId,
      id,
      body.title?.trim() || "Untitled page",
      body.tripDay ?? null,
      body.pageDate || null,
      body.background || "cream",
      viewer.sub,
    ],
  );
  return json({ id: pageId });
}
