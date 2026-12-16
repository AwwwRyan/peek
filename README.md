# Peek

A dual-camera photo-sharing PWA for a small friend group. Vite + React + TypeScript, Tailwind, Framer Motion, Firebase (Auth, Firestore, Storage, FCM, Functions, Hosting). Live at https://peek.aryansrivastava.dev.

## How it works

- Anyone can sign in (Google or email link). No profile yet means profile setup, which makes them a member.
- Members find each other by username prefix search or the 10 newest members, and send friend requests. The other person accepts or declines. A decline can be re-requested.
- Other members see only name, username, bio and photo. Everything else is private.
- A Peek (back + front photo, mood, caption, area) goes to all friends or to chosen friends. There are no close friends.
- Streaks and stats are written only by Cloud Functions, in Asia/Kolkata time.

## Run locally

Needs Node 22, Java 21 (emulators) and `firebase-tools`.

```
npm install
npm --prefix functions install
cp .env.example .env     # fill in later; emulators work with the defaults
npm run emulators        # auth, firestore, storage, functions (UI at :4000)
npm run dev              # app at http://localhost:5173, talks to emulators
```

Checks:

```
npm run typecheck
npm test                 # streak + audience unit tests
npm run test:rules       # Firestore/Storage rules (starts its own emulators; stop `npm run emulators` first)
npm run build
```

The camera needs HTTPS or localhost. Emulators only log push messages; they don't send them.

## Deploy (you run these)

One-time setup in the Firebase console, project `peek-b0d6c`:

1. **Blaze plan.** Upgrade, then Billing > Budgets & alerts: set a budget of about Rs.100-500 with email alerts. Functions need Blaze. At friend-group size the cost should stay near zero.
2. **Firestore:** create the database in `asia-south1`. **Storage:** enable it (same region).
3. **Authentication > Sign-in method:** enable Google and Email link (passwordless).
4. **Authentication > Settings > Authorized domains:** add `peek.aryansrivastava.dev`.
5. **Web app config:** Project settings > Your apps > Web app. Copy the values into `.env` (never commit it): `VITE_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID`, `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID`. Set `VITE_USE_EMULATORS=false` for the production build.
6. **Push key:** Project settings > Cloud Messaging > Web Push certificates > Generate key pair. Put the public key in `.env` as `VITE_FIREBASE_VAPID_KEY`. Without it the app says notifications aren't set up.

Deploy:

```
firebase login
npm run build
firebase deploy                  # hosting, functions, firestore rules + indexes, storage rules
```

If the first deploy asks for cross-service rules permission (Storage rules read Firestore), answer yes.

**Domain.** Firebase console > Hosting > Add custom domain > `peek.aryansrivastava.dev`. Firebase shows the DNS records to add. In Cloudflare (DNS for aryansrivastava.dev), add exactly those records, with proxy **off (grey cloud, DNS only)** like your other records. Add the TXT verification record first, then the A/AAAA records Firebase lists. Firebase issues the HTTPS certificate itself; it can take from minutes to a few hours. Do not touch the existing `@`, `www`, `ship` or `*.ship` records. This does not use the Lightsail server or AWS.

## After deploy: check on real devices

Automated tests ran at 390x844, 375x667 and 360x640 on emulators. These need a real phone:

- Dual camera on Android (two streams at once), torch, and the iOS fallback (back photo, then selfie).
- Install: Android install prompt; iOS Share > Add to Home Screen.
- Push: needs the deployed site and the VAPID key. On iOS it works only after Add to Home Screen (iOS 16.4+).
- Offline: open the installed app, go offline, reload. The shell should load.
- Pull-to-refresh in iOS Safari.
- Lighthouse (PWA, accessibility) against the live URL.

## Notes and limits

- `visibleTo` is fixed when a Peek is created: unfriending doesn't hide old Peeks and new friends don't see old ones.
- Images are compressed in the browser to at most 1440px WebP, under 300KB.
- Cost guards: paginated feed (15), small snapshot listeners only for friends and requests, Functions `maxInstances: 3`, push sends capped at the 10 newest devices per person, repeat notifications throttled for 6 hours.
- Service worker and manifest are served `no-cache`; hashed assets are cached for a year (`firebase.json`).
- Local emulator data lives in `.emulator-data`. Accounts made before close friends were removed may fail to save settings locally; deleting that folder fixes it.
