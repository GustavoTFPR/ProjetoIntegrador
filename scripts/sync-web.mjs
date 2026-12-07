// Copia as regras de negócio (fonte única em src/lib e mobile/src/almox.ts) para web/src/lib,
// porque na Vercel o projeto web/ é publicado sozinho (Root Directory = web).
// Uso: node scripts/sync-web.mjs         (copia)
//      node scripts/sync-web.mjs --check (só confere; sai com erro se estiver desatualizado)
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const check = process.argv.includes("--check");
const arquivos = [
  { de: "src/lib/abc.ts", para: "web/src/lib/abc.ts" },
  { de: "src/lib/endereco.ts", para: "web/src/lib/endereco.ts" },
  {
    de: "mobile/src/almox.ts",
    para: "web/src/lib/almox.ts",
    ajusta: (t) => t.replaceAll('"../../src/lib/abc.ts"', '"./abc.ts"').replaceAll('"../../src/lib/endereco.ts"', '"./endereco.ts"'),
  },
];
let desatualizado = false;
for (const { de, para, ajusta } of arquivos) {
  const novo = (ajusta ?? ((t) => t))(readFileSync(de, "utf-8"));
  const atual = existsSync(para) ? readFileSync(para, "utf-8") : null;
  if (atual === novo) continue;
  if (check) { console.error(`desatualizado: ${para}`); desatualizado = true; } else { writeFileSync(para, novo); console.log(`copiado: ${para}`); }
}
if (check && desatualizado) { console.error("Rode: node scripts/sync-web.mjs"); process.exit(1); }
if (check) console.log("web/src/lib está em dia com as regras.");
