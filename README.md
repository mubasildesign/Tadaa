# Tadaa

All your links. One tadaa.

People make a one-screen card, publish it at `tadaa.mubasil.me/name`, and get a QR code, table stand, business cards, stickers, a lock screen and a video background.

It runs on **Cloudflare Pages** (site, cards, database) with **Firebase** for logins. Your domain and its DNS stay where they are, at Hostinger.

## Put it online

Do these in order.

### 1. Firebase: logins

1. In [console.firebase.google.com](https://console.firebase.google.com), open your project, then **Authentication > Sign-in method**. Switch on **Email/Password** and **Google**.
2. In **Authentication > Settings > Authorized domains**, add `tadaa.mubasil.me`.

### 2. GitHub

Create a repository and upload everything in this folder. `package.json` must be at the top level, not inside another folder.

### 3. Cloudflare Pages: the site

1. Open **Workers & Pages > Create application**. Choose **Pages** (it can be a small link at the bottom, "Looking to deploy Pages?"), then **Import an existing Git repository** and pick yours.
2. Framework preset: **None**. Build command: leave empty. Build output directory: `public`.
3. Press **Save and Deploy**. You get an address that ends in `.pages.dev`. Note it down.

Don't use "Add a domain" or "Connect a domain" on the Cloudflare home page. That is the one that asks you to move your nameservers.

### 4. Cloudflare: the database

1. Open **Storage & databases > D1**, press **Create database** and name it `tadaa`.
2. Go back to your Pages project: **Settings > Bindings > Add > D1 database**. Variable name: `DB` in capitals. Database: `tadaa`. Save.
3. Open **Deployments**, and on the latest one choose **Retry deployment**. The binding only works after this.

The tables are made for you.

### 5. Your address

1. In the Pages project, open **Custom domains > Set up a custom domain**, type `tadaa.mubasil.me` and continue. Do this before step 2, or the address shows a 522 error.
2. In Hostinger, open the DNS records for `mubasil.me` and add one record. Change nothing else.
   - Type: `CNAME`
   - Name: `tadaa`
   - Target: your `.pages.dev` address from step 3, without `https://`
3. Wait until Cloudflare shows the domain as **Active**.

Every push to GitHub now updates the site.

The address and Firebase values are at the top of `src/worker.js`. The privacy and terms wording is in `source/privacy.html` and `source/terms.html`. They are plain starting points, not legal advice. Update them if you add analytics, ads, payments or another service.

## Check before you share it

- Publish a card with your email, then one with Google.
- Scan the QR with an iPhone and an Android phone.
- Tap **Save contact** on both.
- Print one table stand and scan it.

Print QR codes only after `tadaa.mubasil.me` opens the site.

## Good to know

- Each login can have three cards and ten link names. Both limits are at the top of `src/worker.js`. If someone changes a link, the old one keeps redirecting, so printed codes still work.
- Visitors see the landing page at `/`. Anyone logged in goes straight to their cards.
- After login, the home page is **My cards**. The round button at the top opens the account settings.
- Every card has two links: `/name` for the card and `/name/qr` for its QR page, handy to keep open on a phone.
- A deleted account's link names stay reserved, so an old QR code never opens a stranger's card.
- Cards ask search engines not to list them, because they hold phone numbers. To change that, remove the `robots` tag in `src/worker.js`.

## Visits

- Each published card counts QR scans, link opens and button taps. People see their own numbers under each card on **My cards**.
- QR codes carry a small `?q` at the end of the address. That is how a scan is told apart from a plain link. QR codes downloaded before this was added still work, but count as link opens.
- Only daily totals are saved (`tadaa_stats`), never who the visitor was. A visit counts once until the visitor closes the tab. The maker's own visits don't count on the device where they are logged in.
- Each visit uses two server requests and each button tap one more. The free plan has 100,000 a day.

## Your private console

It lists who has an account and how many cards they made, and lets you pause or remove them. It never shows what is on a card. It does not exist until you add both of these.

In Cloudflare, open your Pages project > **Settings > Variables and Secrets**. For **Production**, add two items of type **Secret**:

| Name | Value |
| --- | --- |
| `ADMIN_PATH` | A hard-to-guess address, 8 to 60 letters, numbers or dashes. For example `desk-` followed by random letters. |
| `ADMIN_PASSWORD` | A long password you use nowhere else, at least 12 characters. |

Then redeploy, and open `tadaa.mubasil.me/` followed by your `ADMIN_PATH`.

- Keep both out of GitHub. If you forget or leak one, change it in Cloudflare and redeploy. A new password logs everyone out.
- Five wrong passwords from one place means a 15 minute wait. A login lasts 8 hours.
- **Pause** takes a person's cards offline and stops them publishing. **Resume** brings the cards back.
- **Remove** deletes their cards for good and keeps only a random account ID, so that account can't publish again. Their login itself lives in Firebase, so delete it there too: **Authentication > Users**.
- People who logged in before the console existed and never made a card show up after their next login.

## Photos

A photo shows only on designs with a natural place for one. Those have `pic:1` in `TPL` in `source/core.js`.

## Changing things

| Folder | What's in it |
| --- | --- |
| `source/` | Everything you edit: page, styles, designs, reveals, print files |
| `public/` | The finished site. Made by the build, apart from fonts and icons |
| `src/worker.js` | The server: published cards, saving, login checks, and your settings at the top |

After editing `source/` or `src/`, run `npm install` once, then `npm run build`, and push. `npm run dev` runs it on your own computer.

Useful places: designs and colours in `source/core.js` (`TPL`), roles and example people in `source/core.js` (`WHO`), the logo sound is `public/a/tadaa.mp3` (swap in any short clip with the same name; the eyes open at 0.27 seconds), entrances in `source/reveal.css`, brand colours at the top of `source/base.css` (`--ink` wine, `--tint` light wine), wording in `source/body.html`.

QR codes use [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). The logo sound uses edited piano recordings from [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). Keep the credit in `source/terms.html` while you use it. Fonts are from Google Fonts under open licences.

## License

The code is open source under the MIT license (see `LICENSE`). The license covers the code, not the Tadaa name and logo or the cards people make. A few parts have their own terms: the fonts (SIL Open Font License), qrcode-generator (MIT, Kazuhiko Arase) and the piano sound (CC BY 3.0, credited in the terms page).

The two Firebase values in `src/worker.js` are safe to be public. `ADMIN_PATH` and `ADMIN_PASSWORD` are not, so they live only in Cloudflare, never in this repository.
