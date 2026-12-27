import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  badgeProgressLine,
  earnedStatusLine,
  formatEarnedDate,
  mergeBadgeRows,
  newlyEarnedBadges,
  SEEDED_BADGE_SLUGS,
  SEEDED_BADGE_TITLES,
  unlockNoticeText,
} from "../lib/badges.ts";

const schema = readFileSync(join(import.meta.dirname, "..", "..", "supabase", "migrations", "20261226120000_globe_schema.sql"), "utf8");
const tightened = readFileSync(
  join(import.meta.dirname, "..", "..", "supabase", "migrations", "20261227190000_award_badge_requires_activity.sql"),
  "utf8",
);
const you = readFileSync(join(import.meta.dirname, "..", "app", "(app)", "you.tsx"), "utf8");
const layout = readFileSync(join(import.meta.dirname, "..", "app", "(app)", "_layout.tsx"), "utf8");
const badgeState = readFileSync(join(import.meta.dirname, "..", "lib", "badge-state.tsx"), "utf8");
const data = readFileSync(join(import.meta.dirname, "..", "lib", "data.ts"), "utf8");

test("the schema still seeds only the seven activity badges", () => {
  assert.deepEqual([...SEEDED_BADGE_SLUGS], [
    "trip-created",
    "trip-joined",
    "poll-vote",
    "itinerary-stop",
    "expense-logged",
    "gallery-photo",
    "trip-stamp",
  ]);
  assert.equal(SEEDED_BADGE_TITLES["trip-created"], "Trip started");
  assert.equal(SEEDED_BADGE_TITLES["trip-joined"], "Joined the group");
  assert.equal(SEEDED_BADGE_TITLES["poll-vote"], "Cast a vote");
  assert.equal(SEEDED_BADGE_TITLES["itinerary-stop"], "Day planned");
  assert.equal(SEEDED_BADGE_TITLES["expense-logged"], "Shared the cost");
  assert.equal(SEEDED_BADGE_TITLES["gallery-photo"], "Kept a photo");
  assert.equal(SEEDED_BADGE_TITLES["trip-stamp"], "Stamp collected");
  for (const slug of SEEDED_BADGE_SLUGS) {
    assert.match(schema, new RegExp(`'${slug}'`));
  }
  assert.doesNotMatch(schema, /decorative/i);
});

test("the new migration awards a badge only after the matching activity row", () => {
  assert.match(tightened, /create or replace function public.badge_activity_group/);
  assert.match(tightened, /from public.groups g/);
  assert.match(tightened, /g.creator_id = uid/);
  assert.match(tightened, /m.role = 'member'/);
  assert.match(tightened, /from public.poll_votes v/);
  assert.match(tightened, /v.voter_id = uid/);
  assert.match(tightened, /from public.itinerary_items i/);
  assert.match(tightened, /from public.expenses e/);
  assert.match(tightened, /from public.gallery_photos g/);
  assert.match(tightened, /s.stamped = true/);
  assert.match(tightened, /That badge needs the matching activity first/);
  assert.match(tightened, /returns boolean/);
  assert.match(tightened, /alter publication supabase_realtime add table public.user_badges/);
  assert.doesNotMatch(tightened, /insert into public.user_badges \(user_id, badge_id, group_id\)\s+values \(auth.uid\(\), bid, target_group\)/);
  assert.match(tightened, /revoke all on function public.badge_activity_group/);
});

test("earned badges keep the stored date, and unearned badges use counted activity", () => {
  assert.equal(formatEarnedDate("2026-12-27T12:00:00.000Z"), "Dec 27, 2026");
  assert.equal(formatEarnedDate(null), null);
  assert.equal(earnedStatusLine(true, "2026-12-27T12:00:00.000Z"), "Earned Dec 27, 2026");
  assert.equal(earnedStatusLine(true, null), "Earned");
  assert.equal(earnedStatusLine(false, null), "Still open");
  assert.equal(badgeProgressLine("poll-vote", 0), "No vote cast yet.");
  assert.equal(badgeProgressLine("poll-vote", 1), "1 vote cast.");
  assert.equal(badgeProgressLine("gallery-photo", 3), "3 gallery photos kept.");
  assert.equal(badgeProgressLine("unknown", 2), null);
  assert.doesNotMatch(badgeProgressLine("trip-created", 0) ?? "", /%/);
});

test("You lists stored badge rows and does not invent extra badges", () => {
  const rows = mergeBadgeRows(
    [
      { id: "b1", slug: "trip-created", title: "Trip started", description: "Created a group trip.", icon: "map" },
      { id: "b2", slug: "poll-vote", title: "Cast a vote", description: "Voted in a destination poll.", icon: "stamp" },
      { id: "extra", slug: "sunrise-walker", title: "Sunrise walker", description: "Decorative.", icon: "sun" },
    ],
    [{ badge_id: "b1", earned_at: "2026-12-27T12:00:00.000Z", group_id: "g1" }],
    { "trip-created": 1, "poll-vote": 2 },
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].earned, true);
  assert.equal(rows[0].earned_at, "2026-12-27T12:00:00.000Z");
  assert.equal(rows[1].earned, false);
  assert.equal(rows[1].activity_count, 2);
  assert.deepEqual(
    newlyEarnedBadges(["b1"], rows).map((badge) => badge.id),
    [],
  );
  assert.equal(unlockNoticeText("Trip started"), "Trip started is now on your page.");
});

test("You reloads stored badges, and a new row can show a short notice", () => {
  assert.match(you, /useFocusEffect/);
  assert.match(you, /earnedStatusLine/);
  assert.match(you, /badgeProgressLine/);
  assert.match(you, /badge.earned_at/);
  assert.doesNotMatch(you, /Still open" : "Earned"/);
  assert.match(layout, /BadgeProvider/);
  assert.match(layout, /badges.notice/);
  assert.match(badgeState, /AppState.addEventListener\("change"/);
  assert.match(badgeState, /user_badges/);
  assert.match(badgeState, /unlockNoticeText/);
  assert.match(data, /from\("user_badges"\)/);
  assert.match(data, /countBadgeActivity/);
  assert.match(data, /award_badge/);
});
