# writes the mock-up pages s0..s3.html from geo.json (pictures from prep.py)
import json, math, os, shutil

S = '/tmp/claude-0/-home-claude/c5ba8437-b351-5b29-96e3-f852e8e82b48/scratchpad'
OUT = S + '/mock'
G = json.load(open(OUT + '/geo.json'))
shutil.copy(S + '/rev/07_walk_laube.png', OUT + '/img/heute.png')

IC = {
    'search': '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/>',
    'undo': '<path d="M5 6h5a3.5 3.5 0 0 1 0 7H6"/><path d="M7.5 3.5 5 6l2.5 2.5"/>',
    'redo': '<path d="M11 6H6a3.5 3.5 0 0 0 0 7h4"/><path d="M8.5 3.5 11 6 8.5 8.5"/>',
    'sun': '<circle cx="8" cy="8" r="3"/><path d="M8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1"/>',
    'ruler': '<rect x="1.5" y="5.5" width="13" height="5" rx="1"/><path d="M4.5 5.5v2M7 5.5v3M9.5 5.5v2M12 5.5v3"/>',
    'plan': '<rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M2 7h12M7 2v12"/>',
    'bird': '<path d="M8 2l6 3v6l-6 3-6-3V5z"/><path d="M2 5l6 3 6-3M8 8v6"/>',
    'walk': '<circle cx="8" cy="3" r="1.6"/><path d="M8 5v5M8 6.5 5 8.5M8 6.5l3 1.5M8 10l-2.5 4M8 10l2.5 4"/>',
    'trash': '<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>',
    'copy': '<rect x="5" y="5" width="8" height="8" rx="1.2"/><path d="M3 10.5V3.8a.8.8 0 0 1 .8-.8h6.7"/>',
    'rotate': '<path d="M13 8a5 5 0 1 1-1.6-3.7"/><path d="M13 2.5v3h-3"/>',
    'move': '<path d="M8 2v12M2 8h12M8 2 6.3 3.7M8 2l1.7 1.7M8 14l-1.7-1.7M8 14l1.7-1.7M2 8l1.7-1.7M2 8l1.7 1.7M14 8l-1.7-1.7M14 8l-1.7 1.7"/>',
    'door': '<path d="M4 14V2.5h7V14M3 14h10"/><circle cx="9.2" cy="8.5" r=".6"/>',
    'sofa': '<path d="M3 9V6.5A1.5 1.5 0 0 1 4.5 5h7A1.5 1.5 0 0 1 13 6.5V9"/><path d="M2 9.5a1.2 1.2 0 0 1 2.4 0V11h7.2V9.5a1.2 1.2 0 0 1 2.4 0V13H2z"/>',
    'style': '<circle cx="8" cy="8" r="6"/><circle cx="5.5" cy="6.5" r=".8"/><circle cx="8.5" cy="5" r=".8"/><circle cx="11" cy="7.5" r=".8"/>',
    'layers': '<path d="M8 2l6 3-6 3-6-3z"/><path d="M2 8l6 3 6-3M2 11l6 3 6-3"/>',
    'warn': '<path d="M8 2l6.5 11.5h-13z"/><path d="M8 6.5V10M8 11.8v.2"/>',
    'check': '<path d="M3 8.5 6.5 12 13 4.5"/>',
    'menu': '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
    'swap': '<path d="M3 5.5h9M10 3l2.5 2.5L10 8M13 10.5H4M6 8l-2.5 2.5L6 13"/>',
    'lamp': '<path d="M5 9l3-6 3 6z"/><path d="M8 9v4M6 13.5h4"/>',
    'chair': '<path d="M5 2v7h6V2M5 6h6M5 9v5M11 9v5"/>',
    'table': '<path d="M2 5h12M3.5 5v8M12.5 5v8"/>',
    'bed': '<path d="M2 12V5M2 9h12v3M14 12V9M2 7.5h4.5a2 2 0 0 1 2 1.5"/>',
    'stove': '<rect x="4" y="6" width="8" height="7" rx="1"/><path d="M8 6V2.5M6.5 9.5h3M5 13v1.2M11 13v1.2"/>',
    'plant': '<path d="M8 9V5M8 7C6 7 5 5.5 5 4c2 0 3 1 3 3M8 6c0-2 1-3.5 3-3.5 0 2-1 3.5-3 3.5"/><path d="M5.5 9h5l-.7 4.5H6.2z"/>',
    'shelf': '<path d="M3 2.5v11M13 2.5v11M3 5.5h10M3 9h10M3 12.5h10"/>',
    'hand': '<path d="M6 8V3.8a1 1 0 0 1 2 0V7m0-2.2a1 1 0 0 1 2 0V7m0-1.2a1 1 0 0 1 2 0v4.4c0 2.2-1.6 3.8-3.8 3.8-1.7 0-2.6-.7-3.5-2.1L3.2 9.3a1 1 0 0 1 1.7-1L6 9.6"/>',
    'tree': '<circle cx="8" cy="6" r="4.2"/><path d="M8 10.2V14.5M6 14.5h4"/>',
    'star': '<path d="M8 2l1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.300l-3.700 2 .8-4.100L2 6.300l4.200-.5z"/>',
    'eye': '<path d="M1.500 8s2.500-4.500 6.500-4.500S14.500 8 14.500 8 12 12.500 8 12.500 1.500 8 1.500 8z"/><circle cx="8" cy="8" r="2"/>',
    'plus': '<path d="M8 3v10M3 8h10"/>',
    'minus': '<path d="M3 8h10"/>',
    'list': '<path d="M5.500 4h8M5.500 8h8M5.500 12h8"/><circle cx="2.800" cy="4" r=".6"/><circle cx="2.800" cy="8" r=".6"/><circle cx="2.800" cy="12" r=".6"/>',
    'clock': '<circle cx="8" cy="8" r="6"/><path d="M8 4.500V8l2.500 1.500"/>',
}


def ic(n, s=15):
    return f'<svg class="ic" width="{s}" height="{s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">{IC[n]}</svg>'


def eur(v):
    return f'{int(round(v / 10) * 10):,}'.replace(',', ' ') + ' €'


def de(v, n=1):
    return f'{v:.{n}f}'.replace('.', ',')


CSS = '''
:root{--paper:#eceee8;--ink:#23241f;--muted:#666a61;--line:#cfd3c8;--larch:#9b6a3a;--plate:#e2e5dd;--charred:#2b2724;--ok:#2f7a45;--okbg:#dcebd9;--warn:#a8591b;--warnbg:#f4e3c8;--bad:#b3261e;--sel:#f4c542;
--f-display:"Zen Kaku Gothic New","Noto Sans",system-ui,sans-serif;--f-body:"IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif;--f-mono:"IBM Plex Mono",ui-monospace,Menlo,monospace}
*{box-sizing:border-box}
html,body{margin:0;background:#111}
.scr{position:relative;width:1440px;height:803px;overflow:hidden;background:#222 center/cover no-repeat;font:400 13px/1.4 var(--f-body);color:var(--ink)}
.scr.tall{height:860px}
.ov,.zon{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.pan{position:absolute;background:rgba(236,238,232,.96);border:1px solid rgba(0,0,0,.10);border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.30)}
.dark{background:rgba(30,30,27,.80);color:#f1f2ec;border-color:rgba(255,255,255,.14)}
.mono{font:500 10.5px/1.2 var(--f-mono);letter-spacing:.07em;text-transform:uppercase;color:var(--muted)}
.dark .mono{color:#b9bcb1}
h3{font:700 16px/1.2 var(--f-display);margin:0}
.ic{flex:none;vertical-align:-3px}
.chip{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border:1px solid var(--line);border-radius:999px;background:var(--paper);font-size:12.5px;white-space:nowrap}
.chip.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.chip.sm{height:26px;padding:0 9px;font-size:12px}
.chip.ok{background:var(--okbg);border-color:#b9d3b5;color:#1f5a31}
.chip.warn{background:var(--warnbg);border-color:#e5c99a;color:#7a3f10}
.btn{white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:32px;padding:0 13px;border-radius:9px;border:1px solid var(--line);background:var(--paper);font:500 12.5px/1 var(--f-body)}
.btn.pri{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.btn.acc{background:var(--larch);color:#fff;border-color:var(--larch)}
.key{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border-radius:5px;border:1px solid currentColor;font:500 10.5px/1 var(--f-mono);opacity:.9}
.top{top:12px;left:12px;right:12px;height:48px;display:flex;align-items:center;gap:10px;padding:0 10px 0 14px}
.top .ttl{font:700 16px/1 var(--f-display);margin-right:6px;white-space:nowrap}
.top .sp{flex:1}
.top .sep{width:1px;height:24px;background:var(--line)}
.sq{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9px;border:1px solid var(--line);background:var(--paper)}
.lib{top:72px;left:12px;width:288px;bottom:12px;padding:12px;display:flex;flex-direction:column;gap:10px;overflow:hidden}
.lib::after{content:"";position:absolute;left:0;right:0;bottom:0;height:46px;background:linear-gradient(rgba(236,238,232,0),rgba(236,238,232,.98));border-radius:0 0 14px 14px}
.srch{display:flex;align-items:center;gap:8px;height:34px;padding:0 11px;border:1px solid var(--line);border-radius:10px;background:#f6f7f3;color:var(--muted)}
.cats{display:flex;flex-wrap:wrap;gap:6px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.card{background:#f6f7f3;border:1px solid var(--line);border-radius:11px;overflow:hidden}
.card img{display:block;width:100%;aspect-ratio:300/180;object-fit:cover}
.card b{display:block;font:500 12px/1.25 var(--f-body);padding:6px 8px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.card span{display:block;font-size:11px;color:var(--muted);padding:1px 8px 7px}
.card.on{outline:2.5px solid var(--larch);outline-offset:-1px}
.insp{top:72px;right:12px;width:292px;padding:12px;display:flex;flex-direction:column;gap:9px}
.insp .th{border-radius:10px;overflow:hidden;height:92px;background:#888 center/cover}
.row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sw{display:flex;flex-direction:column;align-items:center;gap:3px;width:60px;font-size:10.5px;line-height:1.15;text-align:center;color:var(--muted)}
.sw i{display:block;width:44px;height:30px;border-radius:8px;border:1px solid rgba(0,0,0,.18)}
.sw.on i{outline:2.5px solid var(--larch);outline-offset:2px}
.sw.on{color:var(--ink)}
.note{display:flex;gap:7px;align-items:flex-start;padding:7px 9px;border-radius:9px;font-size:12px;line-height:1.35}
.note.ok{background:var(--okbg);color:#1f5a31}
.note.info{background:var(--plate)}
.note .ic{margin-top:1px}
.hr{height:1px;background:var(--line);margin:1px 0}
.lever{display:flex;align-items:center;gap:4px;padding:5px;border-radius:14px}
.lever .seg{display:flex;align-items:center;gap:7px;height:36px;padding:0 14px;border-radius:10px;font:500 13px/1 var(--f-body)}
.lever .seg.on{background:var(--ink);color:var(--paper)}
.ctx{display:flex;align-items:center;gap:2px;padding:4px;border-radius:12px}
.ctx .a{display:flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:8px;font:500 12.5px/1 var(--f-body);white-space:nowrap}
.ctx .a.hot{background:var(--ink);color:var(--paper)}
.lbl{position:absolute;transform:translate(-50%,-50%);font:500 11.5px/1 var(--f-body);color:#fff;text-shadow:0 0 3px #000,0 1px 3px #000,0 0 6px rgba(0,0,0,.8);white-space:nowrap}
.lbl.b{font-family:var(--f-display);font-weight:700;font-size:12.5px}
.dim{position:absolute;transform:translate(-50%,-50%);padding:2px 6px;border-radius:6px;background:#fff;color:#1b1b18;font:500 11px/1.2 var(--f-mono);white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,.4)}
.dim.g{background:var(--ok);color:#fff}
.pill{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;white-space:nowrap;font-size:13px;box-shadow:0 6px 18px rgba(0,0,0,.35)}
.pill.ok{background:#256b3a;color:#fff}
.pill.w{background:rgba(236,238,232,.97)}
.pill.d{background:rgba(24,24,22,.82);color:#f1f2ec}
.num{position:absolute;transform:translate(-50%,-50%);width:26px;height:26px;border-radius:50%;background:#d6322a;color:#fff;font:700 14px/26px var(--f-display);text-align:center;box-shadow:0 0 0 3px rgba(255,255,255,.9),0 3px 8px rgba(0,0,0,.5)}
.cap{width:1440px;height:36px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#1b1b18;color:#e9eae4;font:400 13px/1 var(--f-body)}
.cap b{font:500 10.5px/1 var(--f-mono);letter-spacing:.08em;text-transform:uppercase;padding:5px 8px;border-radius:5px;background:#9b6a3a;color:#fff}
.cap.h b{background:#d6322a}
.tag{position:absolute;left:0;top:0;padding:5px 10px;border-radius:0 0 10px 0;background:var(--ink);color:var(--paper);font:500 11px/1.2 var(--f-mono);letter-spacing:.06em;text-transform:uppercase}
.slot{position:relative;width:66px;height:66px;border-radius:11px;overflow:hidden;border:2px solid rgba(255,255,255,.28);background:#3a3b36 center/cover}
.slot.on{border-color:var(--sel);box-shadow:0 0 0 3px rgba(244,197,66,.45)}
.slot s{position:absolute;left:4px;top:4px;min-width:17px;height:17px;border-radius:5px;background:rgba(20,20,18,.78);color:#fff;font:500 10.5px/17px var(--f-mono);text-align:center;text-decoration:none}
.slot em{position:absolute;inset:auto 0 0 0;padding:9px 4px 3px;font:500 9.5px/1.1 var(--f-body);font-style:normal;color:#fff;text-align:center;background:linear-gradient(transparent,rgba(0,0,0,.78))}
.itm{display:flex;align-items:center;gap:10px;padding:7px 9px;border:1px solid var(--line);border-radius:10px;background:#f6f7f3}
.itm .t{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:8px;background:var(--plate);color:var(--larch)}
.itm b{display:block;font:500 12.5px/1.2 var(--f-body)}
.itm span{font-size:11px;color:var(--muted)}
.itm.on{outline:2.5px solid var(--larch);outline-offset:-1px}
.use{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:rgba(236,238,232,.95);color:var(--ink);box-shadow:0 0 0 3px rgba(155,106,58,.55),0 4px 10px rgba(0,0,0,.4)}
'''

HEAD = '<!doctype html><html lang="de"><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700&family=IBM+Plex+Sans:wght@400;500&family=IBM+Plex+Mono:wght@400;500&display=swap"><style>' + CSS + '</style></head><body>'


def lever(on, style=''):
    segs = [('plan', 'Plan'), ('bird', 'Vogelblick'), ('walk', 'Zu Fuß')]
    h = f'<div class="pan lever" style="{style}">'
    for k, n in segs:
        h += f'<div class="seg{" on" if k == on else ""}">{ic(k)}{n}</div>'
    h += '<div style="padding:0 8px 0 6px;color:var(--muted);display:flex;gap:6px;align-items:center"><span class="key">Tab</span></div></div>'
    return h


def topbar(crumb, right):
    return (
        '<div class="pan top"><span class="sq">' + ic('menu') + '</span><span class="ttl">' + crumb + '</span>' + right + '</div>'
    )


T = G['thumbs']
P = G['plan']
L = G['laube']
SUM = G['sum']
pts = lambda a: ' '.join(f'{p[0]:.1f},{p[1]:.1f}' for p in a)

# ============================== s1: the plan ==============================
# the arbour's rectangle in the picture (walls with the veranda towards the west)
xs = [p[0] for p in next(i for i in P['items'] if i['id'] == L['id'])['full']]
ys = [p[1] for p in next(i for i in P['items'] if i['id'] == L['id'])['full']]
x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
ppm = P['ppm']
xv = x0 + L['ver'] * ppm  # the veranda's inner edge
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
dg, db = G['dist']['grenze'], G['dist']['bau']
svg = '<svg class="ov" viewBox="0 0 1440 803">'
svg += f'<polygon points="{pts(P["boundary"])}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="4.5" stroke-linejoin="round"/>'
svg += f'<polygon points="{pts(P["boundary"])}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="8 5" stroke-linejoin="round"/>'
# distances
svg += f'<line x1="{dg["a"][0]:.1f}" y1="{cy - 14:.1f}" x2="{dg["b"][0]:.1f}" y2="{cy - 14:.1f}" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 4"/>'
svg += f'<line x1="{dg["b"][0]:.1f}" y1="{cy - 22:.1f}" x2="{dg["b"][0]:.1f}" y2="{cy - 6:.1f}" stroke="#fff" stroke-width="2"/>'
svg += f'<line x1="{db["a"][0]:.1f}" y1="{db["a"][1]:.1f}" x2="{db["b"][0]:.1f}" y2="{db["b"][1]:.1f}" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 4"/>'
# the arbour chosen
svg += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{x1 - x0:.1f}" height="{y1 - y0:.1f}" fill="rgba(244,197,66,.14)" stroke="rgba(0,0,0,.5)" stroke-width="5"/>'
svg += f'<rect x="{x0:.1f}" y="{y0:.1f}" width="{x1 - x0:.1f}" height="{y1 - y0:.1f}" fill="none" stroke="#f4c542" stroke-width="2.5"/>'
svg += f'<line x1="{xv:.1f}" y1="{y0:.1f}" x2="{xv:.1f}" y2="{y1:.1f}" stroke="#f4c542" stroke-width="1.5" stroke-dasharray="4 3"/>'
# the door in the wall to the veranda with its swing
dw = 0.9 * ppm
svg += f'<path d="M{xv:.1f},{cy - dw / 2:.1f} L{xv - dw:.1f},{cy - dw / 2:.1f} A{dw:.1f},{dw:.1f} 0 0 0 {xv:.1f},{cy + dw / 2:.1f}" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="1.4"/>'
# the handle that turns it, on a stem above
svg += f'<line x1="{cx:.1f}" y1="{y0:.1f}" x2="{cx:.1f}" y2="{y0 - 26:.1f}" stroke="#f4c542" stroke-width="2"/>'
svg += f'<circle cx="{cx:.1f}" cy="{y0 - 34:.1f}" r="10" fill="#fff" stroke="#23241f" stroke-width="1.5"/><path d="M{cx - 4.5:.1f},{y0 - 34:.1f} a4.5,4.5 0 1 1 1.6,3.4" fill="none" stroke="#23241f" stroke-width="1.5"/><path d="M{cx - 5.6:.1f},{y0 - 28.2:.1f} l2.6,-2.1 l1.2,3.2" fill="none" stroke="#23241f" stroke-width="1.4"/>'
for hx, hy in [(x0, y0), (cx, y0), (x1, y0), (x1, cy), (x1, y1), (cx, y1), (x0, y1), (x0, cy)]:
    if abs(hx - cx) < 1 and hy == y0:
        continue
    svg += f'<rect x="{hx - 4.5:.1f}" y="{hy - 4.5:.1f}" width="9" height="9" rx="2" fill="#fff" stroke="#23241f" stroke-width="1.4"/>'
svg += '</svg>'
labels = ''
SHOW = {'sauna-veranda': 'Sauna mit Ruheveranda', 'badezuber': 'Badezuber', 'orangerie': 'Orangerie', 'gemuese': 'Gemüsebeet', 'teich': 'Teich', 'dusche': 'Dusche'}
for i in P['items']:
    if i['typ'] in SHOW:
        dy = 46 if i['typ'] == 'teich' else 0
        labels += f'<div class="lbl" style="left:{i["c"][0]:.0f}px;top:{i["c"][1] + dy:.0f}px">{SHOW[i["typ"]]}</div>'
seen = set()
for b in P['buildings']:
    if b['name'] in seen:
        continue
    seen.add(b['name'])
    bx = sum(p[0] for p in b['foot']) / len(b['foot'])
    by = sum(p[1] for p in b['foot']) / len(b['foot'])
    if 300 < bx < 1130 and 70 < by < 790:
        labels += f'<div class="lbl b" style="left:{bx:.0f}px;top:{by:.0f}px">{b["name"]}</div>'
labels += f'<div class="dim g" style="left:{(dg["a"][0] + dg["b"][0]) / 2 - 16:.0f}px;top:{cy - 26:.0f}px">{de(dg["d"])} m zur Grenze</div>'
labels += f'<div class="dim" style="left:{(db["a"][0] + db["b"][0]) / 2 + 30:.0f}px;top:{db["a"][1] - 13:.0f}px">{de(db["d"])} m zur {db["name"]}</div>'
labels += f'<div class="dim" style="left:{cx + 26:.0f}px;top:{y1 + 15:.0f}px">{de(L["d"] + L["ver"])} m</div>'
labels += f'<div class="dim" style="left:{x0 - 26:.0f}px;top:{cy + 18:.0f}px">{de(L["w"])} m</div>'

cards = ''
for k in ['laube', 'laube-veranda', 'blockhaus', 'pulthaus', 'kubus', 'sauna', 'sauna-veranda', 'gewaechshaus']:
    t = T[k]
    cards += f'<div class="card{" on" if k == "laube-veranda" else ""}"><img src="img/t_{k}.jpg"><b>{t["name"]}</b><span>{de(t["w"])} × {de(t["d"])} m · {eur(t["alles"])}</span></div>'
lib = (
    '<aside class="pan lib"><div class="srch">' + ic('search') + '<span>Suchen: Sauna, Apfel, Bank …</span></div>'
    '<div class="cats"><span class="chip sm">' + ic('star', 13) + 'Ideen</span><span class="chip sm on">Bauten</span><span class="chip sm">Ausstattung</span><span class="chip sm">Möbel</span><span class="chip sm">Flächen &amp; Wege</span><span class="chip sm">Hecken &amp; Zäune</span><span class="chip sm">Pflanzen</span></div>'
    '<div class="mono" style="margin-top:2px">Bauten · 13 — in den Garten ziehen</div>'
    '<div class="grid">' + cards + '</div></aside>'
)
FARB = [('Lärche natur', '#c89e6b', 1), ('Schwedenrot', '#8b2f24', 0), ('Schwarz geflämmt', '#262321', 0), ('Silbergrau', '#8f8d86', 0), ('Tannengrün', '#3f5a45', 0), ('Taubenblau', '#5f7f96', 0), ('Ocker', '#c8903c', 0), ('Weiß', '#eeece4', 0)]
sw = ''.join(f'<div class="sw{" on" if o else ""}"><i style="background:{c}"></i>{n}</div>' for n, c, o in FARB)
gut = next((w[2] for w in G['warn'] if w[0] == 'gut' and w[1] == L['id']), '')
gut = gut.replace('Die Veranda von „Laube mit Veranda“ schaut', 'Die Veranda schaut')
hint = next((w[2] for w in G['warn'] if w[2].startswith('Baugenehmigung')), '')
insp = (
    '<aside class="pan insp"><div class="th" style="background-image:url(img/t_laube-veranda.jpg)"></div>'
    '<div style="display:flex;align-items:flex-start;gap:8px"><div style="flex:1"><h3>Laube mit Veranda</h3><div style="color:var(--muted);font-size:12px;margin-top:2px">'
    + f'{de(L["w"])} × {de(L["d"])} m · Veranda {de(L["ver"])} m</div></div><span class="chip sm ok">' + ic('check', 13) + 'passt</span></div>'
    '<div class="mono">Stil</div><div class="row" style="gap:8px 4px">' + sw + '</div>'
    '<div class="mono">Größe</div><div class="row"><span class="chip sm">klein</span><span class="chip sm">mittel</span><span class="chip sm on">groß</span><span class="chip sm">eigene Maße …</span></div>'
    '<div class="row" style="justify-content:space-between;padding:7px 10px;border:1px solid var(--line);border-radius:9px;background:#f6f7f3"><span>Mehr einstellen ›</span><span style="color:var(--muted);font-size:11.5px">Dach, Fassade, Fenster, Tür …</span></div>'
    '<div class="hr"></div>'
    f'<div class="row" style="justify-content:space-between"><span class="mono">Kosten grob</span><span><b style="font:700 15px/1 var(--f-display)">{eur(L["alles"])}</b> gekauft</span></div>'
    f'<div style="font-size:12px;color:var(--muted);margin-top:-5px;text-align:right">{eur(L["eigen"])} mit eigenem Holz · {de(L["m3"])} m³ Schnittholz</div>'
    '<div class="note ok">' + ic('check', 14) + '<span>' + gut + '</span></div>'
    '<div class="note info">' + ic('warn', 14) + '<span>' + hint.replace('Baugenehmigung: die 3 geplanten Gebäude (38 m²) brauchen im Außenbereich voraussichtlich eine Genehmigung.', 'Baugenehmigung: 3 geplante Gebäude (38 m²) – im Außenbereich voraussichtlich nötig.') + '</span></div>'
    '<div class="row" style="gap:6px"><span class="btn" style="flex:1">' + ic('layers') + 'Aufbau zeigen</span><span class="btn" style="flex:1">' + ic('sofa') + 'Einrichten</span></div><span class="btn pri">' + ic('door') + 'Hineingehen</span>'
    '</aside>'
)
top = topbar(
    'Garten gestalten',
    '<span class="sep"></span><span class="mono">Entwurf</span><span class="chip sm on">A · Laube am Teich</span><span class="chip sm">B · Selbstversorger</span><span class="chip sm">C</span><span class="chip sm">' + ic('plus', 12) + '</span>'
    '<span class="sp"></span><span class="sq">' + ic('undo') + '</span><span class="sq">' + ic('redo') + '</span><span class="sep"></span>'
    '<span class="chip">' + ic('sun') + 'Juni · 16 Uhr</span><span class="chip">' + ic('eye') + 'Vorher | Nachher</span>'
    f'<span class="chip"><b style="font-weight:500">{eur(SUM["alles"])}</b><span style="color:var(--muted)">· {eur(SUM["eigen"])} mit eigenem Holz</span></span>'
    '<span class="chip warn">' + ic('warn', 13) + '1 Hinweis</span><span class="btn pri">' + ic('list') + 'Plan &amp; Listen</span>',
)
ctxw = 356
ctx = (
    f'<div class="pan ctx" style="left:{cx - ctxw / 2 + 4:.0f}px;top:{y1 + 36:.0f}px">'
    '<div class="a hot">' + ic('move') + 'Verschieben</div><div class="a">' + ic('style') + 'Stil</div><div class="a">' + ic('copy') + 'Kopie</div><div class="a">' + ic('door') + 'Hineingehen</div><div class="a" style="color:var(--bad)">' + ic('trash') + '</div></div>'
)
tools = (
    '<div style="position:absolute;left:314px;bottom:14px;display:flex;align-items:center;gap:8px">'
    f'<div class="pan" style="position:static;display:flex;align-items:center;gap:10px;height:36px;padding:0 12px;border-radius:11px"><span style="display:inline-block;width:{5 * ppm:.0f}px;height:6px;border:2px solid var(--ink);border-top:0"></span><span style="font:500 11.5px/1 var(--f-mono)">5 m</span><span style="font:500 11.5px/1 var(--f-mono)">N ↑</span></div></div>'
    '<div class="pan" style="left:314px;top:72px;display:flex;align-items:center;gap:6px;height:38px;padding:0 6px;border-radius:11px"><span class="chip sm">' + ic('ruler', 13) + 'Messen</span><span class="chip sm">' + ic('sun', 13) + 'Sonnenkarte</span><span class="chip sm on">Platz-Finder</span></div>'
)
legend = (
    '<div class="pan" style="right:316px;top:72px;display:flex;align-items:center;gap:12px;height:38px;padding:0 12px;border-radius:11px;font-size:12px">'
    '<span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#56be60;margin-right:5px;vertical-align:-1px"></i>hier passt es</span>'
    '<span><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:#d63e30;margin-right:5px;vertical-align:-1px"></i>unter 3 m zur Grenze</span></div>'
)
s1 = (
    HEAD + '<div class="scr" style="background-image:url(img/plan.jpg)"><img class="zon" src="img/zonen.png">' + svg + labels + top + lib + insp + ctx
    + lever('plan', 'left:50%;bottom:14px;transform:translateX(-50%);margin-left:-2px') + tools + legend + '</div><div class="cap"><b>Entwurfsbild 1 · Plan</b>Eine Bibliothek für alles, anfassen mit Griffen und Maßen, der Boden zeigt beim Schieben, wo es passt. Zahlen aus dem Modell.</div></body></html>'
)
open(OUT + '/s1.html', 'w', encoding='utf-8').write(s1)

# ============================== s2: on foot ==============================
g = G['geist_c']
fp = [p[:2] for p in g['full']]
tx, ty = g['top'][0], g['top'][1]
svg = '<svg class="ov" viewBox="0 0 1440 803">'
svg += f'<polygon points="{pts(fp)}" fill="rgba(110,230,140,.10)" stroke="rgba(0,0,0,.35)" stroke-width="5" stroke-linejoin="round"/>'
svg += f'<polygon points="{pts(fp)}" fill="none" stroke="#8df0a6" stroke-width="2.5" stroke-linejoin="round"/>'
mx, my = g['mid'][0], g['mid'][1]
svg += f'<circle cx="720" cy="401" r="3.2" fill="#fff" stroke="rgba(0,0,0,.6)" stroke-width="1"/>'
svg += '</svg>'
# the small plan: the garden upright, the walker and the ghost
bd = G['site']['boundary']
bx0, bx1 = min(p[0] for p in bd), max(p[0] for p in bd)
by0, by1 = min(p[1] for p in bd), max(p[1] for p in bd)
MW, MH = 150, 262
sc = min((MW - 16) / (bx1 - bx0), (MH - 16) / (by1 - by0))
mp = lambda p: [8 + (p[0] - bx0) * sc + ((MW - 16) - (bx1 - bx0) * sc) / 2, 8 + (by1 - p[1]) * sc]
mini = f'<svg width="{MW}" height="{MH}" viewBox="0 0 {MW} {MH}">'
mini += f'<polygon points="{pts([mp(p) for p in bd])}" fill="#b9d39a" stroke="#fff" stroke-width="1.5"/>'
for b in G['site']['buildings']:
    mini += f'<polygon points="{pts([mp(p) for p in b["foot"]])}" fill="#77796f"/>'
for i in G['site']['items']:
    if i['id'] == L['id']:
        continue
    col = '#6fb7c9' if i['typ'] == 'teich' else ('#a9c98a' if i['fl'] else '#9b6a3a')
    mini += f'<polygon points="{pts([mp(p) for p in i["full"]])}" fill="{col}"/>'
mini += f'<polygon points="{pts([mp(p) for p in L["full"]])}" fill="rgba(141,240,166,.75)" stroke="#1f7a3a" stroke-width="1.5"/>'
wk = g['walk'] or {'x': -9.4, 'y': -14.8, 'yaw': 92}
wp = mp([wk['x'], wk['y']])
ya = math.radians(wk['yaw'])
cone = [wp] + [[wp[0] + math.sin(ya + a) * 46, wp[1] - math.cos(ya + a) * 46] for a in (-0.5, 0.5)]
mini += f'<polygon points="{pts(cone)}" fill="rgba(255,255,255,.45)"/>'
mini += f'<circle cx="{wp[0]:.1f}" cy="{wp[1]:.1f}" r="4.5" fill="#d6322a" stroke="#fff" stroke-width="1.5"/></svg>'
minibox = '<div class="pan dark" style="left:14px;top:14px;padding:8px 8px 6px;border-radius:14px">' + mini + '<div class="mono" style="display:flex;justify-content:space-between;align-items:center;padding:4px 2px 0"><span>Plan</span><span class="key">Tab</span></div></div>'
slots = [('laube', 'Gartenlaube'), ('laube-veranda', 'Laube m. Veranda'), ('sauna', 'Saunahaus'), ('badezuber', 'Badezuber'), ('hochbeet', 'Hochbeet'), ('gartenbank', 'Gartenbank'), ('feuerstelle', 'Feuerstelle')]
hb = '<div class="pan dark" style="left:50%;bottom:14px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:16px">'
hb += '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:0 6px 0 2px;font-size:11px"><span class="key">B</span>Bibliothek</div>'
for n, (k, nm) in enumerate(slots):
    hb += f'<div class="slot{" on" if k == "laube-veranda" else ""}" style="background-image:url(img/t_{k}.jpg)"><s>{n + 1}</s><em>{nm}</em></div>'
hb += '<div class="slot" style="display:flex;align-items:center;justify-content:center;color:#a9d68c;background:#34402f"><s>8</s>' + ic('tree', 30) + '<em>Apfel ‚Rebella‘</em></div>'
hb += '</div>'
hints = (
    '<div class="pill d" style="left:50%;top:694px;font-size:12.5px;gap:14px">'
    '<span><b style="font-weight:500">Mausrad</b> dreht</span><span><b style="font-weight:500">Klick</b> setzt</span><span><span class="key">Q</span> abbrechen</span><span><span class="key">E</span> Vorhandenes anfassen</span><span><span class="key">Alt</span> Maus frei</span></div>'
)
t = T['laube-veranda']
gh = (
    f'<div class="pill w" style="left:{tx:.0f}px;top:{ty - 62:.0f}px"><b style="font:700 14px/1 var(--f-display)">Laube mit Veranda</b><span style="color:var(--muted)">{de(t["w"])} × {de(t["d"])} m · {eur(t["alles"])}</span></div>'
    f'<div class="pill ok" style="left:{tx:.0f}px;top:{ty - 24:.0f}px">' + ic('check', 14) + f'<span>passt hier · {de(dg["d"])} m zur Grenze · {de(db["d"])} m zur {db["name"]} · Veranda nach Westen: Abendsonne</span></div>'
)
tr = (
    '<div style="position:absolute;right:14px;top:14px;display:flex;gap:8px"><span class="chip" style="box-shadow:0 4px 12px rgba(0,0,0,.3)">' + ic('sun') + 'Juni · 16 Uhr</span><span class="chip" style="box-shadow:0 4px 12px rgba(0,0,0,.3)">' + ic('eye') + 'Vorher | Nachher <span class="key" style="margin-left:2px">V</span></span><span class="sq" style="box-shadow:0 4px 12px rgba(0,0,0,.3)">' + ic('menu') + '</span></div>'
)
s2 = HEAD + '<div class="scr" style="background-image:url(img/geist_c.jpg)">' + svg + gh + minibox + tr + hints + hb + lever('walk', 'right:14px;bottom:14px') + '</div><div class="cap"><b>Entwurfsbild 2 · Zu Fuß</b>Das Teil steht als Vorschau vor dir: Mausrad dreht, Klick setzt. Schnellleiste 1–8, kleiner Plan, nichts vom Spiel im Bild.</div></body></html>'
open(OUT + '/s2.html', 'w', encoding='utf-8').write(s2)

# ============================== s3: inside ==============================
svg = '<svg class="ov" viewBox="0 0 1440 803">'
svg += '<ellipse cx="657" cy="545" rx="74" ry="19" fill="rgba(244,197,66,.18)" stroke="rgba(0,0,0,.4)" stroke-width="5"/><ellipse cx="657" cy="545" rx="74" ry="19" fill="none" stroke="#f4c542" stroke-width="2.5"/>'
svg += '<path d="M731,545 a74,19 0 0 1 -26,14" fill="none" stroke="#fff" stroke-width="3"/><circle cx="731" cy="545" r="7" fill="#fff" stroke="#23241f" stroke-width="1.5"/>'
svg += '</svg>'
its = [('chair', 'Schaukelstuhl', '0,6 × 0,9 m', 1), ('chair', 'Sessel', '0,8 × 0,8 m', 0), ('chair', 'Stuhl', '0,45 × 0,5 m', 0), ('chair', 'Hocker', '0,35 m', 0), ('sofa', 'Sofa · fünf Formen', '1,6–2,1 m', 0), ('bed', 'Klappsofa · Gästebett', '1,9 × 0,9 m', 0), ('chair', 'Gartenbank', '1,6 × 0,55 m', 0)]
il = ''.join(f'<div class="itm{" on" if o else ""}"><div class="t">{ic(i, 20)}</div><div><b>{n}</b><span>{s}</span></div></div>' for i, n, s, o in its)
lib3 = (
    '<aside class="pan lib" style="width:262px"><div class="srch">' + ic('search') + '<span>Suchen: Lampe, Tisch, Ofen …</span></div>'
    '<div class="mono">Passt in diesen Raum</div>'
    '<div class="cats"><span class="chip sm on">' + ic('chair', 13) + 'Sitzen</span><span class="chip sm">' + ic('table', 13) + 'Tische</span><span class="chip sm">' + ic('bed', 13) + 'Schlafen</span><span class="chip sm">' + ic('lamp', 13) + 'Licht</span><span class="chip sm">' + ic('stove', 13) + 'Ofen</span><span class="chip sm">' + ic('shelf', 13) + 'Regale</span><span class="chip sm">' + ic('plant', 13) + 'Pflanzen</span><span class="chip sm">Deko</span></div>'
    '<div style="display:flex;flex-direction:column;gap:6px">' + il + '</div>'
    '<div class="hr"></div><div class="mono">Ganze Einrichtung auf einmal</div>'
    '<div class="cats"><span class="chip sm on">Atelier hell</span><span class="chip sm">Skandinavisch</span><span class="chip sm">Landhaus</span><span class="chip sm">Industrie/Loft</span><span class="chip sm">Boho</span><span class="chip sm">leer</span></div></aside>'
)
uses = [('chair', 'Schaukelstuhl', 'hinsetzen, schaukeln'), ('lamp', 'Deckenlampe', 'an und aus'), ('bed', 'Klappsofa', 'ausklappen, schlafen bis 7 Uhr'), ('hand', 'Töpferscheibe', 'Schalen drehen, brennen, glasieren'), ('hand', 'Staffelei', 'ein Bild malen')]
ul = ''.join(f'<div style="display:flex;gap:9px;align-items:center;font-size:12.5px"><span style="color:var(--larch)">{ic(i, 16)}</span><span><b style="font-weight:500">{n}</b> <span style="color:var(--muted)">· {s}</span></span></div>' for i, n, s in uses)
# the room from above
rp = '<svg width="244" height="176" viewBox="0 0 244 176">'
rp += '<rect x="14" y="12" width="216" height="152" fill="#e9dfcb" stroke="#23241f" stroke-width="4"/>'
rp += '<rect x="226" y="52" width="8" height="80" fill="#9fd0e6"/><rect x="150" y="8" width="44" height="8" fill="#9fd0e6"/>'
rp += '<rect x="96" y="160" width="40" height="8" fill="#e9dfcb"/><path d="M96,164 a40,40 0 0 1 40,-40" fill="none" stroke="#23241f" stroke-width="1.2"/>'
rp += '<rect x="20" y="78" width="40" height="80" rx="6" fill="#cfc6b4" stroke="#6b6558"/><rect x="100" y="20" width="26" height="30" rx="4" fill="#f4c542" stroke="#23241f" stroke-width="1.6"/>'
rp += '<circle cx="146" cy="38" r="9" fill="#7fae6b" stroke="#4d6b41"/><rect x="170" y="20" width="52" height="20" fill="#c9a877" stroke="#7a5a35"/><circle cx="178" cy="92" r="15" fill="#b9c6cf" stroke="#5b6a74"/>'
rp += '<rect x="186" y="118" width="40" height="40" fill="#c9a877" stroke="#7a5a35"/><rect x="78" y="74" width="30" height="8" fill="#a07c4f"/><rect x="96" y="96" width="46" height="34" rx="3" fill="#efe9da" stroke="#b9b29f"/>'
rp += '<path d="M113,172 l0,-14" stroke="#d6322a" stroke-width="2"/><circle cx="113" cy="150" r="5" fill="#d6322a" stroke="#fff" stroke-width="1.5"/></svg>'
insp3 = (
    '<aside class="pan insp" style="width:276px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1"><h3>Schaukelstuhl</h3><div style="color:var(--muted);font-size:12px;margin-top:2px">Holzhaus (Atelier) · an der Nordwand</div></div><span class="chip sm ok">' + ic('check', 13) + 'steht frei</span></div>'
    '<div class="mono">Holz</div><div class="row"><span class="chip sm on">Kiefer</span><span class="chip sm">Eiche</span><span class="chip sm">Weiß</span><span class="chip sm">Schwarz</span></div>'
    '<div class="mono">Polster</div><div class="row" style="gap:7px">' + ''.join(f'<i style="display:block;width:24px;height:24px;border-radius:50%;background:{c};border:1px solid rgba(0,0,0,.2){";outline:2.5px solid var(--larch);outline-offset:2px" if o else ""}"></i>' for c, o in [('#b9a98c', 1), ('#d7c56a', 0), ('#7f9aa8', 0), ('#a65a43', 0), ('#5f6f55', 0), ('#3b3a38', 0)]) + '</div>'
    '<div class="hr"></div><div class="mono">In diesem Raum zu benutzen</div><div style="display:flex;flex-direction:column;gap:7px">' + ul + '</div>'
    '<div class="hr"></div><div class="mono">Der Raum von oben · Dach ab</div><div style="border-radius:10px;overflow:hidden;background:#d8dccf;display:flex;justify-content:center;padding:6px 0">' + rp + '</div></aside>'
)
top3 = topbar(
    'Garten gestalten <span style="color:var(--muted);font-weight:500">› Holzhaus › innen</span>',
    '<span class="sep"></span><div style="display:flex;gap:4px;padding:3px;border-radius:11px;background:var(--plate)"><span class="chip sm on" style="border-radius:8px">' + ic('sofa', 13) + 'Einrichten</span><span class="chip sm" style="border-radius:8px;border-color:transparent;background:transparent">' + ic('hand', 13) + 'Ausprobieren</span></div>'
    '<span class="sp"></span><span class="sq">' + ic('undo') + '</span><span class="sq">' + ic('redo') + '</span><span class="sep"></span><span class="chip">' + ic('clock') + 'Abend · Licht an</span><span class="btn">' + ic('door') + 'Nach draußen</span>',
)
ctx3 = (
    '<div class="pan ctx" style="left:474px;top:306px"><div class="a hot">' + ic('move') + 'Verschieben</div><div class="a">' + ic('rotate') + 'Drehen</div><div class="a">' + ic('swap') + 'Tauschen</div><div class="a" style="color:var(--bad)">' + ic('trash') + '</div></div>'
)
dots = ''.join(f'<div class="use" style="left:{x}px;top:{y}px">{ic(i, 16)}</div>' for x, y, i in [(772, 228, 'lamp'), (300, 560, 'bed'), (985, 607, 'hand'), (462, 232, 'hand')])
hints3 = '<div class="pill d" style="left:50%;top:742px;font-size:12.5px;gap:14px;margin-left:-8px"><span><b style="font-weight:500">Klick</b> wählt</span><span><b style="font-weight:500">Ziehen</b> verschiebt, rastet an der Wand</span><span><span class="key">R</span> dreht</span><span><span class="key">Entf</span> entfernt</span><span><span class="key">E</span> benutzen</span></div>'
s3 = HEAD + '<div class="scr" style="background-image:url(img/atelier.jpg)">' + svg + dots + top3 + lib3 + insp3 + ctx3 + hints3 + '</div><div class="cap"><b>Entwurfsbild 3 · Innen</b>Möbel einzeln setzen, schieben, tauschen – und alles ausprobieren. Hier im Holzhaus von heute; so auch in jedem geplanten Bau.</div></body></html>'
open(OUT + '/s3.html', 'w', encoding='utf-8').write(s3)

# ============================== s0: today ==============================
marks = [
    (1062, 27, 'Alte Kopfzeile aus der Zeit vor dem Spiel'),
    (304, 150, 'Aufgabe des Spiels: „Futter für die Ziegen“'),
    (940, 140, 'Meldung des Entdeckerbuchs'),
    (818, 88, 'Uhr, Figur, Sicht, Karte, Jetpack'),
    (1022, 480, 'Fenster mit vier Reitern und neun Reihen Schalter – deckt ein Drittel des Bilds'),
    (575, 733, 'Hinweis des Spiels: „Tafel lesen“'),
    (676, 420, 'Die Laube, um die es geht, steht hinter Figur und Baum'),
]
m = ''.join(f'<div class="num" style="left:{x}px;top:{y}px">{n + 1}</div>' for n, (x, y, tt) in enumerate(marks))
leg = '<div class="pan" style="left:14px;top:300px;width:330px;padding:12px 14px"><div class="mono" style="margin-bottom:8px">Stand heute · „Begehen“ im Gartenmodus</div>' + ''.join(f'<div style="display:flex;gap:9px;align-items:flex-start;margin:6px 0;font-size:12.5px;line-height:1.3"><b style="flex:none;width:20px;height:20px;border-radius:50%;background:#d6322a;color:#fff;font:700 12px/20px var(--f-display);text-align:center">{n + 1}</b><span>{tt}</span></div>' for n, (x, y, tt) in enumerate(marks)) + '</div>'
s0 = HEAD + '<div class="scr tall" style="background-image:url(img/heute.png)">' + m + leg + '</div><div class="cap h"><b>Stand heute</b>Echtes Bild aus V20j: „Begehen“ im Gartenmodus mit der gewählten Laube.</div></body></html>'
open(OUT + '/s0.html', 'w', encoding='utf-8').write(s0)
print('pages written', round(x0), round(x1), round(y0), round(y1))
