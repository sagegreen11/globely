# Globe mobile

Expo SDK 58 app with Expo Router for iPhone and iPad. Desktop Globe is unchanged and still uses host sign-in. Phone accounts use Supabase email and password.

## Run locally

Working directory: the `mobile` folder in the Globe repository.

```bash
cd mobile
npm install
cp .env.example .env
```

Leave the two values empty to launch the setup screen and the account forms. To connect a project, put the project URL and anon key in `mobile/.env`:

```bash
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

Never put the service role key in this file. Restart Expo after changing `.env`.

Start the app:

```bash
npx expo start
```

Open it in Expo Go:

1. Install Expo Go on the iPhone or iPad. The installed Expo Go build must support Expo SDK 58.
2. Put the phone and this computer on the same Wi-Fi.
3. Scan the QR code from the terminal with the iPhone Camera app, or open Expo Go and scan it there.
4. On iPad, scan the same QR code from Expo Go.
5. If the phone cannot reach this computer, run `npx expo start --tunnel` and scan that QR code instead.

Web preview, which does not use Expo Go:

```bash
npx expo start --web
```

Apply these in the Supabase SQL editor before signing in, in order:

1. `supabase/migrations/20261226120000_globe_schema.sql` — tables, row-level security, badges, and the private `trip-photos` bucket.
2. `supabase/migrations/20261227040000_mobile_client_rpcs.sql` — join by invite code, group notifications, and badge awards.
3. `supabase/migrations/20261227190000_award_badge_requires_activity.sql` — award a badge only after the matching activity row exists, and add `user_badges` to realtime.

In the Supabase Auth URL settings, allow the redirect `globe://auth/callback` and the Expo Go URL printed by `npx expo start` with the path `/--/auth/callback`.

After sign-in, a new phone account opens a skippable onboarding sequence: welcome, display name and username, optional photo, optional short description, optional preferences, then optional create or join a trip. Each saved field writes to the existing `profiles` table. Skip sets `onboarded` so the account can reach Home, Places, Trips, Notes, and You. Shared trip math and catalogs live in `packages/shared`. Photo upload uses the `trip-photos` bucket. Do not put a service role key in the app.
