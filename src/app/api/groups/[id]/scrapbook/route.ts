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
        { id: "map-start", kind: "sticker", stickerId: "map", x: 360, y: -8, w: 340, h: 250, rotation: 8, z: 1 },
        { id: "tape-start", kind: "tape", x: 24, y: 8, w: 230, h: 36, rotation: -14, z: 2 },
        { id: "note-start", kind: "note", x: 18, y: 40, w: 300, h: 110, rotation: -4, z: 4, text: "tape the first photograph here", bg: "#fff8ea", font: "hand", fontSize: 32, color: "#493528" },
        { id: "shell-start", kind: "sticker", stickerId: "shell", x: -16, y: 156, w: 250, h: 250, rotation: -14, z: 8 },
        { id: "stamp-start", kind: "sticker", stickerId: "stamp", x: 468, y: 176, w: 250, h: 250, rotation: 11, z: 9 },
        { id: "heart-start", kind: "sticker", stickerId: "heart", x: 214, y: 132, w: 250, h: 250, rotation: 8, z: 12 },
        { id: "compass-start", kind: "sticker", stickerId: "compass", x: 24, y: 368, w: 260, h: 260, rotation: -8, z: 10 },
        { id: "caption-start", kind: "caption", x: 248, y: 400, w: 290, h: 90, rotation: -2, z: 6, text: "the day starts here", font: "hand", fontSize: 36, color: "#493528", align: "center", bg: "rgba(255,253,247,0.92)" },
        { id: "sun-start", kind: "sticker", stickerId: "sun", x: -6, y: 568, w: 240, h: 240, rotation: -8, z: 11 },
        { id: "flower-start", kind: "sticker", stickerId: "flower", x: 468, y: 478, w: 250, h: 250, rotation: 14, z: 7 },
        { id: "pass-start", kind: "sticker", stickerId: "pass", x: 214, y: 628, w: 330, h: 180, rotation: -5, z: 13 },
        { id: "post-start", kind: "sticker", stickerId: "postmark", x: 14, y: 748, w: 220, h: 180, rotation: -7, z: 14 },
        { id: "plane-start", kind: "sticker", stickerId: "plane", x: 498, y: 708, w: 210, h: 190, rotation: 14, z: 15 },
      ]),
    ],
  );
  return json({ id: pageId });
}
