# Globe mobile

Expo SDK 58 app with Expo Router. iPhone and iPad are supported. The desktop Next.js site is unchanged and still uses host sign-in.

```bash
cd mobile
cp .env.example .env
# Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY when a project exists.
npm start
```

If those variables are missing, the app opens a setup screen. Do not add a service role key.

Shared trip math and catalogs live in `packages/shared`. The schema is `supabase/migrations/20261226120000_globe_schema.sql`.
