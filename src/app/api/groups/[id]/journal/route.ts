import { json, memberRole, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

const PROMPTS = [
  "What did the light look like this morning?",
  "Which meal would you order again tomorrow?",
  "What small kindness happened in the group today?",
  "Where did you wander when nobody had a plan?",
  "What sound do you want to remember from today?",
  "Which photo almost did not happen?",
];

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const entries = await sql(
    `select j.id, j.group_id, j.sub, j.body, j.entry_date, j.location, j.photo_id, j.caption, j.created_at, p.display_name
     from journal_entries j
     join profiles p on p.sub = j.sub and p.stage = $2
     where j.group_id = $1
     order by j.entry_date desc, j.created_at desc`,
    [id, viewer.stage],
  );
  const day = new Date().getUTCDate();
  const prompts = [0, 1, 2].map((offset) => PROMPTS[(day + offset) % PROMPTS.length]);
  return json({ entries, prompts });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as {
    body?: string;
    entryDate?: string;
    location?: string;
    photoId?: string;
    caption?: string;
  };
  const text = body.body?.trim() ?? "";
  if (!text) return json({ error: "Write a few lines first." }, 400);
  const entryId = newId();
  await sql(
    `insert into journal_entries (id, group_id, sub, body, entry_date, location, photo_id, caption)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [
      entryId,
      id,
      viewer.sub,
      text,
      body.entryDate || new Date().toISOString().slice(0, 10),
      body.location?.trim() ?? "",
      body.photoId ?? null,
      body.caption?.trim() ?? "",
    ],
  );
  return json({ id: entryId });
}
