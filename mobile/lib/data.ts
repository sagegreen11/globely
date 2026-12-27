import {
  balances,
  CATEGORIES,
  compatibilityReport,
  customSplitsMatch,
  destinationById,
  equalSplit,
  isGroupName,
  isInviteCode,
  isUsername,
  money,
  normalizeCategory,
  type Preferences,
} from "@globe/shared";
import { emitBadgeAwarded } from "./badgeEvents";
import { mergeBadgeRows, type BadgeCatalogRow, type BadgeView, type EarnedBadgeRow } from "./badges";
import { dataErrorMessage } from "./errors";
import { inviteCode, newId, starterScrapObjects } from "./ids";
import { supabase } from "./supabase";

function client() {
  if (!supabase) throw new Error("Supabase is not connected.");
  return supabase;
}

function fail(error: { message: string } | null): never {
  throw new Error(dataErrorMessage(error));
}

export type TripSummary = {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  destination_id: string | null;
  cover_tone: string;
  member_count: number;
};

export type TripMember = {
  user_id: string;
  role: string;
  display_name: string;
  username: string;
  photo_id: string | null;
  preferences: Preferences;
  bio: string;
};

export async function listTrips(userId: string): Promise<TripSummary[]> {
  const memberships = await client().from("group_members").select("group_id").eq("user_id", userId);
  if (memberships.error) fail(memberships.error);
  const ids = (memberships.data ?? []).map((row) => row.group_id as string);
  if (ids.length === 0) return [];
  const groups = await client()
    .from("groups")
    .select("id, name, description, invite_code, destination_id, cover_tone, created_at")
    .in("id", ids)
    .order("created_at", { ascending: false });
  if (groups.error) fail(groups.error);
  const counts = await client().from("group_members").select("group_id").in("group_id", ids);
  if (counts.error) fail(counts.error);
  const tally = new Map<string, number>();
  for (const row of counts.data ?? []) {
    tally.set(row.group_id as string, (tally.get(row.group_id as string) ?? 0) + 1);
  }
  return (groups.data ?? []).map((group) => ({
    id: group.id as string,
    name: group.name as string,
    description: group.description as string,
    invite_code: group.invite_code as string,
    destination_id: (group.destination_id as string | null) ?? null,
    cover_tone: group.cover_tone as string,
    member_count: tally.get(group.id as string) ?? 1,
  }));
}

export async function createTrip(userId: string, name: string, description: string, coverTone: string): Promise<string> {
  if (!isGroupName(name)) throw new Error("Give the group a name.");
  let code = inviteCode();
  let createdId = "";
  for (let attempt = 0; attempt < 6; attempt += 1) {
    // Read policies hide a new group until the creator is a member, so the id is chosen here.
    const id = newId();
    const inserted = await client()
      .from("groups")
      .insert({
        id,
        name: name.trim(),
        description: description.trim(),
        creator_id: userId,
        invite_code: code,
        cover_tone: coverTone || "sand",
      });
    if (!inserted.error) {
      createdId = id;
      break;
    }
    if (/invite_code|duplicate/i.test(inserted.error.message)) {
      code = inviteCode();
      continue;
    }
    fail(inserted.error);
  }
  if (!createdId) throw new Error("Could not create a unique invite code.");
  const member = await client().from("group_members").insert({ group_id: createdId, user_id: userId, role: "creator" });
  if (member.error) fail(member.error);
  const page = await client().from("scrapbook_pages").insert({
    group_id: createdId,
    title: "First page",
    trip_day: 1,
    background: "lined",
    objects: starterScrapObjects(),
    updated_by: userId,
  });
  if (page.error) fail(page.error);
  try {
    await awardBadge("trip-created", createdId);
  } catch {
    // The trip row is saved. You and the next foreground reload can award from that activity.
  }
  return createdId;
}

export async function joinTrip(code: string): Promise<string> {
  const invite = code.trim().toUpperCase();
  if (!isInviteCode(invite)) throw new Error("Enter the 8-character invite code.");
  const joined = await client().rpc("join_trip", { invite });
  if (joined.error) fail(joined.error);
  const id = String(joined.data ?? "");
  if (!id) throw new Error("No group matches that code.");
  try {
    await awardBadge("trip-joined", id);
  } catch {
    // Membership is saved. You and the next foreground reload can award from that activity.
  }
  return id;
}

export async function notifyTrip(groupId: string, kind: string, body: string) {
  const result = await client().rpc("notify_trip_members", {
    target_group: groupId,
    note_kind: kind,
    note_body: body,
  });
  if (result.error) {
    // Notifications are helpful, but a missing helper should not undo the main write.
  }
}

export async function awardBadge(slug: string, groupId?: string | null) {
  const result = await client().rpc("award_badge", { badge_slug: slug, target_group: groupId ?? null });
  if (result.error) fail(result.error);
  // The tightened function returns true only for a newly inserted row.
  // The earlier void function returns null after a successful insert.
  if (result.data === true || result.data == null) emitBadgeAwarded(slug);
  return result.data === true;
}

export async function loadTrip(groupId: string, userId: string) {
  const group = await client().from("groups").select("*").eq("id", groupId).maybeSingle();
  if (group.error) fail(group.error);
  if (!group.data) throw new Error("You are not in this group.");
  const members = await client().from("group_members").select("user_id, role").eq("group_id", groupId);
  if (members.error) fail(members.error);
  const ids = (members.data ?? []).map((row) => row.user_id as string);
  const profiles = ids.length
    ? await client().from("profiles").select("id, username, display_name, bio, photo_id, preferences").in("id", ids)
    : { data: [], error: null };
  if (profiles.error) fail(profiles.error);
  const profileMap = new Map((profiles.data ?? []).map((row) => [row.id as string, row]));
  const people: TripMember[] = (members.data ?? []).map((row) => {
    const profile = profileMap.get(row.user_id as string);
    return {
      user_id: row.user_id as string,
      role: row.role as string,
      display_name: (profile?.display_name as string) ?? "Traveler",
      username: (profile?.username as string) ?? "",
      photo_id: (profile?.photo_id as string | null) ?? null,
      preferences: (profile?.preferences ?? {}) as Preferences,
      bio: (profile?.bio as string) ?? "",
    };
  });
  const role = people.find((person) => person.user_id === userId)?.role ?? null;
  const [polls, messages, itinerary, contributions, expenses, packing, stamps, pages, gallery] = await Promise.all([
    client().from("polls").select("id, title, status").eq("group_id", groupId).order("created_at", { ascending: false }),
    client().from("messages").select("id, body, sender_id, created_at").eq("group_id", groupId).is("deleted_at", null).order("created_at", { ascending: false }).limit(4),
    client().from("itinerary_items").select("id, title, day, start_time, location").eq("group_id", groupId).order("day").limit(5),
    client().from("contributions").select("amount").eq("group_id", groupId),
    client().from("expenses").select("amount, category").eq("group_id", groupId),
    client().from("packing_items").select("packed").eq("group_id", groupId),
    client().from("trip_stamps").select("stamped").eq("group_id", groupId),
    client().from("scrapbook_pages").select("id, title").eq("group_id", groupId).order("updated_at", { ascending: false }).limit(1),
    client().from("gallery_photos").select("photo_id, caption").eq("group_id", groupId).order("created_at", { ascending: false }),
  ]);
  for (const result of [polls, messages, itinerary, contributions, expenses, packing, stamps, pages, gallery]) {
    if (result.error) fail(result.error);
  }
  const spent = money((expenses.data ?? []).reduce((sum, row) => sum + Number(row.amount), 0));
  const contributed = money((contributions.data ?? []).reduce((sum, row) => sum + Number(row.amount), 0));
  const destination = destinationById(String(group.data.destination_id ?? ""));
  const compatibility = compatibilityReport(
    people.map((person) => ({ name: person.display_name, preferences: person.preferences })),
  );
  return {
    group: group.data,
    role,
    members: people,
    polls: polls.data ?? [],
    messages: (messages.data ?? []).map((message) => ({
      ...message,
      display_name: people.find((person) => person.user_id === message.sender_id)?.display_name ?? "Traveler",
    })),
    itinerary: itinerary.data ?? [],
    contributed,
    spent,
    packing: {
      packed: (packing.data ?? []).filter((row) => row.packed).length,
      total: (packing.data ?? []).length,
    },
    stamps: {
      stamped: (stamps.data ?? []).filter((row) => row.stamped).length,
      total: (stamps.data ?? []).length,
    },
    scrapbook: pages.data?.[0] ?? null,
    gallery: gallery.data ?? [],
    destination: destination ?? null,
    compatibility,
  };
}

export async function updateTrip(groupId: string, patch: Record<string, unknown>) {
  const result = await client().from("groups").update(patch).eq("id", groupId);
  if (result.error) fail(result.error);
}

export async function removeMember(groupId: string, userId: string) {
  const result = await client().from("group_members").delete().eq("group_id", groupId).eq("user_id", userId);
  if (result.error) fail(result.error);
}

export async function listSaved(userId: string): Promise<string[]> {
  const result = await client().from("saved_destinations").select("destination_id").eq("user_id", userId);
  if (result.error) fail(result.error);
  return (result.data ?? []).map((row) => row.destination_id as string);
}

export async function setSaved(userId: string, destinationId: string, kept: boolean) {
  if (kept) {
    const result = await client().from("saved_destinations").upsert({ user_id: userId, destination_id: destinationId });
    if (result.error) fail(result.error);
    return;
  }
  const result = await client().from("saved_destinations").delete().eq("user_id", userId).eq("destination_id", destinationId);
  if (result.error) fail(result.error);
}

export async function addDestinationToTrip(groupId: string, destinationId: string, userId: string) {
  const result = await client().from("group_destinations").upsert({
    group_id: groupId,
    destination_id: destinationId,
    shared_by: userId,
  });
  if (result.error) fail(result.error);
}

export async function listNotifications(userId: string) {
  const result = await client()
    .from("notifications")
    .select("id, group_id, kind, body, read, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(40);
  if (result.error) fail(result.error);
  return result.data ?? [];
}

export async function markNotificationsRead(userId: string) {
  const result = await client().from("notifications").update({ read: true }).eq("user_id", userId);
  if (result.error) fail(result.error);
}

async function countExact(
  table: string,
  match: Record<string, string | boolean>,
): Promise<number> {
  let query = client().from(table).select("id", { count: "exact", head: true });
  for (const [column, value] of Object.entries(match)) {
    query = query.eq(column, value);
  }
  const result = await query;
  if (result.error) fail(result.error);
  return result.count ?? 0;
}

async function countJoinedTrips(userId: string): Promise<number> {
  const result = await client()
    .from("group_members")
    .select("group_id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", "member");
  if (result.error) fail(result.error);
  return result.count ?? 0;
}

async function countPollVotes(userId: string): Promise<number> {
  const result = await client()
    .from("poll_votes")
    .select("poll_id", { count: "exact", head: true })
    .eq("voter_id", userId);
  if (result.error) fail(result.error);
  return result.count ?? 0;
}

async function countCompletedStamps(userId: string): Promise<number> {
  const memberships = await client().from("group_members").select("group_id").eq("user_id", userId);
  if (memberships.error) fail(memberships.error);
  const ids = (memberships.data ?? []).map((row) => row.group_id as string);
  if (ids.length === 0) return 0;
  const result = await client()
    .from("trip_stamps")
    .select("id", { count: "exact", head: true })
    .in("group_id", ids)
    .eq("stamped", true);
  if (result.error) fail(result.error);
  return result.count ?? 0;
}

export async function countBadgeActivity(userId: string): Promise<Record<string, number>> {
  const [created, joined, votes, stops, expenses, photos, stamps] = await Promise.all([
    countExact("groups", { creator_id: userId }),
    countJoinedTrips(userId),
    countPollVotes(userId),
    countExact("itinerary_items", { created_by: userId }),
    countExact("expenses", { created_by: userId }),
    countExact("gallery_photos", { created_by: userId }),
    countCompletedStamps(userId),
  ]);
  return {
    "trip-created": created,
    "trip-joined": joined,
    "poll-vote": votes,
    "itinerary-stop": stops,
    "expense-logged": expenses,
    "gallery-photo": photos,
    "trip-stamp": stamps,
  };
}

async function readEarnedBadges(userId: string): Promise<EarnedBadgeRow[]> {
  const earned = await client().from("user_badges").select("badge_id, earned_at, group_id").eq("user_id", userId);
  if (earned.error) fail(earned.error);
  return (earned.data ?? []).map((row) => ({
    badge_id: row.badge_id as string,
    earned_at: (row.earned_at as string | null) ?? null,
    group_id: (row.group_id as string | null) ?? null,
  }));
}

async function readBadgeCatalog(): Promise<BadgeCatalogRow[]> {
  const badges = await client().from("badges").select("id, slug, title, description, icon");
  if (badges.error) fail(badges.error);
  return (badges.data ?? []).map((badge) => ({
    id: badge.id as string,
    slug: badge.slug as string,
    title: badge.title as string,
    description: badge.description as string,
    icon: badge.icon as string,
  }));
}

export async function listBadges(userId: string): Promise<BadgeView[]> {
  const [earned, catalog, counts] = await Promise.all([
    readEarnedBadges(userId),
    readBadgeCatalog(),
    countBadgeActivity(userId),
  ]);
  const earnedIds = new Set(earned.map((row) => row.badge_id));
  const missing = catalog.filter((badge) => !earnedIds.has(badge.id) && (counts[badge.slug] ?? 0) > 0);
  if (missing.length > 0) {
    for (const badge of missing) {
      try {
        await awardBadge(badge.slug, null);
      } catch {
        // Keep the stored rows. A slug alone still cannot collect a badge after the activity check.
      }
    }
    return mergeBadgeRows(catalog, await readEarnedBadges(userId), counts);
  }
  return mergeBadgeRows(catalog, earned, counts);
}

export { CATEGORIES, balances, customSplitsMatch, equalSplit, isUsername, money, normalizeCategory, newId };
