const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateEmail(value: string): string | null {
  const email = normalizeEmail(value);
  if (!email) return "Enter an email address.";
  if (!EMAIL_PATTERN.test(email)) return "Enter an email address, like you@example.com.";
  return null;
}

export function validateLoginPassword(value: string): string | null {
  if (!value) return "Enter your password.";
  return null;
}

export function validateNewPassword(value: string): string | null {
  if (!value) return "Enter a password.";
  if (value.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return "Use at least 8 characters, with a letter and a number.";
  }
  return null;
}

export function validatePasswordConfirm(password: string, confirm: string): string | null {
  if (!confirm) return "Confirm the password.";
  if (password !== confirm) return "The passwords do not match.";
  return null;
}

export type SignInErrors = { email?: string; password?: string };
export type SignUpErrors = { email?: string; password?: string; confirm?: string };
export type ResetErrors = { password?: string; confirm?: string };

export function validateSignIn(email: string, password: string): SignInErrors {
  const errors: SignInErrors = {};
  const emailError = validateEmail(email);
  const passwordError = validateLoginPassword(password);
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function validateSignUp(email: string, password: string, confirm: string): SignUpErrors {
  const errors: SignUpErrors = {};
  const emailError = validateEmail(email);
  const passwordError = validateNewPassword(password);
  const confirmError = validatePasswordConfirm(password, confirm);
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (confirmError) errors.confirm = confirmError;
  return errors;
}

export function validateReset(password: string, confirm: string): ResetErrors {
  const errors: ResetErrors = {};
  const passwordError = validateNewPassword(password);
  const confirmError = validatePasswordConfirm(password, confirm);
  if (passwordError) errors.password = passwordError;
  if (confirmError) errors.confirm = confirmError;
  return errors;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

export const SUPABASE_SETUP_MESSAGE =
  "Supabase is not connected. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then restart Expo.";

export const SUPABASE_NOT_SENT_MESSAGE = "Supabase is not connected, so this form was not sent.";

export function authErrorMessage(error: unknown): string {
  const raw = readErrorText(error);
  const text = raw.toLowerCase();

  if (!raw) return "Globe could not finish that account request. Try again.";
  if (text.includes("invalid login credentials") || text.includes("invalid_credentials")) {
    return "Email or password is incorrect.";
  }
  if (text.includes("email not confirmed") || text.includes("email_not_confirmed")) {
    return "Confirm your email before signing in.";
  }
  if (text.includes("user already registered") || text.includes("already been registered")) {
    return "An account with this email already exists. Sign in or reset the password.";
  }
  if (text.includes("unable to validate email") || text.includes("invalid email")) {
    return "Enter an email address, like you@example.com.";
  }
  if (text.includes("password should be at least") || text.includes("password is known to be weak")) {
    return "Use at least 8 characters, with a letter and a number.";
  }
  if (text.includes("new password should be different")) {
    return "Choose a password you have not used for this account.";
  }
  if (text.includes("rate limit") || text.includes("only request this after") || text.includes("email rate")) {
    return "Too many emails were sent. Wait a moment and try again.";
  }
  if (text.includes("token has expired") || text.includes("otp_expired") || text.includes("invalid or expired")) {
    return "That email link has expired. Request a new one.";
  }
  if (text.includes("auth session missing") || text.includes("session missing")) {
    return "Open the email link on this device, then try again.";
  }
  if (
    text.includes("network request failed") ||
    text.includes("failed to fetch") ||
    text.includes("network error") ||
    text.includes("fetch failed")
  ) {
    return "Globe could not reach Supabase. Check the connection and try again.";
  }
  if (text.includes("signup is disabled")) {
    return "New accounts are turned off for this Supabase project.";
  }

  return raw;
}

function readErrorText(error: unknown): string {
  if (!error) return "";
  if (typeof error === "string") return error.trim();
  if (error instanceof Error) return error.message.trim();
  if (typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message.trim();
  }
  return "";
}

export function isEmailConfirmed(user: { email_confirmed_at?: string | null; confirmed_at?: string | null } | null | undefined): boolean {
  return Boolean(user?.email_confirmed_at || user?.confirmed_at);
}
