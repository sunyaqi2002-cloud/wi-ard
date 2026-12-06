# wi-ard
building a project that helps Gen Zs learn to build better personal finance education and habits

## Wi$ard app prototype

A working, deployable prototype of Wi$ard, the mobile-first money app for 18 to 25 year olds described in the project handover. It uses the stack the handover chose: one TypeScript codebase on **Expo** (iOS, Android and web) with **Expo Router**.

It covers the four tabs, the Free/Pro split, and the flows the handover lists as still to design: import review (T062), income entry, and Settings with export and delete (T027).

### What works

| Area | In this prototype |
|---|---|
| **Home** | Month and year views. Income vs spending chart (tap a month to open it). Category ring and list (tap to filter). Transactions grouped by day, with search and filters by category and card. Tap a row to recategorise it; the merchant is remembered for next time. Due-soon banner. |
| **Statement import** | Pick a PDF, or use a sample statement. The issuer is detected from the file name, or you choose one of the 7 Singapore issuers. Then a review screen: the template or AI badge, a check against the statement total, duplicates skipped, rows you can recategorise or remove, and save. |
| **Income** | Enter by hand, once or every month. Or "upload" a bank statement, which picks up income lines. |
| **News** | Sample stories with "How it reaches you", "What this means for you" and "Try this". Jargon you can tap, "Relevant to you" tags worked out from your holdings, bookmarks with a saved filter, "Was this clear?" votes, and a jargon buster. |
| **Investments** | Total value, change, and gain since purchase. A 1D/1M/1Y/All chart you can drag along. Allocation ring. Sortable holdings, each showing when its price was last updated. Add a holding. **Pro:** a 1 to 5 risk score with its reasons, and a robo-advisor (general education only, with a "not financial advice" notice). |
| **Cards** | Limit, spend this cycle, utilisation and due date for each card. Banners 3 days before and on the due date. A "Coming up" list where you tick bills as paid. **Pro:** rewards labelled Estimate or From statement, and a banner when rewards expire within 30 days. |
| **Settings** | Free/Pro plan, export all data as JSON, and delete all data. |
| **Plan switch** | The Free/Pro switch in the header applies across every tab. Downgrading never hides data. |

Data is sample data, generated relative to today and saved on the device with AsyncStorage. It stays after a reload. Settings › Delete all resets it.

### Run it

```bash
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
```

### Deploy

**Web (static site).** `npm run build:web` writes a single-page app to `dist/`.

- **Vercel:** import the `app/` folder as a project. `vercel.json` sets the build command, the output folder and SPA rewrites.
- **Netlify:** set the base directory to `app/`. `netlify.toml` covers the rest.
- **Any static host:** upload `dist/` and send unknown paths to `/index.html`.

**iOS and Android.** Use EAS. `eas.json` has development, preview and production profiles.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform all
```

Before a store build, change the bundle ids in `app.json` (`app.wisard.prototype`).

### What is simulated, and where the real thing plugs in

| Simulated here | Real build (see `specs/001-wisard-core-app/`) |
|---|---|
| `src/lib/extract.ts` makes a fixed sample statement | Upload to Supabase Storage. A worker job runs the issuer template, falls back to Claude Haiku, checks the statement total, then deletes the PDF (`contracts/jobs.md`). |
| `src/state/store.tsx` saves to AsyncStorage | Supabase Postgres with row-level security, in the Singapore region (`data-model.md`, `contracts/api.md`). The store's actions map one-to-one onto API calls. |
| Prices in `src/data/sample.ts` are fixed | Price job. Crypto from CoinGecko. The SGX provider is still an **open decision** (R5, T080). |
| News stories are samples, with placeholder sources | News job with real sources and links. |
| Free/Pro is a switch | RevenueCat (app stores) and Stripe (web). |
| Forwarding address is for show | Inbound email worker (Pro). Gmail stays a closed beta. |
| Reminders are on-screen banners | Push notifications 3 days before and on the due date, and 30 days before rewards expire. |

### Open decisions this prototype does not settle

1. **SGX market data provider.** Holdings show "delayed" placeholders.
2. **"Education" category.** `src/data/types.ts` has the 8 spending categories from the HTML prototype, plus Income. Add Education there if the data model's 10 are chosen (T011).
3. **Legal review of the robo-advisor** (Financial Advisers Act and MAS guidelines). Its copy stays general and never names a security, but keep Pro off in public until the review is done (T118).

### Layout

```
src/app/            routes: (tabs)/index, news, investments, cards; import, income, settings (modals)
src/components/     glass panels, buttons, segmented control, charts (SVG), icons, logo
src/data/           types, sample data, news stories
src/lib/            formatting, simulated statement extraction
src/state/store.tsx app state and persistence
```

Checks: `npx tsc --noEmit` and `npx expo-doctor`.
