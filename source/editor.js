let show = -1; /* on the start page: which person is on display */
function render() { const demo = show >= 0, W = demo ? WHO[show % WHO.length] : 0, t = demo ? idx(W.best[Math.floor(show/WHO.length) % W.best.length]) : S.tpl, D = demo ? W.ex : view();
  let c; for (const id of ["card","qr"]) { const e = $(id); c = paint(e, t, demo ? show*5 % 6 : S.cols[t]||0); e.dataset.n = D.name; } $("phone").style.background = c[2];
  draw("card", cardHTML(D,t)); draw("qr", qrHTML(D,t) + `<!--${c[0]}${addr()}-->`); drawQR(TPL[t].n,c); fit();
  $("same").hidden = !telOk(S.phone) || S.wa === S.phone; if ($("demoaddr")) $("demoaddr").textContent = addr().replace("https://",""); }

/* ---------- form ---------- */
$$("[data-g]").forEach(e => e.innerHTML = G[e.dataset.g]);
const chev = ic('<path d="M6 9l6 6 6-6"/>').replace('class="i"','class="i chev"'), roleIc = k => ic(RI[k]);
$("tpl").innerHTML = TPL.map((T,i) => `<button type="button" id="t${i}"><span class="th" aria-hidden="true"><span class="clip"><span class="scr" style="display:block"></span></span><span class="tick">${ic('<path d="M5 12.5 10 17.5 19.5 7"/>')}</span></span>${T.name}</button>`).join("");
/* one pop-up list, used for "what do you do" and for adding links */
const sheet = (title, items, now, pick) => { $("sht").textContent = title; $("shg").innerHTML = items.map(([k,icon,l]) => `<button type="button" data-v="${k}" aria-pressed="${k === now}"><span>${icon}</span>${l}</button>`).join(""); $("shg").onclick = e => { const b = e.target.closest("button"); if (!b) return; $("sheet").close(); pick(b.dataset.v); }; $("sheet").showModal(); $("sheet").scrollTop = 0; };
$("shx").onclick = () => $("sheet").close(); $("sheet").onclick = e => { if (e.target === $("sheet")) $("sheet").close(); };
const thumbDraw = () => { const D = {...exNow(), photo:S.photo}; $$("#tpl .scr").forEach((e,i) => { paint(e,i,0); e.dataset.n = D.name; e.innerHTML = cardHTML(D, i).replace(/<(\/?)(a|button)\b/g,"<$1span").replace(/ href="[^"]*"/g,""); }); };
let mode = "";
const filter = () => { const w = whoOf(S.who); if (mode === "best" && !w) mode = ""; $("who").innerHTML = [["best","For you"],["min","Minimal"],["pic","Photo"],["","All"]].filter(m => m[0] !== "best" || w).map(([k,n]) => `<button type="button" data-w="${k}" aria-pressed="${k === mode}">${n}</button>`).join("");
  $$("#tpl>button").forEach((x,i) => { const T = TPL[i], p = w ? w.best.indexOf(T.n) : -1; x.hidden = mode === "best" ? p < 0 : mode === "min" ? !T.min : mode === "pic" ? !T.pic : false; x.style.order = mode === "best" ? p : 0; }); };
$("who").onclick = e => { const b = e.target.closest("button"); if (!b) return; mode = b.dataset.w; filter(); thumbs(); };
/* choosing who you are: matching example, links and a first design. Anything already typed stays */
const setWho = k => { S.who = k; const w = whoOf(k), kept = S.links.filter(l => l.v.trim()); S.links = [...w.links.map(k => kept.find(l => l.k === k) || {k,v:""}), ...kept.filter(l => !w.links.includes(l.k))]; mode = "best"; if (!S.picked) S.tpl = idx(w.best[0]); };
const roles = WHO.map(w => [w.k, ic(RI[w.k]), w.label]);
$("pw").onclick = () => sheet("What do you do?", roles, S.who, k => { setWho(k); sync(); });
let exFor = "";
const persona = () => { const w = whoOf(S.who), x = exNow(); $("pw").innerHTML = `<span class="rb2"><span>What you do</span><b${w ? "" : ' style="opacity:.32;font-weight:400"'}>${w ? w.label : "Choose"}</b></span>${chev}`; $("f-name").placeholder = x.name; $("f-title").placeholder = x.title; $("f-ftitle").placeholder = x.ftitle; filter(); const k = x.name + S.photo.length; if (exFor !== k) { exFor = k; thumbDraw(); } };
const thumbs = () => { const th = $$("#tpl>button:not([hidden]) .th")[0]; if (th?.offsetWidth) $("tpl").style.setProperty("--k", th.offsetWidth/390);  $$("#tpl .scr").forEach(fitScr); cut($("tpl")); };
$("tpl").onclick = e => { const b = e.target.closest("#tpl>button"); if (!b) return; S.tpl = +b.id.slice(1); S.picked = 1; sync(); reveal($("card")); };
const swatches = () => $("cols").innerHTML = TPL[S.tpl].cols.map((c,i) => `<button type="button" id="col${i}" aria-label="Colour set ${i+1}" aria-pressed="${i === (S.cols[S.tpl]||0)}" style="--a:${c[0]};--m:${c[2]};--z:${c[1]}"></button>`).join("");
$("cols").onclick = e => { const b = e.target.closest("button"); if (b) { S.cols[S.tpl] = +b.id.slice(3); sync(); } };
let open = -1, uid = "", pub = null, key = "new", drafts = {}, CARDS = []; /* uid: who is logged in. pub: what is online now. key: which card is open. drafts: other cards with changes not published yet */
const warn = u => u.trim() && !norm(u) ? "This doesn't look like a web address" : "";
const warnL = l => l.v.trim() && !linkOf(l) ? (NET[l.k][0] ? "Use just the username, or paste the full link" : "This doesn't look like a web address") : "";
const lists = () => { const base = whoOf(S.who)?.links || COMMON;
  $("links").innerHTML = S.links.map((l,i) => `<div class="lk">${l.k === "Other link" ? `<label class="rw"><span class="ri"></span><span class="rb2"><span>Button name</span><input id="lt${i}" data-lt="${i}" maxlength="16" value="${esc(l.t||"")}" placeholder="My podcast"></span></label>` : ""}<label class="rw"><span class="ri">${G[l.k]}</span><span class="rb2"><span>${l.k}</span><input id="l${i}" data-l="${i}" value="${esc(l.v)}" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="${NET[l.k][1]}"></span>${base.includes(l.k) ? "" : `<button type="button" class="icb" data-dl="${i}" aria-label="Remove ${l.k}">${G.bin}</button>`}</label><p class="err">${warnL(l)}</p></div>`).join("");
  $("feats").innerHTML = S.feats.map((f,i) => `<div class="ftr"><button type="button" class="k1" data-pic="${i}" aria-expanded="${open===i}" aria-label="Change picture for item ${i+1}">${picSvg(f.art,0,"pic")}</button><div class="stack"><input id="n${i}" data-f="${i}" data-p="name" maxlength="18" value="${esc(f.name)}" placeholder="${esc(exNow().feats[i % exNow().feats.length].name)}" aria-label="Item ${i+1} name"><div><input id="u${i}" data-f="${i}" data-p="url" value="${esc(f.url)}" inputmode="url" autocapitalize="none" spellcheck="false" placeholder="Link" aria-label="Item ${i+1} link"><p class="err">${warn(f.url)}</p></div></div><div>${i ? `<button type="button" class="icb" data-up="${i}" aria-label="Move up">${G.up}</button>` : ""}<button type="button" class="icb" data-del="${i}" aria-label="Remove">${G.bin}</button></div></div>${open===i ? `<div class="pick">${Object.entries(ART).map(([k,a]) => `<button type="button" data-art="${k}" aria-pressed="${f.art===k}">${picSvg(k)}${a[0]}</button>`).join("")}</div>` : ""}`).join("");
  const used = S.links.filter(l => linkOf(l)).length; $("lmax").textContent = used > 8 ? "Your card shows the first 8 links." : ""; $("addfeat").hidden = S.feats.length >= 6; $("fset").hidden = !S.feats.length; $("fn").hidden = !!S.feats.length; };
function sync() { $$("[data-k]").forEach(e => e.value = S[e.dataset.k]); swatches(); persona(); $$("#tpl>button").forEach((b,i) => b.setAttribute("aria-pressed", i === S.tpl)); $("ph").hidden = $("phx").hidden = !S.photo; $("phl").textContent = S.photo ? "Change photo" : "Add a photo"; $("phn").textContent = !S.photo ? `Shows on ${TPL.filter(T => T.pic).length} of the designs` : TPL[S.tpl].pic ? "Showing on this design" : "Not shown on this design"; if (S.photo) $("ph").src = S.photo; lists(); done(); }
const store = () => { try { localStorage.setItem("tadaa-1", JSON.stringify({S, started, uid, pub, key, drafts, CARDS})); } catch {} window.claude?.hot?.snapshot?.(() => ({S, started})); };
const done = () => { render(); store(); pubUI(); if (step === "share") shots(); };
const F = $("form");
F.onsubmit = e => e.preventDefault();
F.addEventListener("input", e => { const t = e.target, d = t.dataset;
  if (d.k) { S[d.k] = t.value; if (d.k === "user") { S.user = t.value = slug(t.value); } const er = $("e-" + t.id.slice(2)); if (er) { er.textContent = ""; t.removeAttribute("aria-invalid"); } }
  else if (d.l) { S.links[d.l].v = t.value; t.closest(".lk").querySelector(".err").textContent = ""; }
  else if (d.lt) S.links[d.lt].t = t.value;
  else if (d.f) { S.feats[d.f][d.p] = t.value; if (d.p === "url") t.nextElementSibling.textContent = ""; }
  else return; done(); });
const bad = (t,m) => { t.setAttribute("aria-invalid", !!m); return m; };
const check = t => { const d = t.dataset, v = t.value.trim();
  if (d.k === "name") $("e-name").textContent = bad(t, v ? "" : "Add your name");
  if (d.k === "user") $("e-user").textContent = bad(t, v.length >= 3 ? "" : "Use at least 3 letters or numbers");
  if (d.k === "email") $("e-email").textContent = bad(t, !v || mailOk(v) ? "" : "This email looks incomplete");
  if (d.k === "phone" || d.k === "wa") $("e-" + d.k).textContent = bad(t, !v || telOk(v) ? "" : "Use the full number with country code");
  if (d.k === "all") $("e-all").textContent = bad(t, warn(v));
  if (d.l) { const l = S.links[d.l]; t.closest(".lk").querySelector(".err").textContent = bad(t, warnL(l)); }
  if (d.p === "url") t.nextElementSibling.textContent = bad(t, warn(v)); };
F.addEventListener("focusout", e => { const t = e.target; if (t.matches("input[data-k],input[data-l],input[data-p]")) setTimeout(() => t.isConnected && check(t), 180); /* after the tap that moved focus has landed */ });
F.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset, arr = S.feats; let to = "";
  if (d.up) { const i = +d.up; [arr[i-1],arr[i]] = [arr[i],arr[i-1]]; open = -1; }
  else if (d.del) { arr.splice(+d.del,1); open = -1; }
  else if (d.pic) open = open === +d.pic ? -1 : +d.pic;
  else if (d.art) { S.feats[open].art = d.art; open = -1; }
  else if (b.id === "more") { const have = new Set(S.links.map(l => l.k)); return sheet("Add a link", Object.keys(NET).filter(k => k === "Other link" || !have.has(k)).map(k => [k,G[k],k]), "", k => { S.links.push({k, v:""}); lists(); done(); $((k === "Other link" ? "lt" : "l") + (S.links.length-1)).focus(); }); }
  else if (d.dl) S.links.splice(+d.dl,1);
  else if (b.id === "same") { S.wa = $("f-wa").value = S.phone; $("e-wa").textContent = ""; }
  else if (b.id === "addfeat") S.feats.push({name:"", url:"", art:Object.keys(ART)[S.feats.length % 12]});
  else return; lists(); done(); if (to) $(to).focus(); if (b.id === "addfeat") $("n" + (S.feats.length-1)).focus(); });
$("f-photo").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  try { const im = new Image(), u = URL.createObjectURL(f); im.src = u; await im.decode(); const c = document.createElement("canvas"); c.width = 336; c.height = 400; const k = Math.max(336/im.width, 400/im.height); c.getContext("2d").drawImage(im, (336-im.width*k)/2, (400-im.height*k)/2, im.width*k, im.height*k); URL.revokeObjectURL(u); S.photo = c.toDataURL("image/jpeg",.85); sync(); } catch { say("That photo couldn't be opened. Try a JPG or PNG."); } };
$("phx").onclick = e => { e.preventDefault(); e.stopPropagation(); S.photo = ""; sync(); };

/* ---------- views ---------- */
let timer; const say = t => { $("msg").textContent = t; $("msg").classList.add("on"); clearTimeout(timer); timer = setTimeout(() => $("msg").classList.remove("on"), 2800); };
let side = "card", step = "you"; const STEPS = ["you","links","design","share"];
/* on a phone the design and share steps keep a scaled, live card on screen; Preview opens it full size */
const go = v => { if (v === "start" && A?.user()) v = "home"; if (v === "edit") v = step; if (v === "preview" && innerWidth >= 900) v = step; const was = document.body.dataset.view; if (STEPS.includes(v)) { step = v; side = v === "share" ? "qr" : "card"; } if (["start","home","account"].includes(v)) side = "card";
  document.body.dataset.view = v; track(v); $$("[data-step]").forEach(e => e.hidden = e.dataset.step !== step);
  if (v === "start") { $("fresh").hidden = started; $("cont").hidden = !started; }
  const sh = v === "start" ? Math.max(330, Math.min(520, innerHeight - 400)) : v === "share" ? Math.max(250, innerHeight - 440) : Math.max(230, innerHeight*.4), zc = Math.min(1,(innerWidth - 56)/408), z = v === "start" ? zc*.86 : (sh - 24)/738; $("stage").style.cssText = `--sh:${sh}px;--z:${z}`;
  $("card").hidden = side !== "card"; $("qr").hidden = side !== "qr";
  $$("[data-go]").forEach(b => b.setAttribute("aria-pressed", b.dataset.go === v)); $$("[data-side]").forEach(b => b.setAttribute("aria-pressed", b.dataset.side === side)); cut(document); fit(); if (v === "design") thumbs(); if (v === "share") shots(); if (v === "home") mine(); if (v === "start") landing(); if (was !== v && v !== "preview") scrollTo(0,0); if (was !== v && ["preview","start"].includes(v)) reveal($("card")); cycle(v === "start"); const tc = document.querySelector("meta[name=theme-color]"); if (tc) tc.content = v === "start" ? "#66023c" : "#f0f2f4"; };
$$("[data-side]").forEach(b => b.onclick = () => { side = b.dataset.side; $("card").hidden = side !== "card"; $("qr").hidden = side !== "qr"; $$("[data-side]").forEach(x => x.setAttribute("aria-pressed", x === b)); cut(document); fit(); if (side === "card") reveal($("card")); });
let spin; const cycle = on => { clearInterval(spin); if (!on) { if (show >= 0) { show = -1; render(); } return; } if (show < 0) { show = 0; render(); } if (!S.who && !matchMedia("(prefers-reduced-motion:reduce)").matches) spin = setInterval(() => { show++; render(); reveal($("card")); }, 3400); };
$$("[data-go]").forEach(b => b.onclick = () => go(b.dataset.go));
/* the phone's own back button walks back through the screens: preview, step, then My cards. trail is what lies on top of My cards (or the landing page), held is the one browser entry that stands for it */
let trail = [], held = false, skip = 0;
const track = v => { if (v === "start" || v === "home") trail = []; else { const i = trail.indexOf(v); i < 0 ? trail.push(v) : trail.length = i + 1; } try { if (trail.length && !held) { history.pushState({tadaa:1}, ""); held = true; } else if (!trail.length && held) { held = false; skip++; history.back(); } } catch {} };
const unwind = () => { trail.pop(); go(trail[trail.length-1] || "start"); };
$("unw").onclick = unwind;
addEventListener("popstate", () => { if (skip) return void skip--; if (!held) return; held = false; const d = $$("dialog[open]").pop(); if (d) { d.close(); return track(document.body.dataset.view); } unwind(); });
let ww = 0; addEventListener("resize", () => { if (ww !== innerWidth) { ww = innerWidth; go(document.body.dataset.view); } });
const begin = s => { S = s; started = true; open = -1; sync(); step = "you"; go("you"); };
$("claim").oninput = e => e.target.value = slug(e.target.value);
$("claim").onkeydown = e => { if (e.key === "Enter") $("blank").click(); };
const claimed = async (box, tell) => { const u = slug(box.value).replace(/-$/,""); if (u.length < 3) { box.focus(); tell("Use at least 3 letters or numbers"); return ""; } const r = await api("free?u=" + u).catch(() => ({free:true})); if (!r.free) { box.focus(); tell("That link is taken. Try another"); return ""; } return u; };
$("blank").onclick = async () => { $("blank").disabled = true; const u = await claimed($("claim"), say); $("blank").disabled = false; if (u) begin({...blankCard(u), who:S.who, links:S.links, tpl:S.tpl}); };
let sure = 0; $("reset").onclick = e => { if (Date.now() - sure > 3000) { sure = Date.now(); e.target.textContent = "Tap again to clear everything"; setTimeout(() => $("reset").textContent = "Start over", 3000); return; } S = blankCard(""); started = false; $("claim").value = ""; sync(); go("start"); };
$("publish").onclick = () => { $$("#form input[data-k],#form input[data-l],#form input[data-p=url]").forEach(check); const x = $$("#form [aria-invalid=true]")[0]; if (x) { go(x.closest("[data-step]").dataset.step); x.focus(); return say("Please fix the box marked in red"); } done(); publishLive(); };
/* the big moment: the card makes its entrance, then the QR comes back */
const flip = v => { side = v; $("card").hidden = v !== "card"; $("qr").hidden = v !== "qr"; $$("[data-side]").forEach(x => x.setAttribute("aria-pressed", x.dataset.side === v)); cut(document); fit(); };
const tadaa = t => { flip("card"); reveal($("card")); if (innerWidth < 900) scrollTo({top:0, behavior:"smooth"}); say(t); setTimeout(() => step === "share" && document.body.dataset.view === "share" && flip("qr"), 3400); };
const qrAddr = () => addr() + "/qr", copyLink = async (u = addr()) => { if (!ready()) return say("Publish first, so the link works"); try { await navigator.clipboard.writeText(u); say((LIVE ? "" : "Demo ") + (u.endsWith("/qr") ? "QR page link copied" : "Card link copied")); } catch { say(u); } }; $("copy").onclick = e => { e.preventDefault(); copyLink(); };
$("copyq").onclick = () => copyLink(qrAddr());

/* small live pictures of every output on the share step */
const OUT = [["page","QR page","Full page picture"],["poster","Poster","A4, ready to print"],["tent","Table stand","A4, folds and stands up"],["card","Business card","Front and back, 90 × 54 mm"],["sheet","Stickers","A4 sheet of 11"],["wall","Lock screen","Phone wallpaper"],["video","Video call","1920 × 1080 background"],["png","QR code only","PNG"]];
$("opts").innerHTML = OUT.map(([k,t,n]) => `<button type="button" class="o" id="o-${k}"><canvas width="480" height="360"></canvas><b>${t}</b>${n}</button>`).join("");
const shade = (g,b,y,c="#15171c40") => { g.shadowColor = c; g.shadowBlur = b; g.shadowOffsetY = y; }, flat = g => { g.shadowColor = "#0000"; g.shadowBlur = g.shadowOffsetY = 0; };
const MOCK = {
  page: g => { const w = 38, h = 74.1; g.save(); g.translate(60-w/2,45-h/2); shade(g,16,6); g.fillStyle = "#15171c"; g.fill(rect(-1.6,-1.6,w+3.2,h+3.2,6)); flat(g); g.clip(rect(0,0,w,h,4.6)); qrpage(g,0,0,w,h); g.restore(); },
  poster: g => { const w = 52, h = w*297/210; g.save(); g.translate(60-w/2,45-h/2); shade(g,12,5); g.fillStyle = "#fff"; g.fillRect(0,0,w,h); flat(g); g.beginPath(); g.rect(0,0,w,h); g.clip(); qrpage(g,0,0,w,h); g.restore(); },
  tent: g => { g.save(); g.translate(14,20); g.fillStyle = "#aeb4bd"; g.beginPath(); g.moveTo(92,0); g.lineTo(100,46); g.lineTo(92,48.2); g.fill(); shade(g,12,8); g.fillStyle = "#fff"; g.fillRect(0,0,92,48.2); flat(g); g.beginPath(); g.rect(0,0,92,48.2); g.clip(); qrface(g,0,0,92,48.2,1); g.restore(); },
  card: g => { [[22,33,-.09,qrface],[31,20,.05,face]].forEach(([x,y,r,f]) => { g.save(); g.translate(x+32,y+20); g.rotate(r); shade(g,10,5); g.fillStyle = "#fff"; g.fill(rect(-33,-19.8,66,39.6,1.6)); flat(g); g.clip(rect(-33,-19.8,66,39.6,1.6)); f(g,-33,-19.8,66,39.6); g.restore(); }); },
  sheet: g => { [[40,48,25],[82,41,21]].forEach(([x,y,r]) => { g.save(); shade(g,9,4); g.fillStyle = "#fff"; g.beginPath(); g.arc(x,y,r+1.4,0,7); g.fill(); flat(g); badge(g,x,y,r); g.restore(); }); },
  wall: g => { const w = 33, h = 71.5; g.save(); g.translate(60,45); shade(g,16,6); g.fillStyle = "#15171c"; g.fill(rect(-w/2-1.6,-h/2-1.6,w+3.2,h+3.2,6.6)); flat(g); g.clip(rect(-w/2,-h/2,w,h,5)); g.translate(-w/2,-h/2); g.scale(w/100,w/100); SCENE.wall[3](g,100,216.7); g.fillStyle = "#fff"; g.globalCompositeOperation = "difference"; put(g,"9:41",50,56,25,600,80,.5); g.restore(); },
  video: g => { const w = 92, h = 51.750; g.save(); g.translate(14,18); shade(g,12,6); g.fillStyle = "#15171c"; g.fill(rect(-1.6,-1.6,w+3.2,h+3.2,3.4)); flat(g); g.clip(rect(0,0,w,h,2)); g.scale(w/160,w/160); SCENE.video[3](g,160,90); g.fillStyle = "#3a404b"; g.beginPath(); g.arc(70,50,14,0,7); g.fill(); g.beginPath(); g.ellipse(70,94,32,26,0,0,7); g.fill(); g.restore(); },
  png: g => { g.save(); shade(g,10,4); g.fillStyle = "#fff"; g.fill(rect(30,15,60,60,5)); flat(g); qrDraw(g,37,22,46); g.restore(); },
};
let shotId = 0; const shots = async () => { const id = ++shotId; await prep(); if (id !== shotId || step !== "share") return; for (const [k] of OUT) { const g = $("o-"+k).querySelector("canvas").getContext("2d"); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,480,360); g.scale(4,4); try { MOCK[k](g); } catch (x) { console.error(x); } } };
$("opts").onclick = async e => { const b = e.target.closest(".o"); if (!b) return; if (!ready()) return say("Publish first, so your QR code works"); const k = b.id.slice(2), u = slug(S.user) || "card";
  $$(".o").forEach(x => x.disabled = true); try { await (SCENE[k] ? save(`${u}-${{page:"qr-page",wall:"lock-screen",video:"video-background",png:"qr"}[k]}.png`, await pict(k)) : save(`${u}-${{tent:"table-stand",poster:"poster",card:"business-card",sheet:"stickers"}[k]}.pdf`, await pdf(k))); } catch (x) { console.error(x); say("That file couldn't be made. Please try again."); } finally { $$(".o").forEach(x => x.disabled = false); } };

/* ---------- landing page ---------- */
$("flogo").innerHTML = document.querySelector("#brand svg").outerHTML;
/* every eye looks at the pointer by itself, so they go a little cross-eyed when it comes close */
const EYES = [...$$("#brand .e, #flogo .e").map(e => [e,2.3]), ...$$("#peek .big").map(e => [e,34])]; let seen = 0;
const stare = (x, y) => EYES.forEach(([e,far]) => { const r = e.getBoundingClientRect(); if (!r.width) return; const big = far > 9, dx = x - r.left - r.width*(big ? .5 : .42), dy = y - (big ? r.top + r.width*.48 : r.top + r.height*.54), d = Math.hypot(dx,dy) || 1, m = Math.min(1, d/(big ? 190 : 60))*far; e.querySelector(".mv").style.transform = `translate(${dx/d*m}px,${big ? Math.min(6, dy/d*m) : dy/d*m}px)`; });
for (const t of ["pointermove","pointerdown"]) addEventListener(t, e => { seen = Date.now(); stare(e.clientX, e.clientY); }, {passive:true});
const still = matchMedia("(prefers-reduced-motion:reduce)");
/* on a phone there is no pointer, so they glance around */
setInterval(() => { if (!document.hidden && !still.matches && Date.now() - seen > 3500) stare(Math.random()*innerWidth, Math.random()*innerHeight); }, 1900); stare(innerWidth*.7, innerHeight);
$("peek").onclick = () => $("brand").click();

/* the three pictures keep changing: a card, a QR page, something printed */
const TURN = [["health","developer","music","shop","freelancer","photo"].map(k => ["card",k]), ["music","founder","health","designer","shop"].map(k => ["page",k]), [["tent","shop"],["card","founder"],["sheet","music"],["poster","health"],["tent","photo"],["card","designer"]]], at = [0,0,0];
/* S is only borrowed for a moment, never while waiting */
const as = (s, fn) => { const keep = S; S = s; try { return fn(); } finally { S = keep; } }, onStart = () => document.body.dataset.view === "start";
const turn = async (n, move) => { const [kind, k] = TURN[n][at[n]], w = WHO.find(w => w.k === k), t = idx(w.best[0]);
  if (!n) { const el = $("us1"), box = el.closest(".lth"); box.style.setProperty("--k", box.offsetWidth/390); await document.fonts.load(`${TPL[t].font[1]} 40px "${TPL[t].font[0]}"`).catch(() => {}); if (!onStart()) return; paint(el,t,0); el.dataset.n = w.ex.name; el.innerHTML = cardHTML(w.ex,t).replace(/<(\/?)(a|button)\b/g,"<$1span").replace(/ href="[^"]*"/g,""); fitScr(el); cut(el.parentNode); return move && reveal(el); }
  const c = $("us" + (n+1)), s = {...blankCard(""), who:k, tpl:t, cols:{}, home:1}; await as(s, prep); if (!onStart()) return;
  const go = (a, b, ms, ease) => c.animate([a,b], {duration:ms, easing:ease, fill:"both"}).finished.catch(() => {}), none = {transform:"none", opacity:1};
  if (move) await go(none, n === 1 ? {transform:"translateX(-70%)", opacity:0} : {transform:"translateY(-60%) rotate(-7deg)", opacity:0}, 260, "cubic-bezier(.5,0,.8,.4)");
  const g = c.getContext("2d"); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,600,450); g.scale(5,5); as(s, () => MOCK[kind](g));
  if (move) go(n === 1 ? {transform:"translateX(70%)", opacity:0} : {transform:"translateY(65%) rotate(8deg)", opacity:0}, none, 520, "cubic-bezier(.2,1.15,.4,1)"); };
/* how it works, in three pictures: the form, the QR, their phone. The same person moves left to right, then the next one starts */
const CAST = ["founder","music","shop","designer","health","photo"]; let landed = 0, seeHow = false, hb = 0, hi = 0, inView = false, beat = 0;
const nap = ms => new Promise(r => setTimeout(r, ms)), sizeHow = () => { const b = $("hwa").closest(".lth"); b.style.setProperty("--k", b.clientWidth/390); }; new ResizeObserver(sizeHow).observe($("steps4"));
const how = async (k, move) => { const w = WHO.find(w => w.k === k), t = idx(w.best[0]), T = TPL[t], el = $("hwa"), s = {...blankCard(""), who:k, tpl:t, cols:{}, home:1 /* these codes open Tadaa, as the people aren't real */};
  await document.fonts.load(`${T.font[1]} 40px "${T.font[0]}"`).catch(() => {}); await as(s, prep); if (!onStart()) return;
  const swap = async (e, fn) => { if (!move) return fn(); await e.animate([{opacity:1},{opacity:0}], {duration:170, fill:"forwards"}).finished.catch(() => {}); fn(); e.getAnimations().forEach(a => a.cancel()); e.animate([{opacity:0},{opacity:1}], {duration:260}); };
  await swap($("hwf"), () => $("hwf").innerHTML = `<p><small>Name</small>${esc(w.ex.name)}</p>${w.ex.links.slice(0,2).map(l => `<p class="tdln"><i>${G[l.k]}</i>${esc(l.label || l.k)}<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg></p>`).join("")}<div>${T.cols.slice(0,6).map((c,i) => `<u class="${i ? "" : "on"}" style="background:linear-gradient(135deg,${c[1]} 50%,${T.n === 30 || T.n === 11 ? c[3] : c[0]} 50%)"></u>`).join("")}</div>`);
  if (move) await nap(450); if (!onStart()) return;
  await swap($("hwq").closest(".tdqr"), () => { as(s, () => { const g = $("hwq").getContext("2d"); g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,700,1365); g.scale(7,7); SCENE.page[3](g,100,195); }); $("hwu").innerHTML = `${G.Website}<span><b>${esc(SHOW.slice(0,-1))}</b>/${esc(w.ex.user)}</span>`; });
  if (move) { await nap(450); const q = $("steps4"); q.classList.remove("go"); void q.offsetWidth; q.classList.add("go"); await nap(1150); } if (!onStart()) return;
  paint(el,t,0); el.dataset.n = w.ex.name; el.innerHTML = cardHTML(w.ex,t).replace(/<(\/?)(a|button)\b/g,"<$1span").replace(/ href="[^"]*"/g,""); sizeHow(); fitScr(el); cut(el.parentNode); if (move) reveal(el); };
new IntersectionObserver(([x]) => { seeHow = x.isIntersecting; hb = 0; }, {threshold:.3}).observe($("steps4")); new IntersectionObserver(([x]) => inView = x.isIntersecting, {threshold:.25}).observe($("uses"));
setInterval(() => { if (!seeHow || !onStart() || document.hidden || still.matches || !landed || ++hb < 6) return; hb = 0; hi = (hi+1) % CAST.length; how(CAST[hi], 1); }, 1000);
setInterval(() => { if (!inView || !onStart() || document.hidden || still.matches || !landed) return; const n = beat++ % 3; at[n] = (at[n]+1) % TURN[n].length; turn(n, 1); }, 1150);
/* on a computer the phone is always drawn at its real size, then shrunk to fit the screen, so nothing on the card gets cut */
const fitPhone = () => $("phone").style.setProperty("--pz", Math.min(1, (Math.max(660, Math.min(innerHeight, 880)) - 142)/760)); addEventListener("resize", fitPhone); fitPhone();
const landing = async () => { if (landed) return; landed = 1; await how(CAST[hi]); for (const n of [0,1,2]) await turn(n); if (!onStart()) landed = 0; };

/* ---------- start ---------- */
const boot = d => { try { d ||= JSON.parse(localStorage.getItem("tadaa-1") || localStorage.getItem("onepeek-1")); } catch {} if (d?.S) { S = {...blankCard(""), ...d.S}; if (!TPL[S.tpl]) S.tpl = 0; if (S.who) mode = "best"; started = d.started; uid = d.uid || ""; pub = d.pub || null; key = d.key || "new"; drafts = d.drafts || {}; CARDS = d.CARDS || []; } sync(); go(uid ? "home" : started ? "you" : "start"); Promise.all(TPL.map(T => document.fonts.load(`${T.font[2]||""} ${T.font[1]} 40px "${T.font[0]}"`))).then(() => { fit(); thumbs(); if (document.body.dataset.view === "start") landing(); }); };
if (window.claude?.hot?.ready) claude.hot.ready(boot); else boot(window.claude?.hot?.data);
ro.observe($("phone"));
