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
    [newId(), id, viewer.sub, JSON.stringify([
      { id: "tape-a", kind: "tape", x: 36, y: 28, w: 168, h: 30, rotation: -10, z: 2 },
      { id: "note-a", kind: "note", x: 48, y: 64, w: 300, h: 120, rotation: -3, z: 4, text: "start with one day you want to remember", bg: "#d5e6ef", font: "hand", fontSize: 28, color: "#1e3a4c" },
      { id: "caption-a", kind: "caption", x: 48, y: 220, w: 340, h: 80, rotation: -2, z: 6, text: "the trip starts here", font: "hand", fontSize: 32, color: "#493528", align: "center", bg: "rgba(255,253,247,0.92)" },
      { id: "shell-a", kind: "sticker", stickerId: "shell", x: 430, y: 210, w: 140, h: 140, rotation: 12, z: 8 },
      { id: "pass-a", kind: "sticker", stickerId: "pass", x: 248, y: 360, w: 200, h: 128, rotation: -5, z: 13 },
    ])],
  );
  return json({ id, inviteCode: code });
}
