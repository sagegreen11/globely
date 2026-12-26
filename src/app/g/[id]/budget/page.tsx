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

const SLICE = ["#1e3a4c", "#c45c4a", "#3d7ea6", "#2f6f62", "#c4a882", "#8a5a32", "#7ea3b5"];

function CategoryChart({ rows }: { rows: { category: string; total: number }[] }) {
  const spent = rows.filter((row) => row.total > 0);
  const sum = spent.reduce((total, row) => total + row.total, 0);
  let cursor = 0;
  return (
    <div className="category-chart" aria-label="Spending by category">
      <svg viewBox="0 0 42 42" className="category-donut">
        <circle cx="21" cy="21" r="15.9" fill="none" stroke="#e7dcc8" strokeWidth="7" />
        {sum > 0 ? spent.map((row, index) => {
          const portion = (row.total / sum) * 100;
          const dash = `${portion} ${100 - portion}`;
          const offset = 25 - cursor;
          cursor += portion;
          return (
            <circle
              key={row.category}
              cx="21"
              cy="21"
              r="15.9"
              fill="none"
              stroke={SLICE[index % SLICE.length]}
              strokeWidth="7"
              strokeDasharray={dash}
              strokeDashoffset={offset}
            />
          );
        }) : null}
        <text x="21" y="22.4" textAnchor="middle" fontSize="6.2" fill="#1e3a4c">{sum ? `$${sum.toFixed(0)}` : "—"}</text>
      </svg>
      <div className="category-legend">
        <p className="kicker">spending by category</p>
        {rows.map((row, index) => (
          <p className="hand" key={row.category}>
            <i style={{ background: row.total > 0 ? SLICE[spent.findIndex((item) => item.category === row.category) % SLICE.length] : "#d9cbb3" }} />
            {row.category} · ${row.total.toFixed(0)}
          </p>
        ))}
      </div>
    </div>
  );
}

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
        {error ? <p className="notice error">{error}</p> : null}
        <section className="open-book ledger-spread">
          <article className="book-page ledger-hero">
            <span className="tape-bit" style={{ top: 12, left: 28 }} />
            <span className="tape-bit tape-alt" style={{ top: 20, right: 32 }} />
            <p className="kicker">trip ledger</p>
            <h1 className="hand spread-title">Budget pages</h1>
            <p className="hand funds-callout">${data.tripRemaining.toFixed(0)} still in the envelope</p>
            <div className="funds">
              <svg className="donut budget-donut" viewBox="0 0 42 42" aria-label={`${data.tripPercent} percent of the trip budget used`}>
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#c5d5de" strokeWidth="7" />
                <circle cx="21" cy="21" r="15.9" fill="none" stroke="#1e3a4c" strokeWidth="7" strokeDasharray={`${data.tripPercent} ${100 - data.tripPercent}`} strokeDashoffset="25" />
                <text x="21" y="23" textAnchor="middle" fontSize="8" fill="#1e3a4c">{data.tripPercent}%</text>
              </svg>
              <div>
                <h2 className="funds-left">${data.tripRemaining.toFixed(0)} left</h2>
                <p>${data.spent.toFixed(0)} spent of ${data.tripBudget.toFixed(0)}</p>
                <p className="hand">{data.tripPercent}% of the trip budget used</p>
              </div>
            </div>
            <div className="chart-scrap">
              <span className="tape-bit" style={{ top: -8, left: 22 }} />
              <CategoryChart rows={data.byCategory} />
            </div>
            <div className="savings-scrap">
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
              <div>
                <h2>{data.percent}% saved</h2>
                <p className="hand">Goal ${data.goal.toFixed(0)} · contributed ${data.contributed.toFixed(0)}</p>
                <p className="hand">${data.remaining.toFixed(0)} still to go</p>
                <form className="row ledger-ink" onSubmit={async (event) => {
                  event.preventDefault();
                  await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "goal", amount: Number(goal) }) });
                  await load();
                }}>
                  <input className="plain lined-search" style={{ width: 120 }} value={goal} onChange={(e) => setGoal(e.target.value)} />
                  <button className="send-hand">set the goal</button>
                </form>
                <form className="row ledger-ink" onSubmit={async (event) => {
                  event.preventDefault();
                  await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "contribute", amount: Number(amount) }) });
                  setPulse(true);
                  await load();
                }}>
                  <input className="plain lined-search" style={{ width: 120 }} value={amount} onChange={(e) => setAmount(e.target.value)} />
                  <button className="send-hand">add this to the bucket</button>
                </form>
              </div>
            </div>
            <div className="remain-scraps" aria-label="Remaining funds by category">
              <p className="kicker">what is still in each envelope</p>
              {data.byCategory.map((row) => (
                <p className="ticket remain-ticket" key={row.category}>
                  {row.category} · ${row.remaining.toFixed(0)} left
                </p>
              ))}
            </div>
            <form className="row ledger-ink" onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "tripBudget", amount: Number(tripBudget) }) });
              await load();
            }}>
              <input className="plain lined-search" style={{ width: 140 }} value={tripBudget} onChange={(e) => setTripBudget(e.target.value)} placeholder="Trip budget" />
              <button className="send-hand">save the trip budget</button>
            </form>
            <div className="ledger-prints">
              {DESTINATIONS.slice(0, 3).map((destination, index) => (
                <figure className={`print-scrap torn-print ledger-print print-${index}`} key={destination.id}>
                  <img src={index === 0 ? destination.photo : index === 1 ? destination.photo2 : destination.photo3} alt="" />
                  <figcaption>{destination.name}</figcaption>
                </figure>
              ))}
              <span className="stamp ledger-stamp">kept</span>
              <p className="ticket ledger-ticket">keep the receipts with the tickets</p>
            </div>
          </article>
          <article className="book-page right category-board">
            <span className="tape-bit" style={{ top: 14, left: 28 }} />
            <span className="tape-bit tape-alt" style={{ top: 16, right: 28 }} />
            <p className="kicker">category limits</p>
            <h2 className="hand">Where the money went</h2>
            <p className="hand">Navy is spent. Gold is still left in the limit.</p>
            <p className="bar-legend"><span className="spent-key">spent</span><span className="left-key">still left</span></p>
            <p className="hand funds-remain-line">${data.tripRemaining.toFixed(0)} left of ${data.tripBudget.toFixed(0)} · ${data.spent.toFixed(0)} spent</p>
            {data.byCategory.map((row) => (
              <div className="cat-ticket" key={row.category}>
                <span className="icon">{ICONS[row.category]}</span>
                <div>
                  <strong>{row.category}</strong>
                  <div className="hand">{row.limit ? `limit $${row.limit.toFixed(0)} · $${row.remaining.toFixed(0)} left` : "no limit yet"}</div>
                </div>
                <span>${row.total.toFixed(0)}{row.limit ? ` · ${row.percent}%` : ""}<div className="cat-remain">{row.limit ? `$${row.remaining.toFixed(0)} left` : "no limit"}</div></span>
                <div className="bar split"><span style={{ width: `${row.total > 0 ? Math.max(8, row.limit ? Math.min(100, row.percent) : (row.total / maxCategory) * 100) : 0}%`, background: row.limit && row.total > row.limit ? "#c45c4a" : undefined }} /><i style={{ width: `${row.limit ? Math.max(4, 100 - Math.min(100, row.percent)) : 100}%` }} /></div>
              </div>
            ))}
            <div className="ledger-remain-foot">
              <p className="ticket">still left · ${data.tripRemaining.toFixed(0)}</p>
              <p className="hand">limits stay on these tickets until the trip is done</p>
            </div>
            <div className="ledger-board-prints">
              {(data.byDestination.length ? data.byDestination : DESTINATIONS.slice(0, 3).map((destination) => ({ destinationId: destination.id, name: destination.name, total: 0 }))).slice(0, 3).map((row, index) => {
                const place = DESTINATIONS.find((item) => item.id === row.destinationId) ?? DESTINATIONS[index];
                return (
                  <figure className={`print-scrap torn-print ledger-print print-${index}`} key={`board-${row.destinationId}`}>
                    <img src={index === 0 ? place.photo3 : index === 1 ? place.photo : place.photo2} alt="" />
                    <figcaption>{row.name}{row.total ? ` · $${row.total.toFixed(0)}` : ""}</figcaption>
                  </figure>
                );
              })}
              <span className="stamp ledger-stamp">kept</span>
              <p className="ticket">receipts stay with the tickets</p>
              <p className="hand sticky-scrap ledger-foot-note">${data.tripRemaining.toFixed(0)} still left for the days ahead</p>
            </div>
          </article>
        </section>
        <section className="ledger-lower">
        <form className="spread ledger-form ledger-scrap" onSubmit={async (event) => {
          event.preventDefault();
          await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "limit", category: limitCategory, amount: Number(limitAmount) }) });
          await load();
        }}>
          <span className="tape-bit" style={{ top: -8, left: 24 }} />
          <p className="kicker">set a category limit</p>
          <div className="row ledger-ink">
            <select className="plain lined-search" value={limitCategory} onChange={(e) => setLimitCategory(e.target.value)}>{data.categories.map((item) => <option key={item}>{item}</option>)}</select>
            <input className="plain lined-search" style={{ width: 120 }} value={limitAmount} onChange={(e) => setLimitAmount(e.target.value)} />
            <button className="send-hand">write the limit</button>
          </div>
        </form>
        <section className="paper-note ledger-scrap dest-spend">
          <span className="tape-bit tape-alt" style={{ top: -6, right: 28 }} />
          <h3 className="hand">Across destinations</h3>
          {data.byDestination.length === 0 ? <p className="hand">No expenses yet.</p> : data.byDestination.map((row) => {
            const place = DESTINATIONS.find((item) => item.id === row.destinationId);
            return (
              <figure className="print-scrap torn-print dest-spend-print" key={row.destinationId}>
                {place ? <img src={place.photo} alt="" /> : <span className="atlas-stop-photo" />}
                <figcaption>{row.name} · ${row.total.toFixed(0)}</figcaption>
              </figure>
            );
          })}
          <p className="ticket">${data.tripRemaining.toFixed(0)} still left for the trip</p>
        </section>
        <form className="spread ledger-form ledger-scrap" onSubmit={saveExpense}>
          <span className="tape-bit" style={{ top: -8, left: 28 }} />
          <p className="kicker">write it in the ledger</p>
          <h2 className="hand">{editing ? "Rewrite this expense" : "Add an expense"}</h2>
          <div className="ledger-fields">
            <input className="plain lined-search" value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} aria-label="Amount" />
            <select className="plain lined-search" value={category} onChange={(e) => setCategory(e.target.value)}>{data.categories.map((item) => <option key={item}>{item}</option>)}</select>
            <select className="plain lined-search" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>{data.members.map((member) => <option key={member.sub} value={member.sub}>{member.display_name}</option>)}</select>
            <select className="plain lined-search" value={destinationId} onChange={(e) => setDestinationId(e.target.value)}>
              <option value="">No destination</option>
              {DESTINATIONS.map((destination) => <option key={destination.id} value={destination.id}>{destination.name}</option>)}
            </select>
            <input className="plain lined-search" value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was this for?" />
          </div>
          <div className="row ledger-ink">
            <button className="send-hand">{editing ? "save the rewrite" : "tape this expense in"}</button>
            {editing ? <button type="button" className="send-hand" onClick={() => setEditing(null)}>cancel</button> : null}
          </div>
        </form>
        </section>
        <section className="stack">
          {data.expenses.map((expense) => (
            <article className="paper-note sticky-a row expense-ticket" key={expense.id} style={{ justifyContent: "space-between" }}>
              <div>
                <strong>{ICONS[expense.category]} {expense.category}</strong> · ${expense.amount.toFixed(2)}
                <p className="muted">{expense.note || "Shared expense"} · paid by {name(expense.paid_by)}{expense.destination_id ? ` · ${DESTINATIONS.find((item) => item.id === expense.destination_id)?.name ?? expense.destination_id}` : ""}</p>
              </div>
              <div className="row">
                <button className="send-hand" onClick={() => {
                  setEditing(expense.id);
                  setExpenseAmount(String(expense.amount));
                  setCategory(expense.category);
                  setPaidBy(expense.paid_by);
                  setNote(expense.note);
                  setDestinationId(expense.destination_id ?? "");
                }}>Edit</button>
                <button className="send-hand" onClick={async () => {
                  await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "delete", expenseId: expense.id }) });
                  await load();
                }}>Delete</button>
              </div>
            </article>
          ))}
        </section>
        <section className="open-book ledger-notes">
          <article className="book-page stack">
            <span className="tape-bit" style={{ top: 12, left: 24 }} />
            <h2 className="hand">Your allowance</h2>
            <form className="row" onSubmit={async (event) => {
              event.preventDefault();
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "allowance", amount: Number(allowance) }) });
              await load();
            }}>
              <input className="plain lined-search" value={allowance} onChange={(e) => setAllowance(e.target.value)} />
              <button className="send-hand">keep this allowance</button>
            </form>
            <p>Spent personally: ${data.personal.filter((item) => item.sub === data.me).reduce((sum, item) => sum + Number(item.amount), 0).toFixed(2)}</p>
            <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "personal", amount: 24, category, note: "Reported spend" }) }); await load(); }}>write a $24 personal expense</button>
          </article>
          <article className="book-page right stack">
            <span className="tape-bit tape-alt" style={{ top: 16, right: 28 }} />
            <h2 className="hand">Who owes what</h2>
            {data.balances.map((row) => <p className="hand" key={row.sub}>{name(row.sub)}: {row.net >= 0 ? `is owed $${row.net.toFixed(2)}` : `owes $${Math.abs(row.net).toFixed(2)}`}</p>)}
            <h2 className="hand">Report a repayment</h2>
          <p className="muted">This records what members say they paid back. Two other members must confirm before balances change.</p>
          <button className="send-hand" onClick={async () => {
            const other = data.members.find((member) => member.sub !== data.me);
            if (!other) return;
            await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "report", sender: data.me, recipient: other.sub, amount: 20 }) });
            await load();
          }}>Report $20 to another member</button>
          {data.reports.map((report) => (
            <div key={report.id} className="notice">
              {name(report.sender_sub)} → {name(report.recipient_sub)} · ${Number(report.amount).toFixed(2)} · {report.status}
              {" · "}{data.confirmations.filter((item) => item.report_id === report.id).length} confirmations
              {report.status === "awaiting" && report.reporter_sub !== data.me ? <button className="send-hand" onClick={async () => { await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "confirm", reportId: report.id }) }); await load(); }}>confirm</button> : null}
            </div>
          ))}
          </article>
        </section>
        <section className="collage-board stack ledger-compare">
          <span className="tape-bit" style={{ top: -6, left: 32 }} />
          <h2 className="hand">Compare destinations</h2>
          <button className="send-hand" onClick={() => load(compare)}>refresh the comparison</button>
          <div className="grid cards">
            {data.comparison.map((row) => (
              <article key={row.id} className="paper-note sticky-a">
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
