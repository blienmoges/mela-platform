/**
 * Keeps the backend's institution list in step with the directory in lib/institutions.ts.
 * Every institution a survivor can pick must exist in the backend, or her referral is refused.
 * Writes backend/src/mela_backend/regional_institutions.json with every directory entry the
 * backend seed (content.py) does not already define. Run after editing lib/institutions.ts:
 *   node scripts/sync-institutions.cjs
 */
const ts = require("typescript");
const fs = require("fs");
const path = require("path");
const Module = require("module");

const root = path.resolve(__dirname, "..");
const src = fs.readFileSync(path.join(root, "lib/institutions.ts"), "utf8");
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const m = new Module("institutions");
m._compile(js, "institutions.js");
const { institutions } = m.exports;

const supportToCategory = { healthcare: "healthcare", legal: "legal", psychosocial: "psychosocial", safety: "protection", shelter: "shelter", economic: "economic", rehab: "rehabilitation" };
const out = institutions.map((i) => ({
  id: i.slug,
  name: i.name,
  base: i.related?.[0] ?? null,
  categories: [...new Set((i.supports ?? []).map((s) => supportToCategory[s]).filter(Boolean))],
  summary: i.summary,
  description: i.description ?? i.summary,
  services: i.services,
  coverage: i.coverage,
  regions: i.regions ?? [i.region],
  cities: [i.city],
  languages: i.languages ?? null,
  remote: Boolean(i.remote),
  source: (i.sources ?? []).map((s) => s.label).join("; ") || "Public organizational mandate",
}));
const file = path.join(root, "backend/src/mela_backend/regional_institutions.json");
fs.writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
console.log(`wrote ${out.length} institutions to ${path.relative(root, file)}`);
