import { inviteCode, json, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const groups = await sql(
    `select g.*, 
      (select count(*) from group_members m where m.group_id = g.id) as member_count
     from groups g join group_members mem on mem.group_id = g.id
     where mem.sub = $1 and g.stage = $2
     order by g.created_at desc`,
    [viewer.sub, viewer.stage],
  );
  return json({ groups });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json()) as {
    name?: string;
    description?: string;
    coverTone?: string;
    pictureId?: string;
    coverId?: string;
  };
  const name = body.name?.trim() ?? "";
  if (name.length < 2) return json({ error: "Give the group a name." }, 400);
  const id = newId();
  let code = inviteCode();
  for (let i = 0; i < 5; i += 1) {
    const clash = await sql("select 1 from groups where stage = $1 and invite_code = $2", [viewer.stage, code]);
    if (!clash.length) break;
    code = inviteCode();
  }
  await sql(
    `insert into groups (id, stage, name, description, creator_sub, invite_code, picture_id, cover_id, cover_tone)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      id,
      viewer.stage,
      name,
      body.description?.trim() ?? "",
      viewer.sub,
      code,
      body.pictureId ?? null,
      body.coverId ?? null,
      body.coverTone || "sand",
    ],
  );
  await sql("insert into group_members (group_id, sub, role) values ($1, $2, 'creator')", [id, viewer.sub]);
  await sql(
    `insert into scrapbook_pages (id, group_id, title, trip_day, background, objects, updated_by)
     values ($1, $2, 'First page', 1, 'lined', $4::jsonb, $3)`,
    [newId(), id, viewer.sub,       JSON.stringify([
      { id: "map-a", kind: "sticker", stickerId: "map", x: 360, y: -8, w: 340, h: 250, rotation: 8, z: 1 },
      { id: "tape-a", kind: "tape", x: 24, y: 8, w: 230, h: 36, rotation: -14, z: 2 },
      { id: "note-a", kind: "note", x: 18, y: 36, w: 300, h: 110, rotation: -5, z: 4, text: "start with one day you want to remember", bg: "#fff8ea", font: "hand", fontSize: 32, color: "#493528" },
      { id: "shell-a", kind: "sticker", stickerId: "shell", x: -16, y: 150, w: 250, h: 250, rotation: -16, z: 8 },
      { id: "stamp-a", kind: "sticker", stickerId: "stamp", x: 468, y: 168, w: 250, h: 250, rotation: 12, z: 9 },
      { id: "heart-a", kind: "sticker", stickerId: "heart", x: 214, y: 128, w: 250, h: 250, rotation: 8, z: 12 },
      { id: "compass-a", kind: "sticker", stickerId: "compass", x: 28, y: 360, w: 260, h: 260, rotation: -8, z: 10 },
      { id: "caption-a", kind: "caption", x: 250, y: 390, w: 280, h: 90, rotation: -3, z: 6, text: "the trip starts here", font: "hand", fontSize: 36, color: "#493528", align: "center", bg: "rgba(255,253,247,0.92)" },
      { id: "sun-a", kind: "sticker", stickerId: "sun", x: -8, y: 560, w: 240, h: 240, rotation: -8, z: 11 },
      { id: "flower-a", kind: "sticker", stickerId: "flower", x: 470, y: 470, w: 250, h: 250, rotation: 14, z: 7 },
      { id: "pass-a", kind: "sticker", stickerId: "pass", x: 210, y: 620, w: 330, h: 180, rotation: -6, z: 13 },
      { id: "tape-b", kind: "tape", x: 48, y: 820, w: 220, h: 36, rotation: 8, z: 16 },
      { id: "post-a", kind: "sticker", stickerId: "postmark", x: 12, y: 740, w: 220, h: 180, rotation: -8, z: 14 },
      { id: "plane-a", kind: "sticker", stickerId: "plane", x: 500, y: 700, w: 210, h: 190, rotation: 16, z: 15 },
      { id: "camera-a", kind: "sticker", stickerId: "camera", x: 268, y: 780, w: 250, h: 160, rotation: -4, z: 17 },
    ])],
  );
  return json({ id, inviteCode: code });
}
