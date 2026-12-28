# Setup guide

There are three ways to use SideQuest. They differ in who looks after what, so pick the one that fits.

| | What you do | Where your data is |
| --- | --- | --- |
| **1. On one device** | Nothing: open [SideQuest](https://side-quest-six-ebon.vercel.app) and tap **Use it on this device** | In that browser only. No account, no sync |
| **2. Your own copy** | Follow this guide once (about 20 minutes, no coding) | On your devices and in your own free database |
| **3. Your own version** | The same, and you change the code as you like | The same as 2 |

**Level 1** is for trying it out, or for one phone. You don't need this page at all; do download a backup now and then.

**Level 2** is what this guide sets up: your own web address and your own database, with sync between your devices. It costs nothing, and nobody else is in between. Your copy has no link to the author's: other copies cannot reach your data, and you cannot reach theirs.

**Level 3** is level 2 plus changes. The [Developer guide](Developer-guide.md) shows how.

Moving between them is easy: **Download backup** in one place, **Restore a backup** in the other.

Would you rather be led through it with buttons to copy what you need? The app has a [set-up page](https://side-quest-six-ebon.vercel.app/setup.html) covering the same ground. A computer is easier than a phone.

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

Sign-in works by emailing you a link, and Supabase needs to know where that link should lead. In Supabase, open **Authentication**, **URL Configuration**. Put your new address, with `https://`, in **Site URL** and add it under **Redirect URLs**.

Open your address, choose **Sign in**, and use the email address of your Supabase account: the built-in mail of a free project only delivers to its own team. The first link makes your account.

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
