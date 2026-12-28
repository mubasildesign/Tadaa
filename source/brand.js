/* ---------- the logo: the last two letters are eyes. Tap it: they shut on "ta" and pop open on "daa" ---------- */
const SOUND = "/a/tadaa.mp3"; /* soft piano: one light tap, then one warm chord */
let AC, clip; const load = async () => SOUND.startsWith("data:") ? Uint8Array.from(atob(SOUND.split(",")[1]), c => c.charCodeAt(0)).buffer : (await fetch(SOUND)).arrayBuffer();
const ready_ = () => clip ??= load().then(b => new OfflineAudioContext(1,1,44100).decodeAudioData(b)).catch(() => { clip = undefined; });
const jump = () => { const b = $("brand"); b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); clearTimeout(b.go); b.go = setTimeout(() => b.classList.remove("go"), 1400); };
let heard = 0, now_; $("brand").onclick = async () => { { const v = document.body.dataset.view; if (A?.user()) { if (v !== "home") go("home"); } else if (v !== "start") go("start"); } if (Date.now() - heard < 500) return; heard = Date.now();
  try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); const go = AC.state === "running" ? 0 : AC.resume(), b = await ready_(); await go; if (b) { try { now_?.stop(); } catch {} now_ = AC.createBufferSource(); now_.buffer = b; const g = AC.createGain(); g.gain.value = .8; now_.connect(g).connect(AC.destination); now_.start(); } } catch {} jump(); };
setTimeout(jump, 500); setTimeout(ready_, 1800);
