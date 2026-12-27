import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import {
  isOptionalOnboardingStep,
  nextOnboardingStep,
  ONBOARDING_STEPS,
  OPTIONAL_ONBOARDING_STEPS,
  startingOnboardingStep,
  validateOnboardingIdentity,
} from "../lib/onboarding.ts";

test("onboarding asks for the phone sequence in order", () => {
  assert.deepEqual([...ONBOARDING_STEPS], [
    "welcome",
    "identity",
    "photo",
    "bio",
    "preferences",
    "trip",
  ]);
  assert.equal(nextOnboardingStep("welcome"), "identity");
  assert.equal(nextOnboardingStep("preferences"), "trip");
  assert.equal(nextOnboardingStep("trip"), null);
  assert.equal(startingOnboardingStep(false), "welcome");
  assert.equal(startingOnboardingStep(true), "preferences");
});

test("photo, bio, preferences, and trip stay optional", () => {
  assert.deepEqual(OPTIONAL_ONBOARDING_STEPS, ["photo", "bio", "preferences", "trip"]);
  for (const step of OPTIONAL_ONBOARDING_STEPS) {
    assert.equal(isOptionalOnboardingStep(step), true);
  }
  assert.equal(isOptionalOnboardingStep("welcome"), false);
  assert.equal(isOptionalOnboardingStep("identity"), false);
});

test("identity can be asked without blocking a later skip", () => {
  assert.equal(validateOnboardingIdentity("Ada", "ada_1"), null);
  assert.equal(
    validateOnboardingIdentity("", "ada_1"),
    "Enter a display name, or skip to keep the one already on your profile.",
  );
  assert.equal(
    validateOnboardingIdentity("Ada", "A"),
    "Username must be 3–24 letters, numbers, or underscores.",
  );
});

test("skipping onboarding marks the profile onboarded and opens the tabs", () => {
  const source = readFileSync(join(import.meta.dirname, "..", "app", "(app)", "onboarding.tsx"), "utf8");
  assert.match(source, /Welcome to Globe/);
  assert.match(source, /How should the group see you\?/);
  assert.match(source, /Add a profile picture\?/);
  assert.match(source, /Say a little about the trip you like/);
  assert.match(source, /Start with a trip\?/);
  assert.match(source, /save\(\{ onboarded: true \}\)/);
  assert.match(source, /router\.replace\("\/"\)/);
  assert.match(source, /Skip for now/);
  assert.match(source, /createTrip/);
  assert.match(source, /joinTrip/);
  assert.doesNotMatch(source, /second profile/i);
});
