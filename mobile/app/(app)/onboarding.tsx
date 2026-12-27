import { useState } from "react";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { preferenceLists, type Preferences } from "@globe/shared";
import { Screen } from "@/components/Screen";
import { Button, Chip, Copy, Field, Notice } from "@/components/ui";
import { useProfile } from "@/lib/profile";

const lists = preferenceLists();

export default function OnboardingScreen() {
  const router = useRouter();
  const { save } = useProfile();
  const [vacationTypes, setVacationTypes] = useState<string[]>([]);
  const [environments, setEnvironments] = useState<string[]>([]);
  const [activities, setActivities] = useState<string[]>([]);
  const [pace, setPace] = useState("balanced");
  const [accommodation, setAccommodation] = useState("a mix");
  const [budget, setBudget] = useState("mid-range");
  const [destinations, setDestinations] = useState("");
  const [travelScope, setTravelScope] = useState("either");
  const [notice, setNotice] = useState<string | null>(null);

  function toggle(list: string[], value: string, set: (next: string[]) => void) {
    set(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function onSave() {
    const preferences: Preferences = {
      vacationTypes,
      environments,
      activities,
      pace,
      accommodation,
      budget,
      destinations,
      travelScope,
    };
    const message = await save({ onboarded: true, preferences });
    if (message) {
      setNotice(message);
      return;
    }
    router.replace("/");
  }

  return (
    <Screen kicker="Travel preferences" title="What kind of trip feels like you?">
      <Copy>These answers stay on your profile. You can change them later, and groups use them for suggestions, not rules.</Copy>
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
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      <Button label="Save preferences" onPress={onSave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
