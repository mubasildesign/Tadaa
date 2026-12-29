/* ---------- accounts and publishing (the real site only) ---------- */
let CFG = {}, A = null, after = null, signup = true;
let api = async (path, opt = {}) => { const h = {}; if (A?.user()) h.authorization = "Bearer " + await A.token(); if (opt.body) h["content-type"] = "application/json";
  const r = await fetch("/api/" + path, {method:opt.method || "GET", headers:h, body:opt.body ? JSON.stringify(opt.body) : undefined}), d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || "Something went wrong. Please try again"), {status:r.status}); return d; };
/* designs are saved by their own number, so the order in the app can change later */
const pack = () => ({...S, tpl:TPL[S.tpl].n, cols:Object.fromEntries(Object.entries(S.cols).map(([i,c]) => [TPL[i]?.n ?? 0, c]))});
const unpack = s => ({...blankCard(""), ...s, tpl:Math.max(0, idx(s.tpl)), cols:Object.fromEntries(Object.entries(s.cols||{}).map(([n,c]) => [idx(+n), c]).filter(([i]) => i >= 0))});
const sig = () => JSON.stringify(pack()), changed = () => !pub || pub.sig !== sig();
/* a QR is only worth printing once the link behind it is online */
const ready = () => !LIVE || !!pub && pub.slug === slug(S.user).replace(/-$/,"");
const pubUI = () => { const on = !!pub, ch = changed(), u = A?.user();
  $("publish").textContent = !on ? "Publish my Tadaa" : ch ? "Publish changes" : "Published"; $("publish").disabled = false; $("publish").hidden = on && !ch;
  $("live").hidden = $("opn").hidden = $("opq").hidden = !on; if (on && LIVE) { $("opn").href = "/" + pub.slug; $("opq").href = "/" + pub.slug + "/qr"; }
  $("qrl").textContent = SHOW + (slug(S.user).replace(/-$/,"") || "yourname") + "/qr"; document.body.toggleAttribute("data-in", !!u);
  $("ln").hidden = !(on && pub.slug !== slug(S.user).replace(/-$/,"")); $("ln").textContent = on ? `Your old link, ${SHOW}${pub.slug}, will keep working too.` : "";
  if (LIVE) $("qn").textContent = ready() ? "Test a printed code with your phone before you print many." : "Publish first. Then your QR code opens your card.";
  $("login").hidden = !!u || !CFG.auth; $("me").hidden = !u; $("reset").hidden = !!u; if (u) { $("me").textContent = (u.email || "?")[0].toUpperCase(); $("acw").textContent = u.email || "Your account"; $("pwd").hidden = !A.hasPassword(); } };
const ask = (title, text, btns) => { $("ash").textContent = title; $("asp").textContent = text; $("asb").replaceChildren(...btns.map(([t,fn,k]) => { const b = document.createElement("button"); b.type = "button"; b.className = "b" + (k ? " k" : ""); b.textContent = t; b.onclick = () => { $("ask").close(); fn?.(); }; return b; })); $("ask").showModal(); };

/* log in */
const loadAuth = async () => { if (!A) { const m = await import("/a/auth.js"); A = await m.start(CFG.auth); } return A; };
const authUI = m => { signup = m; $("aub").textContent = m ? "Create account" : "Log in"; $("aut").textContent = m ? "I have an account" : "Create an account"; $("aup").autocomplete = m ? "new-password" : "current-password"; $("aur").textContent = ""; };
const openAuth = (title, isNew, then) => { if (!CFG.auth) return say("Accounts aren't set up on this site yet"); after = then; $("auh").textContent = title; authUI(isNew); $("aup").value = ""; if (!$("auth").open) $("auth").showModal(); loadAuth().catch(() => $("aur").textContent = "Login couldn't load. Check your connection and try again"); };
const WHY = {"auth/email-already-in-use":"This email already has an account. Log in instead", "auth/invalid-credential":"The email or password is wrong", "auth/wrong-password":"The email or password is wrong", "auth/user-not-found":"The email or password is wrong", "auth/invalid-email":"This email looks incomplete", "auth/weak-password":"Use at least 8 characters", "auth/password-does-not-meet-requirements":"Use at least 8 characters", "auth/too-many-requests":"Too many tries. Wait a few minutes", "auth/network-request-failed":"No connection. Please try again", "auth/popup-blocked":"Your browser blocked the Google window. Allow it, or use your email", "auth/unauthorized-domain":"Google login isn't set up for this address yet. Use your email", "auth/operation-not-allowed":"This way of logging in isn't switched on yet"};
const tryAuth = async fn => { $("aur").textContent = ""; $("aub").disabled = $("aug").disabled = true;
  try { await loadAuth(); await fn(); $("auth").close(); await arrived(); } catch (e) { if (!["auth/popup-closed-by-user","auth/cancelled-popup-request"].includes(e.code)) { console.error(e); const m = WHY[e.code] || "That didn't work. Please try again"; $("auth").open ? $("aur").textContent = m : say(m); } } finally { $("aub").disabled = $("aug").disabled = false; } };
$("aux").onclick = () => $("auth").close(); $("aut").onclick = () => authUI(!signup);
$("aug").onclick = () => tryAuth(() => A.google());
$("auf").onsubmit = e => { e.preventDefault(); const m = $("aue").value.trim(), p = $("aup").value; if (!mailOk(m)) return $("aur").textContent = "This email looks incomplete"; if (signup && p.length < 8) return $("aur").textContent = "Use at least 8 characters"; if (!p) return $("aur").textContent = "Type your password"; tryAuth(() => signup ? A.signUp(m,p) : A.signIn(m,p)); };
$("auz").onclick = async () => { const m = $("aue").value.trim(); if (!mailOk(m)) return $("aur").textContent = "Type your email first"; try { await loadAuth(); await A.reset(m); } catch (e) { if (e.code !== "auth/user-not-found") return $("aur").textContent = WHY[e.code] || "That didn't work. Please try again"; } $("aur").textContent = "If this email has an account, a reset link is on its way"; };
$("login").onclick = () => openAuth("Log in", false, null);
const wipe = () => { S = blankCard(""); started = false; uid = ""; pub = null; key = "new"; drafts = {}; CARDS = []; $("claim").value = ""; sync(); go("start"); };
const waiting = () => { stash(); return Object.keys(drafts).length; };
$("lgo").onclick = () => { const out = async () => { await A.out(); wipe(); say("Logged out"); }; waiting() ? ask("Log out?", "Changes you haven't published will be lost.", [["Log out",out,1],["Stay"]]) : out(); };
$("pwd").onclick = async () => { try { await A.reset(A.user().email); say("We've emailed you a link to change it"); } catch { say("That didn't work. Please try again"); } };
$("del").onclick = () => ask("Delete your account?", "All your cards go offline and your QR codes stop working. This can't be undone.", [["Delete everything", async () => { try { await api("me",{method:"DELETE"}); await A.remove(); wipe(); say("Account deleted"); } catch (e) { if (e.code === "auth/requires-recent-login") { await A.out(); wipe(); return openAuth("Log in again to finish deleting", false, async () => { await A.remove(); wipe(); say("Account deleted"); }); } say(e.message); } }],["Keep my account",null,1]]);

/* ---------- my cards ---------- */
let MAX = 3;
/* the open card is S. Moving to another one keeps unpublished changes in drafts */
const stash = () => { delete drafts[key]; if (started && (pub ? changed() : own())) drafts[key] = {S, pub}; };
const show_ = (k, d) => { delete drafts[k]; key = k; S = d.S; pub = d.pub; started = true; open = -1; mode = S.who ? "best" : ""; sync(); };
const online = c => { const s = unpack(c.s), k = S; S = s; const g = sig(); S = k; return {S:s, pub:{slug:c.slug, sig:g}}; };
const pick = k => { if (k !== key || !started) { stash(); const c = CARDS.find(c => c.id === k); show_(k, drafts[k] || online(c)); } };
const mine = () => { stash(); const all = [...CARDS.map(c => ({k:c.id, ...online(c), ...(drafts[c.id] ? {S:drafts[c.id].S, late:1} : {}), slug:c.slug, n:c.n})), ...(drafts.new ? [{k:"new", S:drafts.new.S, slug:""}] : [])];
  $("mine").innerHTML = all.map(c => `<div class="mc1" data-c="${esc(c.k)}"><button type="button" data-do="edit" aria-label="Edit ${esc(c.S.name || "card")}"><span class="clip"><span class="scr" style="display:block"></span></span></button><div><strong>${esc(c.S.name.trim() || "New card")}</strong>${c.slug ? `<a ${LIVE ? `href="/${esc(c.slug)}" target="_blank" rel="noopener"` : `data-do="see"`}>${esc(SHOW + c.slug)}</a><a ${LIVE ? `href="/${esc(c.slug)}/qr" target="_blank" rel="noopener"` : `data-do="seeqr"`}>QR page</a>` : `<span class="ad">${esc(SHOW + c.S.user)}</span>`}${!c.slug ? "<em>Not published yet</em>" : c.late ? "<em>Changes not published</em>" : ""}${c.slug ? `<button type="button" class="vis" data-do="visits">${BARS}${many(c.n?.scan || 0,"scan")}, ${many(c.n?.open || 0,"open")}</button>` : ""}<div class="bs"><button type="button" class="b k" data-do="edit">Edit</button><button type="button" class="b" data-do="share">${c.slug ? "Share" : "Publish"}</button><button type="button" class="icb" data-do="bin" aria-label="Delete ${esc(c.S.name || "card")}">${G.bin}</button></div></div></div>`).join("");
  $$("#mine .scr").forEach((e,i) => { const c = all[i], k = S; S = c.S; const D = view(); S = k; paint(e, c.S.tpl, c.S.cols[c.S.tpl]||0); e.dataset.n = D.name; e.innerHTML = cardHTML(D, c.S.tpl).replace(/<(\/?)(a|button)\b/g,"<$1span").replace(/ href="[^"]*"/g,""); fitScr(e); }); cut($("mine"));
  $("newc").hidden = all.length >= MAX || !!drafts.new; $("full").textContent = all.length >= MAX ? `You can have ${MAX} cards. Delete one to make room.` : ""; store(); };
$("mine").onclick = e => { const b = e.target.closest("[data-do]"); if (!b) return; const k = b.closest(".mc1").dataset.c, a = b.dataset.do;
  if (a === "visits") return visits(CARDS.find(c => c.id === k));
  if (a.startsWith("see")) { pick(k); return peek(a === "seeqr" ? "qr" : "card"); } /* stays on My cards, so Back comes back here */
  if (a !== "bin") { pick(k); return go(a === "edit" ? "you" : "share"); }
  const c = CARDS.find(c => c.id === k), gone = () => { CARDS = CARDS.filter(x => x.id !== k); delete drafts[k]; if (key === k) { key = "new"; pub = null; started = false; S = blankCard(""); } first(); go("home"); say("Card deleted"); };
  ask("Delete this card?", c ? `${SHOW}${c.slug} goes offline and its QR code stops working.` : "This card isn't published. It will be gone for good.", [["Delete card", async () => { try { if (c) await api("cards/" + k, {method:"DELETE"}); gone(); } catch (e) { say(e.message); } }],["Keep it",null,1]]); };
/* how often a card was scanned, opened and tapped */
const BARS = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-6M12 20V5M19 20v-9"/></svg>', many = (n, w) => `${n.toLocaleString("en")} ${w}${n === 1 ? "" : "s"}`;
const visits = async c => { let r; try { r = await api("stats/" + c.id); } catch (e) { return say(e.message); } c.n = {scan:r.scan, open:r.open};
  const top = Math.max(4, ...r.days.map(d => d.scan + d.open)), day = t => new Date(t).toLocaleDateString("en-GB", {day:"numeric", month:"short", timeZone:"UTC"}), H = 120, saved = r.taps.find(t => t[0] === "Save contact")?.[1] || 0, most = Math.max(1, ...r.taps.map(t => t[1])), sum = r.days.reduce((n, d) => n + d.scan + d.open, 0);
  const bar = (d, i) => { const a = d.scan/top*H, b = d.open/top*H, g = a && b ? 2 : 0; return `<g data-i="${i}"><rect x="${i*10}" y="0" width="10" height="${H}" fill="transparent"/>${b ? `<rect class="op" x="${i*10+1.5}" y="${H-a-b}" width="7" height="${Math.max(1.5,b-g)}" rx="1.5"/>` : ""}${a ? `<rect class="sc" x="${i*10+1.5}" y="${H-a}" width="7" height="${a}" rx="1.5"/>` : ""}</g>`; };
  $("stb").innerHTML = `<p class="stl">${esc(SHOW + c.slug)}</p><dl><div><dt><i class="sc"></i>QR scans</dt><dd>${r.scan.toLocaleString("en")}</dd></div><div><dt><i class="op"></i>Link opens</dt><dd>${r.open.toLocaleString("en")}</dd></div><div><dt>Saved</dt><dd>${saved.toLocaleString("en")}</dd></div></dl>
    ${r.scan + r.open ? `<h3>Last 30 days</h3><p id="std" aria-live="polite">${many(sum,"visit")}</p><svg class="ch" viewBox="0 0 300 ${H}" role="img" aria-label="Visits per day over the last 30 days, ${sum} in all">${r.days.map(bar).join("")}<path d="M0 ${H}H300"/></svg><p class="ax"><span>${day(r.days[0].day)}</span><span>Today</span></p>` : `<p class="nov">No visits yet. Share your link or show your QR code, and they’ll show up here.</p>`}
    ${r.taps.length ? `<h3>What people tapped</h3><ul>${r.taps.map(([t,n]) => `<li><span>${esc(t)}</span><b>${n.toLocaleString("en")}</b><i style="width:${n/most*100}%"></i></li>`).join("")}</ul>` : ""}<p class="note">${LIVE ? "Your own visits on this device don’t count. We count visits, not who the visitors are." : "Sample numbers for the demo."}</p>`;
  const ch = $("stb").querySelector(".ch"); if (ch) { const tip = e => { const g = e.target.closest("[data-i]"); $$(".ch g").forEach(x => x.classList.toggle("on", x === g)); if (g) { const d = r.days[g.dataset.i]; $("std").textContent = `${day(d.day)}: ${many(d.scan,"scan")}, ${many(d.open,"open")}`; } }; ch.onpointermove = ch.onpointerdown = tip; ch.onpointerleave = e => { if (e.pointerType === "mouse") { $$(".ch g").forEach(x => x.classList.remove("on")); $("std").textContent = many(sum,"visit"); } }; }
  $("stat").showModal(); $("stat").scrollTop = 0; mine(); };
$("stx").onclick = () => $("stat").close(); $("stat").onclick = e => { if (e.target === $("stat")) $("stat").close(); };
$("newc").onclick = () => { $("nwi").value = $("nwe").textContent = ""; $("nwd").showModal(); $("nwi").focus(); };
$("nwx").onclick = () => $("nwd").close(); $("nwi").oninput = e => { e.target.value = slug(e.target.value); $("nwe").textContent = ""; };
$("nwf").onsubmit = async e => { e.preventDefault(); $("nwb").disabled = true; const u = await claimed($("nwi"), t => $("nwe").textContent = t); $("nwb").disabled = false; if (!u) return; $("nwd").close(); stash(); show_("new", {S:blankCard(u), pub:null}); go("you"); };
/* the demo has no real pages to open, so it shows them in the preview */
const peek = v => { if (innerWidth < 900) go("preview"); flip(v); if (v === "card") reveal($("card")); };
/* something to show beside the list on a wide screen */
const first = () => { if (!started && CARDS[0]) { show_(CARDS[0].id, drafts[CARDS[0].id] || online(CARDS[0])); } else sync(); };

/* after any log in: fetch the cards, and keep whatever was being made before it */
const arrived = async quiet => { const next = after; after = null; let r; try { r = await api("cards"); } catch (e) { pubUI(); if (!quiet) say(e.message); return; }
  const id = A.user().uid; if (uid && uid !== id) { S = blankCard(""); started = false; pub = null; key = "new"; drafts = {}; } uid = id; MAX = r.max || MAX; CARDS = r.cards;
  if (key !== "new") { const c = CARDS.find(c => c.id === key); if (!c) { started &&= changed() && own(); key = "new"; pub = null; if (!started) S = blankCard(""); } else if (!changed()) { const o = online(c); S = o.S; pub = o.pub; } else pub = {slug:c.slug, sig:pub.sig}; }
  for (const k in drafts) if (k !== "new" && !CARDS.some(c => c.id === k)) delete drafts[k];
  if (key === "new" && started && !own() && !next) started = false;
  if (quiet && document.body.dataset.view !== "home") return sync();
  if (next) { sync(); return next(); } first(); go("home"); if (!quiet) say(CARDS.length ? "Welcome back" : "You're in"); };

/* publish */
const share11 = async () => { await prep(); const c = document.createElement("canvas"); c.width = 1000; c.height = 525; const g = c.getContext("2d"); g.scale(10,10); face(g,0,0,100,52.5); return c.toDataURL("image/jpeg",.7); };
const publishLive = async () => { if (!CFG.auth) return say("Accounts aren't set up on this site yet"); if (!A?.user()) return openAuth("Save your card", true, publishLive);
  if (key === "new" && CARDS.length >= MAX) { go("home"); return ask(`You already have ${MAX} cards`, "Your new one is saved here. Delete a card to make room, then publish it.", [["OK",null,1]]); }
  $("publish").disabled = true; $("publish").textContent = "Publishing";
  try { S.user = slug(S.user).replace(/-$/,""); const now = sig(), first = !pub, s = pack(), r = await api("cards/" + key,{method:"PUT", body:{s, card:{...view(), who:S.who, t:TPL[S.tpl].n, c:S.cols[S.tpl]||0, bg:COL()[2]}, og:await share11().catch(() => "")}});
    const c = {id:r.id, slug:r.slug, s}, i = CARDS.findIndex(x => x.id === r.id); i < 0 ? CARDS.push(c) : CARDS[i] = {...CARDS[i], ...c}; key = r.id; pub = {slug:r.slug, sig:now}; sync(); tadaa(first ? "Tadaa! Your card is live" : "Tadaa! Your card is updated"); }
  catch (e) { if (e.status === 404) { CARDS = CARDS.filter(c => c.id !== key); key = "new"; pub = null; } pubUI(); if (e.status === 401) return openAuth("Log in to publish", false, publishLive); if (e.status === 409) { $("e-user").textContent = e.message; $("f-user").focus(); } say(e.message); } };
$("shr").onclick = async () => { const url = BASE + pub.slug, text = "Here's my Tadaa"; if (navigator.share) { try { await navigator.share({title:S.name, text, url}); } catch {} } else { await navigator.clipboard.writeText(url).catch(() => {}); say("Link copied"); } };
/* first visit: site address, then the saved login if there is one */
const wake = async () => { if (!LIVE) return demoWake(); const host = b => { BASE = b.replace(/\/*$/,"/"); SHOW = BASE.replace(/^https?:\/\//,""); $$(".host").forEach(e => e.textContent = SHOW); }; host(location.origin); $("jn").textContent = "Free. No login until you publish.";
  try { CFG = await (await fetch("/api/config")).json(); if (CFG.site) host(CFG.site); } catch {} const q = slug(new URLSearchParams(location.search).get("u") || ""); if (q && !started) $("claim").value = q;
  sync(); if (uid && CFG.auth) { try { await loadAuth(); if (A.user()) await arrived(true); else wipe(); } catch { pubUI(); } } };
