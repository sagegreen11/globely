import { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { DESTINATIONS, pollHasEnoughPlaces } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Chip, Copy, Field, Notice } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { awardBadge, loadTrip, notifyTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { newId } from "@/lib/ids";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { colors, fonts } from "@/theme";

type PollView = {
  id: string;
  title: string;
  status: string;
  options: { id: string; name: string; destination_id: string | null; votes: number }[];
  myVote: string | null;
};

async function loadPolls(groupId: string, userId: string): Promise<PollView[]> {
  if (!supabase) throw new Error("Supabase is not connected.");
  const polls = await supabase.from("polls").select("id, title, status").eq("group_id", groupId).order("created_at", { ascending: false });
  if (polls.error) throw new Error(dataErrorMessage(polls.error));
  const views: PollView[] = [];
  for (const poll of polls.data ?? []) {
    const options = await supabase.from("poll_options").select("id, name, destination_id").eq("poll_id", poll.id).order("sort_order");
    const votes = await supabase.from("poll_votes").select("option_id, voter_id").eq("poll_id", poll.id);
    if (options.error) throw new Error(dataErrorMessage(options.error));
    if (votes.error) throw new Error(dataErrorMessage(votes.error));
    views.push({
      id: poll.id as string,
      title: poll.title as string,
      status: poll.status as string,
      myVote: (votes.data ?? []).find((vote) => vote.voter_id === userId)?.option_id as string | null,
      options: (options.data ?? []).map((option) => ({
        id: option.id as string,
        name: option.name as string,
        destination_id: (option.destination_id as string | null) ?? null,
        votes: (votes.data ?? []).filter((vote) => vote.option_id === option.id).length,
      })),
    });
  }
  return views;
}

export default function VoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const trip = useLoad(() => loadTrip(id ?? "", userId), [id, userId]);
  const polls = useLoad(() => loadPolls(id ?? "", userId), [id, userId]);
  const [title, setTitle] = useState("Where should our summer trip be?");
  const [picked, setPicked] = useState<string[]>(["amalfi", "lisbon", "kyoto"]);
  const [deadline, setDeadline] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function createPoll() {
    if (!supabase || !userId) return;
    if (!pollHasEnoughPlaces(picked)) {
      setNotice("Pick at least two destinations.");
      return;
    }
    const pollId = newId();
    const created = await supabase.from("polls").insert({
      id: pollId,
      group_id: id,
      title: title.trim() || "Destination poll",
      deadline: deadline || null,
      anonymous,
      created_by: userId,
    });
    if (created.error) {
      setNotice(dataErrorMessage(created.error));
      return;
    }
    const options = picked.map((destinationId, index) => {
      const place = DESTINATIONS.find((item) => item.id === destinationId);
      return {
        poll_id: pollId,
        destination_id: destinationId,
        name: place?.name ?? destinationId,
        photo: place?.photo ?? "",
        description: place?.blurb ?? "",
        sort_order: index,
      };
    });
    const inserted = await supabase.from("poll_options").insert(options);
    if (inserted.error) setNotice(dataErrorMessage(inserted.error));
    else {
      await notifyTrip(id ?? "", "vote", `A poll opened: ${title.trim()}.`);
      await polls.reload();
    }
  }

  async function vote(pollId: string, optionId: string) {
    if (!supabase) return;
    const existing = polls.data?.find((poll) => poll.id === pollId)?.myVote;
    const result = existing
      ? await supabase.from("poll_votes").update({ option_id: optionId }).eq("poll_id", pollId).eq("voter_id", userId)
      : await supabase.from("poll_votes").insert({ poll_id: pollId, option_id: optionId, voter_id: userId });
    if (result.error) setNotice(dataErrorMessage(result.error));
    else {
      try {
        await awardBadge("poll-vote", id);
      } catch (err) {
        setNotice(dataErrorMessage(err));
      }
      await polls.reload();
    }
  }

  async function closePoll(poll: PollView) {
    if (!supabase) return;
    const winner = [...poll.options].sort((a, b) => b.votes - a.votes)[0];
    const closed = await supabase.from("polls").update({ status: "closed", closed_at: new Date().toISOString() }).eq("id", poll.id);
    if (closed.error) {
      setNotice(dataErrorMessage(closed.error));
      return;
    }
    if (winner?.destination_id && trip.data?.role === "creator") {
      await supabase.from("groups").update({ destination_id: winner.destination_id }).eq("id", id);
    }
    await polls.reload();
    await trip.reload();
  }

  return (
    <Screen kicker="The vote" title="Destination voting">
      <TripNav id={id ?? ""} />
      {polls.error ? <Notice tone="error">{polls.error}</Notice> : null}
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {polls.data?.map((poll) => (
        <View key={poll.id} style={styles.card}>
          <Text style={styles.heading}>{poll.title}</Text>
          <Copy>{poll.status}</Copy>
          {poll.options.map((option) => (
            <Button
              key={option.id}
              label={`${option.name} · ${option.votes}${poll.myVote === option.id ? " · your vote" : ""}`}
              tone={poll.myVote === option.id ? "primary" : "secondary"}
              onPress={() => poll.status === "open" ? vote(poll.id, option.id) : undefined}
            />
          ))}
          {trip.data?.role === "creator" && poll.status === "open" ? (
            <Button label="Close poll" onPress={() => closePoll(poll)} />
          ) : null}
        </View>
      ))}
      <Field label="Poll title" value={title} onChangeText={setTitle} />
      <View style={styles.chips}>
        {DESTINATIONS.map((place) => (
          <Chip
            key={place.id}
            label={place.name}
            on={picked.includes(place.id)}
            onPress={() => setPicked(picked.includes(place.id) ? picked.filter((item) => item !== place.id) : [...picked, place.id])}
          />
        ))}
      </View>
      <Field label="Deadline" value={deadline} onChangeText={setDeadline} placeholder="2026-07-01T18:00" />
      <Chip label="Anonymous votes" on={anonymous} onPress={() => setAnonymous(!anonymous)} />
      <Button label="Create poll" onPress={createPoll} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cloud, padding: 12, gap: 8 },
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 22 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
