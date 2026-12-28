const rosArt = (g,x,y,w) => { g.save(); g.translate(x,y); g.scale(w/400,w/400); g.lineWidth = .6; g.strokeStyle = "#ffffff70"; g.stroke(new Path2D(W1)); g.strokeStyle = "#ffffff55"; g.stroke(new Path2D(W2)); g.restore(); };
/* ---------- things to print and use elsewhere ----------
   Drawn in millimetres on a canvas: a ground per design, one piece of its artwork, the name in its own lettering and the QR in its own style. */
const rect = (x,y,w,h,r) => { const p = new Path2D(); p.roundRect(x,y,w,h,r); return p; };
const dash = (g,x1,y1,x2,y2,c,w,d) => { g.save(); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d||[]); g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke(); g.restore(); };
const bar = (g,x,y,w,h,c) => { g.fillStyle = c; let p = x, i = 7; while (p < x+w-1) { i = (i*73+11)%97; const b = .3+(i%4)*.25; g.fillRect(p,y,Math.min(b,x+w-p),h); p += b + .35 + (i%3)*.25; } };
/* ground and ornament for a w x h area. Returns the text colour */
const ground = (g,x,y,w,h,scene=0) => { const [ink,red,bg,c,tint,third] = COL(), u = Math.min(w,h)/36, t = TPL[S.tpl].n, F = (f,a,b,p,q) => { g.fillStyle = f; g.fillRect(a,b,p,q); };
  if (t === 0) { F(ink,x,y,w,h); rosArt(g, x+w/2-h*.6, y+h*.52-h*.6, h*1.2); return "#fff"; }
  if (t === 1) { F("#fff",x,y,w,h); F(ink,x,y,w,u*4.2); g.fillStyle = "#fff"; g.font = `600 ${u*2.4}px "Barlow Condensed"`; g.fillText("Boarding pass", x+u*3, y+u*3); bar(g, x+w*.09, y+h-u*4, w*.82, u*2.2, ink); return ink; }
  if (t === 3) { F(ink,x,y,w,h); g.fillStyle = c; g.fill(rect(x+u*1.3,y+u*1.3,w-u*2.6,h-u*2.6,u)); [red,tint,bg].forEach((k,i) => F(k, x+u*1.3, y+h-u*(6.1-i*1.2), w-u*2.6, u*1.210)); return ink; }
  if (t === 6) { F(c,x,y,w,h); g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.fillStyle = tint; for (let i=0;i<20;i++) { g.beginPath(); g.moveTo(x+w/2,y+h/2); g.arc(x+w/2,y+h/2,w+h,i*Math.PI/10,i*Math.PI/10+Math.PI/20); g.fill(); } g.restore(); g.strokeStyle = ink; g.lineWidth = u*.7; g.strokeRect(x+u*.35,y+u*.35,w-u*.7,h-u*.7); g.lineWidth = u*.25; g.strokeRect(x+u*1.2,y+u*1.2,w-u*2.4,h-u*2.4); return ink; }
  if (t === 7) { F(c,x,y,w,h); for (let a=x;a<x+w;a+=u*.8) F(a/u*1.250%2 < 1 ? ink : third, a, y, Math.min(u*.8,x+w-a), u*1.5); const fl = (cx,cy,r) => { dash(g,cx,cy,cx,y+h,ink,u*.35); for (let i=0;i<12;i++) { g.save(); g.translate(cx,cy); g.rotate(i*Math.PI/6); g.fillStyle = i%2 ? tint : red; g.beginPath(); g.ellipse(0,-r*.58,r*.2,r*.42,0,0,7); g.fill(); g.restore(); } g.fillStyle = ink; g.beginPath(); g.arc(cx,cy,r*.33,0,7); g.fill(); }; const n = Math.round(w/(u*6)); for (let i=0;i<n;i++) fl(x+w*(i+.5)/n, y+h-u*(i%2?2.6:3.8), u*(i%2?2:2.5)); return ink; }
  const quarter = (X,Y,s,k,f) => { g.fillStyle = f; g.beginPath(); if (k === 0) { g.moveTo(X,Y); g.arc(X,Y,s,0,Math.PI/2); } else if (k === 1) g.arc(X+s/2,Y+s/2,s/2,0,7); else if (k === 2) { g.moveTo(X,Y); g.arc(X+s/2,Y,s/2,0,Math.PI); g.moveTo(X,Y+s); g.arc(X+s/2,Y+s,s/2,Math.PI,0); } else { g.moveTo(X,Y); g.lineTo(X+s,Y+s); g.lineTo(X,Y+s); } g.fill(); };
  if (t === 10) { F("#fff",x,y,w,h); F(ink,x,y,w,h > w ? h*.29 : h); g.save(); g.beginPath(); g.rect(x,y,w,h > w ? h*.29 : h); g.clip(); g.strokeStyle = third; g.lineWidth = u*.9; for (let i=2;i<9;i++) { g.beginPath(); g.arc(x+w,y,i*u*1.9,0,7); g.stroke(); } g.restore(); F(red,x,y+h-u*2.2,w,u*2.2); if (h > w) { g.fillStyle = "#fff"; g.fill(rect(x+w/2-u*2.5,y+u*1.2,u*5,u,u*.5)); } return "#fff"; }
  if (t === 11) { const k = g.createLinearGradient(x,y,x+w,y+h); k.addColorStop(0,c); k.addColorStop(.65,ink); F(k,x,y,w,h); g.strokeStyle = tint; g.globalAlpha = .55; g.lineWidth = u*.12; g.stroke(rect(x+u*1.2,y+u*1.2,w-u*2.4,h-u*2.4,u*1.2)); g.globalAlpha = 1; return tint; }
  if (t === 14) { F(bg,x,y,w,h); const n = h > w ? 8 : 14, s = w/n; for (let i=0;i<n;i++) { F([c,tint,c,red][i%4], x+i*s, y+h-s, s+.05, s); quarter(x+i*s, y+h-s, s, i%4, [red,ink,third,ink][i%4]); } return ink; }
  if (t === 16) { F(red,x,y,w,h); if (h > w) F("#fff",x,y,w,h*.225); else F("#fff",x,y,w*.5,h); const st = h > w ? w : w*.5, sx = h > w ? x : x+w*.5; g.fillStyle = "#fff"; for (let i=1;i<4;i++) { g.globalAlpha = i*.2; g.fillRect(sx, y+h-u*(5.2-i*1.3), st, u*1.310); } g.globalAlpha = 1; return ink; }
  const fg = COL()[6] || ink, m = Math.max(w,h);
  const V = h > w, disc = (X,Y,R,f) => { g.fillStyle = f; g.beginPath(); g.arc(X,Y,R,0,7); g.fill(); };
  if (t === 20) { const n = Math.round(w/(m*.05)), s = w/n, cs = [[.17,.23,.3,red],[.9,.42,.34,third],[.3,.82,.42,tint]]; F(bg,x,y,w,h); for (let i=0;i<n;i++) { g.save(); g.beginPath(); g.rect(x+i*s,y,s+.03,h); g.clip(); const cx = x+(i+.5)*s; g.translate(cx,0); g.scale(.35,1); g.translate(-cx,0); cs.forEach(([a,b,r,f]) => disc(x+a*w,y+b*h,r*Math.min(m*.62,w),f)); g.restore(); const k = g.createLinearGradient(x+i*s,0,x+(i+1)*s,0); k.addColorStop(0,"#0002"); k.addColorStop(.18,"#ffffff5c"); k.addColorStop(.5,"#ffffff10"); k.addColorStop(1,"#0002"); F(k,x+i*s,y,s,h); } if (!scene) { F("#ffffffb0",x,y,w,h); } return ink; }
  if (t === 21) { F(c,x,y,w,h); if (!scene) { g.strokeStyle = red; g.lineWidth = u*.16; g.strokeRect(x+u*1.5,y+u*1.5,w-u*3,h-u*3); g.lineWidth = u*.06; g.strokeRect(x+u*1.9,y+u*1.9,w-u*3.8,h-u*3.8); } return fg; }
  if (t === 27) { F(bg,x,y,w,h); if (!scene) { const X = V ? x+w*.5 : x+w*.8, Y = V ? y+h*.595 : y+h*.5, R = V ? w*.56 : h*.52; disc(X,Y,R,"#1b1b1f"); g.strokeStyle = "#ffffff1c"; g.lineWidth = u*.07; for (let r=R*.5;r<R*.98;r+=u*.38) { g.beginPath(); g.arc(X,Y,r,0,7); g.stroke(); } } return fg; }
  if (t === 30) { F(c,x,y,w,h); if (!scene) { F(bg,x,y,w,u*3); F(c,x,y,w*.42,u*3); F(red,x,y,w*.42,u*.25); g.fillStyle = fg; g.font = `500 ${u*1.350}px "Geist Mono"`; g.fillText((view().user+".ts").slice(0,16), x+u*4, y+u*1.950); F(third,x,y+h-u*2,w,u*2); } return fg; }
  if (t === 31) { F(bg,x,y,w,h); g.fillStyle = ink; g.globalAlpha = .2; for (let a=x+u;a<x+w;a+=u*1.5) for (let b=y+u;b<y+h;b+=u*1.5) { g.beginPath(); g.arc(a,b,u*.09,0,7); g.fill(); } g.globalAlpha = 1; if (!scene) { const e = u*1.7; F("#fff",x+e,y+e,w-2*e,h-2*e); g.strokeStyle = red; g.lineWidth = u*.16; g.strokeRect(x+e,y+e,w-2*e,h-2*e); [[0,0],[1,0],[0,1],[1,1]].forEach(([a,b]) => { const q = u*.8, X = x+e+a*(w-2*e)-q/2, Y = y+e+b*(h-2*e)-q/2; F("#fff",X,Y,q,q); g.strokeRect(X,Y,q,q); }); } return ink; }
  if (t === 32) { F("#fff",x,y,w,h); F(red,x,y,w,u*2.2); dash(g,x,y+u*2.9,x+w,y+u*2.9,ink,u*.08,[u*.4,u*.4]); g.save(); g.translate(x,y+h-u*(V?3.3:4)); g.scale(w/330,u/11); g.strokeStyle = red; g.lineWidth = 2.2; g.lineJoin = "round"; g.stroke(new Path2D(pulse)); g.restore(); return ink; }
  if (t === 33) { F(third,x,y,w,h); F(ink,x,y,u*2.6,h); dash(g,x+u*2.050,y,x+u*2.050,y+h,"#ffffff90",u*.14,[u*.7,u*.5]); return "#fff"; }
  if (t === 37) { F(bg,x,y,w,h); const k = [ink,third,red,tint]; if (!scene) k.forEach((f,i) => F(f,x+i*w/4,y+h-u*1.6,w/4+.05,u*1.6)); return ink; }
  if (t === 38) { F("#fff",x,y,w,h); if (scene) { F(bg,x,y,w,h); return ink; } F(red,x,y,u*5,h); g.fillStyle = bg; g.strokeStyle = "#ffffff80"; g.lineWidth = u*.5; g.beginPath(); g.arc(x+u*2.5,y+h/2,u*1.1,0,7); g.fill(); g.stroke(); return ink; }
  if (t === 35) { F(red,x,y,w,h); const k = g.createLinearGradient(x,0,x+w,0); [[0,"#0006"],[.14,"#0000"],[.24,"#ffffff38"],[.38,"#fff0"],[.76,"#0000"],[1,"#0007"]].forEach(a => k.addColorStop(...a)); F(k,x,y,w,h); F("#1b1b1e",x,y,w,u*1.7); F("#1b1b1e",x,y+h-u*1.7,w,u*1.7); F(tint,x,y+h-u*2.5,w,u*.8); return "#fff"; }
  F(ink,x,y,w,h); g.save(); g.beginPath(); g.moveTo(x+w*.4,y); g.lineTo(x+w,y); g.lineTo(x+w,y+h); g.lineTo(x+w*.06,y+h); g.clip(); F(red,x,y,w,h); g.globalAlpha = .14; for (let a=-h;a<w;a+=u*5) { g.beginPath(); g.moveTo(x+a,y+h); g.lineTo(x+a+h*.6,y); g.lineTo(x+a+h*.6+u*2.5,y); g.lineTo(x+a+u*2.5,y+h); g.fillStyle = "#000"; g.fill(); } g.restore(); return "#fff"; };
/* artwork as pictures: [svg, width, height] */
const ART2 = {
  0: () => ['<svg viewBox="0 0 215 84"><g fill="none" stroke="#fff" stroke-width="1.6"><circle cx="42" cy="42" r="39"/><circle cx="42" cy="42" r="25" stroke-width="1"/>' + [24,36,48,60].map((y,i) => `<path d="M${i%3?87:85} ${y}q10-6 20 0t20 0 20 0 20 0 20 0 20 0"/>`).join("") + '</g></svg>',215,84],
  1: () => [plane.replace("<svg ",'<svg fill="var(--red)" '),24,24], 3: () => [`<svg viewBox="0 0 104 48"><rect width="104" height="48" rx="24" fill="var(--ink)"/>${[8,60].map(x => reel.replace("<svg ",`<svg x="${x}" y="6" width="36" height="36" `)).join("")}</svg>`,104,48],
  6: () => [match,120,150], 7: () => [plant,200,260], 11: () => [chip.replace(/currentColor/g,"var(--tint)"),92,46], 14: () => [blocks(3,3),180,180], 31: () => [shapes,150,100], 32: () => [steth,190,236], 37: () => [fanSvg(1),316,290], 38: () => [shopSvg.replace(/#fff/g,"var(--red)"),120,76],
  33: () => ['<svg viewBox="0 0 100 70" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M34 34 86 10 68 58 50 45ZM58 40 86 10M10 54q10-2 15-9M14 14l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/></svg>',100,70],
  27: () => [sound,100,100],
};
const pics = {}; /* ready pictures by design and colour */
const artKey = () => S.tpl + "/" + (S.cols[S.tpl]||0);
const prep = async () => { const F = TPL[S.tpl].font, a = ART2[TPL[S.tpl].n], k = artKey(); await Promise.all([`${F[2]||""} ${F[1]} 40px "${F[0]}"`,'400 40px Geist','600 40px Geist','500 40px "Geist Mono"','700 40px "Geist Mono"','600 40px "Barlow Condensed"'].map(f => document.fonts.load(f)));
  if (a && !pics[k]) { const [svg,w,h] = a(), c = COL(), m = {ink:0,red:1,bg:2,c:3,tint:4,third:5}; const src = svg.replace(/var\(--(\w+)\)/g, (_,v) => c[m[v]] || "#000").replace(/ (class|style|aria-hidden)="[^"]*"/g,"").replace("<svg ",`<svg xmlns="http://www.w3.org/2000/svg" width="${w*6}" height="${h*6}" `); const im = new Image(); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src); await im.decode().catch(() => {}); if (im.width) pics[k] = {im,w,h}; } };
/* fit the artwork in a box. ax, ay: 0 start, .5 middle, 1 end */
const art = (g,x,y,w,h,ax=.5,ay=.5) => { const p = pics[artKey()]; if (!p) return; const z = Math.min(w/p.w,h/p.h); g.drawImage(p.im, x+(w-p.w*z)*ax, y+(h-p.h*z)*ay, p.w*z, p.h*z); };
const put = (g,t,x,y,size,wt,max,al=0,f="Geist") => { g.font = `${wt} ${size}px "${f}"`; let z = size; while (g.measureText(t).width > max && z > size*.45) { z *= .95; g.font = `${wt} ${z}px "${f}"`; } g.fillText(t, x - g.measureText(t).width*al, y); };
const nameAt = (g,x,y,w,max,al=0) => { const T = TPL[S.tpl], F = T.font, D = view(), r = fitName(T.n === 9 ? D.name.toUpperCase() : D.name, w, max, F, true); g.font = `${F[2]||""} ${F[1]} ${r.size}px "${F[0]}"`; g.letterSpacing = (LS(F)*r.size) + "px"; r.lines.forEach((l,i) => g.fillText(l, x - g.measureText(l).width*al, y + r.size*(.76 + i*.98))); g.letterSpacing = "0px"; return y + r.size*(.76 + (r.lines.length-1)*.98); };
const tile = (g,x,y,s,plain) => { const t = TPL[S.tpl].n; if (!plain) { g.fillStyle = "#fff"; g.fill(t === 0 ? new Path2D(perfD(s,s,s/22,x,y)) : rect(x,y,s,s,s*({30:.02,21:.01,31:.01,1:.03,33:.01,35:.02}[t] ?? .06))); } const m = s*.115; qrDraw(g,x+m,y+m,s-2*m); };
/* how much of the top and bottom each ground uses, in units */
const HD = {0:.5,1:4.2,3:1.3,6:1.3,7:1.5,11:1,21:1.6,30:3,31:1.7,32:2.9,35:1.7}, FT = {0:.5,1:4.3,3:5.2,6:1.3,7:5.6,10:2.2,11:1,14:4.6,21:1.6,30:2,31:1.7,32:3.6,35:2.5,37:1.6};
const area = (x,y,w,h) => { const u = Math.min(w,h)/36, t = TPL[S.tpl].n; return {u, t, L:x+u*(t === 33 ? 5.6 : t === 38 ? 7.6 : t === 3 ? 4.6 : 4), T:y+u*((HD[t]||0)+3.4), B:y+h-u*((FT[t]||0)+3), R:x+w-u*4}; };
const contacts = D => [telOk(D.phone) && D.phone.trim(), mailOk(D.email) && D.email.trim(), SHOW + D.user].filter(Boolean);
/* front of a business card: artwork on the right, name, what they do and how to reach them */
function face(g,x,y,w,h) { const col = ground(g,x,y,w,h), a = area(x,y,w,h), D = view(), {u,t} = a, c = COL(); g.fillStyle = col;
  if (t === 33) { g.save(); g.translate(x+w*.5,y+h*.36); g.rotate(-.02); g.fillStyle = "#fff"; g.fillRect(-w*.35,-h*.2,w*.72,h*.42); g.strokeStyle = c[1]; g.lineWidth = u*.2; g.strokeRect(-w*.35+u*.6,-h*.2+u*.6,w*.72-u*1.2,h*.42-u*1.2); g.restore(); g.fillStyle = "#1f3fa8"; const b = nameAt(g,x+w*.19,y+h*.215,w*.62,h*.19); if (D.title) put(g,D.title,x+w*.19,b+u*3.4,u*2.5,600,w*.62,0,"Caveat"); g.fillStyle = "#fff"; contacts(D).reverse().forEach((l,i) => put(g,l,x+w*.15,a.B-i*u*2.5,u*1.750,500,w*.5)); art(g,x+w*.68,y+h*.66,w*.24,h*.24,1,1); return; }
  const AX = x+w*.62, AW = a.R-AX;
  if (t === 14) { g.save(); g.beginPath(); g.rect(x+w*.64,y,w*.36,h); g.clip(); F2(g,c[2],x+w*.64,y,w*.36,h); const z = Math.max(w*.36,h); const p = pics[artKey()]; p && g.drawImage(p.im,x+w-z,y,z,z); g.restore(); F2(g,c[2],x,y+h-u*6,w*.64,u*6); g.fillStyle = col; }
  else if (t === 0) art(g,x+w*.55,y+u*3,w*.42,h*.3,1,0);
  else if (t === 9) { g.save(); g.font = `italic 800 ${h*.86}px "Barlow Condensed"`; g.fillStyle = c[3]; g.strokeStyle = c[0]; g.lineWidth = u*.5; const s = initials(D.name), q = g.measureText(s).width; g.strokeText(s,x+w-q-u*2,y+h*.8); g.fillText(s,x+w-q-u*2,y+h*.8); g.restore(); }
  else if (t === 27) { const X = x+w*.8, Y = y+h/2; [[.17,c[1]],[.13,c[4]],[.02,c[2]]].forEach(([r,f]) => { g.fillStyle = f; g.beginPath(); g.arc(X,Y,h*r,0,7); g.fill(); }); }
  else if (t === 21) { const r = u*4.6, X = x+w/2; g.strokeStyle = c[1]; g.lineWidth = u*.12; g.beginPath(); g.arc(X,a.T+r*.7,r,0,7); g.stroke(); put(g,initials(D.name),X,a.T+r*1.050,r*.95,400,r*2,.5,"Libre Caslon Display"); const b = nameAt(g,X,a.T+r*1.950,w*.74,h*.13,.5); if (D.title) put(g,D.title,X,b+u*2.5,u*1.6,400,w*.7,.5); put(g,contacts(D).join("   "),X,a.B+u*.4,u*1.450,500,w*.82,.5); return; }
  else if (t === 30) { g.save(); g.globalAlpha = .9; g.fillStyle = c[5]; put(g,"{ }",a.R,y+h*.64,h*.36,700,w*.3,1,"Geist Mono"); g.restore(); }
  else if (t === 31) art(g,x+w*.62,y+u*1.7,w*.38-u*1.7,h*.46,1,0);
  else if (t === 35) { F2(g,c[4],x,y+u*1.7,w,h*.2); F2(g,c[0],x,y+u*1.7+h*.2,w,u*.7); g.fillStyle = c[0]; put(g,"400",a.L,y+u*1.7+h*.155,h*.16,800,w*.3,0,"Archivo"); put(g,"35 mm",a.R,y+u*1.7+h*.13,u*1.8,600,w*.3,1); g.fillStyle = col; a.T = y+h*.33; }
  else if (t === 7) art(g,x+w*.6,y+u*2.5,w*.36,h-u*2.5,.6,1);
  else if (t === 37) { g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); art(g,x+w*.5,y+h*.1,w*.56,h*1.020,0,1); g.restore(); }
  else if (t === 38) art(g,x+w*.64,y+h*.3,w*.27,h*.4,1,.5);
  else if (t === 32) art(g,x+w*.6,y,w*.36,h*.8,.6,0);
  else if (t === 11) art(g,a.L,a.T-u*.6,w*.3,h*.17,0,0);
  else if (t === 1) art(g,x+w*.68,y+h*.24,w*.24,h*.42);
  else if (![10,20,27].includes(t)) art(g,AX,a.T,AW,a.B-a.T,.5,.5);
  g.fillStyle = col; const nT = t === 11 ? a.T+h*.2 : a.T, wide2 = [11,20,10,35].includes(t) ? w*.74 : [0,9].includes(t) ? w*.6 : t === 27 ? w*.4 : w*.52, b = nameAt(g,a.L,t === 0 || t === 9 ? y+h*.36 : nT,t === 0 ? w*.8 : wide2,h*.17); if (D.title) put(g,D.title,a.L,b+u*2.9,u*1.8,400,w*.5);
  contacts(D).reverse().forEach((l,i) => put(g,l,a.L,a.B-i*u*2.4,u*1.650,500,w*.5)); }
const F2 = (g,f,x,y,w,h) => { g.fillStyle = f; g.fillRect(x,y,w,h); };
/* the QR side: also the face of the table stand and the wide stickers */
function qrface(g,x,y,w,h,stand) { const col = ground(g,x,y,w,h), a = area(x,y,w,h), D = view(), {u,t} = a, av = a.B-a.T+u*2.2, s = Math.min(av, w*.4), qx = a.R-s, qy = a.T-u*1.1+(av-s)/2, W = qx-a.L-u*2.6; tile(g,qx,qy,s); g.fillStyle = col;
  const b = nameAt(g,a.L,a.T,W,h*.2); if (D.title) put(g,D.title,a.L,b+u*2.9,u*1.750,400,W);
  const top = b+u*(D.title ? 4.6 : 2.2), room = a.B-u*4.6-top; if (stand && room > u*6 && ![33,30,31,1,14,21,20,27,9,10,35].includes(t)) { const H = Math.min(room-u*1.8,h*(t === 11 ? .16 : .3)); art(g,a.L,top+(room-u*1.8-H)/2,W,H,0,.5); }
  g.fillStyle = col; put(g,scanLine(D),a.L,a.B-u*2.3,u*2.050,600,W); put(g,SHOW+D.user,a.L,a.B+u*.1,u*1.650,400,W); }
/* round sticker with the name set around the edge */
function badge(g,cx,cy,r) { const c = COL(), t = TPL[S.tpl].n, D = view(); g.save(); g.beginPath(); g.arc(cx,cy,r,0,7); g.clip(); F2(g,lum(c[1]) < .2 && t !== 0 ? c[1] : c[0],cx-r,cy-r,2*r,2*r); g.beginPath(); g.arc(cx,cy,r*.79,0,7); g.clip(); ground(g,cx-r*.8,cy-r*.8,r*1.6,r*1.6,1); const s = r*1.080; tile(g,cx-s/2,cy-s/2,s); g.restore();
  const ring = (txt,top) => { let z = r*.135; g.fillStyle = "#fff"; const f = () => { g.font = `600 ${z}px Geist`; return [...txt].map(ch => g.measureText(ch).width + z*.04); }; let ws = f(); while (ws.reduce((p,q) => p+q,0) > r*.89*2.3) { z *= .94; ws = f(); } const R = top ? r*.852 : r*.852+z*.72, tot = ws.reduce((p,q) => p+q,0)/R; let an = top ? -Math.PI/2-tot/2 : Math.PI/2+tot/2; [...txt].forEach((ch,i) => { const q = ws[i]/R, m = an+(top ? q/2 : -q/2); g.save(); g.translate(cx+Math.cos(m)*R,cy+Math.sin(m)*R); g.rotate(top ? m+Math.PI/2 : m-Math.PI/2); g.fillText(ch,-ws[i]/2,0); g.restore(); an += top ? q : -q; }); };
  ring(D.name,1); ring(scanLine(D),0); [0,Math.PI].forEach(q => { g.fillStyle = "#fff"; g.beginPath(); g.arc(cx+Math.cos(q)*r*.895,cy,r*.022,0,7); g.fill(); }); }
/* the whole QR page: name on top, a big code, the link below. For a phone-shaped picture and an A4 poster */
function qrpage(g,x,y,w,h) { const t = TPL[S.tpl].n, D = view(), c = COL(), u = w/36, low = t === 27 && h/w < 1.6 ? h*.09 : 0; if (low) F2(g,c[2],x,y,w,h); const col = ground(g,x,y+low,w,h,t === 20 ? 1 : 0), cx = x+w/2+u*({33:1.3,38:2.5}[t]||0), W = w-u*({33:9,38:11,3:8}[t]||7), top = y+u*((HD[t]||0)+3.2), bot = y+h-u*((FT[t]||0)+3.4);
  const s = Math.min(W*({27:.62,14:.8}[t]||.86), (bot-top)*.56); g.fillStyle = col; let b = nameAt(g,cx,top,W,h*.115,.5); if (D.title) { put(g,D.title,cx,b+u*2.7,u*1.7,400,W,.5); b += u*2.7; }
  const e = bot-u*4.4, qy = t === 27 ? y+low+h*.595-s/2 : Math.min(e-s, Math.max(b+u*2, (b+e-s)/2+u*.4)); tile(g,cx-s/2,qy,s); g.fillStyle = t === 10 ? c[0] : low ? "#fff" : col;
  put(g,scanLine(D),cx,bot-u*2.4,u*2.1,600,W,.5); put(g,SHOW+D.user,cx,bot,u*1.6,400,W,.5); }
const cutline = (g,p) => { g.strokeStyle = "#b5bac4"; g.lineWidth = .15; g.stroke(p); };
/* each file: pages of [width, height, bleed, dots per mm, draw] */
const FILES = {
  tent: [[210,297,0,11.8,g => { F2(g,"#fff",0,0,210,297); const pg = (y,h) => { g.save(); g.beginPath(); g.rect(0,y,210,h); g.clip(); qrface(g,0,y,210,h,1); g.restore(); };
    g.save(); g.translate(210,252); g.rotate(Math.PI); pg(126,110); g.restore(); pg(126,110);
    [16,126,236].forEach(y => { dash(g,0,y,7,y,"#8a92a0",.25,[1.2,1]); dash(g,203,y,210,y,"#8a92a0",.25,[1.2,1]); }); g.fillStyle = "#5a606b"; put(g,"Glue here",105,9.5,3.6,500,60,.5); put(g,"Fold at the three dotted marks into a triangle. Glue the top strip under this side.",105,266,3.6,500,180,.5); }]],
  poster: [[210,297,0,11.8,g => qrpage(g,0,0,210,297)]],
  card: [[96,60,3,24,g => face(g,0,0,96,60)],[96,60,3,24,g => qrface(g,0,0,96,60)]],
  sheet: [[210,297,0,11.8,g => { F2(g,"#fff",0,0,210,297); [10,108].forEach(x => { const p = rect(x,12,92,56,3); g.save(); g.clip(p); qrface(g,x,12,92,56); g.restore(); cutline(g,p); }); for (let r=0;r<3;r++) for (let c=0;c<3;c++) { const X = 41+c*64, Y = 107+r*66; badge(g,X,Y,29); const p = new Path2D(); p.arc(X,Y,29,0,7); cutline(g,p); } }]],
};

async function pdf(kind) { await prep(); const K = 72/25.4, f = v => v.toFixed(2), enc = x => new TextEncoder().encode(x), parts = [], off = []; let len = 0; const add = x => { const a = typeof x === "string" ? enc(x) : x; parts.push(a); len += a.length; }, obj = (i,...xs) => { off[i] = len; add(`${i} 0 obj\n`); xs.forEach(add); add("\nendobj\n"); }, P = FILES[kind];
  add("%PDF-1.4\n"); obj(1,"<</Type/Catalog/Pages 2 0 R>>"); obj(2,`<</Type/Pages/Kids[${P.map((_,i) => `${3+i*3} 0 R`).join(" ")}]/Count ${P.length}>>`);
  for (const [i,[w,h,trim,px,draw]] of P.entries()) { const c = document.createElement("canvas"); c.width = Math.round(w*px); c.height = Math.round(h*px); const g = c.getContext("2d"); g.scale(px,px); draw(g); const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r,"image/jpeg",.95))).arrayBuffer()), box = `[0 0 ${f(w*K)} ${f(h*K)}]`, b = trim*K, n = 3+i*3, ops = `q ${f(w*K)} 0 0 ${f(h*K)} 0 0 cm /I Do Q`;
    obj(n,`<</Type/Page/Parent 2 0 R/MediaBox ${box}${trim ? `/BleedBox ${box}/TrimBox[${f(b)} ${f(b)} ${f(w*K-b)} ${f(h*K-b)}]` : ""}/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`); obj(n+1,`<</Length ${ops.length}>>stream\n`,ops,"\nendstream"); obj(n+2,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`,jpg,"\nendstream"); }
  const xr = len; add(`xref\n0 ${off.length}\n0000000000 65535 f \n${off.slice(1).map(o => String(o).padStart(10,"0") + " 00000 n \n").join("")}trailer<</Size ${off.length}/Root 1 0 R>>\nstartxref\n${xr}\n%%EOF`); return new Blob(parts,{type:"application/pdf"}); }
/* pictures for screens */
const SCENE = {page:[100,195,12.9,(g,w,h) => qrpage(g,0,0,w,h)],
  wall:[100,216.7,12.9,(g,w,h) => { const col = ground(g,0,0,w,h,1), D = view(), s = 64, y = h*.47; tile(g,(w-s)/2,y,s); g.fillStyle = col; put(g,scanLine(D),w/2,y+s+9,5,600,w-14,.5); put(g,D.name,w/2,y+s+16,4.4,400,w-14,.5); }],
  video:[160,90,12,(g,w,h) => { const col = ground(g,0,0,w,h,1), D = view(), s = 27, x = w-s-8; tile(g,x,8,s); g.fillStyle = col; put(g,D.name,x+s/2,8+s+4.8,3,600,34,.5); if (D.title) put(g,D.title,x+s/2,8+s+8.6,2.3,400,34,.5); }],
  png:[100,100,20,(g,w) => { F2(g,"#fff",0,0,w,w); qrDraw(g,11,11,78); }]};
async function pict(k) { await prep(); const [w,h,px,draw] = SCENE[k], c = document.createElement("canvas"); c.width = Math.round(w*px); c.height = Math.round(h*px); const g = c.getContext("2d"); g.scale(px,px); draw(g,w,h); return new Promise(r => c.toBlob(r,"image/png")); }
