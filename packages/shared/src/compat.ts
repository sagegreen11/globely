import type { Preferences } from "./types.ts";
import { DESTINATIONS, type Destination } from "./catalog/destinations.ts";

export type MemberPrefs = { name: string; preferences: Preferences };

function list(value: string[] | undefined): string[] {
  return Array.isArray(value) ? value : [];
}

function tally(members: MemberPrefs[], key: keyof Preferences): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const member of members) {
    const raw = member.preferences[key];
    const values = Array.isArray(raw) ? raw : typeof raw === "string" && raw ? [raw] : [];
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function compatibilityReport(members: MemberPrefs[]) {
  const activities = tally(members, "activities");
  const vacations = tally(members, "vacationTypes");
  const environments = tally(members, "environments");
  const sharedActivities = activities.filter((item) => item.count >= Math.max(2, Math.ceil(members.length / 2)));
  const sharedVacations = vacations.filter((item) => item.count >= Math.max(2, Math.ceil(members.length / 2)));
  const sharedEnvironments = environments.filter((item) => item.count >= Math.max(2, Math.ceil(members.length / 2)));
  const differences = [
    ...vacations.filter((item) => item.count === 1).map((item) => item.label),
    ...environments.filter((item) => item.count === 1).map((item) => item.label),
  ].slice(0, 6);

  const loves = [
    ...sharedEnvironments.slice(0, 1).map((item) => `${item.label} places`),
    ...sharedVacations.slice(0, 1).map((item) => `${item.label} trips`),
    ...sharedActivities.slice(0, 1).map((item) => item.label),
  ];
  const tone =
    members.length < 2
      ? "Invite a few friends and this page will compare what everyone wants from the trip."
      : loves.length > 0
        ? `Your group shares a love for ${loves.join(", ")}.`
        : "Your group brings different hopes to the trip, which is useful when you start voting.";

  const wanted = new Set([
    ...sharedVacations.map((item) => item.label),
    ...sharedEnvironments.map((item) => item.label),
    ...sharedActivities.map((item) => item.label),
  ]);
  const scored = DESTINATIONS.map((destination) => ({
    destination,
    score: destination.categories.filter((category) => wanted.has(category)).length,
  }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.destination);

  const experiences = sharedActivities.slice(0, 4).map((item) => item.label);
  return {
    tone,
    sharedInterests: sharedActivities,
    commonPreferences: [...sharedVacations, ...sharedEnvironments],
    differences,
    popularActivities: activities.slice(0, 6),
    suggestedDestinations: scored as Destination[],
    suggestedExperiences: experiences.length ? experiences : ["shared meals", "one unplanned afternoon"],
    paces: tally(members, "pace"),
    budgets: tally(members, "budget"),
  };
}

export function preferenceLists() {
  return {
    vacationTypes: ["beach", "city", "adventure", "cultural", "nature and relaxation", "shopping and entertainment"],
    environments: ["tropical", "urban", "mountainous", "coastal", "rural"],
    activities: ["museums", "hiking", "shopping", "restaurants", "historical sites", "nightlife", "water activities", "photography"],
    paces: ["relaxed", "balanced", "highly scheduled"],
    accommodations: ["hotel", "hostel", "rental", "resort", "camping", "a mix"],
    budgets: ["budget", "mid-range", "comfortable", "splurge"],
    scopes: ["international", "domestic", "either"],
  };
}

export { list };
