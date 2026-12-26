import { json, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const notifications = await sql(
    `select id, group_id, kind, body, read, created_at
     from notifications where stage = $1 and sub = $2
     order by created_at desc limit 40`,
    [viewer.stage, viewer.sub],
  );
  return json({ notifications });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  await sql("update notifications set read = true where stage = $1 and sub = $2", [viewer.stage, viewer.sub]);
  return json({ ok: true });
}
