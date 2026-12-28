# Using the app

<p align="center"><img src="../assets/header-trail.png" width="100%" alt="SideQuest: a trail through the hills to a pin with a flag"></p>

[Getting in](#getting-in) · [Finding your way](#finding-your-way-around) · [Your first idea](#your-first-idea) · [Deciding](#decide-what-to-do) · [Logging](#log-a-visit) · [With AI](#add-ideas-with-ai) · [Backups](#keep-your-data-safe) · [Sync](#sync-between-your-devices)

## Getting in

<img src="images/welcome.png" align="right" hspace="14" width="34%" alt="The welcome screen: 1 Use it on this device, 2 Make it your own, 3 Try the demo first">

Open [SideQuest](https://side-quest-six-ebon.vercel.app) on your phone or computer. There are three ways in:

1. **Use it on this device.** The app opens with nothing in it, and what you add stays in this browser.
2. **Make it your own.** Shows how to get your own copy with your own database, so that your list syncs between your devices.
3. **Try the demo first.** Fills the app with 20 example ideas and three invented visits. **Exit demo**, at the top of **Settings**, takes it all away again.

On your own copy, the first two buttons are **Start my own list** and **Sign in**.

> **Start with something.** On an empty list, tap **Choose from example ideas** and tick what you like.

<br clear="all">

<details>
<summary><b>Put it on your home screen</b></summary>
<br>

Open **Settings**, **Data**, **On this device** and tap **Install SideQuest**. Does your browser not offer that? Choose **Install app** or **Add to Home Screen** from its menu.

On an iPhone, open the site in Safari, tap the Share button and choose **Add to Home Screen**.

</details>

## Finding your way around

<p align="center"><img src="images/tab-bar.png" width="62%" alt="The bottom bar: 1 Activities, 2 Food, 3 Home, 4 Memories, 5 Settings"></p>

| | Button | What you find there |
| :---: | --- | --- |
| **1** | **Activities** | Things to do |
| **2** | **Food** | Places to eat and drink |
| **3** | **Home** | The map, with one idea for now |
| **4** | **Memories** | What you did, and your badges |
| **5** | **Settings** | Colours, backups and sync |

Sheets that slide up close with their **×**, your phone's Back gesture or the Escape key. If you filled something in, SideQuest asks **Close without saving?** first.

A line at the top tells you when a new version is ready, when you are offline, or when changes are waiting to sync. Short messages such as **Saved** and **Undo** appear at the bottom.

## Your first idea

<p align="center">
  <img src="images/add-menu.png" align="top" hspace="4" width="38%" alt="The Add to SideQuest menu">
  <img src="images/add-activity.png" align="top" hspace="4" width="38%" alt="The Add activity form">
</p>

1. **Tap the +** on Home and pick **Add activity** or **Add food place**. The **+** at the top of **Activities** and **Food** does the same.
2. **Give it a name** and choose a category.
3. **Say where.** A city, an address or the name of a place, one per line. Leave it empty and the idea simply isn't on the map.
4. **Tap Add to SideQuest.** Notes, a website, a price, tags and a cover photo are optional.

No time to finish? **Save as draft** keeps it under **Settings**, **Ideas**. There you can also choose **Step by step**, if you prefer smaller steps to one form.

<details>
<summary><b>How a place gets its pin</b></summary>
<br>

A large Dutch city, or one of a few other known names, gets a pin at its station. Anything else is looked up with OpenStreetMap, so the text you type there is sent to that service. If a place cannot be matched, the idea is still saved and you are told. A draft keeps every line you typed.

</details>

## Decide what to do

<p align="center"><img src="images/home-pick.png" width="62%" alt="The bottom of Home: 1 the suggested idea, 2 the dice, 3 Let's do this, 4 the plus"></p>

1. **One idea**, with why it fits now: the weather, the distance or the time of day. Ideas you flagged come first, and what you already did stays out.
2. **The dice.** Not in the mood? Roll another.
3. **Let's do this** opens it. So does tapping the idea, or its large pin on the map.
4. **The +** adds something new.

## Log a visit

<img src="images/log-visit.png" align="right" hspace="14" width="29%" alt="The Log this visit form: 1 when, 2 how was it">

Been there? Open the idea and tap **Log visit**.

1. **When?** Today, yesterday, a date, or **Undetermined** if you don't remember.
2. **How was it?** One to five, or **Not rated**.

Then say whether you would go again, write down what made it memorable and add up to three photos. **More details** has room for who joined, what you spent, a highlight and a private note.

Tap **Save memory** and you'll find it under **Memories**. The **Badges** side there shows what your visits have earned.

**Going again?** An idea you have done shows your last visit, and its button says **Log again**.

**Something to correct?** Under **Memories**, swipe the visit to the right, or tap its **…**.

<br clear="all">

## Change or delete an idea

Open the idea and tap **…** at the top. **Edit** changes everything except its kind. **Delete** removes it with its visits, their photos and the favourite, after asking once. **Undo** stays at the bottom for five seconds.

<details>
<summary><b>What happens when you delete</b></summary>
<br>

Nothing is removed from Supabase before **Undo** has gone. After that it is deleted there too, and a backup does not bring that back. If you close SideQuest during those five seconds, the delete finishes the next time you open it.

Deleting one visit or a draft asks no question and only offers **Undo**; deleting several at once asks. Drafts are under **Settings**, **Ideas**. Ideas from the old built-in list cannot be edited or deleted.

</details>

## Add ideas with AI

<img src="images/add-ai.png" align="right" hspace="14" width="32%" alt="Add ideas with AI: ask your own AI, then paste its answer">

SideQuest has no AI in it. It works together with the one you already use.

1. Tap the **+** on Home and choose **Add with AI**.
2. Type a wish, such as "rainy day ideas near Utrecht", or paste links. Tap **Open ChatGPT**, **Open Claude** or **Copy prompt**.
3. Send the prompt. You can add screenshots or photos there.
4. Copy the whole answer, come back, tap **Paste** and then **Check the ideas**.
5. See what is new and what you already have, and tap **Add**. **Undo** stays for ten seconds.

**Use it often?** Give your AI the skill once, and "SideQuest ideas from this link" is enough. Take it from the bottom of that screen or from the [latest release](https://github.com/HoltropAF/sideQuest/releases/latest): `sidequest-ideas-skill.zip` for Claude, `SKILL.md` for the others.

> An AI can be wrong. Check the town and the website before you go.

<br clear="all">

## More ways to add

**From another app.** On Android, with SideQuest installed, tap **Share** in Instagram, your browser or Google Maps and choose **SideQuest**. The link becomes a draft that you finish in the form. iPhones do not let web apps do this; paste the link under **Add with AI** instead.

<img src="images/import.png" align="right" hspace="14" width="34%" alt="The preview: 3 new ideas, 0 already there">

### Import ideas

A whole list at once, from a SideQuest ideas file (`.json`). It only adds: nothing you have is replaced.

1. Open **Settings**, **Data**, **Restore or import**, **Import ideas from a file**.
2. Check the preview. What you already have is skipped.
3. Signed in? Download a backup first, with the button in the preview.
4. Tap **Add**. **Undo** takes the whole import back for ten seconds.

<br clear="all">

<details>
<summary><b>The small print of importing</b></summary>
<br>

A backup is not an ideas file: that goes through **Restore a backup**. An idea counts as already there when it is the same idea, or has the same name in the same town.

Nothing is sent before **Undo** has gone. After that, new ideas are also in Supabase, where they can only be removed one at a time. An idea you have logged a visit for in the meantime is kept.

Imported ideas are ordinary activities. Price and "check first" are in the note, and they get a pin at the town's station, for towns SideQuest knows. If anything in the file is unexpected (an unknown field, a link that is not a web address, more than 500 ideas or 1 MB), nothing is added at all.

</details>

## Keep your data safe

> **Make a backup now and then.** Open **Settings**, **Data**, **Keep a copy** and tap **Download backup**. Keep the file somewhere else than on your phone.

The backup is one file with everything, photos and private notes included, so treat it as private. Without an account it is your only second copy. With sync it still matters: private notes, drafts, priority marks and cover pictures are never in your database.

**Bringing it back:** **Restore a backup**, under **Restore or import**, replaces what is on the device with what is in the file. You see both counts and confirm before anything changes.

<details>
<summary><b>More about backups and storage</b></summary>
<br>

**Photos.** The backup includes photos that are only in Supabase; restoring it uploads nothing a second time. If a photo cannot be fetched, the backup is still made and you are told how many are missing.

**Restoring** also brings back the priority marks, cover pictures, birthday, Fun & motion choices and treasure count in the file. Download a fresh backup first all the same. It does not remove anything from Supabase, and if you are signed in you are asked again before anything is sent.

**On this device**, on the same tab, shows how much room your data takes and whether the photo copy checked out. **Clear cached data** there removes only copies that can be fetched again.

**Full or blocked storage.** SideQuest says that it couldn't save and changes nothing. A form you were filling in stays open.

</details>

## Who can see your data

Only you.

- **On one device**, nothing you write leaves it. The app does ask OpenStreetMap for the map and for an address you type, and Open-Meteo for the weather, with a place rounded to about a kilometre.
- **On your own copy**, ideas, favourites and visits are also in your own Supabase project. Every row and photo belongs to your account, and the database refuses to show it to another. Private notes, drafts, priority marks, your birthday and your home address never go there.

There are no adverts and no tracking. [Features](Features.md#sync) has the full list of what goes where.

## Sync between your devices

This is for [your own copy](Setup-guide.md). The shared address takes no new accounts.

<p align="center">
  <img src="images/sign-in.png" align="top" hspace="4" width="30%" alt="The sign-in sheet">
  <img src="images/first-sync.png" align="top" hspace="4" width="30%" alt="Before the first sync: what will be sent">
  <img src="images/sync-status.png" align="top" hspace="4" width="30%" alt="The Profile tab with the state of sync">
</p>

1. **Sign in.** Under **Settings**, **Profile**, enter your email address and open the link you get on the same device. The first link makes your account.
2. **Check what goes.** The first time, SideQuest shows what it is about to send. Tap **Download backup**, then **Start sync**. **Not now** sends nothing; **Review first sync** on **Profile** brings you back.
3. **See that it worked.** **Profile** says **Up to date**, how many changes are waiting, or what went wrong. **Sync now** tries again straight away.

**Sign out** is in the same sheet and only counts for this device. What was loaded into **Memories** stays on it. More in [the details of sync](Features.md#sync).

## Delete all data

**Settings**, **Data**, **Advanced**, **Delete all data** shows what will go, asks you to download a backup and to type **DELETE**, then empties SideQuest on that device and signs it out.

Nothing in Supabase is deleted: sign in again and your collection returns. Private notes and drafts come back only from the backup.
