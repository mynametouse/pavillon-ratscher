// Which German sentences does the program show? (docs/planer/englisch.md)  Reads modules and pages, gives the keys of the English tables (viz3/src/grund/sprache/en/*.json).
//   saetzeAus(code, datei) → [{ de, wo, luecken: ['source of {0}', …], art }]      a module: every string, template and chain of + that could be shown
//   saetzeAusHtml(html, datei) → the same for a page                               segmente(html) → the texts of a piece of markup, as the page will hold them
// The key is what stands on the screen: HTML taken apart at its blocks, <b> <i> <kbd> … stay in the sentence (without attributes), what the program puts in is {0}, {1} …
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
const HIER = path.dirname(fileURLToPath(import.meta.url));
const acorn = createRequire(path.join(HIER, '../../../tools/check/package.json'))('acorn');

export const INNEN = new Set(['b', 'i', 'em', 'strong', 'kbd', 'a', 'u', 'q', 'sup', 'sub', 'abbr', 'code', 'mark']); // (the same list: sprache.js)
export const ATTR = ['title', 'placeholder', 'aria-label', 'alt', 'aria-description', 'aria-valuetext', 'label', 'data-tip', 'data-tipp', 'data-zieh', 'data-leer', 'data-titel', 'data-title', 'content'];
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×', middot: '·', ndash: '–', mdash: '—', hellip: '…', shy: '', sup2: '²', sup3: '³', euro: '€', bdquo: '„', ldquo: '“', rdquo: '”', rarr: '→', larr: '←', thinsp: ' ', deg: '°', minus: '−', le: '≤', ge: '≥', asymp: '≈', frac12: '½', check: '✓', cross: '✗', bull: '•', szlig: 'ß', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü' };
const entitaeten = s => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (w, h, d, n) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : (ENT[n] ?? w)));
export const glatt = s => s.replace(/[\u00a0\u2007\u2009\u200a\u202f]/g, ' ').replace(/\u2011/g, '-').replace(/[\u00ad\u200b]/g, '').replace(/\s+/g, ' ').trim();

// ---------------- markup → the texts in it ----------------
// (gaps are the characters U+E000 + n while a text is on its way)
const LUECKE = 0xe000,
  istLuecke = c => c >= LUECKE && c < LUECKE + 400;
export function segmente(html) {
  const aus = [];
  let text = '',
    offen = []; // (the <span>s that are open: the cap of a key belongs to the sentence)
  const schluss = () => {
    let t = glatt(entitaeten(text));
    // marks around the whole of it, or with nothing in them, are no part of the sentence
    for (let alt = ''; alt !== t; ) {
      alt = t;
      t = glatt(t.replace(/<(\w+)>\s*<\/\1>/g, ''));
      const m = t.match(/^<(\w+)>((?:(?!<\1>|<\/\1>).)*)<\/\1>$/s);
      if (m) t = m[2].trim();
      t = t.replace(/^<\/\w+>|<\w+>$/g, '').trim();
    }
    // a mark that is opened or closed in another piece
    const auf = (t.match(/<\w+>/g) || []).length,
      zu = (t.match(/<\/\w+>/g) || []).length;
    if (auf !== zu) t = glatt(t.replace(/<\/?\w+>/g, ' '));
    if (t) aus.push({ t, art: 'text' });
    text = '';
  };
  const RE = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^<>"']|"[^"]*"|'[^']*')*)(\/?)>/g;
  let pos = 0,
    stumm = null;
  for (let m; (m = RE.exec(html)); ) {
    const vor = html.slice(pos, m.index);
    pos = RE.lastIndex;
    if (!stumm) text += vor;
    if (!m[2]) continue;
    const n = m[2].toLowerCase(),
      zu = m[1] === '/';
    if (stumm) {
      if (zu && n === stumm) stumm = null;
      continue;
    }
    if (!zu) {
      if (n === 'script' || n === 'style') stumm = n;
      for (const a of m[3].matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) if (ATTR.includes(a[1].toLowerCase())) aus.push({ t: glatt(entitaeten(a[2] ?? a[3] ?? '')), art: a[1].toLowerCase() });
      if (n === 'input' && /type\s*=\s*["']?(?:button|submit|reset)/i.test(m[3])) { const v = m[3].match(/value\s*=\s*"([^"]*)"/); if (v) aus.push({ t: glatt(entitaeten(v[1])), art: 'value' }); }
    }
    const taste = n === 'span' && (zu ? offen.pop() : (offen.push(/gg-key/.test(m[3])), offen.at(-1)));
    if (INNEN.has(n) || taste) text += zu ? `</${n}>` : `<${n}>`;
    else if (n === 'wbr') continue;
    else schluss();
  }
  if (!stumm) text += html.slice(pos);
  schluss();
  return aus.filter(q => q.t);
}

// ---------------- where a text stands that nobody sees ----------------
const OHNE_AUFRUF = /^(?:getElementById|querySelector|querySelectorAll|closest|matches|addEventListener|removeEventListener|createElement|createElementNS|getContext|getAttribute|removeAttribute|hasAttribute|toggleAttribute|getItem|setItem|removeItem|startsWith|endsWith|indexOf|includes|split|test|exec|dispatchEvent|getPropertyValue|setProperty|postMessage|getExtension|toLocaleString|toLocaleDateString|toLocaleTimeString|localeCompare|Event|KeyboardEvent|CustomEvent|MouseEvent|RegExp|URL|fetch|require|Worker|matchMedia|execCommand|normalize|padStart|padEnd|charAt|charCodeAt|replaceAll)$/;
const OHNE_FELD = /^(?:such|latein|latin|owner|preset|url|link|id|key|vertexShader|fragmentShader|font|fontFamily|d|path|cls|class|src|href|datei|glb|tex|textur|quellen|lizenz_url|kategorie|cursor|background|transform|filter|boxShadow|cssText)$/;
const OHNE_OBJEKT = /^(?:console|QS|Math|performance|SAVE|sessionStorage|localStorage|classList|dataset|CSS|THREE)$/;

function walk(n, f, eltern, gross) {
  if (!n || typeof n.type !== 'string') return;
  if (f(n, eltern, gross) === false) return;
  for (const k in n) {
    const v = n[k];
    if (Array.isArray(v)) for (const c of v) c && typeof c.type === 'string' && walk(c, f, n, eltern);
    else if (v && typeof v.type === 'string') walk(v, f, n, eltern);
  }
}
const istText = n => !!n && ((n.type === 'Literal' && typeof n.value === 'string') || n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+' && (istText(n.left) || istText(n.right))));
const mitText = n => istText(n) || (n && n.type === 'ConditionalExpression' && (mitText(n.consequent) || mitText(n.alternate))) || (n && n.type === 'LogicalExpression' && (mitText(n.left) || mitText(n.right)));

export function saetzeAus(code, datei) {
  const baum = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', locations: true }),
    aus = [];
  const melde = (roh, luecken, n, latein) => {
    // (a packed list: 'dusche=Mit Holzrost|vs-dusche=Solarsäule', 'huegel-frei:rasen=Rasen|huegel-frei:wiese=Blüten')
    if (/^[\w:-]+=[^|=]+(?:\|[\w:-]+=[^|=]+)+$/.test(roh)) return roh.split('|').forEach(q => melde(q.slice(q.indexOf('=') + 1), luecken, n, latein));
    const L = /<[a-zA-Z/!][^<]*>/.test(roh) ? segmente(roh) : [{ t: glatt(roh), art: 'text' }];
    for (const { t, art } of L) {
      // gaps get their numbers anew, in the order in which they stand there
      const nr = new Map(),
        q = [];
      let de = [...t].map(c => { const k = c.codePointAt(0); if (!istLuecke(k)) return c; if (!nr.has(k)) (nr.set(k, nr.size), q.push(luecken[k - LUECKE])); return `{${nr.get(k)}}`; }).join('');
      de = de.replace(/^[\s,;:·–—|/)+=×]+(?=[^\s])/u, '').replace(/[\s,;:·–—|/(+=×]+$/u, m => (/:/.test(m) && m.trim() === ':' ? ':' : '')).trim();
      for (const satz of UEBERSETZER.saetze(de)) {
        const nr2 = new Map(), q2 = [];
        const k = satz.replace(/\{(\d+)\}/g, (w, i) => (nr2.has(i) || (nr2.set(i, nr2.size), q2.push(q[i])), `{${nr2.get(i)}}`));
        if (/\p{L}{2,}/u.test(k.replace(/\{\d+\}/g, ' '))) aus.push({ de: k, wo: datei, zeile: n.loc.start.line, art, luecken: q2, latein });
      }
    }
  };
  // all the forms a text can take: [{ roh, luecken }] (gaps numbered from U+E000)
  function formen(n) {
    if (n.type === 'Literal') return [[String(n.value)]];
    if (n.type === 'TemplateLiteral') {
      let F = [[]];
      n.quasis.forEach((q, i) => {
        F = F.map(f => [...f, q.value.cooked ?? q.value.raw]);
        if (i < n.expressions.length) F = mal(F, teile(n.expressions[i]));
      });
      return F;
    }
    if (n.type === 'BinaryExpression') return mal(teile(n.left), teile(n.right));
    return [[n]];
  }
  function teile(n) {
    if (istText(n)) return formen(n);
    if (n.type === 'ConditionalExpression' && mitText(n)) { const a = teile(n.consequent), b = teile(n.alternate); return a.length + b.length <= 12 ? [...a, ...b] : [[n]]; }
    if (n.type === 'LogicalExpression' && mitText(n) && n.operator !== '&&') { const a = teile(n.left), b = teile(n.right); return a.length + b.length <= 6 ? [...a, ...b] : [[n]]; }
    if (n.type === 'LogicalExpression' && mitText(n) && n.operator === '&&') return [...teile(n.right), ['']];
    return [[n]];
  }
  const mal = (A, B) => (A.length * B.length > 24 ? A.map(a => [...a, ...(B.length === 1 ? B[0] : [{ viele: true, start: 0, end: 0 }])]) : A.flatMap(a => B.map(b => [...a, ...b])));

  walk(baum, (n, p, g) => {
    if (/^(?:Import|ExportAll)/.test(n.type)) return false;
    if (!istText(n)) return;
    // part of a longer text: that one has been looked at – but a text with too many forms is looked at piece by piece
    if (p) {
      if (p.type === 'Property' && p.key === n && !p.computed) return false;
      if (p.type === 'Property' && p.value === n && OHNE_FELD.test(p.key.name ?? p.key.value)) return false;
      if (p.type === 'AssignmentExpression' && p.right === n && p.left.type === 'MemberExpression' && !p.left.computed && OHNE_FELD.test(p.left.property.name)) return false;
      if (p.type === 'MemberExpression' && p.property === n) return false;
      if (p.type === 'BinaryExpression' && /^[=!]==?$|^in$/.test(p.operator)) return false;
      if (p.type === 'SwitchCase' && p.test === n) return false;
      if ((p.type === 'CallExpression' || p.type === 'NewExpression') && p.arguments.includes(n)) {
        const c = p.callee,
          name = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && !c.computed ? c.property.name : '',
          obj = c.type === 'MemberExpression' && c.object.type === 'Identifier' ? c.object.name : c.type === 'MemberExpression' && c.object.type === 'MemberExpression' && !c.object.computed ? c.object.property.name : '';
        if (OHNE_AUFRUF.test(name) || OHNE_OBJEKT.test(obj)) return false;
        if (name === 'setAttribute' && p.arguments[0] === n) return false;
        if (name === 'replace' && p.arguments[0] === n) return false;
      }
    }
    if (n.schon) return;
    const bot = g && g.type === 'ObjectExpression' && p.type === 'Property' && g.properties.find(q => q.key && /^(?:latein|latin|lat|bot)$/.test(q.key.name ?? q.key.value) && q.value.type === 'Literal'),
      latein = bot ? bot.value.value : undefined;
    let alles = '';
    for (const f of formen(n)) {
      const luecken = [];
      let roh = '';
      for (const t of f) {
        if (typeof t === 'string') roh += t;
        else if (luecken.length < 399) { roh += String.fromCodePoint(LUECKE + luecken.length); luecken.push(t.viele ? '…' : code.slice(t.start, t.end).replace(/\s+/g, ' ')); }
      }
      melde(roh, luecken, n, latein);
      alles += roh + '\n';
    }
    // the pieces that went into it as they are need no second look (those left out, because there would be too many forms, do)
    const drin = q => (q.type === 'Literal' ? alles.includes(q.value) : q.type !== 'TemplateLiteral' || q.quasis.every(t => alles.includes(t.value.cooked ?? t.value.raw)));
    const merk = q => {
      if (!q) return;
      if (istText(q)) {
        if (!drin(q)) return;
        q.schon = true;
        if (q.type === 'TemplateLiteral') q.expressions.forEach(merk);
        if (q.type === 'BinaryExpression') (merk(q.left), merk(q.right));
      } else if ((q.type === 'ConditionalExpression' || q.type === 'LogicalExpression') && mitText(q)) (merk(q.consequent || q.left), merk(q.alternate || q.right));
    };
    if (n.type === 'TemplateLiteral') n.expressions.forEach(merk);
    if (n.type === 'BinaryExpression') (merk(n.left), merk(n.right));
  });
  return aus;
}
export const saetzeAusHtml = (html, datei) => segmente(html).map(q => ({ de: q.t, wo: datei, zeile: 0, art: q.art, luecken: [], code: '' })).filter(q => /\p{L}{2,}/u.test(q.de));

// surely nothing for the screen: programs, styles, names of files and things
const FUNKTION = /(?<!\p{L})(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|und|oder|nicht|kein|keine|ist|sind|wird|im|am|auf|aus|bei|beim|mit|nach|von|vom|zu|zum|zur|für|um|bis|in|an|hier|heute|noch|nur|schon|sehr|je|ohne|über|unter|vor|hinter|neben|zwischen|gegen|durch|wenn|dann|steht|liegt|geht|hat|kann|mehr|weniger|viel|alle|alles|selbst|frei|bereit|offen|geplant|gebaut|gesetzt|fertig|m²|Stunden|Stück|cm|zahl)(?!\p{L})/u;
export function technik(s) {
  const t = s.replace(/<\/?\w+>/g, ' ').replace(/\{\w+\}/g, ' ').replace(/\s+/g, ' ').trim();
  if (/\b(?:void main|gl_\w+|uniform \w|varying \w|precision highp|texture2D|textureLod)\b|\b[iu]?vec[234]\b|#(?:include|define|ifdef|endif)\b/.test(t)) return true;
  if (/^(?:https?:|data:|blob:|\.\.?\/|\/)\S*$/.test(t) || /^\S+\.(?:js|json|glb|jpg|png|webp|css|html|mp3|ogg|bin|hdr|garten)$/.test(t)) return true;
  if (/^[MLHVCSQTAZmlhvcsqtaz][\d\s.,-]*(?:[MLHVCSQTAZmlhvcsqtaz][\d\s.,-]*)*$/.test(t) && /\d/.test(t)) return true;
  if (/(?:serif|sans-serif|monospace|cursive|system-ui)\b/.test(t) || /^\d+(?:\.\d+)?px /.test(t)) return true;
  if (/@(?:page|media|import)\b|[{;]\s*[\w-]+\s*:\s*[^;{}]+[;}]|!important|^[.#@][\w-]+[\s,{:.]|\brgba?\(|\bvar\(--|\bcalc\(/.test(t)) return true;
  if (/^[\w.$-]+=("|').*\1/.test(t) || /^\[[\w-]+[=\]]/.test(t) || /=>|\bfunction\b|\breturn\b|&&|\|\|/.test(t)) return true;
  if (/^[A-Za-z0-9+/=_-]{48,}$/.test(t)) return true;
  if (!/\s/.test(t)) return !/[äöüßÄÖÜ]/.test(t) && !/^\p{Lu}\p{Ll}+(?:[-/&]\p{L}+)*[.!?:…]?$/u.test(t) && !/^[„“"(]/.test(t) && !/^\p{L}+[!?…]$/u.test(t);
  if (/[äöüßÄÖÜ„“]/.test(t)) return false;
  if (/^\p{Lu}/u.test(t) || /(?<!\p{L})\p{Lu}\p{Ll}{2,}/u.test(t)) return false;
  return !FUNKTION.test(t);
}
// lower-case words that may be names for the program or words on a button („hoch“, „duftet stark“): asked about separately
export const vielleicht = s => /^[a-zäöüß]{2,}(?:[ -][a-zäöüß]{2,}){0,2}$/.test(s);

// the strings of the data files the program loads (viz3/extra/*/dist/gartenplaner/*.json): names, sentences, titles of sources
const DATENFELD = /^(?:id|art|url|laub|form|bluete|frucht|herbst|krone|typ|schicht|kammbach|spaetfrost|befruchter|staunaesse|feuchte|licht|schutz|funktionen|nachbarrecht|selbstfruchtbar|mit|a|b|wirkung|wodurch|beleg|stockwerk|wind|farbe|quelle|_hinweis|seite|mitte|nahrung|ein|gruppe|sorte|lizenz|herausgeber)$/;
export function saetzeAusDaten(objekt, datei) {
  const aus = [];
  const geh = (o, feld, latein) => {
    if (Array.isArray(o)) o.forEach(q => geh(q, feld, latein));
    else if (o && typeof o === 'object') {
      if (o.url && o.titel) return; // (a source is quoted as it is called)
      for (const [k, v] of Object.entries(o)) if (!DATENFELD.test(k) && k !== 'quellen') geh(v, k, k === 'name' ? o.art : undefined);
    }
    else if (typeof o === 'string' && /\p{L}{2,}/u.test(o) && !(/^[a-z0-9_-]+$/.test(o))) for (const de of UEBERSETZER.saetze(glatt(o))) aus.push({ de, wo: datei, zeile: 0, art: feld, luecken: [], latein });
  };
  geh(objekt, '');
  return aus;
}
