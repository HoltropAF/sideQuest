<p align="center">
  <img src="docs/assets/header-map.svg" alt="SideQuest: What shall we do? A folded map with a dotted trail to the SideQuest pin" width="760">
</p>

<p align="center">
  <a href="https://side-quest-six-ebon.vercel.app/"><img src="https://img.shields.io/badge/open_the-app-df5b32?style=for-the-badge&labelColor=173f2c" alt="Open the app"></a>
  <a href="https://github.com/HoltropAF/sideQuest/wiki"><img src="https://img.shields.io/badge/read_the-wiki-df5b32?style=for-the-badge&labelColor=173f2c" alt="Read the wiki"></a>
  <a href="public/changelog.md"><img src="https://img.shields.io/badge/version-2.1.0-df5b32?style=for-the-badge&labelColor=173f2c" alt="Version 2.1.0"></a>
</p>

<p align="center">
  <img src="docs/readme/home.png" alt="Home: the map with one suggested idea" width="18%">
  <img src="docs/readme/activities.png" alt="Activities list with the All, Favourites, Done and Priority tabs" width="18%">
  <img src="docs/readme/memory.png" alt="A logged visit: blokarting on the beach, with a photo, a story and a rating" width="18%">
  <img src="docs/readme/badges.png" alt="Badges, with the level and what is closest to unlocking" width="18%">
  <img src="docs/readme/settings.png" alt="Settings, the Look tab with the three Home buttons" width="18%">
</p>

SideQuest keeps your ideas for things to do and places to eat in one spot, so that "what shall we do?" has an answer. Save an idea, get a suggestion on the map, and log the visit afterwards with a rating, a note and up to three photos. It is made for your phone and can be installed like an app.

SideQuest is made by one person for their own use, and meant to be copied. Everyone has **their own copy**: their own web address at Vercel, their own database at Supabase, and nothing in between. You can look around first at [side-quest-six-ebon.vercel.app](https://side-quest-six-ebon.vercel.app): use it on that one device, or try the demo with invented visits. That site takes no new accounts.

The screenshots show demo content.

## What it does

**Suggests.** Home is the map, with one suggested idea at the bottom. Ideas you flagged to do soon come first, then what fits the weather, the distance and the time of day, with a line that says why. Tap the dice for another, and the map moves along; tap **Let's do this** to open it.

**Collects.** Activities and food places each have their own searchable list, with a filter for what and where, and tabs for favourites, done and priority ideas. Unfinished ideas can be kept as drafts, and a list of ideas can be imported from a file.

**Fills itself.** Share a link from another app and it becomes a draft (Android, with SideQuest installed). Or **Add with AI**: give your own ChatGPT or Claude the ready prompt with links, screenshots or a wish, and paste its answer back. Use it often? Give your AI [the SideQuest skill](#the-ai-skill).

**Passes it on.** Share an idea as a card with its picture and links; your notes, price and visits stay out of it.

**Moves quickly.** Swipe an idea to the right to log a visit, or your own idea to the left to delete it. Hold an idea to pick several and favourite, flag or delete them together. Memories work the same: right to edit, left to delete, hold to pick several. Swipe over the title or the tabs to go from one tab to the next.

**Maps.** The suggested idea has a large pin and your other places are dots. Drag and zoom the map, tap a pin, and search or filter by kind, category, favourites or visits. The weather at the top is for where you are, if you allow it, and follows the map when you drag it far.

**Remembers.** The **Memories** tab holds your visits as a quiet list by month, or as a feed, timeline, scrapbook, monthly chapters or deck.

**Rewards.** The other side of **Memories** is **Badges**: thirty-two little trophies for visits, food places, areas, notes, photos, friends and streaks, most with tiers from bronze to diamond and a few kept secret. They add up to a level, from Wanderer to Living legend. They are worked out from your visits, so there is nothing to keep up.

**Plays along.** Small animations, confetti for milestones and seasonal touches, all under **Fun & motion** and all off when you ask for reduced motion. Flag the ideas you want to do soon, give any idea a photo, found on Google Images in two taps or taken from your phone (without one it shows its spot on the map), and pick one of eight colours, with three Auroras and Solarized among them. A ninth has to be found: look for the X on the map once you have ten visits. It comes back now and then. The logo and the Home button follow the colour, and the Home button can be a compass, a star, or the star in three trail colours.

**Stays yours.** Edit or delete your ideas and memories with **Undo**, get a question before a half-filled form closes, choose a light or dark look, back everything up including photos, and keep using it offline.

## Start using it

Open [SideQuest](https://side-quest-six-ebon.vercel.app) in your phone's browser and start right away: you do not need to sign in to look around or to keep things on that device. To install it, open **Settings**, the **Data** tab, **On this device**, and tap **Install SideQuest**, or choose **Add to Home Screen** in your browser menu (on iPhone, use the Share button in Safari).

Everything stays in the browser on that one device, so download a backup now and then from **Settings**, **Data**.

## The AI skill

A small file that teaches your own AI to turn links, screenshots or a wish into ideas SideQuest can read. After that, "SideQuest ideas from this link" is enough.

| Your AI | File | Where it goes |
| --- | --- | --- |
| Claude | [sidequest-ideas-skill.zip](https://github.com/HoltropAF/sideQuest/releases/latest/download/sidequest-ideas-skill.zip) | Upload it with your skills in Claude's settings |
| Claude Code | [skills/sidequest-ideas](skills/sidequest-ideas/SKILL.md) | Copy the folder to `~/.claude/skills/` |
| ChatGPT and others | [SKILL.md](https://github.com/HoltropAF/sideQuest/releases/latest/download/SKILL.md) | Upload it to a project, or paste its text |

Copy the AI's answer and paste it in SideQuest under **+**, **Add with AI**. You see what is new before anything is added. [More about this](https://github.com/HoltropAF/sideQuest/wiki/Using-the-app#let-ai-do-the-typing).

## Make it your own

To use SideQuest on all your devices you make your own copy. It is free, takes no programming, and is explained step by step on [the set-up page](https://side-quest-six-ebon.vercel.app/setup.html), also in the app under **Make it your own**. In short:

1. **Fork** this repository.
2. Make a Supabase project and run [`public/setup.sql`](public/setup.sql) in its SQL Editor.
3. Import your fork in Vercel with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Add your new address in Supabase, sign in, and switch off new sign-ups.

Moving over what you already added? Use **Download backup** on the old address and **Restore a backup** on yours.

## Three ways to use it

| | What you get | Where your ideas are |
| --- | --- | --- |
| **Try the demo** | Invented visits, to look around in | Nowhere: they are examples |
| **On this device** | Your own list, right away. No email, no account | Only in that browser, on that one device |
| **Your own copy** | The same on all your devices, with your own web address | In your own Supabase database, which only you manage |

The [Setup guide](https://github.com/HoltropAF/sideQuest/wiki/Setup-guide) helps you make a copy. Want to change how it works? SideQuest is open source under the [MIT licence](LICENSE), and the [Developer guide](https://github.com/HoltropAF/sideQuest/wiki/Developer-guide) shows the way.

## Supabase and your data

Supabase is the online database behind the sign-in. SideQuest works without it. When you sign in, it syncs your ideas, your favourites and all your visits, with their rating, note, photos, who joined, spend and highlight. Private notes, drafts and favourites of starter ideas stay on your device, so keep using **Download backup**. Before a device sends anything for the first time, SideQuest shows what will go and lets you say no.

The author's own Supabase project is **shared with the MyRecipes app**, but SideQuest keeps to its own things: three tables, `sidequest_activities`, `sidequest_saved` (favourites) and `sidequest_visits`, and a private photo bucket, `sidequest-photos`, with one folder per user. Security rules on the tables and the bucket let a signed-in user reach only their own rows and files. Sharing has consequences. Both apps use the same sign-in accounts, so deleting an account affects both, and may delete data in both. A database backup or restore covers both apps at once, so restoring for one app also rolls back the other.

A copy reads its database from `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`) when it is built. Without them it has no sync and works on one device. It never connects to the author's project. The [Setup guide](https://github.com/HoltropAF/sideQuest/wiki/Setup-guide) has the details.

## Learn more

The [wiki](https://github.com/HoltropAF/sideQuest/wiki) has the rest: [getting started and backups](https://github.com/HoltropAF/sideQuest/wiki/Using-the-app), everything the app can do in [Features](https://github.com/HoltropAF/sideQuest/wiki/Features), and [troubleshooting](https://github.com/HoltropAF/sideQuest/wiki/Troubleshooting). What changed in each release is in the [changelog](public/changelog.md), and in the app under **Settings**, **What's new**.

Found a bug or have an idea? [Open an issue](https://github.com/HoltropAF/sideQuest/issues).

---

<p align="center">
  Built by <a href="https://instagram.com/AnnuhFloor">@annuhfloor</a> with React, Vite, Supabase and Vercel. 🧭
</p>
