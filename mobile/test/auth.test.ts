import assert from "node:assert/strict";
import test from "node:test";
import {
  authErrorMessage,
  hasErrors,
  validateEmail,
  validateLoginPassword,
  validateNewPassword,
  validateReset,
  validateSignIn,
  validateSignUp,
} from "../lib/auth.ts";
import { readAuthLink } from "../lib/auth-link-parse.ts";

test("email validation rejects blanks and malformed addresses", () => {
  assert.equal(validateEmail(""), "Enter an email address.");
  assert.equal(validateEmail("sage"), "Enter an email address, like you@example.com.");
  assert.equal(validateEmail("sage@example"), "Enter an email address, like you@example.com.");
  assert.equal(validateEmail("  Sage@Example.com "), null);
});

test("sign-in requires a password and sign-up requires a letter, a number, and a match", () => {
  assert.equal(validateLoginPassword(""), "Enter your password.");
  assert.equal(validateNewPassword("short"), "Use at least 8 characters.");
  assert.equal(validateNewPassword("password"), "Use at least 8 characters, with a letter and a number.");
  assert.equal(validateNewPassword("globe123"), null);

  const signIn = validateSignIn("", "");
  assert.equal(hasErrors(signIn), true);
  assert.equal(signIn.email, "Enter an email address.");
  assert.equal(signIn.password, "Enter your password.");

  const mismatch = validateSignUp("sage@example.com", "globe123", "globe124");
  assert.equal(mismatch.confirm, "The passwords do not match.");
  assert.equal(hasErrors(validateSignUp("sage@example.com", "globe123", "globe123")), false);
  assert.equal(validateReset("globe123", "").confirm, "Confirm the password.");
});

test("Supabase auth errors are rewritten in plain language", () => {
  assert.equal(authErrorMessage({ message: "Invalid login credentials" }), "Email or password is incorrect.");
  assert.equal(authErrorMessage(new Error("Email not confirmed")), "Confirm your email before signing in.");
  assert.equal(
    authErrorMessage("User already registered"),
    "An account with this email already exists. Sign in or reset the password.",
  );
  assert.equal(authErrorMessage("Failed to fetch"), "Globe could not reach Supabase. Check the connection and try again.");
});

test("email links can carry a code or a recovery token pair", () => {
  assert.deepEqual(readAuthLink("globe://auth/callback?code=abc123"), {
    code: "abc123",
    accessToken: null,
    refreshToken: null,
    tokenHash: null,
    type: null,
    error: null,
  });
  const recovery = readAuthLink("globe://auth/callback#access_token=tok&refresh_token=ref&type=recovery");
  assert.equal(recovery.accessToken, "tok");
  assert.equal(recovery.refreshToken, "ref");
  assert.equal(recovery.type, "recovery");
});
