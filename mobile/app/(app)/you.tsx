import { useCallback, useEffect, useState } from "react";
import { Link, useFocusEffect } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { isUsername } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Copy, Field, Notice, Photo } from "@/components/ui";
import { useLoad } from "@/hooks/useLoad";
import { badgeProgressLine, earnedStatusLine } from "@/lib/badges";
import { useBadges } from "@/lib/badge-state";
import { listTrips } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import { pickPhoto, signedPhotoUrl, uploadPickedPhoto } from "@/lib/photos";
import { useProfile } from "@/lib/profile";
import { authErrorMessage } from "@/lib/auth";
import { useSession } from "@/lib/session";
import { colors, fonts } from "@/theme";

export default function YouScreen() {
  const { session, signOut } = useSession();
  const { profile, error, save, refresh } = useProfile();
  const userId = session?.user.id ?? "";
  const trips = useLoad(() => (userId ? listTrips(userId) : Promise.resolve([])), [userId]);
  const badges = useBadges();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name);
    setUsername(profile.username);
    setBio(profile.bio);
    signedPhotoUrl(profile.photo_id).then(setPhoto).catch(() => setPhoto(null));
  }, [profile]);

  useFocusEffect(
    useCallback(() => {
      badges.reload().catch(() => undefined);
    }, [badges.reload]),
  );

  async function onSave() {
    if (!isUsername(username.trim().toLowerCase())) {
      setNotice("Username must be 3–24 letters, numbers, or underscores.");
      return;
    }
    const message = await save({ display_name: displayName, username, bio });
    setNotice(message ?? "Profile saved.");
  }

  async function onPhoto() {
    if (!userId) return;
    try {
      const asset = await pickPhoto(false);
      if (!asset) return;
      const uploaded = await uploadPickedPhoto(asset, userId);
      const message = await save({ photo_id: uploaded.id });
      if (message) setNotice(message);
      else {
        setPhoto(uploaded.url);
        await refresh();
      }
    } catch (err) {
      setNotice(dataErrorMessage(err));
    }
  }

  async function onSignOut() {
    setBusy(true);
    const message = await signOut();
    setBusy(false);
    if (message) setNotice(authErrorMessage(message));
  }

  return (
    <Screen kicker="Your page" title={profile?.display_name || "Profile"}>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Photo uri={photo} height={88} />
      <Button label="Upload photo" tone="secondary" onPress={onPhoto} />
      <Field label="Display name" value={displayName} onChangeText={setDisplayName} />
      <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <Field label="Bio" value={bio} onChangeText={setBio} multiline />
      <Button label="Save profile" onPress={onSave} />
      {notice ? <Notice>{notice}</Notice> : null}
      <View style={styles.card}>
        <Text style={styles.heading}>Travel preferences</Text>
        <Copy>{profile ? JSON.stringify(profile.preferences, null, 2) : "Preferences load with the profile."}</Copy>
        <Link href="/onboarding"><Text style={styles.link}>Update preferences</Text></Link>
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Badges</Text>
        {badges.error ? <Notice tone="error">{badges.error}</Notice> : null}
        {badges.badges.map((badge) => (
          <View key={badge.id} style={styles.badge}>
            <Copy>{badge.title}</Copy>
            <Copy>{earnedStatusLine(badge.earned, badge.earned_at)}</Copy>
            <Copy>{badge.description}</Copy>
            {!badge.earned ? <Copy>{badgeProgressLine(badge.slug, badge.activity_count) ?? ""}</Copy> : null}
          </View>
        ))}
      </View>
      <View style={styles.card}>
        <Text style={styles.heading}>Groups and previous trips</Text>
        {trips.data && trips.data.length === 0 ? <Copy>No groups yet.</Copy> : null}
        {trips.data?.map((trip) => (
          <Link key={trip.id} href={`/trip/${trip.id}`}><Text style={styles.link}>{trip.name}</Text></Link>
        ))}
      </View>
      <Copy>{session?.user.email ? `Signed in as ${session.user.email}.` : "No phone session is saved on this device."}</Copy>
      <Button label={busy ? "Signing out…" : "Sign out"} tone="secondary" onPress={onSignOut} disabled={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cloud, padding: 14, gap: 8 },
  badge: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.glass },
  heading: { color: colors.ink, fontFamily: fonts.display, fontSize: 24 },
  link: { color: colors.deep, fontFamily: fonts.sansMedium, fontSize: 16 },
});
