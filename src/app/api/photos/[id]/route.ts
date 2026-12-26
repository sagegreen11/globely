import { requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const rows = await sql<{ mime: string; bytes: Buffer; owner_sub: string; group_id: string | null; stage: string }>(
    "select mime, bytes, owner_sub, group_id, stage from photos where id = $1",
    [id],
  );
  const photo = rows[0];
  if (!photo || photo.stage !== viewer.stage) return new Response("Not found", { status: 404 });
  if (photo.group_id) {
    const member = await sql("select 1 from group_members where group_id = $1 and sub = $2", [
      photo.group_id,
      viewer.sub,
    ]);
    if (!member.length && photo.owner_sub !== viewer.sub) return new Response("Not found", { status: 404 });
  }
  const body = Buffer.isBuffer(photo.bytes) ? photo.bytes : Buffer.from(photo.bytes as unknown as Uint8Array);
  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": photo.mime,
      "cache-control": "private, max-age=3600",
    },
  });
}
