"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { GroupNav } from "@/components/GroupNav";
import { Shell } from "@/components/Shell";
import { DESTINATIONS } from "@/data/destinations";
import { api } from "@/lib/client";

type Budget = {
  goal: number;
  contributed: number;
  remaining: number;
  percent: number;
  members: { sub: string; display_name: string }[];
  contributions: { id: string; amount: string; note: string; sub: string }[];
  allowances: { sub: string; allowance: string }[];
  personal: { id: string; amount: string; category: string; note: string; sub: string }[];
  expenses: { id: string; amount: number; category: string; paid_by: string; note: string; splits: { sub: string; amount: number }[] }[];
  reports: { id: string; sender_sub: string; recipient_sub: string; amount: string; status: string; reporter_sub: string }[];
  confirmations: { report_id: string; sub: string }[];
  balances: { sub: string; net: number }[];
  categories: string[];
  comparison: { id: string; name: string; accommodation: number; transportation: number; food: number; activities: number; other: number; total: number; perMember: number }[];
  me: string;
};

export default function BudgetPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Budget | null>(null);
  const [goal, setGoal] = useState("1200");
  const [amount, setAmount] = useState("50");
  const [allowance, setAllowance] = useState("400");
  const [category, setCategory] = useState("food and dining");
  const [paidBy, setPaidBy] = useState("");
  const [compare, setCompare] = useState("amalfi,lisbon,kyoto");
  const [pulse, setPulse] = useState(false);

  async function load(query = compare) {
    const next = await api<Budget>(`/api/groups/${id}/budget?compare=${query}`);
    setData(next);
    setGoal(String(next.goal || ""));
    setPaidBy((current) => current || next.me);
  }
  useEffect(() => { load().catch(() => undefined); }, [id]);

  if (!data) return <Shell><main className="page">Opening the budget…</main></Shell>;
  const name = (sub: string) => data.members.find((member) => member.sub === sub)?.display_name ?? "Member";
  const fill = Math.max(8, data.percent);

  return (
    <Shell>
      <main className="page stack">
        <GroupNav id={id} />
        <h1>Shared budget</h1>
        <section className="card padded" style={{ textAlign: "center" }}>
          <div className={`bucket ${pulse ? "pulse" : ""}`}>
            <svg viewBox="0 0 160 190">
              <path d="M30 40h100l-12 120H42z" fill="#fffdf7" stroke="#493528" strokeWidth="3" />
              <clipPath id="sand"><path d="M34 46h92l-10 108H44z" /></clipPath>
              <rect clipPath="url(#sand)" x="30" y={160 - fill * 1.05} width="100" height="140" fill="#d9c29b">
                <animate attributeName="y" dur="0.6s" to={160 - fill * 1.05} />
              </rect>
              <path d="M24 40c10-18 102-18 112 0" fill="none" stroke="#245a78" strokeWidth="4" />
            </svg>
          </div>
          <h2>{data.percent}% of the sand</h2>
          <p>Goal ${data.goal.toFixed(0)} · contributed ${data.contributed.toFixed(0)} · remaining ${data.remaining.toFixed(0)}</p>
          <form className="row" style={{ justifyContent: "center" }} onSubmit={async (event) => {
            event.preventDefault();
            await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "goal", amount: Number(goal) }) });
            await load();
          }}>
            <input className="plain" style={{ width: 120 }} value={goal} onChange={(e) => setGoal(e.target.value)} />
            <button className="btn secondary">Set goal</button>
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
          <article className="card padded stack">
            <h2>Shared expense</h2>
            <select className="plain" value={category} onChange={(e) => setCategory(e.target.value)}>{data.categories.map((item) => <option key={item}>{item}</option>)}</select>
            <select className="plain" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>{data.members.map((member) => <option key={member.sub} value={member.sub}>{member.display_name}</option>)}</select>
            <button className="btn" onClick={async () => {
              await api(`/api/groups/${id}/budget`, { method: "POST", body: JSON.stringify({ action: "expense", amount: 90, category, paidBy, splitType: "equal", splitters: data.members.map((member) => member.sub) }) });
              await load();
            }}>Add $90 split equally</button>
          </article>
        </section>
        <section className="card padded">
          <h2>Who owes what</h2>
          {data.balances.map((row) => <p key={row.sub}>{name(row.sub)}: {row.net >= 0 ? `is owed $${row.net.toFixed(2)}` : `owes $${Math.abs(row.net).toFixed(2)}`}</p>)}
          {data.expenses.map((expense) => <p key={expense.id}>{expense.category} · ${expense.amount.toFixed(2)} paid by {name(expense.paid_by)}</p>)}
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
          <div className="chips">{DESTINATIONS.slice(0, 6).map((destination) => <span className="chip" key={destination.id}>{destination.name}</span>)}</div>
          <button className="btn secondary" onClick={() => load(compare)}>Refresh comparison</button>
          <div className="grid cards">
            {data.comparison.map((row) => (
              <article key={row.id} className="card padded">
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
