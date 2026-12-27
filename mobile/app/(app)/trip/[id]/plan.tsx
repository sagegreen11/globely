import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Field, Hand, Notice } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { awardBadge, loadTrip, updateTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { addItinerary, deleteRow, listRows, updateRow } from "@/lib/trip";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

export default function PlanScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const trip = useLoad(() => loadTrip(id ?? "", userId), [id, userId]);
  const items = useLoad(() => listRows("itinerary_items", id ?? "", "day"), [id]);
  const packing = useLoad(() => listRows("packing_items", id ?? ""), [id]);
  const stamps = useLoad(() => listRows("trip_stamps", id ?? ""), [id]);
  const [title, setTitle] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [packLabel, setPackLabel] = useState("");
  const [stampLabel, setStampLabel] = useState("");
  const [tripStart, setTripStart] = useState("");
  const [tripEnd, setTripEnd] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const startDate = trip.data?.group.trip_start ? String(trip.data.group.trip_start).slice(0, 10) : tripStart;
  const days = trip.data?.group.trip_start
    ? Math.ceil((new Date(String(trip.data.group.trip_start)).getTime() - Date.now()) / 86400000)
    : null;

  async function run(action: () => Promise<void>) {
    try {
      await action();
      setNotice(null);
      await Promise.all([items.reload(), packing.reload(), stamps.reload(), trip.reload()]);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  return (
    <Screen kicker="The days ahead" title="Plan and pack">
      <TripNav id={id ?? ""} />
      <Hand>one page for the days, one for the bag</Hand>
      <Text style={styles.count}>{days === null ? "—" : days > 0 ? days : "now"}</Text>
      <Hand>{days === null ? "dates still open" : days > 0 ? "days to go" : "the trip is here"}</Hand>
      {trip.data?.role === "creator" ? (
        <>
          <Field label="Trip start" value={tripStart || startDate} onChangeText={setTripStart} placeholder="YYYY-MM-DD" />
          <Field label="Trip end" value={tripEnd || String(trip.data.group.trip_end ?? "").slice(0, 10)} onChangeText={setTripEnd} placeholder="YYYY-MM-DD" />
          <Button label="Save dates" tone="secondary" onPress={() => run(() => updateTrip(id ?? "", { trip_start: tripStart || startDate || null, trip_end: tripEnd || null }))} />
        </>
      ) : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {items.error ? <Notice tone="error">{items.error}</Notice> : null}
      <Text style={styles.heading}>Packing and stamps</Text>
      <Hand>fold the list into the bag</Hand>
      <Field label="Packing item" value={packLabel} onChangeText={setPackLabel} placeholder="Passport, linen shirt…" />
      <Button label="Add item" tone="secondary" onPress={() => run(async () => {
        if (!packLabel.trim()) throw new Error("Name the item.");
        const { insertRow } = await import("@/lib/trip");
        await insertRow("packing_items", { group_id: id, label: packLabel.trim(), created_by: userId });
        setPackLabel("");
      })} />
      {packing.data?.map((item) => (
        <Pressable key={String(item.id)} onPress={() => run(() => updateRow("packing_items", String(item.id), { packed: !item.packed }))}>
          <Copy>{item.packed ? "Packed" : "Open"} · {String(item.label)}</Copy>
        </Pressable>
      ))}
      <Text style={styles.heading}>Passport stamps</Text>
      <Copy>Tap a stamp when the group reaches it.</Copy>
      <Field label="Stamp" value={stampLabel} onChangeText={setStampLabel} placeholder="Arrived in Amalfi" />
      <Button label="Add stamp" tone="secondary" onPress={() => run(async () => {
        if (!stampLabel.trim()) throw new Error("Name the stamp.");
        const { insertRow } = await import("@/lib/trip");
        await insertRow("trip_stamps", { group_id: id, label: stampLabel.trim(), created_by: userId });
        setStampLabel("");
      })} />
      {stamps.data?.map((stamp) => (
        <Pressable key={String(stamp.id)} onPress={() => run(async () => {
          await updateRow("trip_stamps", String(stamp.id), { stamped: !stamp.stamped });
          if (!stamp.stamped) await awardBadge("trip-stamp", id);
        })}>
          <Copy>{stamp.stamped ? "Stamped" : "Waiting"} · {String(stamp.label)}</Copy>
        </Pressable>
      ))}
      <Text style={styles.heading}>Itinerary</Text>
      {items.data && items.data.length === 0 ? <Copy>No activities yet. Add the first day below.</Copy> : null}
      {items.data?.map((item) => (
        <View key={String(item.id)} style={styles.card}>
          <Copy>{String(item.title)}</Copy>
          <Copy>{[item.day, item.start_time, item.location].filter(Boolean).join(" · ")}</Copy>
          <Button label="Delete stop" tone="secondary" onPress={() => run(() => deleteRow("itinerary_items", String(item.id)))} />
        </View>
      ))}
      <Field label="Activity" value={title} onChangeText={setTitle} />
      <Field label="Day" value={day} onChangeText={setDay} placeholder="YYYY-MM-DD" />
      <Field label="Time" value={start} onChangeText={setStart} placeholder="16:30" />
      <Field label="Place" value={location} onChangeText={setLocation} />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline />
      <Button label="Add to itinerary" onPress={() => run(async () => {
        await addItinerary(id ?? "", userId, { title, day, start_time: start, location, notes });
        setTitle("");
        setNotes("");
      })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 24 },
  count: { color: colors.ink, fontFamily: fonts.display, fontSize: 48 },
  card: { backgroundColor: colors.cloud, padding: 12, gap: 6 },
});
