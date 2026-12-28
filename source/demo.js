/* ---------- the clickable demo: a pretend login and server, kept in this browser. Not part of the real site ---------- */
let who = null, DB = {}; try { const d = JSON.parse(localStorage.getItem("tadaa-demo")); who = d.who; DB = d.DB; } catch {}
const keep = () => { try { localStorage.setItem("tadaa-demo", JSON.stringify({who, DB})); } catch {} };
const enter = async m => { who = m; keep(); };
A = {user:() => who && {uid:who, email:who}, token:async () => "", hasPassword:() => who !== "you@gmail.com", google:() => enter("you@gmail.com"), signIn:m => enter(m), signUp:m => enter(m), reset:async () => {}, out:() => enter(null), remove:() => { delete DB[who]; return enter(null); }};
api = async (path, o = {}) => { const [p, id] = path.split("/"), L = DB[who] ??= [], no = (status, m) => { throw Object.assign(new Error(m), {status}); };
  if (path.startsWith("free")) return {free:!Object.values(DB).flat().some(c => c.slug === path.split("=")[1])};
  if (p === "me") { DB[who] = []; keep(); return {}; } if (!id) return {max:3, cards:L};
  if (o.method === "DELETE") { DB[who] = L.filter(c => c.id !== id); keep(); return {}; }
  const slug = o.body.card.user, c = {id:id === "new" ? "c" + Date.now() : id, slug, s:o.body.s}, i = L.findIndex(x => x.id === id); if (Object.values(DB).flat().some(x => x.slug === slug && x.id !== id)) no(409, "That link is taken. Try another"); i < 0 ? L.push(c) : L[i] = c; keep(); return {id:c.id, slug}; };
const demoWake = async () => { CFG = {auth:{}}; $("aun").textContent = "Demo: type any email and a made-up password. Nothing is sent or checked."; $("opn").removeAttribute("target"); $("opn").onclick = e => { e.preventDefault(); innerWidth < 900 ? go("preview") : tadaa("Your card, as people will see it"); }; if (who) await arrived(true); else { if (uid) wipe(); sync(); } };
