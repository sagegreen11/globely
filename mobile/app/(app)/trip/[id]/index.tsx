import { Share, StyleSheet, Text, View } from "react-native";
import { Link, useLocalSearchParams } from "expo-router";
import { Screen } from "@/components/Screen";
import { TripNav } from "@/components/TripNav";
import { Button, Copy, Hand, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { loadTrip, removeMember, updateTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { signedPhotoUrl } from "@/lib/photos";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";
import { useEffect, useState } from "react";

export default function TripHomeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const userId = session?.user.id ?? "";
  const trip = useLoad(() => loadTrip(id ?? "", userId), [id, userId]);
  const [galleryUrl, setGalleryUrl] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const photoId = trip.data?.gallery[0]?.photo_id as string | undefined;
    signedPhotoUrl(photoId).then(setGalleryUrl).catch(() => setGalleryUrl(null));
  }, [trip.data]);

  const data = trip.data;
  const budget = Number(data?.group.trip_budget ?? 0);
  const spentPct = budget > 0 ? Math.min(100, Math.round(((data?.spent ?? 0) / budget) * 100)) : 0;
  const days = data?.group.trip_start
    ? Math.ceil((new Date(String(data.group.trip_start)).getTime() - Date.now()) / 86400000)
    : null;

  return (
    <Screen kicker="Trip journal" title={data?.group.name ? String(data.group.name) : "Trip"}>
      <TripNav id={id ?? ""} />
      {trip.error ? <Notice tone="error">{trip.error}</Notice> : null}
      {!data ? <Copy>Opening the trip…</Copy> : (
        <>
          <Photo uri={data.destination?.photo ?? galleryUrl} height={200} />
          <Copy>{String(data.group.description || data.compatibility.tone)}</Copy>
          <Hand>invite {String(data.group.invite_code)}</Hand>
          <Button
            label="Share invite code"
            tone="secondary"
            onPress={() => Share.share({ message: `Join ${data.group.name} on Globe with code ${data.group.invite_code}` }).catch(() => undefined)}
          />
          <View style={styles.row}>
            {data.members.map((member) => (
              <Text key={member.user_id} style={styles.member}>
                {member.display_name}{member.role === "creator" ? " · host" : ""}
              </Text>
            ))}
          </View>
          {data.role === "creator"
            ? data.members.filter((member) => member.user_id !== userId).map((member) => (
                <Button
                  key={member.user_id}
                  label={`Remove ${member.display_name}`}
                  tone="secondary"
                  onPress={async () => {
                    try {
                      await removeMember(id ?? "", member.user_id);
                      await trip.reload();
                    } catch (err) {
                      setNotice(dataErrorMessage(err));
                    }
                  }}
                />
              ))
            : null}
          {data.role === "creator" && !data.group.destination_id ? (
            <Button
              label="Set Amalfi Coast as the destination"
              tone="secondary"
              onPress={async () => {
                try {
                  await updateTrip(id ?? "", { destination_id: "amalfi" });
                  await trip.reload();
                } catch (err) {
                  setNotice(dataErrorMessage(err));
                }
              }}
            />
          ) : null}
          {!data.destination ? <Copy>No destination chosen yet.</Copy> : null}
          <Text style={styles.heading}>The days ahead</Text>
          <Copy>{days === null ? "— set the dates" : `${days} days`}</Copy>
          <Copy>Packed {data.packing.packed}/{data.packing.total} · stamps {data.stamps.stamped}/{data.stamps.total}</Copy>
          <Copy>Coming up</Copy>
          {data.itinerary.length === 0 ? <Copy>No activities yet.</Copy> : data.itinerary.map((item) => <Copy key={String(item.id)}>{String(item.title)}</Copy>)}
          <Link href={`/trip/${id}/plan`}><Text style={styles.link}>Open the plan</Text></Link>
          <Text style={styles.heading}>Trip budget</Text>
          <Copy>{spentPct}% · ${Math.max(0, budget - data.spent)} left · ${data.spent} spent</Copy>
          <Copy>Saved ${data.contributed} of ${Number(data.group.savings_goal ?? 0)}</Copy>
          <Link href={`/trip/${id}/budget`}><Text style={styles.link}>Budget pages</Text></Link>
          <Text style={styles.heading}>Recent notes</Text>
          {data.messages.length === 0 ? <Copy>No notes yet.</Copy> : data.messages.map((message) => <Copy key={String(message.id)}>{String(message.body)}</Copy>)}
          <Link href={`/trip/${id}/scrapbook`}><Text style={styles.link}>Open the scrapbook</Text></Link>
          <Link href="/trips"><Text style={styles.link}>All trips</Text></Link>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 24 },
  link: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
  row: { gap: 4 },
  member: { color: colors.ink, fontFamily: fonts.sans },
});
