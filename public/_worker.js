// The server for Tadaa. "npm run build" copies it to public/_worker.js, which is what Cloudflare Pages runs.
//   /            the tool (static, from public/)
//   /name        a published card        /name/qr    its QR page
//   /name.vcf    save contact            /og/name.jpg  picture for link previews
//   /api/*       config, free, cards, me
//   /ADMIN_PATH  the private console, only there once ADMIN_PATH and ADMIN_PASSWORD are set in Cloudflare
const SETTINGS = {
  SITE_URL: "https://tadaa.mubasil.me", // QR codes use this address
  FIREBASE_PROJECT_ID: "tadaa-8dfd2", // both Firebase values are safe to be public
  FIREBASE_API_KEY: "AIzaSyCkJlpUU80L4YiwTL76IR74I7ZFQPBn2dM",
};
const STATIC = /^\/(?:$|a\/|privacy$|terms$|favicon\.ico$)/;
const RESERVED = new Set("a api og qr app admin login logout signup account settings privacy terms about help support contact pricing blog home index www mail static assets public card cards tadaa null undefined robots favicon sitemap".split(" "));
const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;
const MAX_CARDS = 3; // cards per login
const MAX_LINKS_OWNED = 10; // link names per login, old ones included (they keep redirecting)

export default {
  async fetch(req, env) {
    env = { ...SETTINGS, ...env };
    try { return await route(req, env); }
    catch (e) { if (e instanceof Oops) return json({ error: e.message }, e.status); console.error(e); return new URL(req.url).pathname.startsWith("/api/") ? json({ error: "Something went wrong. Please try again" }, 500) : page("Something went wrong", "Please try again in a moment.", 500); }
  },
};
class Oops extends Error { constructor(status, m) { super(m); this.status = status; } }

async function route(req, env) {
  const url = new URL(req.url), path = decodeURIComponent(url.pathname).replace(/\/+$/, "") || "/", site = (env.SITE_URL || url.origin).replace(/\/+$/, "") + "/";
  if (STATIC.test(path) && env.ASSETS) return env.ASSETS.fetch(req);
  if (!env.DB && path !== "/robots.txt") { const t = "The database isn't connected yet. In Cloudflare, add a D1 binding named DB, then redeploy."; return path.startsWith("/api/") ? json({ error: t }, 503) : page("Almost there", t, 503); }
  const desk = deskPath(env); if (desk && path === "/" + desk) return console_(req, env, url, "/" + desk);
  if (path.startsWith("/api/")) return api(path.slice(5), req, env, url, site);
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Not allowed", { status: 405 });
  if (path === "/robots.txt") return new Response("User-agent: *\nDisallow: /api/\n");
  let m;
  if ((m = path.match(/^\/og\/([\w-]+)\.jpg$/))) { const r = await find(env, m[1].toLowerCase()); return r?.og ? new Response(bytes(r.og), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } }) : Response.redirect(site + "a/share.png", 302); }
  if ((m = path.match(/^\/([A-Za-z0-9-]+)(\/qr|\.vcf)?$/))) {
    const slug = m[1].toLowerCase(), r = await find(env, slug);
    if (r && (r.slug !== m[1])) return Response.redirect(url.origin + "/" + r.slug + (m[2] || "") + (url.search === "?q" ? "?q" : ""), 302); // capitals, or an old name
    if (r) return m[2] === ".vcf" ? vcard(r, site) : card(r, site, m[2] === "/qr");
    if (SLUG.test(slug) && await (await db(env)).prepare("SELECT 1 FROM tadaa_links WHERE slug = ?").bind(slug).first()) return page("This card is offline", "The person who made it has taken it down, or it is paused.", 404, `<a class="b k" href="/">Go to Tadaa</a>`);
    if (!m[2] && SLUG.test(slug) && !RESERVED.has(slug)) return page("No card here yet", "This link is free. Want it?", 404, `<a class="b k" href="/?u=${slug}">Claim it</a>`);
  }
  return page("Page not found", "Check the link and try again.", 404, `<a class="b k" href="/">Go to Tadaa</a>`);
}

/* ---------- database ---------- */
let made; // tables are created on first use, so there is no setup step
const db = async env => { made ??= env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_cards (id TEXT PRIMARY KEY, uid TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, data TEXT NOT NULL, og TEXT NOT NULL DEFAULT '', blocked INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_links (slug TEXT PRIMARY KEY, uid TEXT NOT NULL, card TEXT NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_users (uid TEXT PRIMARY KEY, email TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, seen INTEGER NOT NULL, state INTEGER NOT NULL DEFAULT 0)"), // state: 0 fine, 1 paused, 2 removed (only the random id is kept)
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_stats (card TEXT NOT NULL, day INTEGER NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (card, day, kind)) WITHOUT ROWID"), // daily totals only, nothing about the visitor. kind: scan, open or t:button name
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_tries (k TEXT PRIMARY KEY, n INTEGER NOT NULL, at INTEGER NOT NULL)"),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS tadaa_cards_uid ON tadaa_cards (uid)"), env.DB.prepare("CREATE INDEX IF NOT EXISTS tadaa_links_uid ON tadaa_links (uid)"),
]).catch(e => { made = undefined; throw e; }); await made; return env.DB; };
const find = async (env, slug) => { const r = await (await db(env)).prepare("SELECT c.slug, c.data, c.og, c.updated FROM tadaa_links l JOIN tadaa_cards c ON c.id = l.card WHERE l.slug = ? AND c.blocked = 0").bind(slug).first(); return r && { ...r, ...JSON.parse(r.data) }; };

/* ---------- api ---------- */
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
async function api(path, req, env, url, site) {
  if (path === "config") { const ok = env.FIREBASE_API_KEY && env.FIREBASE_PROJECT_ID; return json({ site, auth: ok ? { apiKey: env.FIREBASE_API_KEY, projectId: env.FIREBASE_PROJECT_ID } : null }); }
  if (path === "free") { const u = String(url.searchParams.get("u") || "").toLowerCase(); if (!SLUG.test(u) || RESERVED.has(u) || u === deskPath(env)) return json({ free: false }); const r = await (await db(env)).prepare("SELECT uid, card FROM tadaa_links WHERE slug = ?").bind(u).first(); return json({ free: !r || !r.card && !!r.uid && req.headers.has("authorization") && r.uid === await who(req, env) }); }
  if (path === "hit") return hit(req, env, url);
  const m = path.match(/^(me|cards|stats)(?:\/([\w-]{1,40}))?$/); if (!m || m[1] === "me" && m[2] || m[1] === "stats" && !m[2]) throw new Oops(404, "Not found");
  const me = await claims(req, env), uid = me.sub, D = await db(env), id = m[2], U = await seen(D, me);
  if (m[1] === "me") { if (req.method !== "DELETE") throw new Oops(405, "Not allowed"); // the names stay reserved, so an old printed QR can never open a stranger's card
    await D.batch([D.prepare(NO_STATS).bind(uid), D.prepare("DELETE FROM tadaa_cards WHERE uid = ?").bind(uid), D.prepare("UPDATE tadaa_links SET uid = '', card = '' WHERE uid = ?").bind(uid),
      U ? D.prepare("UPDATE tadaa_users SET email = '', state = 2 WHERE uid = ?").bind(uid) : D.prepare("DELETE FROM tadaa_users WHERE uid = ?").bind(uid)]); return json({ ok: true }); }
  if (m[1] === "stats") { if (req.method !== "GET") throw new Oops(405, "Not allowed"); return stats(D, id, uid); }
  if (!id) { if (req.method !== "GET") throw new Oops(405, "Not allowed"); const r = await D.prepare("SELECT id, slug, data FROM tadaa_cards WHERE uid = ? ORDER BY created").bind(uid).all(), h = await D.prepare("SELECT card, kind, SUM(n) AS n FROM tadaa_stats WHERE card IN (SELECT id FROM tadaa_cards WHERE uid = ?) AND kind IN ('scan', 'open') GROUP BY card, kind").bind(uid).all(), n = (c, k) => h.results.find(x => x.card === c && x.kind === k)?.n || 0; return json({ max: MAX_CARDS, cards: r.results.map(c => { const d = JSON.parse(c.data); return { id: c.id, slug: c.slug, n: { scan: n(c.id, "scan"), open: n(c.id, "open") }, s: { ...d.s, photo: d.card.photo } }; }) }); }
  if (req.method === "DELETE") { await D.batch([D.prepare("DELETE FROM tadaa_stats WHERE card IN (SELECT id FROM tadaa_cards WHERE id = ? AND uid = ?)").bind(id, uid), D.prepare("DELETE FROM tadaa_cards WHERE id = ? AND uid = ?").bind(id, uid), D.prepare("UPDATE tadaa_links SET card = '' WHERE card = ? AND uid = ?").bind(id, uid)]); return json({ ok: true }); }
  if (req.method !== "PUT") throw new Oops(405, "Not allowed");
  if (U) throw new Oops(403, "This account is paused, so it can't publish. Email mubasilcreatives@gmail.com if you think that's a mistake");
  return save(id, uid, req, D, deskPath(env));
}
const NO_STATS = "DELETE FROM tadaa_stats WHERE card IN (SELECT id FROM tadaa_cards WHERE uid = ?)";
// one more scan, open or tap. The card page sends these itself, so link previews and search robots don't count
async function hit(req, env, url) {
  const done = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  if (req.method !== "POST") throw new Oops(405, "Not allowed");
  if (req.headers.get("origin") !== url.origin || +req.headers.get("content-length") > 500 || /bot|crawl|spider|preview|externalhit/i.test(req.headers.get("user-agent") || "")) return done();
  let b; try { b = JSON.parse((await req.text()).slice(0, 500)); } catch { return done(); }
  const slug = String(b?.u || "").toLowerCase(), what = b?.k, name = str(b?.t, 20); if (!SLUG.test(slug) || !["scan", "open", "tap"].includes(what)) return done();
  const c = await (await db(env)).prepare(`SELECT id${what === "tap" ? ", json_extract(data, '$.card.links') AS l, json_extract(data, '$.card.feats') AS f" : ""} FROM tadaa_cards WHERE slug = ? AND blocked = 0`).bind(slug).first(); if (!c) return done();
  if (what === "tap" && !["Save contact", "Email", "Call", "WhatsApp", "See all"].includes(name) && !JSON.parse(c.l || "[]").some(l => (l.label || l.k) === name) && !JSON.parse(c.f || "[]").some(f => f.name === name)) return done(); // only buttons that are on the card
  await env.DB.prepare("INSERT INTO tadaa_stats (card, day, kind, n) VALUES (?, ?, ?, 1) ON CONFLICT (card, day, kind) DO UPDATE SET n = n + 1").bind(c.id, Math.floor(Date.now() / 864e5), what === "tap" ? "t:" + name : what).run();
  return done();
}
async function stats(D, id, uid) {
  if (!await D.prepare("SELECT 1 FROM tadaa_cards WHERE id = ? AND uid = ?").bind(id, uid).first()) throw new Oops(404, "Not found");
  const today = Math.floor(Date.now() / 864e5), [T, L] = await D.batch([D.prepare("SELECT kind, SUM(n) AS n FROM tadaa_stats WHERE card = ? GROUP BY kind ORDER BY n DESC").bind(id), D.prepare("SELECT day, kind, n FROM tadaa_stats WHERE card = ? AND day > ? AND kind IN ('scan', 'open')").bind(id, today - 30)]);
  const all = k => T.results.find(x => x.kind === k)?.n || 0, days = Array.from({ length: 30 }, (_, i) => ({ day: (today - 29 + i) * 864e5, scan: 0, open: 0 })); for (const r of L.results) if (days[r.day - today + 29]) days[r.day - today + 29][r.kind] = r.n;
  return json({ scan: all("scan"), open: all("open"), taps: T.results.filter(x => x.kind.startsWith("t:")).map(x => [x.kind.slice(2), x.n]), days });
}
async function save(id, uid, req, D, desk) {
  if (+req.headers.get("content-length") > 900000) throw new Oops(413, "That's too much for one card. Try a smaller photo");
  const raw = await req.text(); if (raw.length > 900000) throw new Oops(413, "That's too much for one card. Try a smaller photo");
  let b; try { b = JSON.parse(raw); } catch { throw new Oops(400, "That didn't arrive in one piece. Please try again"); }
  const c = clean(b?.card), s = draft(b?.s), slug = String(b?.card?.user || "").toLowerCase(), og = typeof b?.og === "string" && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]{100,340000}$/.test(b.og) ? b.og.slice(23) : "";
  if (!SLUG.test(slug) || RESERVED.has(slug) || slug === desk) throw new Oops(409, "That link can't be used. Try another");
  const fresh = id === "new"; if (fresh) id = crypto.randomUUID();
  else if (!await D.prepare("SELECT 1 FROM tadaa_cards WHERE id = ? AND uid = ?").bind(id, uid).first()) throw new Oops(404, "This card was deleted. Publish again to bring it back");
  if (fresh && (await D.prepare("SELECT COUNT(*) AS n FROM tadaa_cards WHERE uid = ?").bind(uid).first()).n >= MAX_CARDS) throw new Oops(403, `You can have ${MAX_CARDS} cards. Delete one to make room`);
  const own = await D.prepare("SELECT uid, card FROM tadaa_links WHERE slug = ?").bind(slug).first();
  if (own && own.uid !== uid) throw new Oops(409, "That link is taken. Try another");
  if (own && own.card && own.card !== id) throw new Oops(409, "Another card of yours uses that link. Try another");
  if (!own) {
    const n = await D.prepare("SELECT COUNT(*) AS n FROM tadaa_links WHERE uid = ?").bind(uid).first(); if (n.n >= MAX_LINKS_OWNED) throw new Oops(409, `You've used ${MAX_LINKS_OWNED} different links. Please go back to one of them`);
    await D.prepare("INSERT INTO tadaa_links (slug, uid, card) VALUES (?, ?, '') ON CONFLICT DO NOTHING").bind(slug, uid).run();
    if ((await D.prepare("SELECT uid FROM tadaa_links WHERE slug = ?").bind(slug).first())?.uid !== uid) throw new Oops(409, "That link is taken. Try another"); // someone was faster
  }
  const now = Date.now(), data = JSON.stringify({ card: { ...c, user: slug }, s: { ...s, photo: "" } }); // the photo is kept once, on the card
  const r = await D.batch([
    fresh ? D.prepare("INSERT INTO tadaa_cards (id, uid, slug, data, og, created, updated) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?6 WHERE (SELECT COUNT(*) FROM tadaa_cards WHERE uid = ?2) < ?7").bind(id, uid, slug, data, og, now, MAX_CARDS)
          : D.prepare("UPDATE tadaa_cards SET slug = ?3, data = ?4, og = ?5, updated = ?6 WHERE id = ?1 AND uid = ?2").bind(id, uid, slug, data, og, now),
    D.prepare("UPDATE tadaa_links SET card = ?1 WHERE slug = ?2 AND uid = ?3 AND EXISTS (SELECT 1 FROM tadaa_cards WHERE id = ?1)").bind(id, slug, uid)]);
  if (!r[0].meta.changes) throw new Oops(403, `You can have ${MAX_CARDS} cards. Delete one to make room`);
  return json({ id, slug });
}

/* ---------- checking what people send: only known fields, plain text and web links get in ---------- */
const str = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, n) : "";
const web = v => { try { const u = new URL(str(v, 2000)); return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""; } catch { return ""; } };
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
const photo = v => typeof v === "string" && v.length < 200000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v) ? v : "";
const list = (v, n) => Array.isArray(v) ? v.slice(0, n).filter(x => x && typeof x === "object") : [];
const key = v => /^[A-Za-z ]{1,20}$/.test(v) ? v : "Other link";
function clean(c) {
  if (!c || typeof c !== "object") throw new Oops(400, "That didn't arrive in one piece. Please try again");
  const name = str(c.name, 40); if (!name) throw new Oops(400, "Add your name");
  const email = str(c.email, 254), tel = v => { const d = str(v, 40).replace(/\D/g, ""); return d.length >= 7 && d.length <= 15 ? "+" + d : ""; };
  return { name, title: str(c.title, 60), photo: photo(c.photo), email: /^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(email) ? email : "", phone: tel(c.phone), wa: tel(c.wa), all: web(c.all), ftitle: str(c.ftitle, 24) || "My work", who: str(c.who, 12),
    links: list(c.links, 8).map(l => ({ k: key(l.k), label: str(l.label, 20), href: web(l.href) })).filter(l => l.href),
    feats: list(c.feats, 6).map(f => ({ name: str(f.name, 18), art: /^[a-z]{1,8}$/.test(f.art) ? f.art : "star", url: web(/^[a-z][a-z0-9+.-]*:/i.test(f.url) ? f.url : f.url ? "https://" + f.url : "") })).filter(f => f.name),
    t: int(c.t, 99), c: int(c.c, 9), bg: /^#[0-9a-f]{6}$/i.test(c.bg) ? c.bg : "#f0f2f4" };
}
// the form as the person left it, so they can carry on from any device
const draft = s => { s = s && typeof s === "object" ? s : {}; return { user: str(s.user, 30), name: str(s.name, 40), title: str(s.title, 60), photo: photo(s.photo), email: str(s.email, 254), phone: str(s.phone, 40), wa: str(s.wa, 40), ftitle: str(s.ftitle, 24), all: str(s.all, 2000), who: str(s.who, 12), tpl: int(s.tpl, 99), picked: s.picked ? 1 : 0,
  cols: Object.fromEntries(Object.entries(s.cols && typeof s.cols === "object" ? s.cols : {}).filter(([k]) => /^\d{1,2}$/.test(k)).slice(0, 40).map(([k, v]) => [k, int(v, 9)])),
  links: list(s.links, 30).map(l => ({ k: key(l.k), v: str(l.v, 2000), ...(l.t ? { t: str(l.t, 16) } : {}) })), feats: list(s.feats, 6).map(f => ({ name: str(f.name, 18), url: str(f.url, 2000), art: /^[a-z]{1,8}$/.test(f.art) ? f.art : "star" })) }; };

/* ---------- login: check the Firebase token ourselves ---------- */
const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0)), b64 = s => bytes(s.replace(/-/g, "+").replace(/_/g, "/")), part = s => JSON.parse(new TextDecoder().decode(b64(s)));
let keys = { at: 0, map: {} };
async function signer(kid) {
  if (!keys.map[kid] && Date.now() - keys.at > 10000 || Date.now() - keys.at > 3600000) {
    const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"); if (!r.ok) throw new Error("Google keys: " + r.status);
    keys = { at: Date.now(), map: Object.fromEntries((await r.json()).keys.map(k => [k.kid, k])) };
  }
  return keys.map[kid];
}
const who = async (req, env) => (await claims(req, env)).sub;
async function claims(req, env) {
  const no = () => new Oops(401, "Please log in again"), t = (req.headers.get("authorization") || "").match(/^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/), P = env.FIREBASE_PROJECT_ID; if (!t || !P) throw no();
  let h, c; try { h = part(t[1]); c = part(t[2]); } catch { throw no(); }
  const now = Date.now() / 1000;
  if (h.alg !== "RS256" || c.aud !== P || c.iss !== "https://securetoken.google.com/" + P || !(c.exp > now) || !(c.iat < now + 300) || typeof c.sub !== "string" || !c.sub || c.sub.length > 128) throw no();
  const jwk = await signer(h.kid); if (!jwk) throw no();
  const k = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, b64(t[3]), new TextEncoder().encode(t[1] + "." + t[2]))) throw no();
  return c;
}
// notes the login email and the day it was last used, for the console. Returns the state
async function seen(D, me) {
  const now = Date.now(), email = str(me.email, 254).toLowerCase(), u = await D.prepare("SELECT email, seen, state FROM tadaa_users WHERE uid = ?").bind(me.sub).first();
  if (!u) await D.prepare("INSERT INTO tadaa_users (uid, email, created, seen) VALUES (?1, ?2, COALESCE((SELECT MIN(created) FROM tadaa_cards WHERE uid = ?1), ?3), ?3) ON CONFLICT DO NOTHING").bind(me.sub, email, now).run();
  else if (u.state < 2 && (u.email !== email || now - u.seen > 864e5)) await D.prepare("UPDATE tadaa_users SET email = ?2, seen = ?3 WHERE uid = ?1 AND state < 2").bind(me.sub, email, now).run();
  return u ? u.state : 0;
}

/* ---------- pages ---------- */
// shapes that some designs share, the same as at the top of source/body.html
const DEFS = `<defs><g id="rg"><circle cx="66" cy="176" r="128" fill="var(--red)"/><circle cx="352" cy="330" r="142" fill="var(--third)"/><circle cx="120" cy="610" r="170" fill="var(--tint)"/><circle cx="300" cy="92" r="42" fill="var(--c)"/></g><linearGradient id="rgs"><stop offset="0" stop-color="#000" stop-opacity=".13"/><stop offset=".16" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset=".9" stop-color="#000" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs><path id="arc" d="M12.8 42A29.2 29.2 0 0 1 71.2 42" fill="none"/><path id="arc2" d="M6 42A36 36 0 0 0 78 42" fill="none"/>`;
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const html = (body, status = 200, extra = {}) => new Response(body, { status, headers: { "content-type": "text/html;charset=utf-8", "content-security-policy": CSP, "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin", ...extra } });
const head = (title, bg) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="theme-color" content="${bg}"><link rel="icon" href="/a/icon.svg?v=3" type="image/svg+xml"><link rel="apple-touch-icon" href="/a/icon.png?v=3">`;
function card(r, site, qr) {
  const d = r.card, desc = d.title || "All my links on one card", data = JSON.stringify({ card: d, site }).replace(/</g, "\\u003c");
  const plain = d.links.map(l => `<p><a href="${esc(l.href)}">${esc(l.label || l.k)}</a></p>`).join("");
  return html(`${head(d.name + (d.title ? " · " + d.title : ""), d.bg)}<meta name="description" content="${esc(desc)}"><meta property="og:type" content="profile"><meta property="og:title" content="${esc(d.name)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(site + r.slug)}"><meta property="og:image" content="${esc(site)}og/${r.slug}.jpg?${r.updated}"><meta property="og:image:width" content="1000"><meta property="og:image:height" content="525"><meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/a/card.css"></head><body style="background:${d.bg}" data-page="${qr ? "qr" : "card"}" data-on="${r.updated}"><svg width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS}</svg><div id="phone"><div class="scr" id="card" hidden></div><div class="scr" id="qr" hidden></div></div><div id="msg" role="status"></div><noscript><h1>${esc(d.name)}</h1><p>${esc(d.title)}</p>${plain}</noscript><script type="application/json" id="data">${data}</script><script src="/a/card.js"></script></body></html>`, 200, { "cache-control": "no-cache" });
}
function vcard(r, site) {
  const d = r.card, v = s => String(s).replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, " "), w = d.name.split(" "), last = w.length > 1 ? w.pop() : "";
  const L = ["BEGIN:VCARD", "VERSION:3.0", `N:${v(last)};${v(w.join(" "))};;;`, `FN:${v(d.name)}`]; if (d.title) L.push("TITLE:" + v(d.title)); if (d.phone) L.push("TEL;TYPE=CELL:" + d.phone); if (d.email) L.push("EMAIL;TYPE=INTERNET:" + d.email);
  if (d.photo) L.push(("PHOTO;ENCODING=b;TYPE=JPEG:" + d.photo.slice(23)).match(/.{1,74}/g).join("\r\n "));
  [{ label: "Tadaa", href: site + r.slug }, ...d.links].forEach((l, i) => L.push(`item${i + 1}.URL:${l.href}`, `item${i + 1}.X-ABLabel:${v(l.label || l.k)}`));
  return new Response(L.concat("END:VCARD", "").join("\r\n"), { headers: { "content-type": "text/vcard;charset=utf-8", "content-disposition": `inline; filename="${r.slug}.vcf"`, "x-content-type-options": "nosniff" } });
}
const page = (title, text, status, more = "") => html(`${head(title, "#f0f2f4")}<link rel="stylesheet" href="/a/plain.css"></head><body><main class="mid"><h1>${title}</h1><p>${text}</p>${more}</main></body></html>`, status);

/* ---------- the private console: who has an account and how many cards they made. Never shows what is on a card ---------- */
const HOURS = 8; // how long a login to the console lasts
const deskPath = env => { const p = String(env.ADMIN_PATH || "").trim().replace(/^\/+|\/+$/g, "").toLowerCase(); return /^[a-z0-9-]{8,60}$/.test(p) && String(env.ADMIN_PASSWORD || "").length >= 12 ? p : ""; };
const hmac = async (secret, text) => { const e = new TextEncoder(), k = await crypto.subtle.importKey("raw", e.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, e.encode(text)))].map(b => b.toString(16).padStart(2, "0")).join(""); };
const same = async (a, b) => { const k = crypto.randomUUID(), [x, y] = await Promise.all([hmac(k, a), hmac(k, b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return !d; };
const deskHtml = (body, status = 200, extra = {}) => html(`${head("Console", "#f0f2f4")}<link rel="stylesheet" href="/a/plain.css"><style>${DESK_CSS}</style></head><body><main class="desk">${body}</main></body></html>`, status, { "content-security-policy": "default-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow", "referrer-policy": "same-origin", ...extra });
async function console_(req, env, url, at) {
  const D = await db(env), secret = "tadaa console " + env.ADMIN_PASSWORD, cookie = (v, age) => ({ "set-cookie": `tadaa_desk=${v}; Path=${at}; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
  const go = (to, extra = {}) => new Response(null, { status: 303, headers: { location: at + to, "cache-control": "no-store", ...extra } });
  const login = (msg = "", status = 200) => deskHtml(`<form method="post" class="in"><h1>Console</h1><label for="p">Password</label><input id="p" name="password" type="password" autocomplete="current-password" required autofocus>${msg ? `<p class="bad" role="alert">${msg}</p>` : ""}<button class="k" name="do" value="login">Log in</button></form>`, status);
  const [exp, sig] = ((req.headers.get("cookie") || "").match(/(?:^|;\s*)tadaa_desk=(\d+)\.([0-9a-f]{64})/) || []).slice(1), ok = !!sig && +exp > Date.now() && await same(sig, await hmac(secret, exp));
  if (req.method === "GET" || req.method === "HEAD") return ok ? desk(D, env, url, at) : login();
  if (req.method !== "POST") return new Response("Not allowed", { status: 405 });
  if (req.headers.get("origin") !== url.origin || +req.headers.get("content-length") > 5000) return login("Please try again.", 403);
  const f = await req.formData(), what = String(f.get("do") || ""), uid = String(f.get("uid") || "").slice(0, 128), now = Date.now();
  if (what === "login") { // five tries from one place, sixty in all, then a wait. Counted before the password is checked
    const ip = "ip " + (await hmac(secret, req.headers.get("cf-connecting-ip") || "")).slice(0, 24), add = (k, wait) => D.prepare("INSERT INTO tadaa_tries (k, n, at) VALUES (?1, 1, ?2) ON CONFLICT (k) DO UPDATE SET n = CASE WHEN at < ?3 THEN 1 ELSE n + 1 END, at = CASE WHEN at < ?3 THEN ?2 ELSE at END RETURNING n").bind(k, now, now - wait);
    const [a, b] = await D.batch([add(ip, 9e5), add("all", 36e5), D.prepare("DELETE FROM tadaa_tries WHERE at < ?").bind(now - 864e5)]);
    if (a.results[0].n > 5 || b.results[0].n > 60) return login("Too many tries. Wait 15 minutes, then try again.", 429);
    if (!await same(String(f.get("password") || ""), String(env.ADMIN_PASSWORD))) return login("That password isn’t right.", 401);
    await D.prepare("DELETE FROM tadaa_tries WHERE k = ?").bind(ip).run(); const until = String(now + HOURS * 36e5);
    return go("", cookie(until + "." + await hmac(secret, until), HOURS * 3600));
  }
  if (what === "logout") return go("", cookie("", 0));
  if (!ok) return login("Please log in again.", 401);
  const state = n => D.prepare("UPDATE tadaa_users SET state = ?2 WHERE uid = ?1 AND state < 2").bind(uid, n), cards = n => D.prepare("UPDATE tadaa_cards SET blocked = ?2 WHERE uid = ?1").bind(uid, n);
  if (what === "pause") await D.batch([state(1), cards(1)]);
  else if (what === "resume") await D.batch([state(0), cards(0)]);
  else if (what === "remove") await D.batch([D.prepare(NO_STATS).bind(uid), D.prepare("DELETE FROM tadaa_cards WHERE uid = ?").bind(uid), D.prepare("UPDATE tadaa_links SET uid = '', card = '' WHERE uid = ?").bind(uid), D.prepare("UPDATE tadaa_users SET state = 2, email = '' WHERE uid = ?").bind(uid)]);
  else return go("");
  return go("?done=" + what);
}
async function desk(D, env, url, at) {
  await D.prepare("INSERT INTO tadaa_users (uid, email, created, seen) SELECT uid, '', MIN(created), MAX(updated) FROM tadaa_cards WHERE uid NOT IN (SELECT uid FROM tadaa_users) GROUP BY uid").run(); // people from before the console
  const q = str(url.searchParams.get("q"), 100).toLowerCase(), by = ["cards", "paused"].includes(url.searchParams.get("by")) ? url.searchParams.get("by") : "new", p = Math.min(1e4, Math.max(0, parseInt(url.searchParams.get("p"), 10) || 0)), N = 50;
  const [T, C, H, L] = await D.batch([
    D.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(created > ?), 0) AS fresh, COALESCE(SUM(state = 1), 0) AS paused FROM tadaa_users WHERE state < 2").bind(Date.now() - 6048e5), D.prepare("SELECT COUNT(*) AS n FROM tadaa_cards"), D.prepare("SELECT COALESCE(SUM(n * (kind = 'scan')), 0) AS scan, COALESCE(SUM(n * (kind = 'open')), 0) AS open FROM tadaa_stats"),
    D.prepare(`SELECT u.uid, u.email, u.created, u.seen, u.state, COUNT(c.id) AS n, GROUP_CONCAT(c.slug) AS slugs FROM tadaa_users u LEFT JOIN tadaa_cards c ON c.uid = u.uid WHERE u.state < 2 ${by === "paused" ? "AND u.state = 1" : ""} AND (?1 = '' OR instr(u.email, ?1) > 0 OR EXISTS (SELECT 1 FROM tadaa_links l WHERE l.uid = u.uid AND instr(l.slug, ?1) > 0)) GROUP BY u.uid ORDER BY ${by === "cards" ? "n DESC, " : ""}u.created DESC, u.uid LIMIT ${N + 1} OFFSET ?2`).bind(q, p * N)]);
  const t = T.results[0], day = ms => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }), mb = (C.meta?.size_after || 0) / 1e6, more = L.results.length > N, to = o => { const u = new URLSearchParams(Object.entries({ q, by, p, ...o }).filter(([k, v]) => v && v !== "new")).toString(); return esc(at + (u ? "?" + u : "")); };
  const done = { pause: "Paused. Their cards are offline and they can’t publish.", resume: "Resumed. Their cards are back online.", remove: `Removed. To delete their login too, open <a href="https://console.firebase.google.com/project/${esc(env.FIREBASE_PROJECT_ID)}/authentication/users" target="_blank" rel="noopener noreferrer">Firebase users</a>.` }[url.searchParams.get("done")];
  const act = (u, what, label, c = "") => `<form method="post"><input type="hidden" name="uid" value="${esc(u.uid)}"><button name="do" value="${what}" class="${c}">${label}</button></form>`;
  const row = u => `<li${u.state ? ' class="off"' : ""}><div class="w"><b>${u.email ? esc(u.email) : "Email shows after their next login"}</b><span>Joined ${day(u.created)} · Last used ${day(u.seen)}</span></div><div class="c"><b>${u.n} ${u.n === 1 ? "card" : "cards"}${u.state ? "<i>Paused</i>" : ""}</b><span>${u.slugs ? u.slugs.split(",").map(s => u.state ? "/" + esc(s) : `<a href="/${esc(s)}" target="_blank" rel="noopener">/${esc(s)}</a>`).join(" ") : "None yet"}</span></div><div class="a">${u.state ? act(u, "resume", "Resume") : act(u, "pause", "Pause")}<details><summary>Remove</summary><div class="sure"><p>This deletes their cards for good and stops this account publishing again.</p>${act(u, "remove", "Yes, remove", "del")}</div></details></div></li>`;
  return deskHtml(`<header><h1>Console</h1><form method="post"><button name="do" value="logout">Log out</button></form></header>${done ? `<p class="done" role="status">${done}</p>` : ""}
<dl><div><dt>People</dt><dd>${t.n}</dd></div><div><dt>New this week</dt><dd>${t.fresh}</dd></div><div><dt>Cards</dt><dd>${C.results[0].n}</dd></div><div><dt>QR scans</dt><dd>${H.results[0].scan}</dd></div><div><dt>Link opens</dt><dd>${H.results[0].open}</dd></div><div><dt>Space used</dt><dd>${mb < 10 ? mb.toFixed(1) : Math.round(mb)}<small> of 500 MB</small></dd></div></dl>
<form class="find" role="search"><input name="q" type="search" value="${esc(q)}" placeholder="Email or link name" aria-label="Email or link name">${by !== "new" ? `<input type="hidden" name="by" value="${by}">` : ""}<button class="k">Search</button></form>
<nav aria-label="Show">${[["new", "Newest"], ["cards", "Most cards"], ["paused", `Paused (${t.paused})`]].map(([k, l]) => `<a href="${to({ by: k, p: 0 })}"${k === by ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
${L.results.length ? `<ul>${L.results.slice(0, N).map(row).join("")}</ul>` : `<p class="none">${q ? "Nobody matches that." : by === "paused" ? "Nobody is paused." : "Nobody has logged in yet."}</p>`}
${p || more ? `<p class="pg">${p ? `<a href="${to({ p: p - 1 })}">Back</a>` : ""}${more ? `<a href="${to({ p: p + 1 })}">Next</a>` : ""}</p>` : ""}`);
}
const DESK_CSS = `body{background:#f0f2f4}main.desk{max-width:1080px;margin:0 auto;padding:22px 18px 70px;color:#15171c;font-size:16px;line-height:1.4}.desk h1{font-size:34px;margin:0;letter-spacing:-.035em}.desk p{margin:0}.desk header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
.desk button,.desk summary{font-family:inherit;font-size:15px;font-weight:600;line-height:1;min-height:44px;padding:0 16px;border:1px solid #c7ccd3;border-radius:12px;background:#fff;color:#15171c;cursor:pointer;display:inline-flex;align-items:center;list-style:none;box-sizing:border-box}.desk summary::-webkit-details-marker{display:none}.desk .k{background:#66023c;border-color:#66023c;color:#fff}.desk .del{background:#b3261e;border-color:#b3261e;color:#fff}.desk :focus-visible{outline:2px solid #66023c;outline-offset:2px}.desk a{color:#66023c}
.desk input:not([type=hidden]){font:inherit;font-size:16px;min-height:48px;padding:0 14px;border:1px solid #c7ccd3;border-radius:12px;background:#fff;color:#15171c;width:100%;box-sizing:border-box}
.in{max-width:340px;margin:16vh auto 0;display:grid;gap:10px}.in h1{margin-bottom:12px}.in label{font-weight:600}.in button{justify-content:center;min-height:50px;margin-top:4px}.desk .bad{color:#b3261e}.desk .done{background:#e8dfe5;border-radius:12px;padding:12px 16px;margin-bottom:16px}
.desk dl{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;margin:0 0 22px;background:#d9dde2;border-radius:16px;overflow:hidden}.desk dl div{background:#fff;padding:14px 18px}.desk dt{color:#5b606b;font-size:14px}.desk dd{margin:2px 0 0;font-size:30px;font-weight:600;letter-spacing:-.03em}.desk dd small{font-size:14px;font-weight:400;letter-spacing:0;color:#5b606b}
.find{display:flex;gap:8px}.find button{min-height:48px}.desk nav{display:flex;gap:6px;margin:14px 0}.desk nav a{min-height:44px;display:flex;align-items:center;padding:0 14px;border-radius:12px;text-decoration:none;color:#15171c;font-weight:500}.desk nav a[aria-current]{background:#e8dfe5;color:#66023c;font-weight:600}
.desk ul{list-style:none;margin:0;padding:0;background:#fff;border-radius:16px}.desk li{margin:0;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 210px;gap:8px 20px;align-items:start;padding:14px 18px}.desk li+li{border-top:1px solid #e3e6ea}.desk li b{display:block;overflow-wrap:anywhere;font-weight:600}.desk li span{color:#5b606b;font-size:14px;overflow-wrap:anywhere}.desk li span a{display:inline-block;padding:4px 8px 4px 0}.desk li i{font-style:normal;font-size:13px;margin-left:8px;padding:3px 8px;border-radius:7px;background:#f6e3c4;color:#6b4300}
.a{display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;justify-content:flex-end}.a details[open]{flex-basis:100%;max-width:300px}.sure{padding-top:10px;display:grid;gap:10px;font-size:14px}.desk .none{padding:34px 0;color:#5b606b}.pg{display:flex;gap:20px;padding:18px 0}.pg a{padding:12px 0}
@media(max-width:720px){.desk dl{grid-template-columns:1fr 1fr}.desk li{grid-template-columns:minmax(0,1fr)}.a{justify-content:flex-start}}`;
