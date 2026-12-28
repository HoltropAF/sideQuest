# Troubleshooting

<p align="center"><img src="images/header-troubleshooting.png" width="100%" alt="Troubleshooting: for the day it rains on your parade"></p>

Something not doing what you expected? Tap the sentence that sounds like your problem.

One thing before you try anything big: download a backup first, under **Settings**, **Data**, **Keep a copy**. And never clear the browser's site data without one, because that removes everything.

## In the app

<details>
<summary><b>A planned or cancelled visit has gone</b></summary>
<br>

SideQuest no longer has those statuses. Old entries of that kind are still kept in the browser and in backups, but they are not shown.

</details>

<details>
<summary><b>A place is in the wrong spot or not on the map</b></summary>
<br>

Add a more complete address, including the city. A star means SideQuest only knows the city. The map is on Home. Open the idea, tap **Edit** and correct the line.

</details>

<details>
<summary><b>SideQuest says it couldn't save</b></summary>
<br>

The browser's storage for the site is full or blocked, usually because of photos. Nothing was changed and your form is still open. A new photo that does not fit is normally kept in the browser's larger store instead; if even that fails, remove a photo and try again, or copy what you typed, then download a backup from **Settings**, **Data**. Do not clear site data before you have the backup: it removes everything.

</details>

<details>
<summary><b>SideQuest does not start, or shows "Something went wrong"</b></summary>
<br>

Stay online. Tap **Reload** first. If you see **Clear the app cache and reload**, tap it: it removes only the stored copy of the app, not your ideas, visits or photos. **Download my data** saves a file you can restore later.

</details>

<details>
<summary><b>The weather is for the wrong city</b></summary>
<br>

The weather on Home is for where you are when your browser may share your location, and for Amsterdam when it may not. Allow location for SideQuest in your browser's site settings to change that. Dragging the map at least 10 km moves the weather to the middle of the map; it returns to where you are the next time you open the app or come back to it. The city under the temperature is the nearest one SideQuest knows, and is left out when none is near.

</details>

<details>
<summary><b>The app looks out of date</b></summary>
<br>

Close SideQuest completely and open it again while online; a new version is let in when the app is closed. Your version and **Check for updates** are in the line at the top of **Settings**.

</details>

<details>
<summary><b>A search or filter is gone when I come back to a tab</b></summary>
<br>

That is on purpose: every tab starts afresh. The view you chose for **Memories**, and whether you were on **Visits** or **Badges**, is remembered.

</details>

## Signing in and syncing, on your own copy

<details>
<summary><b>A line at the top says your database is not answering</b></summary>
<br>

A free Supabase project is paused after a quiet spell. Open the Supabase dashboard, restore the project, then tap **Try again**. Nothing is lost: your changes wait on the device.

</details>

<details>
<summary><b>The sign-in link does not work</b></summary>
<br>

Open the link on the same device and browser you asked from, and check that your app's address is in the project's allowed redirect URLs. An installed app and the browser can keep separate sign-ins, particularly on iPhone. **There is no account with this address here** means you are on the shared address, which takes no new accounts: [make your own copy](Setup-guide.md).

</details>

<details>
<summary><b>My collection does not load</b></summary>
<br>

You need a connection and a signed-in session. Open **Settings** and check the card at the top of the **General** tab. A free Supabase project that has been idle for a while may be paused; restore it from the Supabase dashboard.

</details>

<details>
<summary><b>My visits or favourites are not on my other device</b></summary>
<br>

Open **Settings** on the first device and look at the card at the top of the **General** tab. If it says **Not sending**, open **Profile** and tap **Review first sync**. If it says something is waiting, tap **Sync now** on **Profile**. Then open SideQuest on the second device while signed in and online. Private notes, drafts and favourites of starter ideas never sync; move those with a backup.

</details>

<details>
<summary><b>Settings shows a sync error</b></summary>
<br>

The line says what failed and what to try. Nothing is removed from your device because of an error. If it keeps happening, download a backup.

</details>

<details>
<summary><b>An idea says it was not uploaded</b></summary>
<br>

Supabase already has a different idea with the same name. Yours is still on the device. Tap **Upload as a separate idea** under **Settings**, **Profile**, if it really is another one.

</details>

<details>
<summary><b>A photo stays on this device only</b></summary>
<br>

Supabase did not accept it. The rest has synced. Open the visit, remove that photo and add it again as a JPEG or PNG.

</details>

<details>
<summary><b>A visit deleted on one device still shows on another</b></summary>
<br>

Open SideQuest on both devices while online: the first one sends the deletion, the second one takes it. A visit is removed elsewhere only when you deleted it by hand. With a database from before 0.12.0 that lacks the visits table, a device keeps a visit that holds something only it knows, such as a rating; delete it there too, or [add the table](Setup-guide.md#afterwards).

</details>

<details>
<summary><b>Ratings or earlier visits do not sync</b></summary>
<br>

Your database was set up before 0.12.0. Run [scripts/sidequest-visits.sql](../../scripts/sidequest-visits.sql) in its SQL Editor, then tap **Sync now**.

</details>

---

Still stuck? [Open an issue](https://github.com/HoltropAF/sideQuest/issues) and say what you did, what happened, and which version is in the line at the top of **Settings**. Leave out anything private.

Back to [Using the app](Using-the-app.md) or [Home](Home.md).
