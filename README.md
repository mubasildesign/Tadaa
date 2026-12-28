# Tadaa

All your links. One tadaa.

People make a one-screen card, publish it at `tadaa.mubasil.me/name`, and get a QR code, table stand, business cards, stickers, a lock screen and a video background.

It runs on **Cloudflare** (site, cards, database) with **Firebase** for logins.

## Put it online

Do these in order. It takes four steps.

### 1. Firebase: logins

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project. Analytics isn't needed.
2. Open **Authentication**, press **Get started**, then switch on **Email/Password** and **Google**.
3. In **Authentication > Settings > Authorized domains**, add your domain, for example `tadaa.mubasil.me`.
4. In **Project settings > General**, add a **Web app** (the `</>` icon). Copy its `apiKey` and `projectId`.

### 2. Fill in your details

Already done in `wrangler.jsonc`:

```
"SITE_URL": "https://tadaa.mubasil.me",
"FIREBASE_PROJECT_ID": "your-project-id",
"FIREBASE_API_KEY": "AIza..."
```

The Firebase key is meant to be public, so it is fine in GitHub.

The privacy and terms wording is in `source/privacy.html` and `source/terms.html`. Read both. They are plain starting points, not legal advice. Update them if you add analytics, ads, payments or another service.

### 3. GitHub

Create a repository and upload everything in this folder. `package.json` must be at the top level, not inside another folder.

### 4. Cloudflare

1. In the Cloudflare dashboard, open **Workers & Pages > Create application > Import a repository** and pick the repository.
2. Name the project `tadaa`, the same as `name` in `wrangler.jsonc`.
3. Leave the build command empty. The deploy command is `npx wrangler deploy`.
4. Deploy. The database is created for you.
5. Open the project's **Settings > Domains & Routes > Add > Custom domain** and add your domain. `mubasil.me` must be active in the same Cloudflare account, meaning its nameservers point to Cloudflare. If your portfolio is on Framer, copy its existing DNS records across first so it keeps working.

Every push to GitHub now updates the site.

## Check before you share it

- Publish a card with your email, then one with Google.
- Scan the QR with an iPhone and an Android phone.
- Tap **Save contact** on both.
- Print one table stand and scan it.

Print QR codes only after `SITE_URL` is your real domain. A code printed with a test address keeps opening the test address.

## Good to know

- Each login can have three cards and ten link names. Both limits are at the top of `src/worker.js`. If someone changes a link, the old one keeps redirecting, so printed codes still work.
- Visitors see the landing page at `/`. Anyone logged in goes straight to their cards.
- After login, the home page is **My cards**. The round button at the top opens the account settings.
- Every card has two links: `/name` for the card and `/name/qr` for its QR page, handy to keep open on a phone.
- A deleted account's link names stay reserved, so an old QR code never opens a stranger's card.
- Cards ask search engines not to list them, because they hold phone numbers. To change that, remove the `robots` tag in `src/worker.js`.
- To take a card down: **D1 > your database > Console**, then
  `UPDATE tadaa_cards SET blocked = 1 WHERE slug = 'name';`

## Photos

A photo shows only on designs with a natural place for one. Those have `pic:1` in `TPL` in `source/core.js`.

## Changing things

| Folder | What's in it |
| --- | --- |
| `source/` | Everything you edit: page, styles, designs, reveals, print files |
| `public/` | The finished site. Made by the build, apart from fonts and icons |
| `src/worker.js` | The server: published cards, saving, login checks |

After editing `source/`, run `npm install` once, then `npm run build`, and push. `npm run dev` runs it on your own computer.

Useful places: designs and colours in `source/core.js` (`TPL`), roles and example people in `source/core.js` (`WHO`), the logo sound is `public/a/tadaa.mp3` (swap in any short clip with the same name; the eyes open at 0.27 seconds), entrances in `source/reveal.css`, brand colours at the top of `source/base.css` (`--ink` wine, `--tint` light wine), wording in `source/body.html`.

QR codes use [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). The logo sound uses edited piano recordings from [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). Keep the credit in `source/terms.html` while you use it. Fonts are from Google Fonts under open licences.
