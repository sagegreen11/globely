import { balances, CATEGORIES, equalSplit, money, normalizeCategory } from "@/lib/money";
import { destinationById } from "@/data/destinations";
import { json, memberRole, newId, notifyGroup, requireViewer } from "@/lib/session";
import { sql } from "@/lib/db";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const groups = await sql<{ savings_goal: string; trip_budget: string; destination_id: string | null }>(
    "select savings_goal, trip_budget, destination_id from groups where id = $1",
    [id],
  );
  const members = await sql<{ sub: string; display_name: string }>(
    `select m.sub, p.display_name from group_members m
     join profiles p on p.sub = m.sub and p.stage = $2 where m.group_id = $1`,
    [id, viewer.stage],
  );
  const contributions = await sql("select * from contributions where group_id = $1 order by created_at desc", [id]);
  const allowances = await sql("select sub, allowance from member_budgets where group_id = $1", [id]);
  const personal = await sql("select * from personal_expenses where group_id = $1 order by created_at desc", [id]);
  const expenses = await sql<{
    id: string;
    amount: string;
    category: string;
    paid_by: string;
    split_type: string;
    note: string;
    created_at: string;
    destination_id: string | null;
  }>("select * from expenses where group_id = $1 order by created_at desc", [id]);
  const splits = await sql<{ expense_id: string; sub: string; amount: string }>(
    `select s.* from expense_splits s join expenses e on e.id = s.expense_id where e.group_id = $1`,
    [id],
  );
  const reports = await sql("select * from payment_reports where group_id = $1 order by created_at desc", [id]);
  const confirmations = await sql<{ report_id: string; sub: string }>(
    `select c.* from payment_confirmations c join payment_reports r on r.id = c.report_id where r.group_id = $1`,
    [id],
  );
  const limits = await sql<{ category: string; amount: string }>(
    "select category, amount from budget_limits where group_id = $1",
    [id],
  );
  const verified = (reports as { id: string; status: string; sender_sub: string; recipient_sub: string; amount: string }[])
    .filter((report) => report.status === "verified")
    .map((report) => ({
      sender_sub: report.sender_sub,
      recipient_sub: report.recipient_sub,
      amount: money(report.amount),
    }));
  const expenseViews = expenses.map((expense) => ({
    ...expense,
    amount: money(expense.amount),
    category: normalizeCategory(expense.category),
    splits: splits.filter((split) => split.expense_id === expense.id).map((split) => ({ sub: split.sub, amount: money(split.amount) })),
  }));
  const spent = money(expenseViews.reduce((sum, expense) => sum + expense.amount, 0));
  const tripBudget = money(groups[0]?.trip_budget ?? 0);
  const byCategory = CATEGORIES.map((category) => {
    const total = money(expenseViews.filter((expense) => expense.category === category).reduce((sum, expense) => sum + expense.amount, 0));
    const limit = money(limits.find((row) => row.category === category)?.amount ?? 0);
    return { category, total, limit, remaining: money(Math.max(limit - total, 0)), percent: limit > 0 ? Math.min(100, Math.round((total / limit) * 100)) : 0 };
  });
  const byDestination = [...new Set(expenseViews.map((expense) => expense.destination_id || "unassigned"))].map((destinationId) => ({
    destinationId,
    name: destinationId === "unassigned" ? "Unassigned" : destinationById(destinationId)?.name ?? destinationId,
    total: money(expenseViews.filter((expense) => (expense.destination_id || "unassigned") === destinationId).reduce((sum, expense) => sum + expense.amount, 0)),
  }));
  const contributed = money(
    (contributions as { amount: string }[]).reduce((sum, row) => sum + money(row.amount), 0),
  );
  const goal = money(groups[0]?.savings_goal ?? 0);
  const compareIds = new URL(request.url).searchParams.get("compare")?.split(",").filter(Boolean) ?? [];
  const comparison = compareIds
    .map((destinationId) => destinationById(destinationId))
    .filter(Boolean)
    .map((destination) => {
      const total =
        destination!.costs.stay + destination!.costs.move + destination!.costs.food + destination!.costs.play + destination!.costs.other;
      return {
        id: destination!.id,
        name: destination!.name,
        accommodation: destination!.costs.stay,
        transportation: destination!.costs.move,
        food: destination!.costs.food,
        activities: destination!.costs.play,
        other: destination!.costs.other,
        total,
        perMember: money(total / Math.max(members.length, 1)),
      };
    });
  return json({
    goal,
    contributed,
    remaining: money(Math.max(goal - contributed, 0)),
    percent: goal > 0 ? Math.min(100, Math.round((contributed / goal) * 100)) : 0,
    tripBudget,
    spent,
    tripRemaining: money(tripBudget - spent),
    tripPercent: tripBudget > 0 ? Math.min(100, Math.round((spent / tripBudget) * 100)) : 0,
    byCategory,
    byDestination,
    limits: Object.fromEntries(limits.map((row) => [row.category, money(row.amount)])),
    members,
    contributions,
    allowances,
    personal,
    expenses: expenseViews,
    reports,
    confirmations,
    balances: balances(
      members.map((member) => member.sub),
      expenseViews.map((expense) => ({ paid_by: expense.paid_by, splits: expense.splits })),
      verified,
    ),
    categories: CATEGORIES,
    comparison,
    me: viewer.sub,
    destinationId: groups[0]?.destination_id ?? null,
  });
}

async function writeSplits(expenseId: string, amount: number, splitType: string, splitters: string[], custom: Record<string, number>) {
  let splits = equalSplit(amount, splitters);
  if (splitType === "custom") {
    splits = splitters.map((sub) => ({ sub, amount: money(custom[sub]) }));
    const sum = money(splits.reduce((total, split) => total + split.amount, 0));
    if (Math.abs(sum - amount) > 0.02) return "Custom shares must add up to the expense.";
  }
  await sql("delete from expense_splits where expense_id = $1", [expenseId]);
  for (const split of splits) {
    await sql("insert into expense_splits (expense_id, sub, amount) values ($1,$2,$3)", [expenseId, split.sub, split.amount]);
  }
  return null;
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await requireViewer(request);
  if (viewer instanceof Response) return viewer;
  const { id } = await context.params;
  if (!(await memberRole(id, viewer.sub, viewer.stage))) return json({ error: "You are not in this group." }, 403);
  const body = (await request.json()) as Record<string, unknown>;
  const action = String(body.action ?? "");
  const members = await sql<{ sub: string }>("select sub from group_members where group_id = $1", [id]);
  const memberIds = members.map((member) => member.sub);

  if (action === "goal") {
    const role = await memberRole(id, viewer.sub, viewer.stage);
    if (role !== "creator") return json({ error: "Only the creator can set the shared goal." }, 403);
    await sql("update groups set savings_goal = $2 where id = $1", [id, money(body.amount)]);
    return json({ ok: true });
  }
  if (action === "tripBudget") {
    await sql("update groups set trip_budget = $2 where id = $1", [id, money(body.amount)]);
    return json({ ok: true });
  }
  if (action === "limit") {
    const category = normalizeCategory(String(body.category ?? "other"));
    await sql(
      `insert into budget_limits (group_id, category, amount) values ($1,$2,$3)
       on conflict (group_id, category) do update set amount = excluded.amount`,
      [id, category, money(body.amount)],
    );
    return json({ ok: true });
  }
  if (action === "contribute") {
    const amount = money(body.amount);
    if (amount <= 0) return json({ error: "Enter an amount." }, 400);
    await sql("insert into contributions (id, group_id, sub, amount, note) values ($1,$2,$3,$4,$5)", [
      newId(),
      id,
      viewer.sub,
      amount,
      String(body.note ?? ""),
    ]);
    return json({ ok: true });
  }
  if (action === "allowance") {
    await sql(
      `insert into member_budgets (group_id, sub, allowance) values ($1,$2,$3)
       on conflict (group_id, sub) do update set allowance = excluded.allowance`,
      [id, viewer.sub, money(body.amount)],
    );
    return json({ ok: true });
  }
  if (action === "personal") {
    const amount = money(body.amount);
    if (amount <= 0) return json({ error: "Enter an amount." }, 400);
    await sql(
      "insert into personal_expenses (id, group_id, sub, amount, category, note) values ($1,$2,$3,$4,$5,$6)",
      [newId(), id, viewer.sub, amount, normalizeCategory(String(body.category ?? "other")), String(body.note ?? "")],
    );
    return json({ ok: true });
  }
  if (action === "expense" || action === "edit") {
    const amount = money(body.amount);
    const paidBy = String(body.paidBy ?? "");
    const splitType = body.splitType === "custom" ? "custom" : "equal";
    const splitters = Array.isArray(body.splitters) ? body.splitters.map(String).filter((sub) => memberIds.includes(sub)) : memberIds;
    if (amount <= 0 || !memberIds.includes(paidBy) || splitters.length === 0) {
      return json({ error: "Check the amount, payer, and who splits." }, 400);
    }
    const category = normalizeCategory(String(body.category ?? "other"));
    const destinationId = body.destinationId ? String(body.destinationId) : null;
    const note = String(body.note ?? "");
    const custom = (body.custom ?? {}) as Record<string, number>;
    if (action === "edit") {
      const expenseId = String(body.expenseId ?? "");
      const existing = await sql("select id from expenses where id = $1 and group_id = $2", [expenseId, id]);
      if (!existing.length) return json({ error: "Expense not found." }, 404);
      await sql(
        "update expenses set amount = $3, category = $4, paid_by = $5, split_type = $6, note = $7, destination_id = $8 where id = $1 and group_id = $2",
        [expenseId, id, amount, category, paidBy, splitType, note, destinationId],
      );
      const splitError = await writeSplits(expenseId, amount, splitType, splitters, custom);
      if (splitError) return json({ error: splitError }, 400);
      return json({ id: expenseId });
    }
    const expenseId = newId();
    await sql(
      `insert into expenses (id, group_id, amount, category, paid_by, split_type, note, created_by, destination_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [expenseId, id, amount, category, paidBy, splitType, note, viewer.sub, destinationId],
    );
    const splitError = await writeSplits(expenseId, amount, splitType, splitters, custom);
    if (splitError) {
      await sql("delete from expense_splits where expense_id = $1", [expenseId]);
      await sql("delete from expenses where id = $1", [expenseId]);
      return json({ error: splitError }, 400);
    }
    return json({ id: expenseId });
  }
  if (action === "delete") {
    const expenseId = String(body.expenseId ?? "");
    await sql("delete from expense_splits where expense_id = $1", [expenseId]);
    await sql("delete from expenses where id = $1 and group_id = $2", [expenseId, id]);
    return json({ ok: true });
  }
  if (action === "report") {
    const amount = money(body.amount);
    const sender = String(body.sender ?? "");
    const recipient = String(body.recipient ?? "");
    if (amount <= 0 || !memberIds.includes(sender) || !memberIds.includes(recipient) || sender === recipient) {
      return json({ error: "Choose two different members and an amount." }, 400);
    }
    const reportId = newId();
    await sql(
      `insert into payment_reports (id, group_id, sender_sub, recipient_sub, amount, expense_id, reporter_sub, status)
       values ($1,$2,$3,$4,$5,$6,$7,'awaiting')`,
      [reportId, id, sender, recipient, amount, body.expenseId ? String(body.expenseId) : null, viewer.sub],
    );
    await notifyGroup(viewer.stage, id, viewer.sub, "payment", "A repayment is waiting for verification.");
    return json({ id: reportId });
  }
  if (action === "confirm") {
    const reportId = String(body.reportId ?? "");
    const reports = await sql<{ reporter_sub: string; status: string; group_id: string }>(
      "select reporter_sub, status, group_id from payment_reports where id = $1",
      [reportId],
    );
    const report = reports[0];
    if (!report || report.group_id !== id) return json({ error: "Report not found." }, 404);
    if (report.status !== "awaiting") return json({ error: "This report is already settled." }, 400);
    if (report.reporter_sub === viewer.sub) return json({ error: "The reporter cannot confirm their own report." }, 400);
    await sql(
      `insert into payment_confirmations (report_id, sub) values ($1, $2)
       on conflict do nothing`,
      [reportId, viewer.sub],
    );
    const count = await sql<{ count: string }>(
      "select count(*)::text as count from payment_confirmations where report_id = $1",
      [reportId],
    );
    if (Number(count[0]?.count ?? 0) >= 2) {
      await sql("update payment_reports set status = 'verified', verified_at = now() where id = $1", [reportId]);
    }
    return json({ ok: true, confirmations: Number(count[0]?.count ?? 0) });
  }
  return json({ error: "Unknown action." }, 400);
}
