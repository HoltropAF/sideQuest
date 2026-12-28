# Using the app

## Getting in

<img src="images/welcome.png" align="right" hspace="14" width="260" alt="The welcome screen: 1 Use it on this device, 2 Make it your own, 3 Try the demo first">

Open [SideQuest](https://side-quest-six-ebon.vercel.app) on your phone or computer. The first time you see a welcome screen with three ways in.

**Use it on this device** **(1)** opens the app with nothing in it. Everything you add stays in this browser. On your own copy this button is **Start my own list**.

**Make it your own** **(2)** explains how to get your own copy with your own database, so that your list syncs between your devices. On your own copy this button is **Sign in**.

**Try the demo first** **(3)** fills the app with 20 example ideas and three invented visits, on this device only. **Exit demo**, at the top of **Settings**, removes it and brings back the welcome screen.

An empty list doesn't have to stay empty: tap **Choose from example ideas** and tick what you like.

To keep the app on your phone like a normal app, open **Settings**, **Data**, **On this device** and tap **Install SideQuest**. If your browser does not offer that, choose **Install app** or **Add to Home Screen** from its menu. On iPhone, open the site in Safari, tap the Share button and choose **Add to Home Screen**.

<br clear="all">

## Finding your way around

<img src="images/tab-bar.png" align="right" hspace="14" width="330" alt="The bottom bar: 1 Activities, 2 Food, 3 Home, 4 Memories, 5 Settings">

Everything hangs off the bar at the bottom. **Activities** **(1)** and **Food** **(2)** are your two lists. The round button in the middle **(3)** takes you Home, which is a map with one suggested idea. **Memories** **(4)** holds what you did, with your badges, and **Settings** **(5)** your preferences and backups.

Sheets that slide up close with their **×**, your phone's Back gesture or the Escape key, one at a time. If you filled something in, SideQuest asks **Close without saving?** first.

A line at the top tells you when a new version is ready (**Update now**), when you are offline, when your database does not answer and when changes are waiting to sync. Short messages about what you just did, such as **Saved** or **Undo**, appear at the bottom.

<br clear="all">

## Your first idea

<img src="images/add-menu.png" align="right" hspace="14" width="260" alt="The Add to SideQuest menu">

On Home, tap the **+** at the bottom right (or press and hold it) and pick **Add activity** or **Add food place**. You can also use the **+** button at the top of the **Activities** or **Food** list. **Add draft** opens the activity form so that you can jot something down and finish it later. **Add with AI** is [described below](#add-ideas-with-ai), and **Add log** takes you to **Memories**.

<br clear="all">

<img src="images/add-activity.png" align="right" hspace="14" width="260" alt="The Add activity form">

Give your idea a name and choose a category. Under **Where can you do it?** (for food, **Address or city**) write a city, an address or a place name, one per line. A large Dutch city or one of a few other known names gets a pin at its station. Anything else is looked up with OpenStreetMap, so the text you type there is sent to that service. If a place cannot be matched, the idea is still saved and you are told. If you leave the box empty, the idea has no location and is left off the map. A draft keeps every line you typed.

Notes, a website, an estimated price, tags and a cover photo link are optional. Tap **Add to SideQuest** to finish, or **Save as draft** to come back to it from the **Ideas** tab of **Settings**.

Prefer smaller steps? On that tab, open **Activity form** or **Food-place form** and choose **Step by step**.

<br clear="all">

## Decide what to do

<img src="images/home.png" align="right" hspace="14" width="260" alt="Home: 1 search, 2 the weather, 3 the suggested idea, 4 the dice, 5 Let's do this, 6 the plus">

Open Home. At the bottom of the map is one suggested idea **(3)**, with why it fits now: the weather, the distance or the time of day. Ideas you flagged come first and say **On your do-soon list**. What you already did is not suggested.

Not in the mood? The dice **(4)** gives another. **Let's do this** **(5)**, the idea itself or its large pin on the map opens it.

<br clear="all">

## Log a visit

<img src="images/log-visit.png" align="right" hspace="14" width="260" alt="The Log this visit form: 1 when, 2 how was it">

Open an idea and tap **Log visit**. Choose when it happened **(1)**, give it a rating **(2)** or pick **Not rated**, say whether you would go again and write what made it memorable. You can add up to three photos. **More details** holds who joined, what you spent, a highlight and a private note. Tap **Save memory**. An idea you have done shows your last visit as a card, which opens it, and **Log again** in place of **Log visit**. To change a memory later, swipe it to the right under **Memories**, or tap its **…**.

Every visit you save appears in **Memories**, under **Visits**. The **Badges** side shows what your visits have earned and your level. **Today** and **Yesterday** follow the date on your device.

<br clear="all">

## Change or delete an idea

Open the idea, tap **…** at the top and choose **Edit** to change its name, category, places, website, notes, price, tags or cover photo link, then **Save changes**. Its kind stays the same. **Delete** removes it together with its visits, their photos and the favourite, after you confirm in a small card. A message at the bottom offers **Undo** for five seconds; nothing is removed from Supabase before it goes. Deleting one visit or a draft asks no question, only offers **Undo**; deleting several at once asks. Signed in, it is deleted from Supabase too, and a backup does not bring that back.

Ideas from the built-in list cannot be edited or deleted yet. If you close SideQuest during those five seconds, the delete finishes the next time you open it. Drafts are changed and deleted under **Settings**, **Ideas**.

## Add ideas with AI

<img src="images/add-ai.png" align="right" hspace="14" width="260" alt="Add with AI">

SideQuest has no AI in it; it works together with the one you already use.

1. Tap the plus on Home and choose **Add with AI**. It is also under **Settings**, **Data**, **Restore or import**.
2. Type a wish, such as "rainy day ideas near Utrecht", or paste links. Tap **Open ChatGPT**, **Open Claude** or **Copy prompt**.
3. In the AI, send the prompt. You can add screenshots or photos there, for example of a list or an Instagram post it cannot open.
4. Copy the whole answer, go back, tap **Paste** and then **Check the ideas**.
5. You see what is new and what you already have. Tap **Add**; **Undo** stays for ten seconds.

**Use it often?** Tap **Download the skill** at the bottom of that screen, or take it from the [latest release](https://github.com/HoltropAF/sideQuest/releases/latest): `sidequest-ideas-skill.zip` for Claude, `SKILL.md` for the others. It is a small file that teaches an AI the rules once: add it as a skill in Claude or Claude Code, or upload it to a ChatGPT project. After that, "SideQuest ideas from this link" is enough.

An AI can be wrong. Check the town and the website before you go.

<br clear="all">

## From another app

On Android, with SideQuest installed, tap **Share** in Instagram, your browser or Google Maps and choose **SideQuest**. Say whether it is an activity or a food place; it is kept as a draft with the link, and the form opens to finish it. iPhones do not let web apps do this; paste the link under **Add with AI** instead.

## Import ideas

<img src="images/import.png" align="right" hspace="14" width="260" alt="The preview before importing ideas">

**Settings**, **Data**, **Restore or import**, **Import ideas from a file** adds a whole list of activities at once. It only ever adds: nothing you have is replaced or removed.

1. Choose a SideQuest ideas file (`.json`). A backup is not one: that goes through **Restore a backup**.
2. Check the preview. It lists what will be added and counts what is skipped because you already have it (the same idea, or the same name in the same town).
3. Signed in, download a backup first with the button in the preview. The new ideas are also sent to Supabase, and there they can only be removed one at a time.
4. Tap **Add**. **Undo** stays at the bottom for ten seconds and takes the whole import back. Nothing is sent before then. An idea you have logged a visit for in the meantime is kept.

Imported ideas are ordinary activities: you can change, delete, favourite and prioritise them. Price and "check first" are in the note. On the map they get a pin at the town's station, for towns SideQuest knows. If anything in the file is unexpected (an unknown field, a link that is not a web address, more than 500 ideas or 1 MB), nothing is added at all.

<br clear="all">

## Keep your data safe

This browser keeps its own copy of your visits, favourites, photos, drafts and ideas. Signed in, your ideas, favourites and visits are in your database too, but private notes, drafts, priority marks and cover pictures are not, so clearing site data or losing the phone can still lose things. Open **Settings**, **Data**, **Keep a copy**, tap **Download backup** and keep the file somewhere else. It contains your notes, private notes and photos, so treat it as private.

The backup includes photos that are only in Supabase; restoring it uploads nothing a second time. If a photo cannot be fetched, the backup is still made and you are told how many are missing.

Under **Settings**, **Data**, **On this device** has **Install SideQuest**, how much room your data takes, whether the photo copy checked out, and **Clear cached data**, which removes only copies that can be fetched again.

**Restore a backup**, under **Restore or import**, replaces your added ideas, favourites and visits with what is in the file, and brings back the priority marks, cover pictures, birthday, Fun & motion choices and treasure count saved in it. Before anything changes, SideQuest shows how many of each you have now and how many the backup holds, and asks you to confirm. Download a fresh backup first all the same. Restoring does not remove anything from Supabase. If you are signed in, you are asked again before anything is sent.

If the browser's storage is full or blocked, SideQuest says that it couldn't save and changes nothing. A form you were filling in stays open.

## Who can see your data

Only you. Without an account nothing you write leaves your device. The app does ask two services for help: OpenStreetMap for the map and for finding an address you type, and Open-Meteo for the weather, with a place rounded to about a kilometre.

In your own copy, ideas, favourites and visits are also in your own Supabase project, where every row and photo belongs to your account and the database refuses to show it to another. Photos are in a private bucket. Private notes, drafts, priority marks, your birthday and your home address never go there.

There are no adverts and no tracking. [Features](Features.md#sync) has the full list of what goes where.

## Sign in to sync

<img src="images/sign-in.png" align="right" hspace="14" width="260" alt="The sign-in sheet">

In **Settings**, on the **Profile** tab, tap **Sign in**, enter your email address and open the link you receive on the same device. This is for your own copy, where the first link makes your account; the shared address takes no new ones. To stop, open the same sheet and tap **Sign out**. That signs out SideQuest on this device only; your other devices stay signed in. What was loaded into **Memories** stays on the device.

<br clear="all">

## The first sync

<img src="images/first-sync.png" align="right" hspace="14" width="260" alt="The first sync screen">

The first time a device has something to send, SideQuest stops and shows you how much: new ideas, visits, favourites and photos. It also says when a visit on this device would replace one already in Supabase. Tap **Download backup** and keep the file, then **Start sync**. **Not now** closes the screen and sends nothing; you can come back to it from **Settings**, **Profile**, with **Review first sync**.

If there is nothing to send, you are not asked.

<br clear="all">

## Check that it worked

<img src="images/sync-status.png" align="right" hspace="14" width="260" alt="The Profile tab with the state of sync">

In **Settings**, the card at the top of the **General** tab has a badge that says where things stand. On the **Profile** tab, the line under your account says the same in more words: **Up to date**, how many changes are waiting, or what went wrong and what to do. **Sync now** tries again straight away. **Privacy & sync**, on the same tab, lists what goes to Supabase and what stays here.

Read the [details of sync](Features.md#sync) if you use more than one device.

<br clear="all">
## Delete all data

Under **Settings**, **Data**, **Advanced**, **Delete all data** opens one page that shows what will go (including priority marks and cover pictures), and asks you to download a backup and to type **DELETE**, then empties SideQuest on that device and signs it out. Nothing in Supabase is deleted: sign in again and your collection returns. Private notes and drafts come back only from the backup.
