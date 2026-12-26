// Copied from src/lib/money.ts. The web app keeps its own copy until the later bridge.
export const CATEGORIES = [
  "flights",
  "accommodation",
  "food",
  "transportation",
  "activities",
  "shopping",
  "other",
] as const;

export function normalizeCategory(value: string): string {
  if (value === "food and dining") return "food";
  if (value === "activities and entertainment") return "activities";
  return CATEGORIES.includes(value as (typeof CATEGORIES)[number]) ? value : "other";
}

export function money(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
}

export type Split = { sub: string; amount: number };

export function equalSplit(amount: number, members: string[]): Split[] {
  if (members.length === 0) return [];
  const cents = Math.round(amount * 100);
  const base = Math.floor(cents / members.length);
  let rest = cents - base * members.length;
  return members.map((sub) => {
    const extra = rest > 0 ? 1 : 0;
    rest -= extra;
    return { sub, amount: (base + extra) / 100 };
  });
}

export function balances(
  members: string[],
  expenses: { paid_by: string; splits: Split[] }[],
  payments: { sender_sub: string; recipient_sub: string; amount: number }[],
) {
  const net = new Map(members.map((sub) => [sub, 0]));
  for (const expense of expenses) {
    net.set(expense.paid_by, (net.get(expense.paid_by) ?? 0) + expense.splits.reduce((sum, split) => sum + split.amount, 0));
    for (const split of expense.splits) {
      net.set(split.sub, (net.get(split.sub) ?? 0) - split.amount);
    }
  }
  for (const payment of payments) {
    net.set(payment.sender_sub, (net.get(payment.sender_sub) ?? 0) + payment.amount);
    net.set(payment.recipient_sub, (net.get(payment.recipient_sub) ?? 0) - payment.amount);
  }
  return members.map((sub) => ({ sub, net: money(net.get(sub) ?? 0) }));
}
