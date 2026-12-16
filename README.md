# LeadFlow apps

The screens of LeadFlow, a single-screen CRM for sales reps: track leads, log every discussion and never miss a
follow-up. This repo holds both clients, the web app and the Android app. The API (Django REST Framework, Postgres,
sample data) is in [lead_flow_backend](https://github.com/Shantanu700/lead_flow_backend).

## Links

- [Web app](https://leadflow.playernotk.me)
- Android APK: [leadflow.apk](https://github.com/Shantanu700/lead_flow_apps/releases/latest/download/leadflow.apk), from the [latest release](https://github.com/Shantanu700/lead_flow_apps/releases/latest), which also has its SHA-256 checksum
- [Demo login](#demo-login)
- [All screenshots](#screenshots)
- [API repository](https://github.com/Shantanu700/lead_flow_backend)
- [The original brief and acceptance checklist](apps/web/docs/SPEC.md)

## Demo login

Both apps use the same API, so the same login works on the web and on the phone. Pick **Log in**, enter these,
then tap **Log in**.

| Email | Password |
| --- | --- |
| `demo@example.com` | `demo1234` |

Leads are one list shared by the whole team, so what you change there others will see. For an account of your own,
pick **Register**: on the phone it takes two steps. On the sign-in screen, **Demo login** fills in the demo
email for you.

## Install the Android app

1. On the phone, open [leadflow.apk](https://github.com/Shantanu700/lead_flow_apps/releases/latest/download/leadflow.apk) and download it.
2. Open the downloaded file. Android asks once to allow installs from your browser or Files app; allow it.
3. Open LeadFlow and log in with the [demo login](#demo-login), or register.

It needs Android 7.0 or newer on a 64-bit (arm64) phone. It needs the internet: the leads live on the API, not on
the phone.

## Technology and architecture

| Path | What |
| --- | --- |
| `apps/web` | Web app: Next.js 16, React 19, Tailwind CSS 4, shadcn/ui and GSAP, deployed to Cloudflare Workers with vinext |
| `apps/mobile` | Android app: Expo SDK 58, React Native 0.88, Expo Router, NativeWind 4, Reanimated 4, Zustand and TanStack Query |
| `apps/cron` | Cloudflare Worker that asks the API for due notifications every 15 minutes |

Screens → the LeadFlow API (Django on Render, Postgres on Supabase). The web app reaches it through its own Worker,
which forwards `/api/` and `/core/` to Render.

- **Same screens, two clients.** The web app shows Dashboard, Leads, Follow-ups and Reports in one frame, with
  the lead in a drawer beside them. The open tab is in the URL (`/dashboard?tab=leads`), so a refresh or Back
  lands on it. The Android app has the same four tabs, a lead page, Profile and a floating **+** button to add a
  lead.
- **Leads.** Filter by status, search name, company, phone or the latest note, and sort by recent activity,
  value or name. Filtering, search and sorting happen on the API. The Android list loads more as you scroll.
- **A lead.** Its status saves on tap. The discussion timeline runs newest first, and a note can schedule a
  follow-up with the date-and-time picker. A note that set a follow-up carries it in an orange pill. A long history
  scrolls inside its panel, on the web and on the phone.
- **Follow-ups.** Today (tick them off), upcoming and overdue. "Today" is worked out in Asia/Kolkata time.
- **Reports.** Revenue won by week, month or quarter, the win rate against the previous period, the funnel and
  lead sources, with a CSV export (a download on the web, the share sheet on Android).
- **Notifications** on Android and the web, through Firebase Cloud Messaging, each also kept in an inbox under
  the bell: a 9 am summary of today's and overdue follow-ups, a reminder 5 to 20 minutes before a follow-up, a nudge
  when a new lead has had no note for 4 hours, and a note added to your lead by a teammate. Tapping one opens
  the lead or tab. The web asks for permission only from the bell's "Turn on notifications".
- **Search** finds a lead, opens a tab, adds a lead or switches the theme. On the web it opens with ⌘K /
  Ctrl+K; on Android it is the search bar on Home and Leads.
- **Light and dark themes.** Both apps take their colours from the web app's `globals.css`.
- **Saves show only what the API confirmed.** A failed save keeps what you typed and says why.
- **Sign-in** is Django's session cookie. The web app calls only its own origin, so the cookie is first-party.
  The Android app keeps the session and CSRF cookies in the phone's secure storage and sends them itself, with
  the `X-CSRFToken` and `Origin` headers Django checks on every write.

How the API differs from the brief's suggested contract:

- Updates use `PUT /api/leads/{id}/`, never `PATCH`.
- `GET /api/leads/` is paginated (`page`, `page_size` up to 50) and takes `status`, `q` and
  `ordering=recent|value|name`.
- Leads also carry an estimated `value` (₹) and a `source`.
- Extra endpoints: `/api/follow-ups/overdue/`, `/api/follow-ups/upcoming/`, each tab's figures at
  `/api/stats/dashboard|leads|reports/`, and the notifications inbox and devices at `/api/notifications/`.
- Sign-in is required (the brief made it optional), and a demo account is seeded.

## Run

Clone this repo and the API side by side. Needs [Bun](https://bun.sh); running the API locally also needs Docker
and [mkcert](https://github.com/FiloSottile/mkcert#installation).

```bash
mkdir leadflow && cd leadflow
git clone https://github.com/Shantanu700/lead_flow_backend.git backend
git clone https://github.com/Shantanu700/lead_flow_apps.git lead_flow_apps
cd lead_flow_apps && bun install     # once, from the repo root; installs both apps
mkcert -install                      # once per machine: trust local HTTPS certificates
```

Start the API by following
[Run LeadFlow locally](https://github.com/Shantanu700/lead_flow_backend#run-leadflow-locally) in the backend
README. Its first start loads sample data and prints the demo login. The API is then at https://localhost:8011.

### Web app (`apps/web`)

With the API already up on https://localhost:8011:

```bash
cd apps/web
cp .env.example .env.local     # NEXT_PUBLIC_API_URL, defaults to https://localhost:8011
mkdir -p certificates
mkcert -cert-file certificates/localhost.pem -key-file certificates/localhost-key.pem localhost 127.0.0.1 ::1
bun dev                        # https://localhost:3000 (or `bun run web` from the repo root)
```

Both servers run over HTTPS on `localhost`, so the browser treats them as one site and the session cookie works.

- Type-check: `bun run typecheck`
- Lint: `bun run lint`
- Format: `bun run format`
- API client from the running API's schema: `bun run openapi-ts` (never edit `src/client/` by hand)

Deploy to Cloudflare Workers: every push to `main` that touches `apps/web` runs
[`.github/workflows/deploy-web.yml`](.github/workflows/deploy-web.yml), which builds with
[vinext](https://github.com/cloudflare/vinext) and deploys the `leadflow` Worker to https://leadflow.playernotk.me.
Run it by hand from the Actions tab to redeploy without a change. It needs the repo secrets
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

- `BACKEND_URL` (set in the workflow) makes the Worker forward `/api/` and `/core/` to Django on Render. That
  origin must be in the backend's `CSRF_TRUSTED_ORIGINS` and `CORS_ALLOWED_ORIGINS`.
- Run the built Worker locally against the local API:
  `BACKEND_URL=http://localhost:8010 bun run build:vinext && bun run start:vinext`.

### Android app (`apps/mobile`)

Run every Expo command from `apps/mobile`, not the repo root. Run from the root, Expo creates a second, empty
Android project there.

```bash
cd apps/mobile
cp .env.example .env       # EXPO_PUBLIC_API_URL, defaults to https://leadflow.playernotk.me
bun run start              # Expo dev server (or `bun run mobile` from the repo root)
```

- **Development build on a USB-connected phone:** `bunx expo run:android` builds and installs
  `com.leadflow.app`, then live-reloads from the dev server. Run it again only after adding a native module or
  changing `app.json`.
- Type-check: `bunx tsc --noEmit`
- Lint: `bun run lint`

The first native build needs JDK 17 and the Android SDK (platform 37, build-tools 37.0.0, NDK 27.1.12297006):

```bash
brew install openjdk@17 && brew install --cask android-commandlinetools
export JAVA_HOME=$(/usr/libexec/java_home -v 17) ANDROID_HOME=~/Library/Android/sdk
sdkmanager --sdk_root=$ANDROID_HOME "platform-tools" "platforms;android-37.0" "build-tools;37.0.0" "ndk;27.1.12297006"
```

### Build the APK

A release APK bundles the JavaScript, so it runs without the dev server:

```bash
cd apps/mobile
bunx expo prebuild -p android          # only if apps/mobile/android does not exist yet
cd android
NODE_ENV=production ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a
# → android/app/build/outputs/apk/release/app-release.apk
```

Install it on a connected phone with `adb install -r app/build/outputs/apk/release/app-release.apk`.

To publish a version, raise `version` and `android.versionCode` in `app.json`, rebuild, rename the APK to `leadflow.apk`, write its checksum
and attach both to a new GitHub release:

```bash
shasum -a 256 leadflow.apk > SHA256SUMS
gh release create v1.0.0 leadflow.apk SHA256SUMS --title "LeadFlow for Android 1.0.0"
```

## Assumptions and limitations

- The API runs on Render's free plan, which sleeps after 15 minutes without traffic. The first request after that
  can take about a minute while it wakes; everything after is quick.
- Android only. The APK targets 64-bit ARM phones and is signed with a development key for evaluation, not a Play
  Store key. iOS is not built or tested.
- One shared team list: every signed-in user sees and edits the same leads. There are no roles.
- Scheduled notifications run from 7:30 am to 9:15 pm India time, since each run wakes the free Render server.
  Follow-ups due overnight are in the 9 am summary.
- Building the Android app needs `apps/mobile/google-services.json` from the Firebase project. It is not in the
  repo.
- The sample data is dated relative to when it was loaded. `freshen_dates` in the backend moves it up to today.
- The web app was tested in a real browser at desktop and phone widths with Playwright scripts, run locally and not
  part of this repo. The backend has a pytest suite.

## Screenshots

Actual screenshots of the demo account, whose leads, companies and phone numbers are sample data. The Android ones
were taken over ADB on a physical phone (720 × 1600) on 15 December 2026, in the dark theme. The web ones were
taken in a browser at 1440 × 900 (the phone layout at 390 × 844). Tap a screenshot to see it at full size.

### Android: every day

<table>
  <tr><th>Home</th><th>Home, scrolled</th><th>Search</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/home.png"><img src="apps/mobile/docs/screenshots/home.png" alt="Home: open value, conversion, first response, active leads and leads by status" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/home-scrolled.png"><img src="apps/mobile/docs/screenshots/home-scrolled.png" alt="Home scrolled: the overdue card and today's follow-ups with ticks, the search bar pinned" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/search.png"><img src="apps/mobile/docs/screenshots/search.png" alt="Search finding leads, with a quick action to switch the theme" width="240"></a></td>
  </tr>
  <tr><th>Leads</th><th>Add lead</th><th>Follow-ups</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/leads.png"><img src="apps/mobile/docs/screenshots/leads.png" alt="Leads sorted by value, with status filters, search and the pipeline figures" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/add-lead.png"><img src="apps/mobile/docs/screenshots/add-lead.png" alt="Add lead screen: name, company, phone, value and source, with sample details filled in" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/follow-ups.png"><img src="apps/mobile/docs/screenshots/follow-ups.png" alt="Follow-ups: today's cards, done today 2 of 7, and the next 7 days" width="240"></a></td>
  </tr>
  <tr><th>Reports</th><th>Reports: funnel and sources</th><th>Profile</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/reports.png"><img src="apps/mobile/docs/screenshots/reports.png" alt="Reports: revenue won this month with monthly bars and the win rate" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/reports-funnel.png"><img src="apps/mobile/docs/screenshots/reports-funnel.png" alt="Reports: conversion by stage and lead sources" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/profile.png"><img src="apps/mobile/docs/screenshots/profile.png" alt="Profile with the theme setting and log out" width="240"></a></td>
  </tr>
</table>

### Android: a lead

<table>
  <tr><th>Lead</th><th>Timeline</th><th>Follow-up: date</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/lead.png"><img src="apps/mobile/docs/screenshots/lead.png" alt="A lead: status chips, the note form and the start of the timeline" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/lead-timeline.png"><img src="apps/mobile/docs/screenshots/lead-timeline.png" alt="The timeline, newest first, with the follow-up a note scheduled in an orange pill. A long history scrolls inside the panel" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/picker-date.png"><img src="apps/mobile/docs/screenshots/picker-date.png" alt="Follow-up picker, date step: a month calendar with past days off and orange month arrows" width="240"></a></td>
  </tr>
  <tr><th>Follow-up: time</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/picker-time.png"><img src="apps/mobile/docs/screenshots/picker-time.png" alt="Follow-up picker, time step: hour and minute boxes, AM or PM, a clock dial, and − and + buttons to nudge the time" width="240"></a></td>
  </tr>
</table>

### Android: account

<table>
  <tr><th>Log in</th><th>Register: you</th><th>Register: password</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/login.png"><img src="apps/mobile/docs/screenshots/login.png" alt="Log in screen with the Log in and Register toggle and the demo login" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/register-1.png"><img src="apps/mobile/docs/screenshots/register-1.png" alt="Register step 1 of 2: full name and email" width="240"></a></td>
    <td><a href="apps/mobile/docs/screenshots/register-2.png"><img src="apps/mobile/docs/screenshots/register-2.png" alt="Register step 2 of 2: password and confirmation" width="240"></a></td>
  </tr>
  <tr><th>Log out</th></tr>
  <tr>
    <td><a href="apps/mobile/docs/screenshots/signout.png"><img src="apps/mobile/docs/screenshots/signout.png" alt="Log out confirmation sheet" width="240"></a></td>
  </tr>
</table>

### Web

<table>
  <tr><th>Dashboard</th><th>Lead drawer</th></tr>
  <tr>
    <td><a href="apps/web/docs/screenshots/dashboard.png"><img src="apps/web/docs/screenshots/dashboard.png" alt="Web dashboard: open value, conversion, leads by status, today's follow-ups and recent leads" width="420"></a></td>
    <td><a href="apps/web/docs/screenshots/lead-drawer.png"><img src="apps/web/docs/screenshots/lead-drawer.png" alt="Lead drawer: status, the discussion timeline and a new note with a follow-up" width="420"></a></td>
  </tr>
  <tr><th>Leads</th><th>Add lead</th></tr>
  <tr>
    <td><a href="apps/web/docs/screenshots/leads.png"><img src="apps/web/docs/screenshots/leads.png" alt="Leads: status filter, search, sort and paging" width="420"></a></td>
    <td><a href="apps/web/docs/screenshots/add-lead.png"><img src="apps/web/docs/screenshots/add-lead.png" alt="Add lead form: name, company, phone, value and source" width="420"></a></td>
  </tr>
  <tr><th>Follow-ups</th><th>Reports</th></tr>
  <tr>
    <td><a href="apps/web/docs/screenshots/follow-ups.png"><img src="apps/web/docs/screenshots/follow-ups.png" alt="Follow-ups: today, upcoming and overdue" width="420"></a></td>
    <td><a href="apps/web/docs/screenshots/reports.png"><img src="apps/web/docs/screenshots/reports.png" alt="Reports: revenue, win rate, funnel and lead sources" width="420"></a></td>
  </tr>
  <tr><th>Search (⌘K)</th><th>Dark theme</th></tr>
  <tr>
    <td><a href="apps/web/docs/screenshots/search.png"><img src="apps/web/docs/screenshots/search.png" alt="Search palette finding a lead" width="420"></a></td>
    <td><a href="apps/web/docs/screenshots/dashboard-dark.png"><img src="apps/web/docs/screenshots/dashboard-dark.png" alt="Dashboard in the dark theme" width="420"></a></td>
  </tr>
  <tr><th>Sign in</th><th>Phone layout</th></tr>
  <tr>
    <td><a href="apps/web/docs/screenshots/sign-in.png"><img src="apps/web/docs/screenshots/sign-in.png" alt="Web sign-in screen" width="420"></a></td>
    <td><a href="apps/web/docs/screenshots/phone-leads.png"><img src="apps/web/docs/screenshots/phone-leads.png" alt="The web app at phone width: leads with the bottom tab bar" width="200"></a> <a href="apps/web/docs/screenshots/phone-dashboard.png"><img src="apps/web/docs/screenshots/phone-dashboard.png" alt="The web app at phone width: dashboard" width="200"></a></td>
  </tr>
</table>
