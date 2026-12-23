// Lint the app module by module – real ES modules since refactor phase 1 (imports, exports; see docs/ARCHITECTURE.md) – with file and line.
//   node tools/check/lint.mjs            errors fail (exit 1); unused names are counted, listed with --verbose
//   node tools/check/lint.mjs --verbose  also list the warnings
// Names the page defines on window (window.X = …, and what build.py/site.js inject) count as declared globals: the manifests (TEXMAN, GEOMAN…)
// and the test interface. Everything else that is used but neither declared, imported nor global is reported (typos, a missing import).
// Fast when little has changed: the findings of a file are kept by its content (folder pav-lint in the temp folder, shared by every work copy on
// this machine); PAV_ROOT=<work copy> checks another copy with this script.
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import globals from "globals";

const ROOT = path.resolve(
  process.env.PAV_ROOT ||
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".."),
);
const APP = path.join(ROOT, "viz3");
const SRC = path.join(APP, "src");
const verbose = process.argv.includes("--verbose");

// the module list of viz3/build.py (modules.txt, in load order)
export function moduleFiles() {
  return fs
    .readFileSync(path.join(SRC, "modules.txt"), "utf8")
    .split("\n")
    .map((l) => l.split("#")[0].trim())
    .filter(Boolean);
}
const files = moduleFiles();
const parts = files.map((rel) => ({
  rel,
  text: fs.readFileSync(path.join(SRC, rel), "utf8"),
}));

// window.X assignments in the app, in build.py (manifests) and in site.js
const winNames = new Set();
const grab = (text, re) => {
  for (const m of text.matchAll(re)) winNames.add(m[1]);
};
for (const p of parts) grab(p.text, /window\.([A-Za-z_$][\w$]*)\s*=(?!=)/g);
grab(
  fs.readFileSync(path.join(APP, "build.py"), "utf8"),
  /window\.([A-Za-z_$][\w$]*)\s*=/g,
);
grab(
  fs.readFileSync(path.join(APP, "site.js"), "utf8"),
  /window\.([A-Za-z_$][\w$]*)\s*=/g,
);

const RULES = {
  // real mistakes – fail the check
  "no-undef": "error",
  "no-dupe-keys": "error",
  "no-dupe-args": "error",
  "no-dupe-class-members": "error",
  "no-dupe-else-if": "error",
  "no-duplicate-case": "error",
  "no-const-assign": "error",
  "no-func-assign": "error",
  "no-import-assign": "error",
  "no-class-assign": "error",
  "no-redeclare": "error",
  "no-self-assign": "error",
  "no-unreachable": "error",
  "no-unsafe-negation": "error",
  "no-unsafe-finally": "error",
  "no-compare-neg-zero": "error",
  "no-loss-of-precision": "error",
  "use-isnan": "error",
  "valid-typeof": "error",
  "getter-return": "error",
  "no-setter-return": "error",
  "for-direction": "error",
  "no-obj-calls": "error",
  "no-new-native-nonconstructor": "error",
  // clean-up hints – counted, never fail
  "no-unused-vars": [
    "warn",
    { vars: "all", args: "none", caughtErrors: "none" },
  ],
};

const eslint = new ESLint({
  overrideConfigFile: true,
  overrideConfig: [
    {
      languageOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        globals: { ...globals.browser },
      },
      rules: RULES,
    },
  ],
});
const errs = [],
  warns = [];
// kept findings: by content and rules; the page's own window names are taken out afterwards, so a new one does not make every file new
const KEEP = path.join(os.tmpdir(), "pav-lint"),
  sha = (t) => createHash("sha1").update(t).digest("hex"),
  rulesKey = sha(JSON.stringify(RULES) + ESLint.version);
fs.mkdirSync(KEEP, { recursive: true });
async function findings(p) {
  const f = path.join(KEEP, sha(rulesKey + p.text) + ".json");
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch (e) {
    /* not yet, or half written */
  }
  const [res] = await eslint.lintText(p.text, {
    filePath: path.join(SRC, p.rel),
  });
  const out = res.messages.map(
    ({ severity, fatal, line, column, ruleId, message }) => ({
      severity,
      fatal,
      line,
      column,
      ruleId,
      message,
    }),
  );
  fs.writeFileSync(f + process.pid, JSON.stringify(out));
  fs.renameSync(f + process.pid, f);
  return out;
}
const own = (m) =>
  m.ruleId === "no-undef" &&
  winNames.has((m.message.match(/^'([^']+)' is not defined/) || [])[1]);
for (const p of parts)
  for (const m of await findings(p))
    if (!own(m))
      (m.severity === 2 || m.fatal ? errs : warns).push({ ...m, file: p.rel });
// code trapped in an end-of-line comment ("x = 1; // note y = 2; z();" – the rest never runs). On 23.10.2026 two such lines were found that
// had silently switched off Hubert's tractor trip and the light restore after the far trees since the module split of V16e.
const espree = await import("espree").catch(() => null);
const TRAPPED =
  /;\s*(const|let|var|if|for|while|return)\b|;\s*[A-Za-z_$][\w$.[\]]*\s*(\(|[+\-*/]?=(?!=))/;
if (espree)
  for (const p of parts) {
    let ast;
    try {
      ast = espree.parse(p.text, {
        ecmaVersion: "latest",
        sourceType: "module",
        comment: true,
        loc: true,
      });
    } catch (e) {
      continue; // parse errors are reported by ESLint above
    }
    const lines = p.text.split("\n");
    for (const c of ast.comments) {
      if (c.type !== "Line") continue;
      const line = lines[c.loc.start.line - 1];
      if (!line.slice(0, c.loc.start.column).trim()) continue; // a comment of its own line
      if (TRAPPED.test(c.value))
        errs.push({
          file: p.rel,
          line: c.loc.start.line,
          column: c.loc.start.column + 1,
          ruleId: "trapped-code",
          message:
            "code after a // comment on the same line never runs – put it on its own line",
        });
    }
  }
const show = (m) =>
  `${m.file}:${m.line}:${m.column}  ${m.ruleId || "parse"}  ${m.message}`;
for (const m of errs) console.log("ERROR " + show(m));
if (verbose) for (const m of warns) console.log("warn  " + show(m));
const byFile = {};
for (const m of warns) byFile[m.file] = (byFile[m.file] || 0) + 1;
const top = Object.entries(byFile)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([f, n]) => `${f} ${n}`)
  .join(", ");
console.log(
  `lint: ${errs.length} errors, ${warns.length} unused names in ${files.length} modules` +
    (warns.length ? ` (most: ${top}; list with --verbose)` : ""),
);
process.exit(errs.length ? 1 : 0);
