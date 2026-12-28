/* ---------- a published card, and its QR page at /name/qr ---------- */
const d = JSON.parse($("data").textContent), isQR = document.body.dataset.page === "qr", el = $(isQR ? "qr" : "card");
BASE = d.site; SHOW = d.site.replace(/^https?:\/\//,""); PUB = d.card; S = {...S, user:PUB.user, who:PUB.who, tpl:Math.max(0, idx(PUB.t)), cols:{}}; S.cols[S.tpl] = PUB.c;
const start = () => { const c = paint(el, S.tpl, PUB.c); el.dataset.n = PUB.name; el.hidden = false; document.body.style.background = c[2]; el.innerHTML = isQR ? qrHTML(PUB, S.tpl) : cardHTML(PUB, S.tpl); cut(el.parentNode); if (isQR) drawQR(TPL[S.tpl].n, c); fit(); if (!isQR) reveal(el); };
const f = TPL[S.tpl].font; Promise.race([Promise.all([`${f[2]||""} ${f[1]} 40px "${f[0]}"`,'500 17px Geist','600 17px Geist'].map(x => document.fonts.load(x))), new Promise(r => setTimeout(r, 1500))]).catch(() => {}).then(start);
document.fonts.ready.then(() => setTimeout(fit, 60)); addEventListener("resize", fit); ro.observe($("phone"));
const tell = t => { $("msg").textContent = t; $("msg").classList.add("on"); setTimeout(() => $("msg").classList.remove("on"), 2400); };
el.addEventListener("click", async e => { if (e.target.closest(".save")) return location.href = "/" + PUB.user + ".vcf"; const a = e.target.closest("[data-a]"); if (!a) return;
  if (a.dataset.a === "copy") { try { await navigator.clipboard.writeText(addr()); tell("Link copied"); } catch { tell(addr()); } }
  else { const u = URL.createObjectURL(await pict("page")), l = document.createElement("a"); l.href = u; l.download = PUB.user + "-qr-page.png"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 9999); } });
/* back from another page: play it again */
addEventListener("pageshow", e => { if (e.persisted && !isQR) reveal(el); });
