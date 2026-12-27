import { balances, CATEGORIES, customSplitsMatch, destinationById, equalSplit, money, normalizeCategory } from "@globe/shared";
import { dataErrorMessage } from "./errors";
import { awardBadge, notifyTrip } from "./data";
import { newId } from "./ids";
import { supabase } from "./supabase";

function client() {
  if (!supabase) throw new Error("Supabase is not connected.");
  return supabase;
}

function fail(error: { message: string } | null): never {
  throw new Error(dataErrorMessage(error));
}

export async function listRows(table: string, groupId: string, order = "created_at") {
  const result = await client().from(table).select("*").eq("group_id", groupId).order(order, { ascending: true });
  if (result.error) fail(result.error);
  return result.data ?? [];
}

export async function insertRow(table: string, row: Record<string, unknown>) {
  const result = await client().from(table).insert(row);
  if (result.error) fail(result.error);
}

export async function updateRow(table: string, id: string, patch: Record<string, unknown>) {
  const result = await client().from(table).update(patch).eq("id", id);
  if (result.error) fail(result.error);
}

export async function deleteRow(table: string, id: string) {
  const result = await client().from(table).delete().eq("id", id);
  if (result.error) fail(result.error);
}

export async function loadItinerary(groupId: string) {
  return listRows("itinerary_items", groupId, "day");
}

export async function addItinerary(groupId: string, userId: string, item: { title: string; day: string; start_time: string; location: string; notes: string }) {
  if (!item.title.trim()) throw new Error("Name the activity.");
  await insertRow("itinerary_items", {
    group_id: groupId,
    created_by: userId,
    title: item.title.trim(),
    day: item.day || null,
    start_time: item.start_time,
    location: item.location,
    notes: item.notes,
  });
  await awardBadge("itinerary-stop", groupId);
  await notifyTrip(groupId, "plan", `A stop was added: ${item.title.trim()}.`);
}

export async function loadBudget(groupId: string, userId: string) {
  const group = await client().from("groups").select("savings_goal, trip_budget, destination_id").eq("id", groupId).maybeSingle();
  if (group.error) fail(group.error);
  const members = await client().from("group_members").select("user_id").eq("group_id", groupId);
  if (members.error) fail(members.error);
  const ids = (members.data ?? []).map((row) => row.user_id as string);
  const profiles = ids.length ? await client().from("profiles").select("id, display_name").in("id", ids) : { data: [], error: null };
  if (profiles.error) fail(profiles.error);
  const [contributions, allowance, personal, expenses, splits, reports, confirmations, limits] = await Promise.all([
    client().from("contributions").select("*").eq("group_id", groupId).order("created_at", { ascending: false }),
    client().from("member_budgets").select("*").eq("group_id", groupId).eq("user_id", userId).maybeSingle(),
    client().from("personal_expenses").select("*").eq("group_id", groupId).eq("user_id", userId).order("created_at", { ascending: false }),
    client().from("expenses").select("*").eq("group_id", groupId).order("created_at", { ascending: false }),
    client().from("expense_splits").select("*"),
    client().from("payment_reports").select("*").eq("group_id", groupId).order("created_at", { ascending: false }),
    client().from("payment_confirmations").select("*"),
    client().from("budget_limits").select("*").eq("group_id", groupId),
  ]);
  for (const result of [contributions, allowance, personal, expenses, splits, reports, confirmations, limits]) {
    if (result.error) fail(result.error);
  }
  const expenseIds = new Set((expenses.data ?? []).map((row) => row.id as string));
  const splitRows = (splits.data ?? []).filter((row) => expenseIds.has(row.expense_id as string));
  const expenseViews = (expenses.data ?? []).map((expense) => ({
    ...expense,
    amount: money(expense.amount),
    category: normalizeCategory(String(expense.category)),
    splits: splitRows
      .filter((split) => split.expense_id === expense.id)
      .map((split) => ({ sub: split.user_id as string, amount: money(split.amount) })),
  }));
  const verified = (reports.data ?? [])
    .filter((report) => report.status === "verified")
    .map((report) => ({
      sender_sub: report.sender_id as string,
      recipient_sub: report.recipient_id as string,
      amount: money(report.amount),
    }));
  const spent = money(expenseViews.reduce((sum, expense) => sum + expense.amount, 0));
  const tripBudget = money(group.data?.trip_budget ?? 0);
  const goal = money(group.data?.savings_goal ?? 0);
  const contributed = money((contributions.data ?? []).reduce((sum, row) => sum + Number(row.amount), 0));
  const names = new Map((profiles.data ?? []).map((row) => [row.id as string, row.display_name as string]));
  return {
    goal,
    contributed,
    remaining: money(Math.max(0, goal - contributed)),
    percent: goal > 0 ? Math.min(100, Math.round((contributed / goal) * 100)) : 0,
    tripBudget,
    spent,
    tripRemaining: money(Math.max(0, tripBudget - spent)),
    tripPercent: tripBudget > 0 ? Math.min(100, Math.round((spent / tripBudget) * 100)) : 0,
    members: ids.map((id) => ({ sub: id, display_name: names.get(id) ?? "Traveler" })),
    contributions: contributions.data ?? [],
    allowance: money(allowance.data?.allowance ?? 0),
    personal: personal.data ?? [],
    expenses: expenseViews,
    reports: reports.data ?? [],
    confirmations: confirmations.data ?? [],
    limits: limits.data ?? [],
    categories: [...CATEGORIES],
    balances: balances(
      ids,
      expenseViews.map((expense) => ({ paid_by: expense.paid_by as string, splits: expense.splits })),
      verified,
    ),
    comparison: ["amalfi", "lisbon", "kyoto"].map((id) => {
      const place = destinationById(id);
      const costs = place?.costs ?? { stay: 0, move: 0, food: 0, play: 0, other: 0 };
      const total = costs.stay + costs.move + costs.food + costs.play + costs.other;
      return { id, name: place?.name ?? id, ...costs, total, perMember: money(total / Math.max(1, ids.length)) };
    }),
  };
}

export async function addExpense(input: {
  groupId: string;
  userId: string;
  amount: number;
  category: string;
  note: string;
  paidBy: string;
  splitType: "equal" | "custom";
  memberIds: string[];
  custom?: { sub: string; amount: number }[];
  destinationId?: string | null;
}) {
  const amount = money(input.amount);
  if (amount <= 0) throw new Error("Enter an amount greater than zero.");
  const splits = input.splitType === "custom" ? input.custom ?? [] : equalSplit(amount, input.memberIds);
  if (input.splitType === "custom" && !customSplitsMatch(amount, splits)) {
    throw new Error("Custom splits need to add up to the expense.");
  }
  const id = newId();
  await insertRow("expenses", {
    id,
    group_id: input.groupId,
    amount,
    category: normalizeCategory(input.category),
    paid_by: input.paidBy,
    split_type: input.splitType,
    note: input.note,
    created_by: input.userId,
    destination_id: input.destinationId ?? null,
  });
  const splitInsert = await client().from("expense_splits").insert(
    splits.map((split) => ({ expense_id: id, user_id: split.sub, amount: split.amount })),
  );
  if (splitInsert.error) fail(splitInsert.error);
  await awardBadge("expense-logged", input.groupId);
  await notifyTrip(input.groupId, "budget", "A shared expense was added.");
}

export { newId };
