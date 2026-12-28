# Developer guide

<p align="center"><img src="images/header-developer.png" width="100%" alt="Developer guide: how it is built, and how to change it"></p>

SideQuest is a small React app without a server of its own. This page is for people who want to know how it works, or who want to change it. If you only want your own copy running, the [Setup guide](Setup-guide.md) is all you need.

The first half is meant to be read: where everything runs, how to get it going on your computer, and how to make a change. From [Stack](#stack) on it is a reference: which file does what, what is stored where, and how a release goes.

## How SideQuest is built

![System map: the SideQuest app on your device, Supabase, Vercel, GitHub and the outside services it uses](images/system-map.png)

The app runs on your phone or in your browser and works without an account: everything is in the browser's storage, and a service worker keeps the app's files there so that it opens offline. **Supabase** comes in only when you sign in on your own copy: it emails you a link, keeps your ideas, favourites and visits in a Postgres database, and stores photos in a private bucket. **Vercel** serves the built files; there are no server functions and no secrets to look after. The code lives on GitHub, where every pull request runs the checks and Vercel puts `main` online.

Outside services are few: OpenStreetMap for map squares and for finding an address, and Open-Meteo for the weather. Google Images, Google Maps and your own AI open in a tab of their own.

## Getting set up

You need Node.js 20.19 or newer (or 22.12 or newer), [pnpm](https://pnpm.io) and Git. Fork [the repository](https://github.com/HoltropAF/sideQuest), then:

```sh
git clone https://github.com/YOUR_GITHUB_USERNAME/sideQuest.git
cd sideQuest
pnpm install
pnpm dev
```

Open the address it prints. Without settings the app has no sync and connects to no database, which is fine for most work. To work with sync, make a file `.env.local`:

```
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Git ignores that file. Everything that starts with `VITE_` ends up in the public app, so never put a secret or `service_role` key there. The publishable key can only do what the row-level security rules allow. `VITE_SUPABASE_ANON_KEY`, the name myrecipes uses, works too; if both are set, the publishable one wins. For sign-in on your computer, add `http://localhost:5173` to the redirect URLs in Supabase.

Careful: the app on your computer then talks to the same database as your live app, so what you delete is really deleted. Make a second free project if you want a playground.

The author's own site is the one exception in the code: a build from the author's repository uses the author's project and takes no new accounts (`ownerBuild` in `vite.config.ts`, `ownSite` in `src/supabase.ts`).

## Making a change

Start a branch, change something, and the page updates as you save. Before you push, run what GitHub runs too:

```sh
pnpm lint
pnpm test
pnpm build
```

Then open a pull request into `dev`. [Branches and releases](#branches-and-releases) has the rest.

## Contributing

Bug fixes, clearer wording and more towns with a pin are welcome. Start with an [issue](https://github.com/HoltropAF/sideQuest/issues) for anything big, so that you don't build something that doesn't fit. Keep changes small and focused, and add an entry to `public/changelog.md` when someone will notice them. SideQuest is released under the MIT licence, so you are also free to take your copy in your own direction.

## Stack

React 19, TypeScript and Vite, with Leaflet for the map and `@supabase/supabase-js` for sign-in and sync. There is no router and no state library. `pnpm build` type-checks and builds; `pnpm test` runs Vitest tests of the sync rules, badges, imports and other pure pieces. `pnpm lint` runs ESLint.

## Layout

| Path | Contents |
| --- | --- |
| `src/App.tsx` | The frame: which screen and sheet show |
| `src/useApp.ts` | App state and everything the screens can do |
| `src/screens/`, `src/sheets/`, `src/components/` | Tabs, pop-up sheets and shared pieces. The screens are `Home`, `Collection` (Activities and Food), `Logged` (the Memories tab, with `Badges` inside), `Settings` and `Welcome`; there is no map screen |
| `src/screens/Home.tsx`, `src/home.css` | Home: the map with a card at the top and the suggested idea at the bottom |
| `src/components/MapView.tsx` | The Leaflet map, its search, filters and legend. Home passes it a `header` and a `footer` slot, the suggested idea as `focus`, how much of the map the two cards cover (`top`, `bottom`) and `onLook`, called when a drag ends |
| `src/weather.ts` | The weather spot: Amsterdam to start, the 10 km step before a new spot counts, the nearest known city, and the Open-Meteo address rounded to two decimals. Unit-tested in `weather.test.ts` |
| `src/homeButton.ts`, `src/components/StarCompass.tsx` | Which Home button the bottom bar shows, and the drawn star compass. `trail` fills the star with `--trail-1` to `--trail-3`, set per accent in `theme.css` |
| `src/components/Logo.tsx` | The logo as drawn in the app, so its greens follow the accent colour; the flag stays orange |
| `src/data/` | The built-in collection and place lookup |
| `src/components/SettingsPages.tsx` | Settings tabs and search, which reads the drawn settings and opens a folded row it finds. The stored tab ids are `general`, `account` (shown as Profile), `look`, `adding` (shown as Ideas) and `data` |
| `src/components/Choice.tsx` | Small Settings controls: `Segmented` (a row of choices), `Switch` and `Fold` (a row that shows its value and opens in place) |
| `src/mapTiles.ts`, `src/components/MapThumb.tsx` | The still map that stands in for a photo: which OpenStreetMap squares cover a point, and the picture made of them. Squares load only when a card comes into view |
| `src/suggest.ts` | Which idea fits now: pure points for weather, distance and time, with the reasons, and the order for the dice |
| `src/aiImport.ts`, `skills/sidequest-ideas/SKILL.md` | Reading an answer of an AI, the prompt, and the skill. The rules live once, in `aiRules`; a test fails when the skill file says something else |
| `src/shared.ts`, `src/components/SharedIdea.tsx` | What another app shared (`share_target` in the manifest) |
| `src/shareCard.ts`, `src/components/ShareIdea.tsx` | The card and text that are shared |
| `src/sky.ts` | Day, night, rain and snow for the landscapes |
| `src/fun/moments.ts`, `src/components/Moments.tsx` | The stamp and the new level |
| `src/filters.ts`, `src/components/FilterSheet.tsx` | The one filter: `filters.ts` is pure (towns of an idea, matching, the rows with their counts), `FilterSheet` draws the tabs and rows. Collection, Memories and MapView each keep their own ticks |
| `src/scene.ts`, `src/components/Scene.tsx` | The landscape for an idea with neither a photo nor a place: which drawing fits (by name, place, then category) and the drawings |
| `src/data/stations.ts` | The towns that can be placed on the map by name |
| `src/photoLink.ts`, `src/components/PhotoPicker.tsx` | Choosing a photo by way of Google Images. A link on your own idea is the first web link in `notion_photo_urls` (`photo` on a local idea); files and links on built-in ideas go to the cover store in `extras.ts` |
| `src/data/demo.ts`, `src/demoVisits.ts`, `src/components/ExamplePicker.tsx` | The 20 example ideas, the three visits of the demo, and the screen to tick examples and copy them to your own list |
| `src/starter.ts`, `src/screens/Welcome.tsx`, `src/welcome.css` | Who this copy is for. `starter.ts` decides once, on first load, whether an install already had data: then `sq-starter` (show the built-in Amsterdam list) and `sq-welcomed` are on. A new install has both off and sees `Welcome`. `startDemo` writes invented visits and sets `sq-demo`. The browser tests run as an existing install unless they pass both keys as `false`. |
| `src/badges.ts`, `src/screens/Badges.tsx`, `src/badges.css` | Badges and levels. `badges.ts` is pure: the list, the numbers each badge asks for (`badgeStats`), tiers, points and `levelOf`. `Badges.tsx` draws the page inside `Logged` (the Memories tab) and holds `BadgeWatcher`, which celebrates a new badge once; only `sq-badges-celebrated` and `sq-memories-part` are stored. |
| `src/components/GeneralSettings.tsx`, `ProfileCard.tsx`, `ViewPicker.tsx` | The General tab's quick links and credits, the profile card with your name, and the six Memories views with a sketch each |
| `src/settings.css` | Settings, the star Home button and the logo colour |
| `src/theme.css`, `theme.ts` | Every colour as a variable, with dark values and accent hues |
| `src/importIdeas.ts`, `useIdeaImport.ts` | Import ideas from a file: the strict check, duplicates, adding and Undo |
| `src/extras.ts` | What stays on the device and needs no database: priority marks and cover pictures |
| `src/fun/` | Motion and fun: preferences, season dates (`seasons.ts`), milestones, canvas confetti and snow (`particles.ts`), haptics, the season layer, the add button on Home, the birthday row and the X on the map (`treasure.ts`: when it hides, how often it was found). Add `?season=halloween` (or any season name) to the address to preview one |
| `src/photoStore.ts` | A checked second copy of photos in IndexedDB, and the overflow when browser storage is full |
| `src/place-enrichment.ts` | Verified addresses, prices and websites, matched to items **by name** |
| `src/supabase.ts` | The Supabase client, and what this build is: `hasSync` (a database is set) and `ownSite` (someone's own copy, not the author's site; see `ownerBuild` in `vite.config.ts`) |
| `src/storage.ts` | Reading and writing browser storage without losing data |
| `src/visits.ts` | Visit dates and what counts as a visit |
| `src/edits.ts` | Editing and deleting ideas and visits |
| `src/pendingDelete.ts`, `useUndoableDelete.ts` | The five seconds of **Undo**: what waits is stored, so closing the app finishes it |
| `src/backup.ts`, `src/wipe.ts`, `src/recover.ts` | Photos in a backup, Delete all data, and the ways out when the app does not start |
| `src/feedback.ts`, `src/updates.ts`, `src/changelog.ts` | Send feedback, a new version that waits, and reading the changelog for **What's new** |
| `src/sync/merge.ts` | Pure rules for what to take from Supabase and what to send |
| `src/sync/engine.ts` | One sync run: upload, delete, merge and push |
| `src/sync/remote.ts` | The Supabase calls, including the photo checks |
| `src/sync/visitSync.ts` | Whole visits, in a table of their own |
| `src/sync/useSync.ts` | When to sync, the first-sync question and the status |
| `src/index.css`, `branding.css`, `compass-home.css`, `quiet.css` | Shared styles, in this order; the last one wins and holds the rules for buttons in sheets |
| `public/sw.js`, `manifest.webmanifest` | Offline shell and install details |
| `public/sidequest-logo.svg`, `icon-192-v3.png`, `icon-512-v3.png` | The logo in its original green, and the app icons made from it. The `-v2` icons are kept for installed copies and the upgrade check |
| `public/setup.html`, `setup.sql`, `setup.js`, `setup.css` | The page about making your own copy, and the whole database as one script. `setup.test.ts` keeps them in step with the app |
| `scripts/sidequest-visits.sql` | The visits table, for a database from before 0.12.0 |
| `scripts/normalize-activity-taxonomy.sql` | One-off category clean-up |

## Data flow

Home picks one idea that has not been done, priority ideas first and then what `suggest.ts` finds fitting, and hands it to `MapView` as `focus`; the dice only moves on to the next one. `MapView` gives that idea a large pin, and shows search or filter results instead while either is in use.

The weather spot lives in `useApp.ts`. It asks the browser for the position when the app opens and each time it becomes visible again, and `lookAt` moves the spot when the position or the middle of the map is at least 10 km away. Nothing about the spot is stored.

The lists are built from four sources: the built-in collection, rows from `sidequest_activities`, locally added items and, on top of all of them, matching entries from `place-enrichment.ts`. Built-in food places have ids based on their position (`food-0`, `food-1` and so on), so reordering them breaks saved favourites and visits. Add new ones at the end.

Every sheet is a `Dialog` (`src/components/Dialog.tsx`). Short questions and choices use `Popup` (a small centred card drawn on `document.body`); a yes or no goes through `confirmPopup` in `components/confirm.tsx`, which replaces the browser's own dialog. The e2e `device()` answers those cards the way it used to answer browser dialogs (`page.answer`, `page.dialogs`). `StatusStrip` is the one line at the top for states; the `.toast-stack` at the bottom holds what you just did. `layers.ts` keeps them in a stack with one history entry each, so Back, Escape and focus act on the top one only.

## What is stored in the browser

| Key | Contents |
| --- | --- |
| `sq-items` | Locally added ideas and drafts |
| `sq-saved` | Favourite ids |
| `sq-visits` | Visits, including photos as data URLs, or `idb:<name>` for one that only fits in IndexedDB |
| `sq-photo-copy` | Result of the last check of the photo copy |
| `sq-priority`, `sq-covers` | Priority idea ids, and the ids that have a cover picture. The pictures themselves are in the photo store (IndexedDB) under `cover:<id>`. Both are in backups (`extras`), never synced; Delete all data clears them |
| `sq-fun`, `sq-birthday`, `sq-birth-year` | Fun & motion choices; a birthday as `MM-DD` and, if given, its year (in backups, never synced) |
| `sq-home-place` | Your home as a place with coordinates (`src/homePlace.ts`). Never synced, not in backups |
| `sq-celebrated`, `sq-pins-seen`, `sq-seen-season`, `sq-egg`, `sq-secret` | Small flags: milestones already shown (in backups), map pins already seen, seasonal greetings shown this year, the Easter egg year, the Easter egg found |
| `sq-current-tab`, `sq-settings-page`, `sq-logged-view`, `sq-category-order`, `sq-activity-add-mode`, `sq-food-add-mode` | Preferences. A stored current tab of `map` opens Home |
| `sq-theme`, `sq-accent`, `sq-home-button` | Theme, accent colour and the Home button (`compass`, `star` or `trail`). Not in backups |
| `sq-profile-name` | The name on the profile card in Settings. Never sent anywhere and not in backups |
| `sq-starter`, `sq-welcomed`, `sq-demo`, `sq-demo-list` | The older Amsterdam list, the welcome screen passed, the demo, and `2` when that demo shows the examples of 1.2.0 |
| `sq-treasure`, `sq-treasure-finds` | The X on the map: found, and `{ count, day, today }`. The count is in backups |
| `sq-memories-part`, `sq-badges-celebrated`, `sq-level` | Visits or Badges, and which badges and level were already celebrated |
| `sq-seen-version`, `sq-feedback-draft`, `sq-feedback-queue` | The version whose news was read; feedback being written or waiting |
| `sq-remote-rows` | Offline copy of the stored collection |
| `sq-visit-sync`, `sq-visits-gone` | Per visit what was last agreed with the server; visits deleted by hand |
| `sq-pending-delete` | A deletion that can still be undone |
| `sq-sync` | Last known server values, conflicts, refused photos and the last result |
| `sq-sync-approved` | Whether this account may send from this device |
| `sq-photo-removals` | Removed photos still to delete |
| `sq-idea-edits`, `sq-deleted-ideas` | Changes and deletions still to send |
| `sq-gone-ideas` | Ideas deleted elsewhere that visits here still refer to |

Every write goes through `write()` in `src/storage.ts`, which saves all its entries or none. A value that cannot be read is copied to a key ending in `-unreadable` first.

Supabase keeps its session under its own key. A backup file holds `customItems`, `savedIds`, `visits`, `cloudPhotos` (photos that are only in Supabase), `fun` (Fun & motion, birthday and milestones shown), `extras` (priority marks and cover pictures), and for reference a `syncedSnapshot` of the stored collection and `serverRows`, the rows as Supabase held them. Restoring asks for confirmation, reads all but the last two, resets `sq-sync` and asks the first-sync question again. Other preferences are not included.

An ideas file (`src/importIdeas.ts`) is a different thing: `{ "app": "SideQuest", "type": "ideas", "version": 1, "ideas": [...] }`. Each idea has a UUID `id`, `kind` `"activity"`, `name`, `category` (one the Add form offers), `area` (the town), and optionally `note`, `website` (http or https), `price` (moved into the note), `tags`, `icon`, `recommended`, `draft` (false), `syncPending`, empty `locations` and `research` (checked, then dropped). Anything else refuses the whole file. Importing only appends to `sq-items`. A new item has `holdUntil`: the sync and the waiting count skip it until then, so Undo never has to reach Supabase.

## Supabase

**Whole visits** go through `src/sync/visitSync.ts`, after the older sync, into `sidequest_visits`: one row per visit, marked `deleted` rather than removed. `sq-visit-sync` holds what was last agreed for each visit, so changes on two devices can be joined field by field; `sq-visits-gone` lists visits deleted by hand, the only ones that are deleted elsewhere. Copies the older sync makes (ids that start with `imported-`) are joined with the real visit. When the table is missing, `off` is set and nothing else happens. The private note is never in it.

The app reads, inserts and updates `sidequest_activities`, reads, inserts and deletes `sidequest_saved` (favourites), and stores photos in the private `sidequest-photos` bucket under `<user id>/<idea id>/`. A row is deleted from `sidequest_activities` only when you delete the idea. A deleted visit clears the visit columns of its row, and an earlier visit is then sent in its place. All three tables have row-level security rules that match the signed-in user to `owner_id`.

Sync keeps no list of operations. It compares this device and the server with the last known server values, and whatever still differs is waiting to be sent. A photo is deleted only after no row refers to it. There is no migration history: `public/setup.sql` makes everything and can be run again.

A row counts as a food place when its categories mention food, drink, a restaurant or a bar and it does not look like an experience (workshop, tasting, tour and so on).

## Feedback

Feedback is inserted into `app_feedback`, the table myrecipes already has in the author's project (`setup.sql` does not make it), with `context.app = 'sidequest'` so the two can be told apart. Nothing in SideQuest reads it; look in the Supabase table editor.

## Service worker

The build fills `public/sw.js` with the release's file list and a cache name of its own (see `vite.config.ts`), so the whole app works offline after one visit. A new worker waits until the app is closed or the update is accepted. Pages come from the network when it answers within four seconds, otherwise from the cache. `public/boot.js` offers to clear the app cache when the app does not start; it never touches saved data. `e2e/upgrade.spec.cjs` checks the move from the earlier worker.

For each release, raise `version` in `package.json` and add a matching section to `public/changelog.md` (`## x.y.z — D Month YYYY`, short bullets). A test fails if they disagree.

Which number to raise (`x.y.z`):

| What changes | Raise | Example |
| --- | --- | --- |
| Something new you can do | the second, and the third goes back to 0 | 1.0.4 → 1.1.0 |
| A fix, or a change to something that exists | the third | 1.1.0 → 1.1.1 |
| Both in one release | the second | 1.1.1 → 1.2.0 |

The first number is for an official release: a version that is finished enough to announce, such as 2.0.0. Only the owner decides that. Released versions keep their number. A test fails if a version since 1.0.0 skips a number.

## Screenshots

`node scripts/wiki-headers.cjs` draws the page headers. All pictures are of 2.0.0, in light mode at phone size, with demo content. The numbered boxes come from `marks` in the script. `node e2e/pictures.cjs` takes them all again, or only the ones you name (`node e2e/pictures.cjs home filter`). It starts the app against the stand-in for Supabase and uses the network only for map squares. Run it when the interface changes, look at the result, and commit it.

README pictures live in `docs/readme/` and wiki pictures in `docs/wiki/images/`.

## This guide and the wiki

The pages in `docs/wiki` are the source; the [wiki on GitHub](https://github.com/HoltropAF/sideQuest/wiki) is a copy. When they change on `main`, the workflow `.github/workflows/wiki.yml` copies them over, so don't edit the wiki itself: the next copy overwrites it.

`scripts/wiki.cjs` writes the pages the way a wiki wants them (names with spaces, full links). The pictures stay in `docs/wiki/images` and are shown from there, each by the commit that last changed it, so that nobody keeps seeing an old copy. To see the result first, run `node scripts/wiki.cjs <folder>` with a checkout of the wiki. A page you remove or rename has to be deleted in the wiki by hand.

## Checks

`pnpm lint` checks the code, `pnpm test` runs the unit tests and `pnpm e2e` runs browser checks against an in-memory stand-in for Supabase, so they never touch a real project. The browser checks need Chrome; set `CHROME_PATH` if it is not found. GitHub runs lint, the unit tests and the build on every pull request and on pushes to `main` and `dev`. It does not run the browser checks by itself, because they take about 15 minutes.

**Before a release**, run the browser checks yourself on the commit you are releasing (about 15 minutes):

```
pnpm e2e
```

`pnpm e2e fun` runs only the files whose name contains `fun`. To run them on GitHub instead, open **Actions → Check → Run workflow** and pick the branch, or use `gh workflow run check.yml --ref <branch>`.

## Branches and releases

Work goes feature branch, then `dev`, then `main`. Only `main` is deployed.

- A feature or fix gets its own branch and a pull request into `dev`. The quick checks run on it as on any pull request, and nothing is deployed.
- A release is one pull request from `dev` into `main`, merged with a **merge commit**, not a squash, so the history of each change stays. It carries one version bump in `package.json` and one entry in `public/changelog.md`, which is what **What's new** shows.
- After the merge, tag the merge commit `v<version>` and make a GitHub release of it with the changelog entry as text. Attach the AI skill as `SKILL.md` and as `sidequest-ideas-skill.zip` (the folder `sidequest-ideas` with that file in it), under exactly these names: the README links to them in the latest release.
- When `main` has moved, bring `dev` level with it (a fast-forward) before the next feature branch.

Vercel builds every pushed branch by default, and its free plan limits how many builds a day. `vercel.json` therefore has an `ignoreCommand`: Vercel runs it before each build and **skips the build when it exits 0**. `[ "$VERCEL_GIT_COMMIT_REF" != "main" ]` exits 0 for every branch except `main`, so only `main` is built. The setting is read from the branch being built, so it applies to a branch once that branch contains it. To look at a change before releasing it, run `pnpm dev` or `pnpm build` and `pnpm preview` locally.

## Rolling back a release

Each release is one merge commit on `main`, so `git revert -m 1 <commit>` on `main` undoes it and Vercel deploys the result; in Vercel, **Promote** on an earlier deployment is quicker. No release needs a change to the database; 0.12.0 can use one more table and works without it. Notes for the risky ones:

- **Service worker (stored app, updates).** An installed app picks up the earlier build the same way it picks up any update. If an app ever fails to start, it offers **Clear the app cache and reload**, which removes stored app files and never touches your data.
- **Photo copy.** The copy in IndexedDB is added next to the photos in browser storage, which stay untouched, so older builds keep working. Only a photo saved while storage was full lives solely in the copy; download a backup before rolling back.
- **Backups with photos and Delete all data.** Both only read or remove data on the device. A backup made by a newer build also restores in an older one, which ignores the photo part.

## Shared parts

What works the same in several tabs is one piece of code: `SearchField`, `SelectBar`, `SwipeRow`, `useLongPress` and `useTabSwipe` in `src/components`, and `shortDate` and `visitPhotos` in `src/visits.ts`. Forms open and close through `openIdeaForm`, `closeIdeaForm`, `openLogForm` and `closeLogForm` in `useApp.ts`; `useUnsaved` asks before a filled-in form closes. `e2e/same.spec.cjs` checks that they behave alike.

---

Back to [Home](Home.md).
