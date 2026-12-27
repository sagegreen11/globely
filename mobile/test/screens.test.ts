import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { INVITE_ALPHABET, isInviteCode } from "../../packages/shared/src/validation.ts";
import { BADGE_ACTIVITY_SETUP_MESSAGE, dataErrorMessage, RPC_SETUP_MESSAGE, SCHEMA_SETUP_MESSAGE, STORAGE_SETUP_MESSAGE } from "../lib/errors.ts";

function inviteCode() {
  let code = "";
  for (let i = 0; i < 8; i += 1) code += INVITE_ALPHABET[Math.floor(Math.random() * INVITE_ALPHABET.length)];
  return code;
}

const appRoot = join(import.meta.dirname, "..", "app", "(app)");

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : path.endsWith(".tsx") ? [path] : [];
  });
}

test("invite codes use the shared alphabet", () => {
  for (let i = 0; i < 20; i += 1) assert.equal(isInviteCode(inviteCode()), true);
});

test("schema and storage errors name the SQL Sage must apply", () => {
  assert.equal(dataErrorMessage(new Error("Could not find the table public.profiles in the schema cache")), SCHEMA_SETUP_MESSAGE);
  assert.equal(dataErrorMessage(new Error("Could not find the function public.join_trip")), RPC_SETUP_MESSAGE);
  assert.equal(dataErrorMessage(new Error("Could not find the function public.badge_activity_group")), BADGE_ACTIVITY_SETUP_MESSAGE);
  assert.equal(dataErrorMessage(new Error("Bucket not found")), STORAGE_SETUP_MESSAGE);
});

test("signed-in screens are real Globe surfaces, not placeholders", () => {
  const files = walk(appRoot);
  const source = files.map((file) => readFileSync(file, "utf8")).join("\n");
  assert.match(source, /Welcome to Globe/);
  assert.match(source, /Places worth keeping/);
  assert.match(source, /Trips in progress/);
  assert.match(source, /What the group left for you/);
  assert.match(source, /Gather the group/);
  assert.match(source, /Plan and pack/);
  assert.match(source, /Budget pages/);
  assert.match(source, /Group channel/);
  assert.match(source, /The trip, taped down/);
  assert.match(source, /Places on this trip/);
  assert.doesNotMatch(source, /signed-in placeholder/i);
  assert.doesNotMatch(source, /comes after account screens/);
  assert.doesNotMatch(source, /Destination browsing is not in this slice/);
  assert.doesNotMatch(source, /Profile editing comes after this account slice/);
  assert.ok(files.some((file) => file.endsWith("notes.tsx")));
  assert.ok(files.some((file) => file.endsWith("plan.tsx")));
  assert.ok(files.some((file) => file.endsWith("you.tsx")));
});
