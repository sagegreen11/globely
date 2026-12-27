export const SEEDED_BADGE_SLUGS = [
  "trip-created",
  "trip-joined",
  "poll-vote",
  "itinerary-stop",
  "expense-logged",
  "gallery-photo",
  "trip-stamp",
] as const;

export type SeededBadgeSlug = (typeof SEEDED_BADGE_SLUGS)[number];

export const SEEDED_BADGE_TITLES: Record<SeededBadgeSlug, string> = {
  "trip-created": "Trip started",
  "trip-joined": "Joined the group",
  "poll-vote": "Cast a vote",
  "itinerary-stop": "Day planned",
  "expense-logged": "Shared the cost",
  "gallery-photo": "Kept a photo",
  "trip-stamp": "Stamp collected",
};

export type BadgeCatalogRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
};

export type EarnedBadgeRow = {
  badge_id: string;
  earned_at: string | null;
  group_id: string | null;
};

export type BadgeView = BadgeCatalogRow & {
  earned: boolean;
  earned_at: string | null;
  group_id: string | null;
  activity_count: number;
};

const ACTIVITY_NOUN: Record<SeededBadgeSlug, { none: string; one: string; many: string }> = {
  "trip-created": { none: "No trip started yet.", one: "1 trip started.", many: "trips started." },
  "trip-joined": { none: "No invite join yet.", one: "1 trip joined with a code.", many: "trips joined with a code." },
  "poll-vote": { none: "No vote cast yet.", one: "1 vote cast.", many: "votes cast." },
  "itinerary-stop": { none: "No itinerary stop added yet.", one: "1 stop added.", many: "stops added." },
  "expense-logged": { none: "No shared expense logged yet.", one: "1 shared expense logged.", many: "shared expenses logged." },
  "gallery-photo": { none: "No gallery photo kept yet.", one: "1 gallery photo kept.", many: "gallery photos kept." },
  "trip-stamp": { none: "No completed stamp in your groups yet.", one: "1 stamp marked complete.", many: "stamps marked complete." },
};

export function isSeededBadgeSlug(slug: string): slug is SeededBadgeSlug {
  return (SEEDED_BADGE_SLUGS as readonly string[]).includes(slug);
}

export function formatEarnedDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function badgeProgressLine(slug: string, count: number): string | null {
  if (!isSeededBadgeSlug(slug) || !Number.isFinite(count) || count < 0) return null;
  const nouns = ACTIVITY_NOUN[slug];
  if (count === 0) return nouns.none;
  if (count === 1) return nouns.one;
  return `${count} ${nouns.many}`;
}

export function earnedStatusLine(earned: boolean, earnedAt: string | null | undefined): string {
  if (!earned) return "Still open";
  const date = formatEarnedDate(earnedAt);
  return date ? `Earned ${date}` : "Earned";
}

export function mergeBadgeRows(
  catalog: BadgeCatalogRow[],
  earned: EarnedBadgeRow[],
  counts: Record<string, number>,
): BadgeView[] {
  const earnedById = new Map(earned.map((row) => [row.badge_id, row]));
  return catalog
    .filter((badge) => isSeededBadgeSlug(badge.slug))
    .map((badge) => {
      const row = earnedById.get(badge.id);
      return {
        ...badge,
        earned: Boolean(row),
        earned_at: row?.earned_at ?? null,
        group_id: row?.group_id ?? null,
        activity_count: counts[badge.slug] ?? 0,
      };
    });
}

export function newlyEarnedBadges(previousIds: Iterable<string>, next: BadgeView[]): BadgeView[] {
  const seen = new Set(previousIds);
  return next.filter((badge) => badge.earned && !seen.has(badge.id));
}

export function unlockNoticeText(title: string): string {
  return `${title} is now on your page.`;
}

export function seenBadgeStorageKey(userId: string): string {
  return `globe.badges.seen.${userId}`;
}
