const ts = require("typescript");
const fs = require("fs"), path = require("path");
const root = require("path").resolve(__dirname, "..");  // usage: node scripts/i18n-extract.cjs strings.json
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|ts)$/.test(f) && !/api\.ts$|ui\.ts$|icons\.tsx$|i18n/.test(f)) files.push(p); } })
  (path.join(root, "app")); (function(){})();
for (const d of ["components", "lib"]) for (const f of fs.readdirSync(path.join(root, d))) if (/\.tsx?$/.test(f) && !/api\.ts$|ui\.ts$|icons\.tsx$|i18n/.test(f)) files.push(path.join(root, d, f));
const strings = new Set(), patterns = new Set();
const norm = (s) => s.replace(/\s+/g, " ").trim();
const SKIP_ATTR = new Set(["className", "href", "key", "id", "htmlFor", "type", "role", "src", "name", "autoComplete", "viewBox", "d", "fill", "stroke", "rel", "target", "method", "inputMode", "variant", "size", "strokeWidth", "strokeLinecap", "strokeLinejoin", "fillRule", "clipRule", "xmlns", "transform", "width", "height", "x", "y", "cx", "cy", "r", "rx", "points", "aria-hidden", "aria-current", "aria-checked", "aria-pressed", "aria-expanded", "aria-live", "aria-controls", "dir", "lang"]);
const tw = /(^|\s)(px|py|mt|mb|ml|mr|mx|my|pt|pb|pl|pr|text|bg|border|rounded|flex|grid|gap|w|h|min|max|font|items|justify|hover|focus|sm:|md:|lg:|inline|block|hidden|shrink|tracking|leading|space|divide|shadow|ring|opacity|absolute|relative|top|left|right|bottom|z|overflow|place|self|col|row|transition|cursor|underline|uppercase|truncate|whitespace|sr-only|list|object|aspect|fixed|sticky|order|translate|disabled:)[-:\[]/;
const keep = (s) => { s = norm(s); if (!s || !/[A-Za-z]/.test(s)) return null; if (tw.test(s) && !/[.!?]$/.test(s)) return null;
  if (/^(\/|\.\/|@\/|https?:|#|mailto:|tel:)/.test(s) || /^[a-z0-9_\-\/.:]+$/.test(s) && !/^(or|and|of|to|in|by|on|at|a|the)$/.test(s) && s.length < 40 && !/\s/.test(s)) return null;
  if (/^(use client|use server)$/.test(s)) return null; return s; };
for (const f of files) {
  const src = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return;
    if (ts.isJsxAttribute(n) && SKIP_ATTR.has(n.name.getText())) return;
    if (ts.isPropertyAssignment(n) && ["className", "href", "id", "slug", "key", "icon", "tone"].includes(n.name.getText())) return;
    if (ts.isCallExpression(n) && /^(require|import|classNames|clsx|cn)$/.test(n.expression.getText())) return;
    if (ts.isElementAccessExpression(n)) { ts.forEachChild(n.expression, visit); return; }
    if (ts.isBinaryExpression(n) && [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken].includes(n.operatorToken.kind)) return;
    if (ts.isCaseClause(n)) { n.statements.forEach(visit); return; }
    if (ts.isJsxText(n)) { const s = keep(n.text); if (s) strings.add(s); }
    else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) { const s = keep(n.text); if (s) strings.add(s); }
    else if (ts.isTemplateExpression(n)) {
      let s = n.head.text, i = 0; for (const sp of n.templateSpans) { s += `{${i++}}` + sp.literal.text; }
      const k = keep(s.replace(/\{\d+\}/g, "")); if (k && !tw.test(s)) patterns.add(norm(s));
    }
    ts.forEachChild(n, visit);
  };
  visit(src);
}
fs.writeFileSync(process.argv[2], JSON.stringify({ strings: [...strings].sort(), patterns: [...patterns].sort() }, null, 1));
console.log(files.length, "files", strings.size, "strings", patterns.size, "patterns");
