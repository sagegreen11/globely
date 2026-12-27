# Globe

A collaborative group travel journal: trips, votes, chat, budgets, a shared map, and a scrapbook editor.

Local development uses PGlite. Published runs use the app Postgres database.

```bash
npm install
env -u DATABASE_URL npm run dev
```

The Expo app lives in `mobile/`. From that folder, run `npm install` and `npx expo start`, then scan the QR code with Expo Go. It uses Supabase when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set. Desktop sign-in is unchanged. See `mobile/README.md`.

