import { json, memberRole, newId, notifyGroup, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const messages = await sql(
    `select m.*, p.display_name, p.photo_id, p.username
     from messages m
     join profiles p on p.sub = m.sender_sub and p.stage = $2
     where m.group_id = $1
     order by m.created_at asc
     limit 300`,
    [id, viewer.stage],
  );
  const reactions = await sql<{ message_id: string; sub: string; emoji: string }>(
    `select r.message_id, r.sub, r.emoji from message_reactions r
     join messages m on m.id = r.message_id where m.group_id = $1`,
    [id],
  );
  const typing = await sql<{ sub: string; display_name: string }>(
    `select t.sub, p.display_name from typing t
     join profiles p on p.sub = t.sub and p.stage = $2
     where t.group_id = $1 and t.sub <> $3 and t.updated_at > now() - interval '6 seconds'`,
    [id, viewer.stage, viewer.sub],
  );
  const reads = await sql(
    "select sub, last_read_at from message_reads where group_id = $1",
    [id],
  );
  await sql(
    `insert into message_reads (group_id, sub, last_read_at) values ($1, $2, now())
     on conflict (group_id, sub) do update set last_read_at = now()`,
    [id, viewer.sub],
  );
  return json({ messages, reactions, typing, reads, me: viewer.sub });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as {
    action?: string;
    body?: string;
    replyTo?: string;
    kind?: string;
    payload?: unknown;
    messageId?: string;
    emoji?: string;
    pinned?: boolean;
  };
  if (body.action === "typing") {
    await sql(
      `insert into typing (group_id, sub, updated_at) values ($1, $2, now())
       on conflict (group_id, sub) do update set updated_at = now()`,
      [id, viewer.sub],
    );
    return json({ ok: true });
  }
  if (body.action === "react" && body.messageId && body.emoji) {
    const existing = await sql(
      "select 1 from message_reactions where message_id = $1 and sub = $2 and emoji = $3",
      [body.messageId, viewer.sub, body.emoji],
    );
    if (existing.length) {
      await sql("delete from message_reactions where message_id = $1 and sub = $2 and emoji = $3", [
        body.messageId,
        viewer.sub,
        body.emoji,
      ]);
    } else {
      await sql("insert into message_reactions (message_id, sub, emoji) values ($1, $2, $3)", [
        body.messageId,
        viewer.sub,
        body.emoji.slice(0, 8),
      ]);
    }
    return json({ ok: true });
  }
  if (body.action === "edit" && body.messageId) {
    await sql(
      `update messages set body = $3, edited_at = now()
       where id = $1 and group_id = $2 and sender_sub = $4 and deleted_at is null`,
      [body.messageId, id, body.body?.trim() ?? "", viewer.sub],
    );
    return json({ ok: true });
  }
  if (body.action === "delete" && body.messageId) {
    await sql(
      `update messages set deleted_at = now(), body = ''
       where id = $1 and group_id = $2 and (sender_sub = $3 or $4 = 'creator')`,
      [body.messageId, id, viewer.sub, await memberRole(id, viewer.sub, viewer.stage)],
    );
    return json({ ok: true });
  }
  if (body.action === "pin" && body.messageId) {
    await sql("update messages set pinned = $3 where id = $1 and group_id = $2", [
      body.messageId,
      id,
      Boolean(body.pinned),
    ]);
    return json({ ok: true });
  }
  const text = body.body?.trim() ?? "";
  const kind = body.kind || "text";
  if (!text && kind === "text") return json({ error: "Write a message." }, 400);
  const messageId = newId();
  await sql(
    `insert into messages (id, group_id, sender_sub, body, reply_to, kind, payload)
     values ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
    [messageId, id, viewer.sub, text, body.replyTo ?? null, kind, JSON.stringify(body.payload ?? {})],
  );
  await notifyGroup(viewer.stage, id, viewer.sub, "message", `${viewer.profile.display_name} sent a message.`);
  return json({ id: messageId });
}
