export const SCHEMA_SETUP_MESSAGE =
  "This screen needs the Globe schema. Apply supabase/migrations/20261226120000_globe_schema.sql in the Supabase SQL editor.";

export const RPC_SETUP_MESSAGE =
  "Joining a trip, notifying the group, and awarding badges need supabase/migrations/20261227040000_mobile_client_rpcs.sql after the first schema.";

export const BADGE_ACTIVITY_SETUP_MESSAGE =
  "Badge awards need supabase/migrations/20261227190000_award_badge_requires_activity.sql after the first two schema files.";

export const STORAGE_SETUP_MESSAGE =
  "Photo upload needs the private trip-photos storage bucket from supabase/migrations/20261226120000_globe_schema.sql.";

export function dataErrorMessage(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message: unknown }).message)
        : String(error ?? "Something went wrong.");
  if (/relation .* does not exist|Could not find the table|schema cache|PGRST205/i.test(message)) {
    return SCHEMA_SETUP_MESSAGE;
  }
  if (/badge_activity_group|award_badge_requires_activity/i.test(message)) {
    return BADGE_ACTIVITY_SETUP_MESSAGE;
  }
  if (/join_trip|notify_trip_members|award_badge|Could not find the function|PGRST202/i.test(message)) {
    return RPC_SETUP_MESSAGE;
  }
  if (/That badge needs the matching activity first/i.test(message)) {
    return "That badge needs the matching activity first.";
  }
  if (/Bucket not found|trip-photos|The resource was not found/i.test(message)) {
    return STORAGE_SETUP_MESSAGE;
  }
  if (/row-level security|42501|permission denied/i.test(message)) {
    return "That action is not allowed for this account.";
  }
  return message || "Something went wrong.";
}
