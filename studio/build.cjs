const fs = require("node:fs");
const script = require("esbuild").buildSync({
  entryPoints: ["studio/app.js"],
  bundle: true,
  write: false,
  minify: true,
  legalComments: "inline",
}).outputFiles[0].text;
const fonts = [
  ...[300,400,500,600].map(w=>["PlexSans","@fontsource/ibm-plex-sans","ibm-plex-sans-latin-"+w+"-normal",String(w)]),
  [
    "PlexMono",
    "@fontsource/ibm-plex-mono",
    "ibm-plex-mono-latin-400-normal",
    "400",
  ],
];
const css = fonts
  .map(
    ([name, pkg, file, weight]) =>
      `@font-face{font-family:${name};font-weight:${weight};src:url(data:font/woff2;base64,${fs.readFileSync("node_modules/" + pkg + "/files/" + file + ".woff2", "base64")}) format("woff2")}`,
  )
  .join("");
const licenses = fonts
  .map(([, pkg]) => fs.readFileSync("node_modules/" + pkg + "/LICENSE", "utf8"))
  .join("\n");
fs.writeFileSync(
  "Deltary.html",
  `<!doctype html><html lang="en" data-ds="studio"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deltary — Requirement review</title><style>${css}${fs.readFileSync("studio/theme.css","utf8").replaceAll("Inter,","PlexSans,").replaceAll("Plex,","PlexMono,")}${fs.readFileSync("web/demo.css")}${require('../design/system.cjs').css} .brand{display:flex}</style></head><body><div id="app"></div><dialog></dialog><script>${script}</script><!--${licenses.replaceAll("--", "–")}--></body></html>`,
);
