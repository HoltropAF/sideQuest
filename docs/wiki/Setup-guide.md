# Setup guide

<p align="center"><img src="images/header-setup.png" width="100%" alt="Setup guide: a SideQuest of your own"></p>

You can use SideQuest without setting anything up. Open [the app](https://side-quest-six-ebon.vercel.app), tap **Use it on this device**, and you're done. Your list then lives on that one device.

Would you like the same list on your phone and your computer? Then you make your own copy, with its own web address and its own database. It takes about twenty minutes, it's free, and you only click, copy and paste. Nobody else is in between: other copies can't reach your data, and you can't reach theirs.

It's easiest on a computer. The app also has a [set-up page](https://side-quest-six-ebon.vercel.app/setup.html) that covers the same steps, with buttons to copy what you need.

> Already have ideas in the app? Take them along. **Download backup** in the old place, **Restore a backup** in the new one.

## 1. Copy the code

Make a free account at [GitHub](https://github.com/signup), open [SideQuest](https://github.com/HoltropAF/sideQuest) there and choose **Fork**, **Create fork**. That is your copy. For Supabase and Vercel you can then choose **Continue with GitHub**, so there are no extra passwords.

## 2. Make your database

1. Go to [supabase.com](https://supabase.com), sign in and choose **New project**. Pick a name, a password and a region near you. It takes a minute or two.
2. Open [setup.sql](../../public/setup.sql), copy all of it, paste it into Supabase's **SQL Editor** and press **Run**. You should see "Success".
3. Open **Project Settings**. Under **Data API** is the **Project URL**, under **API Keys** the **publishable key**. Keep both at hand. Never use the secret or `service_role` key: that one opens everything.

The script makes three tables (`sidequest_activities`, `sidequest_saved` and `sidequest_visits`), a private photo bucket (`sidequest-photos`), and the rules that let an account reach only its own rows and files. You can run it again; it removes nothing.

## 3. Put it online

Go to [vercel.com](https://vercel.com), sign in with GitHub, choose your copy of SideQuest and press **Import**. Before you deploy, open **Environment Variables** and add these two:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | the Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | the publishable key |

Press **Deploy**. After a minute you get an address such as `my-sidequest.vercel.app`. That's your app.

## 4. Connect sign-in

The first sign-in works by emailing you a link, and Supabase needs to know where that link should lead. In Supabase, open **Authentication**, **URL Configuration**. Put your new address, with `https://`, in **Site URL** and add it under **Redirect URLs**.

Open your address, choose **Sign in**, and use the email address of your Supabase account: the built-in mail of a free project only delivers to its own team. The first link makes your account; after that you can choose a password in the app.

Then close the door behind you: in Supabase, under **Authentication**, **Sign In / Providers**, switch off **Allow new users to sign up**. From then on the copy is only yours.

That's it. To put the app on your phone, open the address there and choose **Install app**, or **Share**, **Add to Home Screen** on an iPhone.

## Afterwards

**Updates.** Open your copy on GitHub and choose **Sync fork**. Vercel then updates your app by itself. When **What's new** mentions the database, run the script of step 2 again.

**Keeping it awake.** A free Supabase project pauses when nobody uses it for a while. Open its dashboard to wake it. Nothing is lost: the app keeps working on your device and sends your changes later.

**A database from before 0.12.0** needs one more table: run [sidequest-visits.sql](../../scripts/sidequest-visits.sql). Without it the app still works, but only the latest dated visit of each idea syncs, without its rating.

## Sharing a project with another app

One Supabase project can hold SideQuest and another personal app, as the author does with [myrecipes](https://github.com/HoltropAF/myrecipes). SideQuest keeps to its own `sidequest_` tables and its own bucket.

Keep in mind that the apps then share accounts, limits, outages and database backups. Deleting a user removes their sign-in for both apps, and their rows too. Restoring a database backup rolls back both. And the privacy rules have to be right in **both** apps, because a signed-in user of one can reach the database with the same key as the other.

## Hosting it somewhere else

`pnpm build` makes a `dist` folder that any static host with HTTPS can serve, at the root of a domain. Set the two variables before you build. Without them the app has no sync and works on one device.

`vercel.json` sets the security headers, which another host needs in its own way. They allow your own site, HTTPS pictures, Supabase, the weather service and OpenStreetMap, and let the app ask where you are for the weather.

---

**Next:** [Use it on more than one device](Using-the-app.md#use-it-on-more-than-one-device). Did something go wrong? See [Troubleshooting](Troubleshooting.md). Want to change how it works? Read the [Developer guide](Developer-guide.md).
