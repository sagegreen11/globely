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
     values ($1,$2,$3,$4,$5,$6,$8::jsonb,$7)`,
    [
      pageId,
      id,
      body.title?.trim() || "Untitled page",
      body.tripDay ?? null,
      body.pageDate || null,
      body.background || "lined",
      viewer.sub,
      JSON.stringify([
        { id: "tape-start", kind: "tape", x: 36, y: 28, w: 168, h: 30, rotation: -10, z: 2 },
        { id: "note-start", kind: "note", x: 48, y: 64, w: 300, h: 120, rotation: -3, z: 4, text: "tape the first photograph here", bg: "#d5e6ef", font: "hand", fontSize: 28, color: "#1e3a4c" },
        { id: "shell-start", kind: "sticker", stickerId: "shell", x: 430, y: 48, w: 150, h: 150, rotation: 12, z: 8 },
        { id: "caption-start", kind: "caption", x: 120, y: 240, w: 340, h: 80, rotation: -2, z: 6, text: "the day starts here", font: "hand", fontSize: 32, color: "#493528", align: "center", bg: "rgba(255,253,247,0.92)" },
        { id: "pass-start", kind: "sticker", stickerId: "pass", x: 250, y: 380, w: 220, h: 140, rotation: -5, z: 13 },
      ]),
    ],
  );
  return json({ id: pageId });
}
