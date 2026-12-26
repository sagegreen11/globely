import { destinationById } from "@/data/destinations";
import { json, memberRole, newId, notifyGroup, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

async function closeIfDue(groupId: string) {
  await sql(
    `update polls set status = 'closed', closed_at = now()
     where group_id = $1 and status = 'open' and deadline is not null and deadline <= now()`,
    [groupId],
  );
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  await closeIfDue(id);
  const polls = await sql<{ id: string; anonymous: boolean; status: string }>(
    "select * from polls where group_id = $1 order by created_at desc",
    [id],
  );
  const detailed = [];
  for (const poll of polls) {
    const options = await sql<{ id: string; destination_id: string | null; name: string; photo: string; description: string }>(
      "select * from poll_options where poll_id = $1 order by sort_order",
      [poll.id],
    );
    const votes = await sql<{ option_id: string; voter_sub: string }>(
      "select option_id, voter_sub from poll_votes where poll_id = $1",
      [poll.id],
    );
    const counts = options.map((option) => ({
      ...option,
      votes: votes.filter((vote) => vote.option_id === option.id).length,
      destination: option.destination_id ? destinationById(option.destination_id) ?? null : null,
    }));
    const mine = votes.find((vote) => vote.voter_sub === viewer.sub)?.option_id ?? null;
    const winner = [...counts].sort((a, b) => b.votes - a.votes)[0] ?? null;
    const total = votes.length;
    detailed.push({
      ...poll,
      options: counts,
      myVote: mine,
      total,
      winner: poll.status === "closed" ? winner : null,
      voters: poll.anonymous || poll.status !== "closed" ? [] : votes,
    });
  }
  return json({ polls: detailed, me: viewer.sub });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  const role = await memberRole(id, viewer.sub, viewer.stage);
  if (!role) return json({ error: "You are not in this group." }, 403);
  await closeIfDue(id);
  const body = (await request.json()) as {
    action?: string;
    title?: string;
    deadline?: string;
    anonymous?: boolean;
    allowChange?: boolean;
    destinationIds?: string[];
    pollId?: string;
    optionId?: string;
  };
  if (body.action === "vote" && body.pollId && body.optionId) {
    const polls = await sql<{ status: string; allow_change: boolean; group_id: string }>(
      "select status, allow_change, group_id from polls where id = $1",
      [body.pollId],
    );
    const poll = polls[0];
    if (!poll || poll.group_id !== id || poll.status !== "open") return json({ error: "This poll is closed." }, 400);
    const option = await sql("select 1 from poll_options where id = $1 and poll_id = $2", [body.optionId, body.pollId]);
    if (!option.length) return json({ error: "Unknown option." }, 400);
    const existing = await sql("select option_id from poll_votes where poll_id = $1 and voter_sub = $2", [
      body.pollId,
      viewer.sub,
    ]);
    if (existing.length && !poll.allow_change) return json({ error: "Votes cannot be changed on this poll." }, 400);
    await sql(
      `insert into poll_votes (poll_id, option_id, voter_sub) values ($1, $2, $3)
       on conflict (poll_id, voter_sub) do update set option_id = excluded.option_id, created_at = now()`,
      [body.pollId, body.optionId, viewer.sub],
    );
    return json({ ok: true });
  }
  if (body.action === "close" && body.pollId) {
    if (role !== "creator") return json({ error: "Only the creator can close a poll." }, 403);
    await sql("update polls set status = 'closed', closed_at = now() where id = $1 and group_id = $2", [
      body.pollId,
      id,
    ]);
    const tallies = await sql<{ destination_id: string | null; votes: string }>(
      `select o.destination_id, count(v.voter_sub)::text as votes
       from poll_options o
       left join poll_votes v on v.option_id = o.id
       where o.poll_id = $1
       group by o.id, o.destination_id, o.sort_order
       order by count(v.voter_sub) desc, o.sort_order
       limit 1`,
      [body.pollId],
    );
    if (tallies[0]?.destination_id) {
      await sql("update groups set destination_id = $2 where id = $1 and destination_id is null", [
        id,
        tallies[0].destination_id,
      ]);
    }
    await notifyGroup(viewer.stage, id, viewer.sub, "poll", "A destination poll just closed.");
    return json({ ok: true });
  }
  const title = body.title?.trim() ?? "";
  const destinationIds = (body.destinationIds ?? []).filter(Boolean);
  if (title.length < 2 || destinationIds.length < 2) return json({ error: "Add a title and at least two places." }, 400);
  const pollId = newId();
  await sql(
    `insert into polls (id, group_id, title, deadline, anonymous, allow_change, created_by)
     values ($1,$2,$3,$4,$5,$6,$7)`,
    [
      pollId,
      id,
      title,
      body.deadline || null,
      Boolean(body.anonymous),
      body.allowChange !== false,
      viewer.sub,
    ],
  );
  let order = 0;
  for (const destinationId of destinationIds) {
    const destination = destinationById(destinationId);
    if (!destination) continue;
    await sql(
      `insert into poll_options (id, poll_id, destination_id, name, photo, description, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [newId(), pollId, destination.id, destination.name, destination.photo, destination.blurb, order],
    );
    order += 1;
  }
  await notifyGroup(viewer.stage, id, viewer.sub, "poll", `${viewer.profile.display_name} opened “${title}”.`);
  return json({ id: pollId });
}
