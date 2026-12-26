import { json, memberRole, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string; pageId: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id, pageId } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const pages = await sql("select * from scrapbook_pages where id = $1 and group_id = $2", [pageId, id]);
  if (!pages[0]) return json({ error: "Page not found." }, 404);
  return json({ page: pages[0] });
}

export async function PUT(request: Request, context: { params: Promise<{ id: string; pageId: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id, pageId } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as {
    title?: string;
    tripDay?: number | null;
    pageDate?: string | null;
    background?: string;
    objects?: unknown;
    version?: number;
    force?: boolean;
  };
  const pages = await sql<{ version: number }>("select version from scrapbook_pages where id = $1 and group_id = $2", [
    pageId,
    id,
  ]);
  if (!pages[0]) return json({ error: "Page not found." }, 404);
  if (!body.force && body.version !== pages[0].version) {
    const latest = await sql("select * from scrapbook_pages where id = $1", [pageId]);
    return json({ error: "Someone else saved this page.", page: latest[0] }, 409);
  }
  await sql(
    `update scrapbook_pages set
      title = coalesce($3, title),
      trip_day = case when $4::boolean then $5 else trip_day end,
      page_date = case when $6::boolean then $7::date else page_date end,
      background = coalesce($8, background),
      objects = coalesce($9::jsonb, objects),
      version = version + 1,
      updated_by = $10,
      updated_at = now()
     where id = $1 and group_id = $2`,
    [
      pageId,
      id,
      body.title?.trim() || null,
      body.tripDay !== undefined,
      body.tripDay,
      body.pageDate !== undefined,
      body.pageDate,
      body.background ?? null,
      body.objects ? JSON.stringify(body.objects) : null,
      viewer.sub,
    ],
  );
  const saved = await sql("select * from scrapbook_pages where id = $1", [pageId]);
  return json({ page: saved[0] });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string; pageId: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id, pageId } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  await sql("delete from scrapbook_pages where id = $1 and group_id = $2", [pageId, id]);
  return json({ ok: true });
}
