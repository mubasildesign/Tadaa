/* ---------- files ---------- */
async function save(filename, data) {
  let dl = null; if (window.claude?.use) dl = await Promise.race([claude.use("downloads"), new Promise(r => setTimeout(r, 4000, null))]).catch(() => null);
  if (dl) { try { await dl.save({filename, data}); return say("Saved " + filename); } catch { return say("Download cancelled"); } }
  if (window.claude?.use) return say("Downloads aren't available in this view");
  const a = document.createElement("a"); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9999); say("Saved " + filename);
}
const vesc = s => String(s).replace(/([\\;,])/g,"\\$1").replace(/\r?\n/g," ");
$("card").addEventListener("click", e => { if (!e.target.closest(".save")) return; const S = view(); const ws = (S.name).split(" "), l = ws.length > 1 ? ws.pop() : "";
  const v = ["BEGIN:VCARD","VERSION:3.0",`N:${vesc(l)};${vesc(ws.join(" "))};;;`,`FN:${vesc(S.name.trim())}`]; if (S.title) v.push("TITLE:" + vesc(S.title));
  if (telOk(S.phone)) v.push("TEL;TYPE=CELL:+" + digits(S.phone)); if (mailOk(S.email)) v.push("EMAIL;TYPE=INTERNET:" + S.email.trim());
  S.links.forEach((l,i) => v.push(`item${i+1}.URL:${l.href}`,`item${i+1}.X-ABLabel:${vesc(l.label)}`)); save((slug(S.user)||"contact") + ".vcf", new Blob([v.concat("END:VCARD","").join("\r\n")],{type:"text/vcard"})); });
$("qr").addEventListener("click", async e => { const a = e.target.closest("[data-a]"); if (!a) return; if (a.dataset.a === "dl") return $("o-page").click(); copyLink(); });
