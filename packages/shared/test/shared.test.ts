import assert from "node:assert/strict";
import test from "node:test";
import { compatibilityReport } from "../src/compat.ts";
import { DESTINATIONS } from "../src/catalog/destinations.ts";
import { CLIPPINGS } from "../src/catalog/clippings.ts";
import { STICKERS } from "../src/catalog/stickers.ts";
import { balances, equalSplit, money } from "../src/money.ts";
import { customSplitsMatch, isGroupName, isInviteCode, isUsername, pollHasEnoughPlaces } from "../src/validation.ts";

test("equalSplit divides cents and gives leftover cents to the first members", () => {
  assert.deepEqual(equalSplit(10, ["a", "b", "c"]), [
    { sub: "a", amount: 3.34 },
    { sub: "b", amount: 3.33 },
    { sub: "c", amount: 3.33 },
  ]);
  assert.deepEqual(equalSplit(5, []), []);
});

test("customSplitsMatch accepts a two-cent drift and rejects a larger gap", () => {
  assert.equal(customSplitsMatch(10, [{ sub: "a", amount: 4 }, { sub: "b", amount: 6 }]), true);
  assert.equal(customSplitsMatch(10, [{ sub: "a", amount: 4 }, { sub: "b", amount: 5.98 }]), true);
  assert.equal(customSplitsMatch(10, [{ sub: "a", amount: 4 }, { sub: "b", amount: 5 }]), false);
});

test("balances adds what a member paid and subtracts verified repayments", () => {
  const result = balances(
    ["a", "b"],
    [{ paid_by: "a", splits: [{ sub: "a", amount: 5 }, { sub: "b", amount: 5 }] }],
    [{ sender_sub: "b", recipient_sub: "a", amount: 5 }],
  );
  assert.deepEqual(result, [
    { sub: "a", net: 0 },
    { sub: "b", net: 0 },
  ]);
  assert.equal(money("3.456"), 3.46);
});

test("compatibilityReport finds a shared beach preference for two members", () => {
  const report = compatibilityReport([
    { name: "Ada", preferences: { vacationTypes: ["beach"], environments: ["coastal"], activities: ["photography"] } },
    { name: "Bea", preferences: { vacationTypes: ["beach"], environments: ["coastal"], activities: ["hiking"] } },
  ]);
  assert.match(report.tone, /coastal places/);
  assert.deepEqual(report.commonPreferences.map((item) => item.label).sort(), ["beach", "coastal"]);
  assert.equal(report.suggestedDestinations.length, 4);
});

test("catalogs and validation rules copied from the web app stay intact", () => {
  assert.equal(DESTINATIONS.length, 21);
  assert.equal(STICKERS.length, 37);
  assert.equal(CLIPPINGS.length, 8);
  assert.equal(isUsername("ada_1"), true);
  assert.equal(isUsername("A"), false);
  assert.equal(isGroupName("Go"), true);
  assert.equal(isGroupName("x"), false);
  assert.equal(isInviteCode("ABCD2345"), true);
  assert.equal(isInviteCode("ABCD234O"), false);
  assert.equal(pollHasEnoughPlaces(["amalfi", "kyoto"]), true);
  assert.equal(pollHasEnoughPlaces(["amalfi"]), false);
});
