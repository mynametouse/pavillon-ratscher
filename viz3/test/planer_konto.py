# accounts, and who has which function (docs/planer/konten.md), on both websites with the very services that run at Cloudflare. The rules behind it, with three devices at random:
# unit/planer_konto.test.mjs. Here is what somebody sees:
#   regal        „Meine Gärten“: make an account, the garden is in it; a phone logs in with the code, renames it, the laptop has it; password changed, forgotten, logged out, account deleted
#   garten       in the 3D garden: the line of the menu, what is planned goes up; a garden opened by its address on a device that has not got it, and as it was left elsewhere; it is open
#                and somebody goes on elsewhere: a window asks, both ways
#   verwaltung   Falko: functions and accounts, on laptop and phone; the public site closed, opened, without what is still being tried out; a function given to one account
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_konto:regal
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, wacht, planer_seite_hilfe as SEITE
from planer_seite_hilfe import WORT, baue
TEILE = lib.parts(['regal', 'garten', 'verwaltung'])
OUT = lib.out('planer_konto'); ck0 = lib.Checks('planer_konto'); ck = type('C', (), {'__call__': lambda s, *a: (ck0(*a), wacht.bei('after ' + a[0][:60]))[0], '__getattr__': lambda s, n: getattr(ck0, n)})(); errs = []; haus = SEITE.Haus(OUT, int(sys.argv[1]) + 24); W, K = haus.W, lambda sql, *a: haus.sql(sql, *a, wo='KONTEN'); O = f'http://localhost:{haus.port + 1}/'
if not ck('both websites are built', baue(os.path.join(OUT, 'test')) and baue(os.path.join(OUT, 'offen'), SEITE='offen')): ck.done()
haus.auf(os.path.join(OUT, 'test')); haus.auf(os.path.join(OUT, 'offen'), haus.port + 1, 'offen'); marke = haus.oeffne_test()
Mensch = lambda b, teil, handy=False, **kw: SEITE.Mensch(b, teil, ck, errs, OUT, W, handy, **kw)
MAIL, PASS, NEU = 'erika@example.org', 'Amsel Regen Spaten', 'Neun rote Kannen'
def regal(M, wo=W): M.pg.goto(wo + 'planer/', wait_until='load'); M.pg.wait_for_selector('.gp-schmal .gp-beispiel'); return M.bis('window.PLANER_KONTO', 20)
def lege(M, id, name): M.E("([id, name]) => fetch('beispiele/hang.json').then(r => r.json()).then(q => PLANER_ABLAGE.schreib({ ...q, id, name })).then(r => r.ok)", [id, name]); M.pg.wait_for_selector(f'.gp-blatt[data-id="{id}"]')
def fuell(M, **F):
    for k, v in F.items(): M.pg.locator({'mail': '.ko-form input[type=email]', 'wort': '.ko-form input[autocomplete=current-password]', 'neu': '.ko-form input[autocomplete=new-password]', 'code': '.ko-form input[autocomplete=one-time-code]'}[k]).last.fill(v)
def los(M, geht=True): M.tipp('.ko-form button[type=submit]'); return M.bis("!document.querySelector('.ko-form')", 60) if geht else M.bis("(document.querySelector('.ko-fehler') || {}).textContent", 40) and M.pg.inner_text('.ko-fehler')
def gesichert(M, s=60): return M.bis("window.PLANER_KONTO && /gesichert/.test(PLANER_KONTO.stand())", s)
namen = lambda M: M.pg.locator('.gp-blatt .gp-name').all_inner_texts()
meldung = lambda M: M.E('window.__meldung') if M.bis("(window.__meldung = (document.querySelector('.gp-meldung') || {}).textContent)", 40) else '' # (read in the same moment: it goes after a few seconds)
gleiche = lambda M: json.loads(M.E('PLANER_KONTO.gleiche().then(r => JSON.stringify(r))'))
def los_gehts(M):
    """the card of the first moment, in a garden with nothing in it yet"""
    M.ankunft()
def dann(M, f, s=40):
    """waits until f() is true: what stands in the database, or what a promise of the page gives"""
    for _ in range(int(s / .4)):
        if f(): return True
        M.ruhe(400)
    return False

try:
    with lib.browser() as b:
        if 'regal' in TEILE:
            L = Mensch(b, 'laptop'); ck('without a garden: only „Anmelden“', regal(L) and L.pg.locator('.gp-kopf [data-tu=konto]').inner_text() == 'Anmelden' and L.pg.locator('.gp-ruhig').count() == 0)
            lege(L, 'g-probe-eins', 'Unser Garten'); ck('with one: where it lies, and that it can be kept', 'nur in diesem Browser' in L.pg.inner_text('.gp-ruhig')); L.bild('ohne')
            L.tipp('[data-tu=kontoneu]'); L.pg.wait_for_selector('.ko-form'); L.ruhe(300); L.bild('neu')
            for mail, wort, sagt in (('erika@example', PASS, 'E-Mail-Adresse'), (MAIL, 'kurz', '8 Zeichen'), (MAIL, 'passwort1', 'leicht')): fuell(L, mail=mail, neu=wort); s = los(L, False); ck(f'„{sagt}“ is said before anything is sent', sagt in str(s) and not [g for g in L.gesendet if 'konto' in g], s)
            fuell(L, mail=' Erika@Example.org ', neu=PASS); L.tipp('.ko-wort button'); ck('the password can be looked at', L.E("document.querySelector('.ko-wort input').type") == 'text')
            ck('an account is made', los(L)); t = meldung(L); ck('… and the garden is in it', 'Dein Garten ist jetzt in deinem Konto' in t and gesichert(L), t); L.bild('drin'); ck('the page says so, too', L.pg.locator('.gp-kopf [data-tu=konto]').inner_text() == 'Mein Konto' and 'In deinem Konto gesichert' in L.pg.inner_text('.gp-fuss') and L.pg.locator('.gp-ruhig').count() == 0)
            ck('the service has an address, a check sum and a parcel it cannot read', K('SELECT mail FROM konto') == [(MAIL,)] and K('SELECT id, v FROM garten') == [('g-probe-eins', 1)] and 'Garten' not in K('SELECT daten FROM garten')[0][0] and PASS not in json.dumps(K('SELECT * FROM konto')))
            # a phone, with the code
            L.tipp('[data-tu=konto]'); L.pg.wait_for_selector('.ko-wer'); L.ruhe(300); L.bild('mein_konto'); L.tipp('[data-tu=geraet]'); L.pg.wait_for_selector('.ko-code svg'); L.ruhe(300); L.bild('code'); ziel = L.pg.get_attribute('.ko-code svg', 'data-ziel')
            try:
                import cv2; q = cv2.imread(os.path.join(OUT, f'laptop_{L.n:02d}_code.png')); r = cv2.QRCodeDetector().detectAndDecode(cv2.resize(q, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST))[0]; ck('a camera reads the link out of the pattern', r == ziel, [r, ziel])
            except ImportError: print('note no camera here (cv2)')
            H = Mensch(b, 'handy', handy=True); H.pg.goto(ziel, wait_until='load'); H.pg.wait_for_selector('.ko-form'); H.ruhe(300); H.bild('link'); ck('the link asks before it logs in, and the address has forgotten it', MAIL in H.pg.inner_text('dialog') and '#' not in H.pg.url, H.pg.url)
            ck('the phone is logged in, the garden is there', los(H) and H.bis("document.querySelector('.gp-blatt')", 40) and gesichert(H)); H.ruhe(500); H.bild('da'); ck('it is the same garden', namen(H) == ['Unser Garten'], namen(H))
            X = Mensch(b, 'zweites_mal'); X.pg.goto(ziel, wait_until='load'); t = meldung(X); ck('the code opens nothing a second time', 'gilt nicht mehr' in t, t); X.ctx.close()
            H.tipp('.gp-mehr'); H.tipp('.gp-menue [data-tu=nenne]'); H.pg.fill('.gp-namefeld', 'Garten am Bach'); H.pg.keyboard.press('Enter'); H.ruhe(300); ck('renamed on the phone it goes up by itself', dann(H, lambda: K('SELECT v FROM garten') == [(2,)])); L.pg.keyboard.press('Escape'); L.ruhe(200); r = gleiche(L); ck('… and comes down on the laptop', r['runter'] == 1 and L.bis("document.querySelector('.gp-blatt .gp-name').textContent === 'Garten am Bach'", 20), [r, namen(L)])
            # both at once, without a net: the later one holds, the other can be taken back
            H.ctx.set_offline(True); H.E("PLANER_ABLAGE.nenne('g-probe-eins', 'Vom Handy')"); H.ruhe(400); H.E('PLANER_KONTO.gleiche()'); H.ruhe(300); ck('without a net it says so, and goes on', 'ohne Verbindung' in H.pg.inner_text('.gp-fuss'), H.pg.inner_text('.gp-fuss')); L.E("PLANER_ABLAGE.nenne('g-probe-eins', 'Vom Laptop')"); L.ruhe(400); gleiche(L); H.ctx.set_offline(False); H.E("window.dispatchEvent(new Event('online'))")
            t = meldung(H); H.bis("document.querySelector('.gp-blatt .gp-name').textContent === 'Vom Laptop'", 40); ck('changed on two devices: the later one holds, and it is said', namen(H) == ['Vom Laptop'] and ('auf zwei Geräten' in t or H.bis("[...document.querySelectorAll('.gp-meldung')].some(e => /auf zwei Geräten/.test(e.textContent))", 10)), [namen(H), t]); H.bild('zwei_staende'); ck('… the other is among the earlier states', 'Vom Handy' in json.dumps(H.E("PLANER_ABLAGE.staende('g-probe-eins').then(S => S.map(s => s.name))")))
            # thrown away here, gone there
            L.tipp('.gp-mehr'); L.tipp('.gp-menue [data-tu=weg]'); L.ruhe(300); gleiche(L); gleiche(H); H.ruhe(300); ck('thrown away on the laptop, in the bin on the phone', namen(H) == [] and H.pg.locator('[data-tu=korb]').count() == 1); H.tipp('[data-tu=korb]'); H.tipp('[data-hole]'); H.ruhe(500); gleiche(H); gleiche(L); L.ruhe(300); ck('… and taken out again there, back here', namen(L) == ['Vom Laptop'], namen(L))
            # another password: the phone has to log in anew
            L.tipp('[data-tu=konto]'); L.tipp('[data-tu=aendern]'); L.pg.wait_for_selector('.ko-form'); L.ruhe(200); L.bild('aendern'); fuell(L, wort='falsch', neu=NEU); s = los(L, False); ck('the old password is asked for', 'stimmt nicht' in str(s), s); fuell(L, wort=PASS); ck('another password', los(L)); H.pg.reload(wait_until='load'); H.bis("window.PLANER_KONTO && document.querySelector('.gp-blatt')", 40); ck('… and the phone is logged out, its garden is still there', H.E('PLANER_KONTO.mail') == '' and namen(H) == ['Vom Laptop'], [H.E('PLANER_KONTO.mail'), namen(H)])
            H.tipp('.gp-kopf [data-tu=konto]'); H.pg.wait_for_selector('.ko-form'); H.ruhe(300); H.bild('anmelden'); fuell(H, mail=MAIL, wort=PASS); s = los(H, False); ck('the old one opens nothing', 'passen nicht zusammen' in str(s), s); fuell(H, wort=NEU); ck('the new one does', los(H) and gesichert(H)); ck('nothing has doubled', H.ruhe(500) is None and namen(H) == ['Vom Laptop'], namen(H))
            # an account that is there already
            X = Mensch(b, 'nochmal'); regal(X); lege(X, 'g-anderer', 'Am anderen Rechner'); X.tipp('[data-tu=kontoneu]'); X.pg.wait_for_selector('.ko-form'); fuell(X, mail=MAIL, neu=PASS); X.tipp('.ko-form button[type=submit]'); ck('the address has an account already: straight to logging in, the address is kept', X.bis("document.querySelector('.ko-form input[autocomplete=current-password]')", 40) and X.pg.input_value('.ko-form input[type=email]') == MAIL)
            fuell(X, wort=NEU); ck('… and what was planned there comes along', los(X) and gesichert(X) and X.bis("document.querySelectorAll('.gp-blatt').length === 2", 30)); gleiche(L); L.ruhe(300); ck('… to the laptop, too', sorted(namen(L)) == ['Am anderen Rechner', 'Vom Laptop'], namen(L))
            # somebody else's computer: nothing stays
            X.tipp('[data-tu=konto]'); X.tipp('[data-tu=ab]'); X.pg.wait_for_selector('.ko-form'); X.ruhe(200); X.bild('abmelden'); X.pg.check('.ko-haken input'); ck('logged out, and the gardens taken off this computer', los(X) and X.bis("!document.querySelector('.gp-blatt')", 20) and X.E('PLANER_KONTO.mail') == '' and X.E("PLANER_ABLAGE.geloescht().then(L => L.length)") == 0 and not X.E("Object.keys(localStorage).some(k => /g-anderer|konto-stand/.test(k))")); X.ctx.close(); ck('… not out of the account', K('SELECT COUNT(*) FROM garten WHERE weg = 0') == [(2,)])
            gleiche(H); H.tipp('.gp-kopf [data-tu=konto]'); H.tipp('[data-tu=ab]'); H.pg.wait_for_selector('.ko-form'); ck('logged out on the phone: the gardens stay', los(H) and H.bis("PLANER_KONTO.mail === ''", 20) and len(namen(H)) == 2); H.tipp('.gp-kopf [data-tu=konto]'); H.tipp('[data-tu=vergessen]'); H.ruhe(300); H.bild('vergessen'); ck('forgotten: it says what to do', 'schreib mir' in H.pg.inner_text('dialog')); H.ctx.close()
            # everything gone
            L.tipp('[data-tu=konto]'); L.tipp('[data-tu=loeschen]'); L.pg.wait_for_selector('.ko-form'); L.ruhe(200); L.bild('loeschen'); fuell(L, wort='falsch'); s = los(L, False); ck('an account is not deleted without its password', 'stimmt nicht' in str(s) and K('SELECT COUNT(*) FROM konto') == [(1,)], s); fuell(L, wort=NEU); ck('… with it, everything is gone; what lies in this browser stays', los(L) and all(K(f'SELECT COUNT(*) FROM {t}') == [(0,)] for t in ('konto', 'garten', 'garten_alt', 'sitzung')) and len(namen(L)) == 2); L.ctx.close()

        if 'garten' in TEILE:
            # (one garden at a time draws here: two of them take a small computer without a graphics card many minutes)
            AUF = "window.PAV_LOADED && window.GG && GG.on"; GARTEN = W + 'planer/garten?g=g-drei-d'; v = lambda: K('SELECT v FROM garten')[0][0]; n = lambda M: M.E('window.GBAU ? GBAU.state.items.length : -1'); schnell = lambda M: M.E("try { localStorage.setItem('gp-g-drei-d-tier', 'schnell') } catch (e) {}")
            bank = lambda M, x: M.E(f"GBAU.add('gartenbank', {x}, -6, {{ az: 0 }}); 0")
            L = Mensch(b, 'garten'); regal(L); lege(L, 'g-drei-d', 'Garten in 3D'); schnell(L); L.pg.goto(GARTEN, wait_until='load'); ck('the garden opens as it did', L.bis(AUF, 300)); los_gehts(L)
            MENUE = "[...document.querySelectorAll('button')].find(e => /^Menü/.test(e.title || e.getAttribute('aria-label') || '') && e.getClientRects().length).click()"
            L.E(MENUE); ck('its menu has a line for it', L.bis("(e => e && e.getClientRects().length && e.textContent.includes('Im Konto sichern'))(document.querySelector('[data-gp-konto]'))", 20)); L.bild('menue'); L.tipp('[data-gp-konto]'); L.pg.wait_for_selector('.ko-form'); L.ruhe(400); L.bild('neu')
            n0 = n(L); fuell(L, mail=MAIL, neu=PASS); ck('an account out of the garden', los(L) and gesichert(L, 300)); ck('typing does not move the garden', n(L) == n0); L.bild('drin')
            v0 = v(); bank(L, 0); ck('what is planned is in the account soon after, by itself', dann(L, lambda: v() > v0, 300)); L.pg.goto('about:blank')
            # another device, by the address of the garden
            H = Mensch(b, 'drueben'); H.pg.goto(GARTEN, wait_until='load'); ck('opened by its address where nobody has it: one may log in', H.bis("document.querySelector('dialog [data-tu=anmelden]')", 60)); H.ruhe(300); H.bild('nicht_da'); schnell(H); H.tipp('dialog [data-tu=anmelden]'); H.pg.wait_for_selector('.ko-form'); fuell(H, mail=MAIL, wort=PASS); H.tipp('.ko-form button[type=submit]')
            ck('… and it opens, with what was planned elsewhere', H.bis(AUF, 300) and H.bis(f'GBAU.state.items.length === {n0 + 1}', 60), H.E("window.GBAU ? GBAU.state.items.length : 'no garden'")); los_gehts(H); H.bild('offen')
            v0 = v(); bank(H, 3); ck('planned on there', dann(H, lambda: v() > v0, 300)); H.ctx.close()
            L.pg.goto(GARTEN, wait_until='load'); ck('back on the first one: it opens as it was left on the other', L.bis(AUF, 300) and L.bis(f'GBAU.state.items.length === {n0 + 2}', 60), n(L)); L.ruhe(2500)
            # it is open here, and somebody goes on elsewhere
            X = Mensch(b, 'drittes'); regal(X); X.tipp('.gp-kopf [data-tu=konto]'); X.pg.wait_for_selector('.ko-form'); fuell(X, mail=MAIL, wort=PASS); los(X); gesichert(X)
            def dort():
                """one more bench on the third device"""
                X.E("""PLANER_ABLAGE.lies('g-drei-d').then(p => { const g = JSON.parse(p.entwurf.lager['gbau-v1']), i = g.items[g.items.length - 1], id = Math.max(g.nid || 0, ...g.items.map(e => e.id + 1)); g.items.push({ ...i, id, x: i.x + 3 }); g.nid = id + 1;
                    return PLANER_ABLAGE.schreib({ ...p, entwurf: { ...p.entwurf, stand: Date.now(), lager: { ...p.entwurf.lager, 'gbau-v1': JSON.stringify(g) } } }); }).then(r => r.ok)"""); gleiche(X); return X.E("PLANER_ABLAGE.lies('g-drei-d').then(p => JSON.parse(p.entwurf.lager['gbau-v1']).items.length)")
            FRAGT = "document.querySelector('dialog [data-tu=neuerstand]')"; m = dort(); r = gleiche(L); ck('somebody went on elsewhere: a window asks, and nothing changes under his hands', m == n0 + 3 and r['neuer'] and L.bis(FRAGT, 40) and n(L) == n0 + 2, [m, r, n(L)]); L.ruhe(400); L.bild('neuer_stand')
            # (on the way a function that is not his any more: not shown, and closed by any other way)
            wacht.bei('frage'); haus.frage('verwaltung', {'tu': 'funktion', 'id': 'mappe', 'probe': 'einige'}, marke); wacht.bei('alt'); L.E('window.__alt = 1'); wacht.bei('tipp'); L.tipp('dialog [data-tu=neuerstand]'); wacht.bei('bis'); ck('one click and it is the newer one', L.bis('!window.__alt && ' + AUF, 400) and L.bis(f'GBAU.state.items.length === {n0 + 3}', 60), n(L)); L.ruhe(2500)
            L.E('GGPAPIER.drucke()'); t = meldung(L); ck('a function he does not have: closed, and it says so', 'mappe' not in L.E('SEITE_FUNKTIONEN') and 'Zusatzfunktion' in t, t)
            ck('… and no button leads to it', L.E("(() => { const e = document.body.appendChild(Object.assign(document.createElement('button'), { textContent: 'x' })); e.dataset.akt = 'gartenplan'; const d = getComputedStyle(e).display; e.remove(); return d; })()") == 'none')
            m = dort(); gleiche(L); da = L.bis(FRAGT, 40); L.tipp('dialog [data-tu=bleib]'); L.ruhe(1200); bank(L, -3); bank(L, -4.5); dann(L, lambda: L.E("PLANER_ABLAGE.lies('g-drei-d').then(p => JSON.parse(p.entwurf.lager['gbau-v1']).items.length)") == n0 + 5, 60); r = gleiche(L); gleiche(X)
            ck('or he goes on here: his is the later one, the other lies among the earlier states', da and n(L) == n0 + 5 and X.E("PLANER_ABLAGE.lies('g-drei-d').then(p => JSON.parse(p.entwurf.lager['gbau-v1']).items.length)") == n0 + 5 and L.E("PLANER_ABLAGE.staende('g-drei-d').then(s => s.length)") >= 1, [da, m, n(L), r]); L.bild('hier_weiter')
            for M in (X, L): M.ctx.close()

        if 'verwaltung' in TEILE:
            A = Mensch(b, 'offen'); A.pg.goto(O, wait_until='load'); A.ruhe(400); A.pg.request.get(O + 'api/ich'); ck('the public site is closed: one page says so', 'bald los' in A.pg.inner_text('main') and A.pg.locator('.gp-gaerten').count() == 0); A.bild('zu', voll=True); A.pg.goto(O + 'planer/neu', wait_until='load'); ck('… whichever address one tries', 'bald los' in A.pg.inner_text('main')); A.pg.goto(O + 'impressum', wait_until='load'); ck('… but for the imprint, which is that of the test', 'Erika Muster' in A.pg.inner_text('main')); A.ctx.close()
            T = Mensch(b, 'tester'); regal(T); lege(T, 'g-tester', 'Garten des Testers'); T.tipp('[data-tu=kontoneu]'); T.pg.wait_for_selector('.ko-form'); fuell(T, mail='tester@example.org', neu=PASS); los(T); gesichert(T)
            F = Mensch(b, 'falko'); pg = F.pg; pg.goto(W + 'auswertung#funktionen', wait_until='load'); pg.fill('#wort', WORT); F.tipp('#tuer button'); pg.wait_for_selector('.reiter'); F.ruhe(400); F.bild('funktionen', voll=True)
            wahl = lambda f, wo: f'.themen article:has(h3:text-is("{f}")) .schalter:has(span:text-is("{wo}")) button'; ist = lambda f, wo: pg.locator(wahl(f, wo) + '[aria-pressed=true]').all_inner_texts()
            ck('how the test of it goes stands beside it', 'Im Test hat sie noch niemand ausprobiert' in pg.inner_text('.themen article:has(h3:text-is("Konto"))')); ck('what is new stands in the test only', ist('Konto', 'Öffentliche Seite') == ['Noch nicht'] and ist('Konto', 'Testseite') == ['Für alle'] and ist('Gartenplan drucken', 'Öffentliche Seite') == ['Für alle'])
            F.tipp('.leiste button:has-text("Für alle öffnen")'); F.ruhe(200); F.tipp('.leiste button:has-text("Wirklich für alle")'); ck('the public site opens with two clicks', F.bis("document.getElementById('seite').innerText.includes('Sie ist offen für alle')", 20) and haus.sql("SELECT wert FROM einstellung WHERE name = 'offen'", wo='KONTEN') == [('ja',)])
            O1 = Mensch(b, 'oeffentlich'); O1.pg.goto(O, wait_until='load'); O1.pg.wait_for_selector('main h1, h1'); O1.ruhe(700); t = O1.pg.inner_text('body'); ck('it begins with the public start page, which speaks of no test', 'Garten holen' in t and not any(w in t for w in ('Zum Test', 'Rückmeldung geben', 'Falko', 'Tester')), t[:200]); O1.bild('startseite', voll=True)
            O1.pg.goto(O + 'planer/', wait_until='load'); O1.pg.wait_for_selector('.gp-schmal .gp-beispiel'); O1.ruhe(700); ck('there is the planner, without the test and without accounts', O1.pg.locator('#mitmachen, .mm-band').count() == 0 and O1.pg.locator('[data-tu=konto]').count() == 0 and O1.E('SEITE_FUNKTIONEN').count('konto') == 0); O1.bild('start', voll=True)
            for s in ('hilfe', 'datenschutz', 'impressum', 'quellen'):
                O1.pg.goto(O + s, wait_until='load'); O1.ruhe(200); t = O1.pg.inner_text('body'); ck(f'{s}: nothing of the test on the public site', not any(w in t for w in ('Zum Test', 'beim Test', 'im Test', 'Rückmeldung geben', 'Meine Angaben', 'Falko')), [w for w in ('Zum Test', 'beim Test', 'im Test', 'Rückmeldung geben', 'Meine Angaben', 'Falko') if w in t]); O1.bild(s, voll=s != 'quellen')
            ck('the imprint is that of the test', 'Erika Muster' in (O1.pg.goto(O + 'impressum', wait_until='load'), O1.pg.inner_text('main'))[1])
            # released: one click, and it is there
            F.tipp(wahl('Konto', 'Öffentliche Seite') + ':text-is("Für alle")'); ck('released for everybody', F.bis("[...document.querySelectorAll('.chip.fertig')].length === 2", 20)); regal(O1, O); ck('… it is on the public site at once', O1.pg.locator('.gp-kopf [data-tu=konto]').count() == 1); O1.tipp('.gp-kopf [data-tu=konto]'); O1.pg.wait_for_selector('.ko-form'); fuell(O1, mail='tester@example.org', wort=PASS); ck('one account for both sites: the garden of the tester is there', los(O1) and O1.bis("document.querySelector('.gp-blatt')", 40) and namen(O1) == ['Garten des Testers'], namen(O1)); O1.bild('garten_da')
            # an extra, for one account
            F.tipp(wahl('Gartenplan drucken', 'Öffentliche Seite') + ':text-is("Nur bestimmte Konten")'); F.bis("document.querySelector('.chip.laeuft')", 20); O1.pg.reload(wait_until='load'); O1.bis('window.SEITE_FUNKTIONEN', 20); ck('an extra: he does not have it', 'mappe' not in O1.E('SEITE_FUNKTIONEN'))
            F.tipp('.reiter a:has-text("Konten")'); F.pg.wait_for_selector('.themen article h3'); F.ruhe(200); F.bild('konten', voll=True); ck('the accounts, and how many gardens – not which', 'tester@example.org' in pg.inner_text('#seite') and '1 Garten' in pg.inner_text('.themen') and 'Garten des Testers' not in pg.inner_text('#seite'))
            pg.select_option('.themen .tu select', 'mappe'); F.tipp('.themen .tu button:has-text("Geben")'); ck('given', F.bis("document.querySelector('.themen .filter button')", 20) and 'Gartenplan drucken' in pg.inner_text('.themen .filter')); F.bild('gegeben', voll=True); O1.pg.reload(wait_until='load'); O1.bis('window.PLANER_KONTO', 20); ck('… and he has it', 'mappe' in O1.E('SEITE_FUNKTIONEN')); O1.tipp('[data-tu=konto]'); O1.pg.wait_for_selector('.ko-wer'); ck('… and reads so in his account', 'Gartenplan drucken' in O1.pg.inner_text('dialog')); O1.pg.keyboard.press('Escape')
            # somebody has forgotten his password
            F.tipp('.themen .tu button:has-text("Passwort vergessen")'); F.pg.wait_for_selector('.themen input[readonly]'); link = pg.input_value('.themen input[readonly]'); F.bild('passwort', voll=True); V = Mensch(b, 'vergesslich'); V.pg.goto(link, wait_until='load'); V.pg.wait_for_selector('.ko-form'); V.ruhe(300); V.bild('neues_passwort'); fuell(V, neu=NEU); ck('the link gives a new password and logs in, the garden is there', los(V) and V.bis("document.querySelector('.gp-blatt')", 40) and 'neues-passwort' not in V.pg.url, V.pg.url); V.ctx.close()
            P = Mensch(b, 'falko_handy', handy=True); P.pg.goto(W + 'auswertung#konten', wait_until='load'); P.pg.fill('#wort', WORT); P.tipp('#tuer button'); P.pg.wait_for_selector('.reiter'); P.ruhe(400); P.bild('konten', voll=True); P.tipp('.reiter a:has-text("Funktionen")'); P.ruhe(300); P.bild('funktionen', voll=True); P.ctx.close()
            for M in (T, O1, F): M.ctx.close()
except Exception as e:
    ck('the walk came to its end', False, repr(e)[:400])
finally: haus.zu()
ck.errors(errs); ck.done()
