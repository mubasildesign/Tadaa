// npm run build: puts source/ together into public/. Run it after changing anything in source/.
import { readFileSync as R, writeFileSync as W, mkdirSync } from "node:fs";
import { build } from "esbuild";
const s = f => R("source/" + f, "utf8").trimEnd(), box = (...f) => "{\n" + f.join("\n") + "\n}\n";
const demo = process.argv[2], live = `const LIVE = ${!demo};`;
mkdirSync("public/a", { recursive: true });
const qr = "/* qrcode-generator 1.4.4, (c) Kazuhiko Arase, MIT */\n" + s("qr.min.js");
const ed = s("editor.js"), cutAt = ed.indexOf("/* ---------- start ---------- */");
const app = qr + "\n" + box(live, s("core.js"), ed.slice(0, cutAt), s("files.js"), s("print.js"), s("live.js"), demo ? s("demo.js") : "const demoWake = () => {};", s("brand.js"), ed.slice(cutAt), "wake();");
const css = [s("base.css"), s("app.css"), s("card.css"), s("reveal.css")].join("\n");
const head = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Tadaa</title>\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n`;
if (demo) {
  const clip = `data:audio/mpeg;base64,${R("public/a/tadaa.mp3").toString("base64")}`;
  const fonts = s("fonts.css").replace(/url\((\/a\/fonts\/[\w-]+\.woff2)\)/g, (m, f) => `url(data:font/woff2;base64,${R("public" + f).toString("base64")})`);
  W(demo, `${head}<meta name="claude:search" content="Tadaa: a demo tool for making a one-screen digital card with all your links. Pick a link and a role, fill in a short form, choose from nineteen designs that each make their own entrance, then get a themed QR code, a table stand, business cards, stickers, a lock screen and a video background.">\n<style>\n${fonts}\n${css}\n</style>\n</head>\n${s("body.html")}\n<script>\n${app.replace("/a/tadaa.mp3", clip)}</script>\n</body>\n</html>\n`);
} else {
  W("public/index.html", `${head}<meta name="description" content="Put all your links on one beautiful card. Share it with a link or a QR code.">\n<meta name="theme-color" content="#f0f2f4">\n<meta property="og:title" content="Tadaa">\n<meta property="og:description" content="All your links. One tadaa.">\n<meta property="og:image" content="/a/share.png">\n<link rel="icon" href="/a/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/a/icon.png">\n<link rel="stylesheet" href="/a/app.css">\n</head>\n${s("body.html")}\n<script src="/a/app.js"></script>\n</body>\n</html>\n`);
  W("public/a/app.css", s("fonts.css") + "\n" + css);
  W("public/a/app.js", app);
  W("public/a/card.css", s("fonts.css") + "\n" + [s("base.css"), s("page.css"), s("card.css"), s("reveal.css")].join("\n"));
  W("public/a/card.js", qr + "\n" + box(s("core.js"), s("print.js").split("/* small live")[0], s("card.js")));
  await build({ entryPoints: ["source/auth.js"], bundle: true, minify: true, format: "esm", target: "es2020", outfile: "public/a/auth.js", legalComments: "none" });
}
console.log("Built", demo || "public/");
