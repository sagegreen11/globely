import { json, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const saved = await sql<{ destination_id: string }>(
    "select destination_id from saved_destinations where sub = $1 and stage = $2",
    [viewer.sub, viewer.stage],
  );
  return json({ saved: saved.map((row) => row.destination_id) });
}

export async function POST(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json()) as { destinationId?: string; groupId?: string };
  const destinationId = body.destinationId?.trim() ?? "";
  if (!destinationId) return json({ error: "Missing destination." }, 400);
  if (body.groupId) {
    const member = await sql(
      `select 1 from group_members m join groups g on g.id = m.group_id
       where m.group_id = $1 and m.sub = $2 and g.stage = $3`,
      [body.groupId, viewer.sub, viewer.stage],
    );
    if (!member.length) return json({ error: "You are not in this group." }, 403);
    await sql(
      `insert into group_destinations (group_id, destination_id, shared_by)
       values ($1, $2, $3) on conflict do nothing`,
      [body.groupId, destinationId, viewer.sub],
    );
    return json({ ok: true });
  }
  await sql(
    `insert into saved_destinations (sub, stage, destination_id) values ($1, $2, $3)
     on conflict do nothing`,
    [viewer.sub, viewer.stage, destinationId],
  );
  return json({ ok: true });
}

export async function DELETE(request: Request) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const body = (await request.json()) as { destinationId?: string };
  await sql("delete from saved_destinations where sub = $1 and stage = $2 and destination_id = $3", [
    viewer.sub,
    viewer.stage,
    body.destinationId ?? "",
  ]);
  return json({ ok: true });
}
