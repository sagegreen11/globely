"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

type Expense = {
  id: string;
  amount: number;
  category: string;
  paid_by: string;
  note: string;
  destination_id: string | null;
  splits: { sub: string; amount: number }[];
};

type Budget = {
  goal: number;
  contributed: number;
  remaining: number;
  percent: number;
  tripBudget: number;
  spent: number;
  tripRemaining: number;
  tripPercent: number;
  byCategory: { category: string; total: number; limit: number; remaining: number; percent: number }[];
  byDestination: { destinationId: string; name: string; total: number }[];
  members: { sub: string; display_name: string }[];
  contributions: { id: string; amount: string; note: string; sub: string }[];
  personal: { id: string; amount: string; category: string; note: string; sub: string }[];
  expenses: Expense[];
  reports: { id: string; sender_sub: string; recipient_sub: string; amount: string; status: string; reporter_sub: string }[];
  confirmations: { report_id: string; sub: string }[];
  balances: { sub: string; net: number }[];
  categories: string[];
  comparison: { id: string; name: string; accommodation: number; transportation: number; food: number; activities: number; other: number; total: number; perMember: number }[];
  me: string;
  destinationId: string | null;
};

const ICONS: Record<string, string> = {
  flights: "✈",
  accommodation: "⌂",
  food: "☕",
  transportation: "⇢",
  activities: "☀",
  shopping: "◇",
  other: "•",
};

export default function BudgetPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Budget | null>(null);
  const [goal, setGoal] = useState("");
  const [tripBudget, setTripBudget] = useState("");
  const [amount, setAmount] = useState("50");
  const [allowance, setAllowance] = useState("400");
  const [category, setCategory] = useState("food");
  const [paidBy, setPaidBy] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("40");
  const [note, setNote] = useState("");
  const [destinationId, setDestinationId] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [limitCategory, setLimitCategory] = useState("food");
  const [limitAmount, setLimitAmount] = useState("200");
  const compare = "amalfi,lisbon,kyoto";
  const [pulse, setPulse] = useState(false);
  const [error, setError] = useState("");

  async function load(query = compare) {
    const next = await api<Budget>(`/api/groups/${id}/budget?compare=${query}`);
    setData(next);
    setGoal(String(next.goal || ""));
    setTripBudget(String(next.tripBudget || ""));
    setPaidBy((current) => current || next.me);
    setDestinationId((current) => current || next.destinationId || "");
  }
  useEffect(() => { load().catch((err: Error) => setError(err.message)); }, [id]);

  const maxCategory = useMemo(() => Math.max(1, ...(data?.byCategory.map((row) => row.total) ?? [1])), [data]);

  if (!data) return <Shell><main className="page">{error || "Opening the budget…"}</main></Shell>;
  const name = (sub: string) => data.members.find((member) => member.sub === sub)?.display_name ?? "Member";
  const fill = Math.max(8, data.percent);

  async function saveExpense(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api(`/api/groups/${id}/budget`, {
        method: "POST",
        body: JSON.stringify({
          action: editing ? "edit" : "expense",
          expenseId: editing,
          amount: Number(expenseAmount),
          category,
          paidBy,
          note,
          destinationId: destinationId || null,
          splitType: "equal",
          splitters: data!.members.map((member) => member.sub),
        }),
      });
      setEditing(null);
      setNote("");
      setExpenseAmount("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the expense.");
    }
  }

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <p className="kicker">trip ledger</p>
        <h1>Budget pages</h1>
        {error ? <p className="notice error">{error}</p> : null}
        <section className="dash-grid">
          <article className="spread">
            <p className="kicker">overall trip budget</p>
            <h2>${data.spent.toFixed(0)} spent · ${data.tripRemaining.toFixed(0)} left</h2>
            <p>{data.tripPercent}% of ${data.tripBudget.toFixed(0)} used</p>
            <svg className="donut" viewBox="0 0 42 42">
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#d5e6ef" strokeWidth="6" />
              <circle cx="21" cy="21" r="15.9" fill="none" stroke="#1e3a4c" strokeWidth="6" strokeDasharray={`${data.tripPercent} ${100 - data.tripPercent}`} strokeDashoffset="25" />
            </svg>
            <form className="row" onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "tripBudget", amount: Number(tripBudget) }) });
              await load();
            }}>
              <input className="plain" style={{ width: 140 }} value={tripBudget} onChange={(e) => setTripBudget(e.target.value)} placeholder="Trip budget" />
              <button className="btn">Save trip budget</button>
            </form>
          </article>
          <article className="card padded" style={{ textAlign: "center" }}>
            <div className={`bucket ${pulse ? "pulse" : ""}`}>
              <svg viewBox="0 0 220 250" aria-label={`Sand bucket ${data.percent} percent full`}>
                <ellipse cx="110" cy="228" rx="62" ry="10" fill="#d9c29b" opacity="0.55" />
                <path d="M58 78h104l-14 132H72z" fill="#f4efe4" stroke="#8a5a32" strokeWidth="3" />
                <path d="M66 86h88l-12 116H78z" fill="#fffdf7" />
                <clipPath id="sand-well">
                  <path d="M68 90h84l-11 108H79z" />
                </clipPath>
                <g clipPath="url(#sand-well)">
                  <rect x="60" y={198 - fill * 1.08} width="100" height="130" fill="#e2c48a" />
                  <path d={`M68 ${198 - fill * 1.08}c14 6 28-4 42 1s28-3 42 2v10H68z`} fill="#d2ae72" />
                </g>
                <path d="M54 78c8-28 104-28 112 0" fill="none" stroke="#1e3a4c" strokeWidth="6" strokeLinecap="round" />
                <ellipse cx="110" cy="78" rx="56" ry="10" fill="#d5e6ef" stroke="#1e3a4c" strokeWidth="2" />
              </svg>
            </div>
            <h2>{data.percent}% saved</h2>
            <p>Goal ${data.goal.toFixed(0)} · contributed ${data.contributed.toFixed(0)}</p>
            <form className="row" style={{ justifyContent: "center" }} onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "goal", amount: Number(goal) }) });
              await load();
            }}>
              <input className="plain" style={{ width: 120 }} value={goal} onChange={(e) => setGoal(e.target.value)} />
              <button className="btn secondary">Set savings goal</button>
            </form>
            <form className="row" style={{ justifyContent: "center" }} onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "contribute", amount: Number(amount) }) });
              setPulse(true);
              await load();
            }}>
              <input className="plain" style={{ width: 120 }} value={amount} onChange={(e) => setAmount(e.target.value)} />
              <button className="btn">Add contribution</button>
            </form>
          </article>
        </section>
        <section className="spread">
          <p className="kicker">by category</p>
          <div className="chart">
            {data.byCategory.map((row) => (
              <div key={row.category}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span>{ICONS[row.category]} {row.category}</span>
                  <span>${row.total.toFixed(0)}{row.limit ? ` / $${row.limit.toFixed(0)} · ${row.percent}%` : ""}</span>
                </div>
                <div className="bar"><span style={{ width: `${(row.total / maxCategory) * 100}%`, background: row.limit && row.total > row.limit ? "#c45c4a" : undefined }} /></div>
              </div>
            ))}
          </div>
          <form className="row" onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "limit", category: limitCategory, amount: Number(limitAmount) }) });
            await load();
          }}>
            <select className="plain" value={limitCategory} onChange={(e) => setLimitCategory(e.target.value)}>{data.categories.map((item) => <option key={item}>{item}</option>)}</select>
            <input className="plain" style={{ width: 120 }} value={limitAmount} onChange={(e) => setLimitAmount(e.target.value)} />
            <button className="btn secondary">Set category limit</button>
          </form>
        </section>
        <section className="paper-note">
          <h2>Across destinations</h2>
          {data.byDestination.length === 0 ? <p className="muted">No expenses yet.</p> : data.byDestination.map((row) => <p key={row.destinationId}>{row.name}: ${row.total.toFixed(2)}</p>)}
        </section>
        <form className="spread stack" onSubmit={saveExpense}>
          <h2>{editing ? "Edit expense" : "Add an expense"}</h2>
          <div className="row">
            <input className="plain" style={{ width: 120 }} value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} />
            <select className="plain" value={category} onChange={(e) => setCategory(e.target.value)}>{data.categories.map((item) => <option key={item}>{item}</option>)}</select>
            <select className="plain" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>{data.members.map((member) => <option key={member.sub} value={member.sub}>{member.display_name}</option>)}</select>
            <select className="plain" value={destinationId} onChange={(e) => setDestinationId(e.target.value)}>
              <option value="">No destination</option>
              {DESTINATIONS.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}
            </select>
          </div>
          <input className="plain" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was this for?" />
          <div className="row">
            <button className="btn">{editing ? "Save changes" : "Add expense"}</button>
            {editing ? <button type="button" className="btn ghost" onClick={() => setEditing(null)}>Cancel</button> : null}
          </div>
        </form>
        <section className="stack">
          {data.expenses.map((expense) => (
            <article className="paper-note row" key={expense.id} style={{ justifyContent: "space-between" }}>
              <div>
                <strong>{ICONS[expense.category]} {expense.category}</strong> · ${expense.amount.toFixed(2)}
                <p className="muted">{expense.note || "Shared expense"} · paid by {name(expense.paid_by)}{expense.destination_id ? ` · ${DESTINATIONS.find((item) => item.id === expense.destination_id)?.name ?? expense.destination_id}` : ""}</p>
              </div>
              <div className="row">
                <button className="btn ghost" onClick={() => {
                  setEditing(expense.id);
                  setExpenseAmount(String(expense.amount));
                  setCategory(expense.category);
                  setPaidBy(expense.paid_by);
                  setNote(expense.note);
                  setDestinationId(expense.destination_id ?? "");
                }}>Edit</button>
                <button className="btn ghost" onClick={async () => {
                  await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "delete", expenseId: expense.id }) });
                  await load();
                }}>Delete</button>
              </div>
            </article>
          ))}
        </section>
        <section className="grid cards">
          <article className="card padded stack">
            <h2>Your allowance</h2>
            <form className="row" onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "allowance", amount: Number(allowance) }) });
              await load();
            }}>
              <input className="plain" value={allowance} onChange={(e) => setAllowance(e.target.value)} />
              <button className="btn secondary">Save</button>
            </form>
            <p>Spent personally: ${data.personal.filter((item) => item.sub === data.me).reduce((sum, item) => sum + Number(item.amount), 0).toFixed(2)}</p>
            <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "personal", amount: 24, category, note: "Reported spend" }) }); await load(); }}>Report a $24 personal expense</button>
          </article>
          <article className="card padded">
            <h2>Who owes what</h2>
            {data.balances.map((row) => <p key={row.sub}>{name(row.sub)}: {row.net >= 0 ? `is owed $${row.net.toFixed(2)}` : `owes $${Math.abs(row.net).toFixed(2)}`}</p>)}
          </article>
        </section>
        <section className="card padded stack">
          <h2>Report a repayment</h2>
          <p className="muted">This records what members say they paid back. Two other members must confirm before balances change.</p>
          <button className="btn secondary" onClick={async () => {
            const other = data.members.find((member) => member.sub !== data.me);
            if (!other) return;
            await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "report", sender: data.me, recipient: other.sub, amount: 20 }) });
            await load();
          }}>Report $20 to another member</button>
          {data.reports.map((report) => (
            <div key={report.id} className="notice">
              {name(report.sender_sub)} → {name(report.recipient_sub)} · ${Number(report.amount).toFixed(2)} · {report.status}
              {" · "}{data.confirmations.filter((item) => item.report_id === report.id).length} confirmations
              {report.status === "awaiting" && report.reporter_sub !== data.me ? <button className="btn ghost" onClick={async () => { await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "confirm", reportId: report.id }) }); await load(); }}>Confirm</button> : null}
            </div>
          ))}
        </section>
        <section className="card padded stack">
          <h2>Compare destinations</h2>
          <button className="btn secondary" onClick={() => load(compare)}>Refresh comparison</button>
          <div className="grid cards">
            {data.comparison.map((row) => (
              <article key={row.id} className="paper-note">
                <h3>{row.name}</h3>
                <p>Stay ${row.accommodation} · travel ${row.transportation}</p>
                <p>Food ${row.food} · activities ${row.activities} · other ${row.other}</p>
                <p>Total ${row.total} · ${row.perMember} per member / day estimate</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </Shell>
  );
}
