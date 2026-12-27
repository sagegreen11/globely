# Globe Supabase schema

This folder holds the mobile backend schema. It does not contain a project URL, anon key, or service role key.

1. Create a Supabase project.
2. Apply `migrations/20261226120000_globe_schema.sql`, then `migrations/20261227040000_mobile_client_rpcs.sql`, in the SQL editor, or with the Supabase CLI after linking the project.
3. Put the project URL and anon key in `mobile/.env` as `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Never put the service role key in the Expo app.

Phone accounts are separate from the desktop site until a later bridge. Desktop sign-in is unchanged.

The migration creates the `trip-photos` bucket and row-level security. Personal expenses and allowances are readable only by the owner. A signed-in user can read a link-shared map's pins; a public signed-out map is a later sharing task.
