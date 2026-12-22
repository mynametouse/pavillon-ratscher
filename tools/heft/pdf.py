#!/usr/bin/env python3
"""A booklet's HTML (tools/heft/muster.mjs, or one saved from the app) → PDF, and the proof that nothing runs over: every page box, every
step and every table row is measured in Chrome with the fonts of this machine.

  bash tools/browser_lock.sh python3 tools/heft/pdf.py heft.html "Bauheft.pdf" [folder for page pictures]"""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

quelle, ziel = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
MESSEN = """() => {
  const out = [], mm = 96 / 25.4;
  document.querySelectorAll('.seite').forEach((s, i) => {
    const r = s.getBoundingClientRect(), b = s.querySelector('.inhaltsbereich');
    if (b && b.scrollHeight > b.clientHeight + 2) out.push(`Seite ${i + 1}: Inhalt ${((b.scrollHeight - b.clientHeight) / mm).toFixed(1)} mm zu hoch`);
    if (!b) { const l = s.lastElementChild.getBoundingClientRect(); if (l.bottom > r.bottom - 6 * mm) out.push(`Seite ${i + 1}: Titelseite zu voll (${((l.bottom - r.bottom) / mm).toFixed(1)} mm)`); }
    for (const e of s.querySelectorAll('p, h1, h2, h3, li, span, figure, svg, article, footer, header, div')) {
      if (e.closest('svg') && e.tagName !== 'svg') continue;
      const q = e.getBoundingClientRect();
      if (q.width && !e.classList.contains('reg') && (q.right > r.right - 12 * mm + 1 || q.left < r.left + 16 * mm)) { out.push(`Seite ${i + 1}: <${e.tagName.toLowerCase()} ${e.className.baseVal ?? e.className}> ragt seitlich heraus: ${(e.textContent || '').slice(0, 40)}`); break; }
    }
  });
  for (const a of document.querySelectorAll('.schritt:not(.frei)')) {
    const m = a.querySelector('.mitte');
    if (a.scrollHeight > a.clientHeight + 2) out.push(`${a.id}: ${((a.scrollHeight - a.clientHeight) / mm).toFixed(1)} mm zu hoch`);
    if (m) for (const c of m.children) { const h = [...c.children].reduce((q, e) => Math.max(q, e.getBoundingClientRect().bottom), 0) - m.getBoundingClientRect().bottom; if (h > 2) out.push(`${a.id}: Spalte ${c.className || 'Bild'} ${(h / mm).toFixed(1)} mm zu hoch`); }
    const h = a.querySelector('h2'), t = a.querySelector('.meta').getBoundingClientRect(), k = document.createRange(); k.selectNodeContents(h);
    if (k.getBoundingClientRect().right > t.left - 4) out.push(`${a.id}: Titel stößt an die Zeitangabe`);
    const f = a.querySelector('footer'), fd = f.firstElementChild; if (fd.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom + 2) out.push(`${a.id}: Fußzeile zu hoch`);
  }
  let klein = 99; for (const e of document.querySelectorAll('.seite *')) { if (e.closest('svg') || !e.childNodes.length || ![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue; klein = Math.min(klein, parseFloat(getComputedStyle(e).fontSize) * 0.75); }
  return { fehler: out, seiten: document.querySelectorAll('.seite').length, kleinsteSchrift: Math.round(klein * 10) / 10, schrift: document.fonts.check('10pt Arial') };
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-gpu'])
    pg = b.new_page(viewport={'width': 900, 'height': 1200})
    pg.goto('file://' + quelle)
    m = pg.evaluate(MESSEN)
    pg.pdf(path=ziel, prefer_css_page_size=True, print_background=True)
    b.close()
print(json.dumps(m, ensure_ascii=False, indent=1))
n = subprocess.run(['pdfinfo', ziel], capture_output=True, text=True).stdout
n = [z.split(':')[1].strip() for z in n.splitlines() if z.startswith('Pages')]
print('PDF: %s Seiten, %.1f MB → %s' % (n[0] if n else '?', os.path.getsize(ziel) / 1048576, ziel))
if len(sys.argv) > 3:
    os.makedirs(sys.argv[3], exist_ok=True)
    subprocess.run(['pdftoppm', '-r', '75', '-png', ziel, os.path.join(sys.argv[3], 's')], check=True)
sys.exit(1 if m['fehler'] or (n and int(n[0]) != m['seiten']) else 0)
