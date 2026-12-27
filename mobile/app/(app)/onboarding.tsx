import { useCallback, useEffect, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { preferenceLists, type Preferences } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Chip, Copy, Field, Notice, Photo } from "@/components/ui";
import { createTrip, joinTrip } from "@/lib/data";
import { dataErrorMessage } from "@/lib/errors";
import {
  nextOnboardingStep,
  onboardingStepLabel,
  previousOnboardingStep,
  startingOnboardingStep,
  type OnboardingStep,
  validateOnboardingIdentity,
} from "@/lib/onboarding";
import { pickPhoto, signedPhotoUrl, uploadPickedPhoto } from "@/lib/photos";
import { useProfile } from "@/lib/profile";
import { useSession } from "@/lib/session";

const lists = preferenceLists();

export default function OnboardingScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { profile, save } = useProfile();
  const userId = session?.user.id ?? "";
  const [step, setStep] = useState<OnboardingStep | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [vacationTypes, setVacationTypes] = useState<string[]>([]);
  const [environments, setEnvironments] = useState<string[]>([]);
  const [activities, setActivities] = useState<string[]>([]);
  const [pace, setPace] = useState("balanced");
  const [accommodation, setAccommodation] = useState("a mix");
  const [budget, setBudget] = useState("mid-range");
  const [destinations, setDestinations] = useState("");
  const [travelScope, setTravelScope] = useState("either");
  const [tripName, setTripName] = useState("");
  const [tripDescription, setTripDescription] = useState("");
  const [invite, setInvite] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const revisiting = !!profile?.onboarded;

  useEffect(() => {
    if (!profile || step) return;
    setStep(startingOnboardingStep(profile.onboarded));
    setDisplayName(profile.display_name);
    setUsername(profile.username);
    setBio(profile.bio);
    const prefs = profile.preferences ?? {};
    setVacationTypes(prefs.vacationTypes ?? []);
    setEnvironments(prefs.environments ?? []);
    setActivities(prefs.activities ?? []);
    setPace(prefs.pace ?? "balanced");
    setAccommodation(prefs.accommodation ?? "a mix");
    setBudget(prefs.budget ?? "mid-range");
    setDestinations(prefs.destinations ?? "");
    setTravelScope(prefs.travelScope ?? "either");
    signedPhotoUrl(profile.photo_id).then(setPhoto).catch(() => setPhoto(null));
  }, [profile, step]);

  useFocusEffect(
    useCallback(() => {
      if (!profile?.onboarded) return;
      setStep("preferences");
      const prefs = profile.preferences ?? {};
      setVacationTypes(prefs.vacationTypes ?? []);
      setEnvironments(prefs.environments ?? []);
      setActivities(prefs.activities ?? []);
      setPace(prefs.pace ?? "balanced");
      setAccommodation(prefs.accommodation ?? "a mix");
      setBudget(prefs.budget ?? "mid-range");
      setDestinations(prefs.destinations ?? "");
      setTravelScope(prefs.travelScope ?? "either");
    }, [profile]),
  );

  function toggle(list: string[], value: string, set: (next: string[]) => void) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  function goNext() {
    if (!step) return;
    const next = nextOnboardingStep(step);
    setNotice(null);
    if (next) setStep(next);
  }

  function goBack() {
    if (!step) return;
    const previous = previousOnboardingStep(step);
    setNotice(null);
    if (previous) setStep(previous);
  }

  async function finish() {
    setBusy(true);
    setNotice(null);
    const message = await save({ onboarded: true });
    setBusy(false);
    if (message) {
      setNotice(message);
      return false;
    }
    router.replace("/");
    return true;
  }

  async function onWelcomeSkip() {
    await finish();
  }

  async function onIdentityContinue() {
    const error = validateOnboardingIdentity(displayName, username);
    if (error) {
      setNotice(error);
      return;
    }
    setBusy(true);
    setNotice(null);
    const message = await save({ display_name: displayName, username });
    setBusy(false);
    if (message) {
      setNotice(message);
      return;
    }
    goNext();
  }

  async function onPhoto() {
    if (!userId) return;
    try {
      const asset = await pickPhoto(false);
      if (!asset) return;
      setBusy(true);
      const uploaded = await uploadPickedPhoto(asset, userId);
      const message = await save({ photo_id: uploaded.id });
      if (message) {
        setNotice(message);
        return;
      }
      setPhoto(uploaded.url);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onBioContinue() {
    setBusy(true);
    setNotice(null);
    const message = await save({ bio: bio.trim() });
    setBusy(false);
    if (message) {
      setNotice(message);
      return;
    }
    goNext();
  }

  function preferencePatch(): Preferences {
    return {
      vacationTypes,
      environments,
      activities,
      pace,
      accommodation,
      budget,
      destinations,
      travelScope,
    };
  }

  async function onPreferencesContinue() {
    setBusy(true);
    setNotice(null);
    const message = await save({ preferences: preferencePatch() });
    setBusy(false);
    if (message) {
      setNotice(message);
      return;
    }
    if (revisiting) {
      router.replace("/");
      return;
    }
    goNext();
  }

  async function onCreateTrip() {
    if (!userId) return;
    setBusy(true);
    setNotice(null);
    try {
      const marked = await save({ onboarded: true });
      if (marked) {
        setNotice(marked);
        return;
      }
      const id = await createTrip(userId, tripName, tripDescription, "sand");
      router.replace(`/trip/${id}`);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function onJoinTrip() {
    setBusy(true);
    setNotice(null);
    try {
      const marked = await save({ onboarded: true });
      if (marked) {
        setNotice(marked);
        return;
      }
      const id = await joinTrip(invite);
      router.replace(`/trip/${id}`);
    } catch (err) {
      setNotice(dataErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!step) {
    return (
      <Screen kicker="Welcome" title="Opening your profile">
        <Copy>Loading the details already saved for this account.</Copy>
      </Screen>
    );
  }

  const kicker = revisiting ? "Travel preferences" : onboardingStepLabel(step);

  return (
    <Screen kicker={kicker} title={titleFor(step, revisiting)}>
      {step === "welcome" ? (
        <>
          <Copy>A few optional questions come next. Display name and username help the group recognize you. A photo, a short description, travel preferences, and a trip can wait.</Copy>
          <Copy>You can skip any optional step and still reach Home, Places, Trips, Notes, and You.</Copy>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button label={busy ? "Opening…" : "Continue"} onPress={goNext} disabled={busy} />
          <Button label="Skip for now" tone="secondary" onPress={onWelcomeSkip} disabled={busy} />
        </>
      ) : null}

      {step === "identity" ? (
        <>
          <Copy>This is how the group will see you. You can change both later on You.</Copy>
          <Field label="Display name" value={displayName} onChangeText={setDisplayName} />
          <Field label="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button label={busy ? "Saving…" : "Continue"} onPress={onIdentityContinue} disabled={busy} />
          <Button label="Skip" tone="secondary" onPress={goNext} disabled={busy} />
          <Button label="Back" tone="secondary" onPress={goBack} disabled={busy} />
        </>
      ) : null}

      {step === "photo" ? (
        <>
          <Copy>A profile picture is optional. You can add one later on You.</Copy>
          <Photo uri={photo} height={88} />
          <Button label={photo ? "Choose a different photo" : "Choose a photo"} tone="secondary" onPress={onPhoto} disabled={busy} />
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button label="Continue" onPress={goNext} disabled={busy} />
          <Button label="Skip" tone="secondary" onPress={goNext} disabled={busy} />
          <Button label="Back" tone="secondary" onPress={goBack} disabled={busy} />
        </>
      ) : null}

      {step === "bio" ? (
        <>
          <Copy>A short description is optional. Leave it blank if you would rather not say yet.</Copy>
          <Field label="Short description" value={bio} onChangeText={setBio} multiline />
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button label={busy ? "Saving…" : "Continue"} onPress={onBioContinue} disabled={busy} />
          <Button label="Skip" tone="secondary" onPress={goNext} disabled={busy} />
          <Button label="Back" tone="secondary" onPress={goBack} disabled={busy} />
        </>
      ) : null}

      {step === "preferences" ? (
        <>
          <Copy>These answers stay on your profile. You can change them later, and groups use them for suggestions, not rules. This step is optional.</Copy>
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button label={busy ? "Saving…" : revisiting ? "Save preferences" : "Continue"} onPress={onPreferencesContinue} disabled={busy} />
          <Button label={revisiting ? "Back to the app" : "Skip"} tone="secondary" onPress={revisiting ? () => router.replace("/") : goNext} disabled={busy} />
          <Copy>Vacation type</Copy>
          <View style={styles.chips}>{lists.vacationTypes.map((item) => <Chip key={item} label={item} on={vacationTypes.includes(item)} onPress={() => toggle(vacationTypes, item, setVacationTypes)} />)}</View>
          <Copy>Environment</Copy>
          <View style={styles.chips}>{lists.environments.map((item) => <Chip key={item} label={item} on={environments.includes(item)} onPress={() => toggle(environments, item, setEnvironments)} />)}</View>
          <Copy>Activities</Copy>
          <View style={styles.chips}>{lists.activities.map((item) => <Chip key={item} label={item} on={activities.includes(item)} onPress={() => toggle(activities, item, setActivities)} />)}</View>
          <Copy>Pace</Copy>
          <View style={styles.chips}>{lists.paces.map((item) => <Chip key={item} label={item} on={pace === item} onPress={() => setPace(item)} />)}</View>
          <Copy>Accommodation</Copy>
          <View style={styles.chips}>{lists.accommodations.map((item) => <Chip key={item} label={item} on={accommodation === item} onPress={() => setAccommodation(item)} />)}</View>
          <Copy>Budget range</Copy>
          <View style={styles.chips}>{lists.budgets.map((item) => <Chip key={item} label={item} on={budget === item} onPress={() => setBudget(item)} />)}</View>
          <Field label="Destinations of interest" value={destinations} onChangeText={setDestinations} placeholder="Lisbon, a mountain lake, anywhere coastal" />
          <Copy>International or domestic</Copy>
          <View style={styles.chips}>{lists.scopes.map((item) => <Chip key={item} label={item} on={travelScope === item} onPress={() => setTravelScope(item)} />)}</View>
          {!revisiting ? <Button label="Back" tone="secondary" onPress={goBack} disabled={busy} /> : null}
        </>
      ) : null}

      {step === "trip" ? (
        <>
          <Copy>Create a trip for the group, or join one with an invitation code. You can do this later from Trips.</Copy>
          <Field label="Group name" value={tripName} onChangeText={setTripName} />
          <Field label="Description" value={tripDescription} onChangeText={setTripDescription} multiline />
          <Button label={busy ? "Creating…" : "Create a group"} onPress={onCreateTrip} disabled={busy} />
          <Field label="Invitation code" value={invite} onChangeText={setInvite} autoCapitalize="characters" placeholder="Invitation code" />
          <Button label={busy ? "Joining…" : "Join"} tone="secondary" onPress={onJoinTrip} disabled={busy} />
          {notice ? <Notice tone="error">{notice}</Notice> : null}
          <Button label={busy ? "Opening…" : "Skip for now"} onPress={finish} disabled={busy} />
          <Button label="Back" tone="secondary" onPress={goBack} disabled={busy} />
        </>
      ) : null}
    </Screen>
  );
}

function titleFor(step: OnboardingStep, revisiting: boolean): string {
  if (revisiting && step === "preferences") return "What kind of trip feels like you?";
  if (step === "welcome") return "Welcome to Globe";
  if (step === "identity") return "How should the group see you?";
  if (step === "photo") return "Add a profile picture?";
  if (step === "bio") return "Say a little about the trip you like";
  if (step === "preferences") return "What kind of trip feels like you?";
  return "Start with a trip?";
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
