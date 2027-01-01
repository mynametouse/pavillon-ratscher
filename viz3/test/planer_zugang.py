# can everybody use it? The pages of the general planner as somebody meets them who sees little, uses no mouse or has the page read to him: every text stands out from what lies behind it,
# every button has a name, every picture says what it is or that it says nothing, every field its label; with the Tab key one gets somewhere, and sees where (docs/planer/pruefer.md, „Für alle“).
#   seiten   „Meine Gärten“, a new garden, step 3 (…/probe/baeume.html), „Was alles geht“          garten   the 3D garden: the first moment, library, lists, tools, a thing chosen          handy   both with a phone: large enough for a finger
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_zugang:seiten
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
from planer_seite_hilfe import Mensch
TEILE = lib.parts(['seiten', 'garten', 'handy'])
OUT = lib.out('planer_zugang'); ck = lib.Checks('planer_zugang'); errs = []; W = f'http://localhost:{sys.argv[1]}/'
# what is wrong on the page as it stands: [kind, element, what is measured]
SIEH = r"""finger => {
  const L = [], zahl = s => { const z = (s.replace(/^color\(srgb/, '').match(/[\d.]+(e-?\d+)?/g) || []).map(Number); return /^color\(srgb/.test(s) ? [...z.slice(0, 3).map(v => v * 255), ...z.slice(3)] : z; }, linear = v => ((v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), hell = c => .2126 * linear(c[0]) + .7152 * linear(c[1]) + .0722 * linear(c[2]);
  const da = e => { for (let p = e; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .15 || p.inert) return false; } const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight; };
  const wer = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().split(/\s+/).slice(0, 2).join('.') : '')) + ' „' + (e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 30) + '“';
  // the ground a text stands on: the colours of its ancestors one over the other; a picture among them or beside them, under the text, cannot be told from here; nor what is just fading
  const grund = e => { let c = null, a = 0; const S = [], t = e.getBoundingClientRect(), mx = t.left + t.width / 2, my = t.top + t.height / 2; for (let p = e; p; p = p.parentElement) { if (p.getAnimations().some(q => q.playState === 'running') || [...p.children].flatMap(q => (/^(IMG|CANVAS|VIDEO)$/.test(q.tagName) ? [q] : q.children.length < 4 ? [...q.querySelectorAll('img,canvas,video')] : [])).some(q => (r => mx >= r.left && mx <= r.right && my >= r.top && my <= r.bottom)(q.getBoundingClientRect()))) return null; const s = getComputedStyle(p), b = zahl(s.backgroundColor); if (s.backgroundImage !== 'none' && !/^linear-gradient/.test(s.backgroundImage)) return null; const d = b.length > 3 ? b[3] : b.length ? 1 : 0; if (d > 0) S.push([b, d]); if (d >= 1) break; }
    if (!S.length || S[S.length - 1][1] < 1) { if (document.querySelector('canvas') && !(S.length && S[S.length - 1][1] > .8)) return null; S.push([[255, 255, 255], 1]); } c = S.pop()[0].slice(0, 3); while (S.length) { const [b, d] = S.pop(); c = c.map((v, i) => v * (1 - d) + b[i] * d); } return c; };
  const T = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), oben = (e, r) => { const x = Math.min(innerWidth - 2, Math.max(1, r.left + Math.min(r.width / 2, 30))), y = r.top + r.height / 2; if (y < 0 || y > innerHeight) return false; const o = document.elementFromPoint(x, y); return !o || e.contains(o) || o.contains(e); };
  for (let n; (n = T.nextNode()); ) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !/[\p{L}\d]/u.test(t) || /^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(e.tagName) || !da(e)) continue; const R = document.createRange(); R.selectNodeContents(n); const r = R.getBoundingClientRect(); if (r.width < 2 || !oben(e, r)) continue;
    const zu = e.closest('button,input,select,fieldset'); if ((zu && zu.disabled) || e.closest('[aria-disabled=true]')) continue; const s = getComputedStyle(e), g = grund(e); if (!g) continue; let f = zahl(s.color); let o = 1; for (let p = e; p; p = p.parentElement) o *= +getComputedStyle(p).opacity; const d = (f.length > 3 ? f[3] : 1) * o; f = f.slice(0, 3).map((v, i) => v * d + g[i] * (1 - d));
    const [a, b] = [hell(f), hell(g)].sort((p, q) => q - p), k = (a + .05) / (b + .05), px = parseFloat(s.fontSize), gross = px >= 24 || (px >= 18.6 && +s.fontWeight >= 700); if (k < (gross ? 3 : 4.5) - .05) L.push(['blass', wer(e), Math.round(k * 100) / 100, f.map(Math.round).join() + ' auf ' + g.map(Math.round).join()]); }
  const name = e => { const l = e.getAttribute('aria-labelledby'); return (l && l.split(' ').map(i => (document.getElementById(i) || {}).textContent || '').join(' ')) || e.getAttribute('aria-label') || (e.labels && [...e.labels].map(q => q.textContent).join(' ')) || e.innerText || e.textContent || e.title || e.placeholder || [...e.querySelectorAll('img[alt]')].map(i => i.alt).join(' ') || (e.type === 'submit' && e.value) || ''; };
  for (const e of document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=checkbox],[role=radio],[role=slider],summary')) { if (!da(e)) continue; if (!name(e).trim()) L.push(['ohne Namen', wer(e), e.outerHTML.slice(0, 120)]);
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName) && !['submit', 'button'].includes(e.type) && !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.labels && e.labels.length) || e.title)) L.push(['Feld ohne Bezeichnung', wer(e), e.outerHTML.slice(0, 120)]);
    const r = e.getBoundingClientRect(); if (finger && e.tagName !== 'INPUT' && getComputedStyle(e).display !== 'inline' && Math.min(r.width, r.height) < 24 && ![[0, -11], [0, 11], [-11, 0], [11, 0]].every(([a, b]) => { const o = document.elementFromPoint(r.left + r.width / 2 + a, r.top + r.height / 2 + b); return o && (e.contains(o) || (b === 0 && a !== 0 && r.width >= 24)); })) L.push(['zu klein für einen Finger', wer(e), `${Math.round(r.width)} × ${Math.round(r.height)}`]); }
  for (const e of document.querySelectorAll('img')) if (da(e) && !e.hasAttribute('alt') && !e.closest('[aria-hidden=true]')) L.push(['Bild ohne alt', wer(e), e.src.slice(-60)]);
  if (!document.documentElement.lang) L.push(['Seite ohne Sprache', '', '']);
  return L;
}"""
# who goes by the Tab key: where it leads, and whether one sees it: the thing, or what is round it, looks another way than without the mark. → [element, seen, on top]
WO = r"""() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const wie = q => ['', '::before', '::after'].map(p => { const s = getComputedStyle(q, p || null); return [s.outlineStyle === 'none' ? '' : s.outlineColor + s.outlineWidth, s.boxShadow, s.borderColor, s.backgroundColor, p && s.content].join(); }).join('|'), K = [e, e.parentElement, e.parentElement && e.parentElement.parentElement].filter(Boolean);
  const S = document.head.appendChild(document.createElement('style')); S.textContent = '*,*::before,*::after{transition:none!important}'; const mit = K.map(wie); e.blur(); const ohne = K.map(wie); e.focus({ preventScroll: true }); S.remove();
  return [(e.id ? '#' + e.id : e.tagName.toLowerCase()) + ' „' + (e.innerText || e.getAttribute('aria-label') || e.placeholder || e.title || '').replace(/\s+/g, ' ').slice(0, 30) + '“', mit.some((m, i) => m !== ohne[i]), r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && (!o || e.contains(o) || o.contains(e))]; }"""
def prüfe(M, was, finger=False):
    M.bild(was); L = M.E(SIEH, finger); K = {}
    for q in L: K.setdefault(q[0], []).append(q[1:])
    for art in ('blass', 'ohne Namen', 'Feld ohne Bezeichnung', 'Bild ohne alt', 'Seite ohne Sprache', 'zu klein für einen Finger'): print('  ', M.teil, was, art, len(K.get(art, [])), json.dumps(K.get(art, [])[:30], ensure_ascii=False)[:3000], flush=True) if K.get(art) else None
    ck(f'{M.teil} {was}: every text can be read, everything one can press has a name', not L, json.dumps({k: len(v) for k, v in K.items()}, ensure_ascii=False))
def tab(M, was, n=14):
    W = []
    for _ in range(n): M.pg.keyboard.press('Tab'); M.ruhe(60); W.append(M.E(WO))
    print('  ', M.teil, was, 'Tab:', json.dumps([w and w[0] for w in W], ensure_ascii=False)[:900], flush=True)
    da = [w for w in W if w]; ck(f'{M.teil} {was}: the Tab key leads through it', len({w[0] for w in da}) >= min(n, 5), str(len(da))); ck(f'{M.teil} {was}: … and one sees where one is', all(w[1] and w[2] for w in da), json.dumps([w for w in da if not (w[1] and w[2])], ensure_ascii=False)[:600])
def mensch(b, teil, handy=False):
    M = Mensch(b, teil, ck, errs, OUT, W, handy, **({'device_scale_factor': 1} if handy else {})); M.ctx.route('**/*', lambda r: r.continue_() if 'localhost' in r.request.url or r.request.url.startswith(('data:', 'blob:')) else r.abort()); return M
def seiten(M, f=False):
    M.pg.goto(W + 'planer/', wait_until='load'); M.pg.wait_for_selector('.gp-beispiel'); M.ruhe(800); prüfe(M, 'start', f); f or tab(M, 'start')
    M.pg.goto(W + 'planer/neu.html', wait_until='load'); M.pg.wait_for_selector('#tafel h1, #tafel h2'); M.ruhe(900); prüfe(M, 'neu', f); f or tab(M, 'neu')
    M.pg.goto(W + 'planer/probe/baeume.html?unterlage=0', wait_until='load'); M.bis('window.PROBE_FERTIG', 30); M.ruhe(400); prüfe(M, 'funde', f); f or tab(M, 'funde')
    M.pg.goto(W + 'planer/alles.html', wait_until='load'); M.ruhe(900); prüfe(M, 'alles', f); f or tab(M, 'alles')
def garten(M, f=False):
    M.pg.goto(W + 'planer/garten.html?beispiel=eben', wait_until='commit'); M.pg.wait_for_selector('#lb-wahl button'); M.ruhe(500); prüfe(M, 'laden', f)
    ck(f'{M.teil}: the garden opens', M.bis('window.ANKUNFT && ANKUNFT.offen', 300)); M.ruhe(9500); prüfe(M, 'ankunft', f); f or tab(M, 'ankunft', 24); M.E('ANKUNFT.zu(); 0')
    for k, was in (('gaerten', 'regal'), ('pflanzen', 'pflanzen'), ('heute', 'heute')): M.E("k => { GG.bibliothek.zeige(k); }", k); M.ruhe(1500); prüfe(M, was, f)
    if f: M.tipp('#ggbib [data-bib=zu]'); M.ruhe(400)
    M.E("GBAU.mehrere(add => add({ typ: 'gartenbank', x: 0, y: -4, az: 180, o: {} })); GG.waehle('bau', GBAU.state.items[0].id); 0"); M.ruhe(1500); prüfe(M, 'bank', f); M.E('GG.waehle(null); 0')
    M.tipp('#ggtop [data-gg=listen]'); M.ruhe(1200); prüfe(M, 'listen', f); M.pg.keyboard.press('Escape'); M.ruhe(400); M.tipp('#ggtop [data-gg=werkzeuge]'); M.ruhe(1200); prüfe(M, 'werkzeuge', f); M.pg.keyboard.press('Escape'); M.ruhe(400)
    M.E("GG.tue('arbeiten'); 0"); M.ruhe(1200); prüfe(M, 'arbeiten', f); M.E("GGARBEITEN.zeige(false); GG.tue('wochenende'); 0"); M.ruhe(2500); prüfe(M, 'wochenende', f)
with lib.browser() as b:
    if 'seiten' in TEILE: M = mensch(b, 'laptop'); seiten(M); M.ctx.close()
    if 'garten' in TEILE: M = mensch(b, 'garten'); garten(M); M.ctx.close()
    if 'handy' in TEILE: M = mensch(b, 'handy', True); seiten(M, True); garten(M, True); M.ctx.close()
ck('no errors', not errs, errs[:4]); ck.done()
