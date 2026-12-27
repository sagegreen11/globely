import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { money } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Chip, Copy, Field, Notice } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { loadTrip, updateTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { addExpense, loadBudget } from "@/lib/trip";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

export default function BudgetScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const trip = useLoad(() => loadTrip(id ?? "", userId), [id, userId]);
  const budget = useLoad(() => loadBudget(id ?? "", userId), [id, userId]);
  const [goal, setGoal] = useState("");
  const [contribution, setContribution] = useState("");
  const [tripBudget, setTripBudget] = useState("");
  const [limitCategory, setLimitCategory] = useState("food");
  const [limitAmount, setLimitAmount] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("food");
  const [note, setNote] = useState("");
  const [allowance, setAllowance] = useState("");
  const [personal, setPersonal] = useState("");
  const [repayAmount, setRepayAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setNotice(null);
      await budget.reload();
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  const data = budget.data;

  return (
    <Screen kicker="Trip ledger" title="Budget pages">
      <TripNav id={id ?? ""} />
      {budget.error ? <Notice tone="error">{budget.error}</Notice> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {!data ? <Copy>Opening the ledger…</Copy> : (
        <>
          <Copy>${data.tripRemaining} left · {data.tripPercent}% of the trip budget used</Copy>
          <Copy>Saved ${data.contributed} of ${data.goal}</Copy>
          <Text style={styles.heading}>Spending by category</Text>
          {data.categories.map((item) => {
            const spent = data.expenses.filter((expense) => expense.category === item).reduce((sum, expense) => sum + expense.amount, 0);
            const limit = money(data.limits.find((row) => row.category === item)?.amount ?? 0);
            return <Copy key={item}>{item}: ${money(spent)}{limit ? ` of $${limit}` : ""}</Copy>;
          })}
          {trip.data?.role === "creator" ? (
            <>
              <Field label="Savings goal" value={goal} onChangeText={setGoal} keyboardType="decimal-pad" />
              <Button label="Set the goal" tone="secondary" onPress={() => run(() => updateTrip(id ?? "", { savings_goal: money(goal) }))} />
            </>
          ) : null}
          <Field label="Add to the bucket" value={contribution} onChangeText={setContribution} keyboardType="decimal-pad" />
          <Button label="Add this to the bucket" tone="secondary" onPress={() => run(async () => {
            if (!supabase) return;
            const value = money(contribution);
            if (value <= 0) throw new Error("Enter an amount greater than zero.");
            const result = await supabase.from("contributions").insert({ group_id: id, user_id: userId, amount: value });
            if (result.error) throw new Error(dataErrorMessage(result.error));
            setContribution("");
          })} />
          {trip.data?.role === "creator" ? (
            <>
              <Field label="Trip budget" value={tripBudget} onChangeText={setTripBudget} keyboardType="decimal-pad" />
              <Button label="Save the trip budget" tone="secondary" onPress={() => run(() => updateTrip(id ?? "", { trip_budget: money(tripBudget) }))} />
            </>
          ) : null}
          <View style={styles.chips}>
            {data.categories.map((item) => <Chip key={item} label={item} on={limitCategory === item} onPress={() => setLimitCategory(item)} />)}
          </View>
          <Field label="Category limit" value={limitAmount} onChangeText={setLimitAmount} keyboardType="decimal-pad" />
          <Button label="Write the limit" tone="secondary" onPress={() => run(async () => {
            if (!supabase) return;
            const result = await supabase.from("budget_limits").upsert({ group_id: id, category: limitCategory, amount: money(limitAmount) });
            if (result.error) throw new Error(dataErrorMessage(result.error));
          })} />
          <Text style={styles.heading}>Where the money went</Text>
          {data.expenses.length === 0 ? <Copy>No expenses yet.</Copy> : data.expenses.map((expense) => (
            <Copy key={String(expense.id)}>${expense.amount} · {expense.category} · {expense.note || "shared"}</Copy>
          ))}
          <Text style={styles.heading}>Add an expense</Text>
          <Field label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
          <View style={styles.chips}>
            {data.categories.map((item) => <Chip key={item} label={item} on={category === item} onPress={() => setCategory(item)} />)}
          </View>
          <Field label="Note" value={note} onChangeText={setNote} />
          <Button label="Tape this expense in" onPress={() => run(async () => {
            await addExpense({
              groupId: id ?? "",
              userId,
              amount: money(amount),
              category,
              note,
              paidBy: userId,
              splitType: "equal",
              memberIds: data.members.map((member) => member.sub),
              destinationId: (trip.data?.group.destination_id as string | null) ?? null,
            });
            setAmount("");
            setNote("");
          })} />
          <Text style={styles.heading}>Your allowance</Text>
          <Copy>Spent personally: ${money(data.personal.reduce((sum, row) => sum + Number(row.amount), 0))}</Copy>
          <Field label="Allowance" value={allowance} onChangeText={setAllowance} keyboardType="decimal-pad" />
          <Button label="Keep this allowance" tone="secondary" onPress={() => run(async () => {
            if (!supabase) return;
            const result = await supabase.from("member_budgets").upsert({ group_id: id, user_id: userId, allowance: money(allowance) });
            if (result.error) throw new Error(dataErrorMessage(result.error));
          })} />
          <Field label="Personal expense" value={personal} onChangeText={setPersonal} keyboardType="decimal-pad" />
          <Button label="Write a personal expense" tone="secondary" onPress={() => run(async () => {
            if (!supabase) return;
            const value = money(personal);
            if (value <= 0) throw new Error("Enter an amount greater than zero.");
            const result = await supabase.from("personal_expenses").insert({ group_id: id, user_id: userId, amount: value, category: "other" });
            if (result.error) throw new Error(dataErrorMessage(result.error));
            setPersonal("");
          })} />
          <Text style={styles.heading}>Who owes what</Text>
          {data.balances.map((row) => (
            <Copy key={row.sub}>{data.members.find((member) => member.sub === row.sub)?.display_name ?? "Traveler"} · ${row.net}</Copy>
          ))}
          <Text style={styles.heading}>Report a repayment</Text>
          <Copy>This records what members paid back. Two other members must confirm before balances change.</Copy>
          <View style={styles.chips}>
            {data.members.filter((member) => member.sub !== userId).map((member) => (
              <Chip key={member.sub} label={member.display_name} on={recipient === member.sub} onPress={() => setRecipient(member.sub)} />
            ))}
          </View>
          <Field label="Repayment amount" value={repayAmount} onChangeText={setRepayAmount} keyboardType="decimal-pad" />
          <Button label="Report repayment" tone="secondary" onPress={() => run(async () => {
            if (!supabase || !recipient) throw new Error("Choose who was paid.");
            const value = money(repayAmount);
            if (value <= 0) throw new Error("Enter an amount greater than zero.");
            const result = await supabase.from("payment_reports").insert({
              group_id: id,
              sender_id: userId,
              recipient_id: recipient,
              amount: value,
              reporter_id: userId,
            });
            if (result.error) throw new Error(dataErrorMessage(result.error));
          })} />
          {data.reports.map((report) => (
            <View key={String(report.id)} style={styles.card}>
              <Copy>${money(report.amount)} · {String(report.status)}</Copy>
              {report.status === "awaiting" && report.reporter_id !== userId ? (
                <Button label="Confirm repayment" tone="secondary" onPress={() => run(async () => {
                  if (!supabase) return;
                  const inserted = await supabase.from("payment_confirmations").insert({ report_id: report.id, user_id: userId });
                  if (inserted.error) throw new Error(dataErrorMessage(inserted.error));
                  const confirms = await supabase.from("payment_confirmations").select("user_id").eq("report_id", report.id);
                  if ((confirms.data ?? []).length >= 2) {
                    await supabase.from("payment_reports").update({ status: "verified", verified_at: new Date().toISOString() }).eq("id", report.id);
                  }
                })} />
              ) : null}
            </View>
          ))}
          <Text style={styles.heading}>Compare destinations</Text>
          {data.comparison.map((place) => (
            <Copy key={place.id}>{place.name}: ${place.total} · ${place.perMember} each · stay ${place.stay}</Copy>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 24 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  card: { backgroundColor: colors.cloud, padding: 12, gap: 6 },
});
