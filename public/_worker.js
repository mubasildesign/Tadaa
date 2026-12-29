// The server for Tadaa. "npm run build" copies it to public/_worker.js, which is what Cloudflare Pages runs.
//   /            the tool (static, from public/)
//   /name        a published card        /name/qr    its QR page
//   /name.vcf    save contact            /og/name.jpg  picture for link previews
//   /api/*       config, free, cards, me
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
  if (path.startsWith("/api/")) return api(path.slice(5), req, env, url, site);
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("Not allowed", { status: 405 });
  if (path === "/robots.txt") return new Response("User-agent: *\nDisallow: /api/\n");
  let m;
  if ((m = path.match(/^\/og\/([\w-]+)\.jpg$/))) { const r = await find(env, m[1].toLowerCase()); return r?.og ? new Response(bytes(r.og), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } }) : Response.redirect(site + "a/share.png", 302); }
  if ((m = path.match(/^\/([A-Za-z0-9-]+)(\/qr|\.vcf)?$/))) {
    const slug = m[1].toLowerCase(), r = await find(env, slug);
    if (r && (r.slug !== m[1])) return Response.redirect(url.origin + "/" + r.slug + (m[2] || ""), 302); // capitals, or an old name
    if (r) return m[2] === ".vcf" ? vcard(r, site) : card(r, site, m[2] === "/qr");
    if (!m[2] && SLUG.test(slug) && !RESERVED.has(slug)) return page("No card here yet", "This link is free. Want it?", 404, `<a class="b k" href="/?u=${slug}">Claim it</a>`);
  }
  return page("Page not found", "Check the link and try again.", 404, `<a class="b k" href="/">Go to Tadaa</a>`);
}

/* ---------- database ---------- */
let made; // tables are created on first use, so there is no setup step
const db = async env => { made ??= env.DB.batch([
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_cards (id TEXT PRIMARY KEY, uid TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, data TEXT NOT NULL, og TEXT NOT NULL DEFAULT '', blocked INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL, updated INTEGER NOT NULL)"),
  env.DB.prepare("CREATE TABLE IF NOT EXISTS tadaa_links (slug TEXT PRIMARY KEY, uid TEXT NOT NULL, card TEXT NOT NULL)"),
  env.DB.prepare("CREATE INDEX IF NOT EXISTS tadaa_cards_uid ON tadaa_cards (uid)"), env.DB.prepare("CREATE INDEX IF NOT EXISTS tadaa_links_uid ON tadaa_links (uid)"),
]).catch(e => { made = undefined; throw e; }); await made; return env.DB; };
const find = async (env, slug) => { const r = await (await db(env)).prepare("SELECT c.slug, c.data, c.og, c.updated FROM tadaa_links l JOIN tadaa_cards c ON c.id = l.card WHERE l.slug = ? AND c.blocked = 0").bind(slug).first(); return r && { ...r, ...JSON.parse(r.data) }; };

/* ---------- api ---------- */
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
async function api(path, req, env, url, site) {
  if (path === "config") { const ok = env.FIREBASE_API_KEY && env.FIREBASE_PROJECT_ID; return json({ site, auth: ok ? { apiKey: env.FIREBASE_API_KEY, projectId: env.FIREBASE_PROJECT_ID } : null }); }
  if (path === "free") { const u = String(url.searchParams.get("u") || "").toLowerCase(); if (!SLUG.test(u) || RESERVED.has(u)) return json({ free: false }); const r = await (await db(env)).prepare("SELECT uid, card FROM tadaa_links WHERE slug = ?").bind(u).first(); return json({ free: !r || !r.card && !!r.uid && req.headers.has("authorization") && r.uid === await who(req, env) }); }
  const m = path.match(/^(me|cards)(?:\/([\w-]{1,40}))?$/); if (!m || m[1] === "me" && m[2]) throw new Oops(404, "Not found");
  const uid = await who(req, env), D = await db(env), id = m[2];
  if (m[1] === "me") { if (req.method !== "DELETE") throw new Oops(405, "Not allowed"); // the names stay reserved, so an old printed QR can never open a stranger's card
    await D.batch([D.prepare("DELETE FROM tadaa_cards WHERE uid = ?").bind(uid), D.prepare("UPDATE tadaa_links SET uid = '', card = '' WHERE uid = ?").bind(uid)]); return json({ ok: true }); }
  if (!id) { if (req.method !== "GET") throw new Oops(405, "Not allowed"); const r = await D.prepare("SELECT id, slug, data FROM tadaa_cards WHERE uid = ? ORDER BY created").bind(uid).all(); return json({ max: MAX_CARDS, cards: r.results.map(c => { const d = JSON.parse(c.data); return { id: c.id, slug: c.slug, s: { ...d.s, photo: d.card.photo } }; }) }); }
  if (req.method === "DELETE") { await D.batch([D.prepare("DELETE FROM tadaa_cards WHERE id = ? AND uid = ?").bind(id, uid), D.prepare("UPDATE tadaa_links SET card = '' WHERE card = ? AND uid = ?").bind(id, uid)]); return json({ ok: true }); }
  if (req.method !== "PUT") throw new Oops(405, "Not allowed");
  return save(id, uid, req, D);
}
async function save(id, uid, req, D) {
  if (+req.headers.get("content-length") > 900000) throw new Oops(413, "That's too much for one card. Try a smaller photo");
  const raw = await req.text(); if (raw.length > 900000) throw new Oops(413, "That's too much for one card. Try a smaller photo");
  let b; try { b = JSON.parse(raw); } catch { throw new Oops(400, "That didn't arrive in one piece. Please try again"); }
  const c = clean(b?.card), s = draft(b?.s), slug = String(b?.card?.user || "").toLowerCase(), og = typeof b?.og === "string" && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]{100,340000}$/.test(b.og) ? b.og.slice(23) : "";
  if (!SLUG.test(slug) || RESERVED.has(slug)) throw new Oops(409, "That link can't be used. Try another");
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
async function who(req, env) {
  const no = () => new Oops(401, "Please log in again"), t = (req.headers.get("authorization") || "").match(/^Bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/), P = env.FIREBASE_PROJECT_ID; if (!t || !P) throw no();
  let h, c; try { h = part(t[1]); c = part(t[2]); } catch { throw no(); }
  const now = Date.now() / 1000;
  if (h.alg !== "RS256" || c.aud !== P || c.iss !== "https://securetoken.google.com/" + P || !(c.exp > now) || !(c.iat < now + 300) || typeof c.sub !== "string" || !c.sub || c.sub.length > 128) throw no();
  const jwk = await signer(h.kid); if (!jwk) throw no();
  const k = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("RSASSA-PKCS1-v1_5", k, b64(t[3]), new TextEncoder().encode(t[1] + "." + t[2]))) throw no();
  return c.sub;
}

/* ---------- pages ---------- */
// shapes that some designs share, the same as at the top of source/body.html
const DEFS = `<defs><g id="rg"><circle cx="66" cy="176" r="128" fill="var(--red)"/><circle cx="352" cy="330" r="142" fill="var(--third)"/><circle cx="120" cy="610" r="170" fill="var(--tint)"/><circle cx="300" cy="92" r="42" fill="var(--c)"/></g><linearGradient id="rgs"><stop offset="0" stop-color="#000" stop-opacity=".13"/><stop offset=".16" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset=".9" stop-color="#000" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs><path id="arc" d="M12.8 42A29.2 29.2 0 0 1 71.2 42" fill="none"/><path id="arc2" d="M6 42A36 36 0 0 0 78 42" fill="none"/>`;
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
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
