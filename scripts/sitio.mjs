// Después de cada build: mueve out/ a la carpeta de su sitio y le pone su .htaccess.
//   node scripts/sitio.mjs hd  → out-hd/ (horadorada.mx; su .htaccess es public/.htaccess)
//   node scripts/sitio.mjs wm  → out-wm/ (wiseminds.mx; su .htaccess es sitios/wiseminds.htaccess)
import fs from "node:fs";

const sitio = process.argv[2];
if (!["hd", "wm"].includes(sitio)) { console.error("Uso: node scripts/sitio.mjs hd|wm"); process.exit(1); }
const destino = `out-${sitio}`;
fs.rmSync(destino, { recursive: true, force: true });
fs.renameSync("out", destino);
if (sitio === "wm") fs.copyFileSync("sitios/wiseminds.htaccess", `${destino}/.htaccess`);
console.log(`✓ ${destino}/ listo`);
