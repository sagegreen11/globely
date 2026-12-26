import { json, newId, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const form = await request.formData();
  const file = form.get("file");
  const groupId = String(form.get("groupId") ?? "");
  if (!(file instanceof File)) return json({ error: "Choose a photo." }, 400);
  if (!ALLOWED.has(file.type)) return json({ error: "Use a JPEG, PNG, WebP, or GIF." }, 400);
  if (file.size > 1_800_000) return json({ error: "Keep photos under about 1.8 MB." }, 400);
  if (groupId) {
    const member = await sql(
      `select 1 from group_members m join groups g on g.id = m.group_id
       where m.group_id = $1 and m.sub = $2 and g.stage = $3`,
      [groupId, viewer.sub, viewer.stage],
    );
    if (!member.length) return json({ error: "You are not in this group." }, 403);
  }
  const id = newId();
  const bytes = Buffer.from(await file.arrayBuffer());
  await sql(
    "insert into photos (id, owner_sub, stage, group_id, mime, bytes) values ($1, $2, $3, $4, $5, $6)",
    [id, viewer.sub, viewer.stage, groupId || null, file.type, bytes],
  );
  return json({ id, url: `/api/photos/${id}` });
}
