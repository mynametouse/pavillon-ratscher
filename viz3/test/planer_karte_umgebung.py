# probe/karte_umgebung.html: which form do the services about the surroundings answer in? Here against made-up answers, shaped like real ones of the same make (ArcGIS, MapServer), and with
# nobody answering at all. The real services only answer a browser at home.
#   bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_umgebung
import sys, os, re, json, struct, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
import planer_karte_muster as M
port = sys.argv[1]
OUT = lib.out('planer_karte_umgebung'); ck = lib.Checks('planer_karte_umgebung'); errs = []; gefragt = []
XML, JS = 'text/xml', 'application/json'
WMS = '<WMS_Capabilities xmlns="http://www.opengis.net/wms"><Capability><Request><GetFeatureInfo><Format>application/geo+json</Format><Format>text/plain</Format></GetFeatureInfo></Request><Layer><Title>Schutzgebiete</Title><CRS>EPSG:3857</CRS><Layer><Name>Landschaftsschutzgebiete</Name><Title>Landschaftsschutzgebiete</Title></Layer><Layer><Name>7</Name><Title>Festgesetzte Überschwemmungsgebiete</Title></Layer></Layer></Capability></WMS_Capabilities>'
WFS = '<wfs:WFS_Capabilities xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:ows="http://www.opengis.net/ows/1.1"><ows:Operation name="GetFeature"><ows:Parameter name="outputFormat"><ows:AllowedValues><ows:Value>GML32</ows:Value></ows:AllowedValues></ows:Parameter></ows:Operation><wfs:FeatureType><wfs:Name>bfn_sch_Schutzgebiet:Landschaftsschutzgebiete</wfs:Name><wfs:DefaultCRS>urn:ogc:def:crs:EPSG::25832</wfs:DefaultCRS></wfs:FeatureType></wfs:WFS_Capabilities>'
GML = '<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" numberMatched="1"><wfs:member><LSG><NAME>Eilenriede</NAME><Shape><gml:posList>1 2 3 4 5 6</gml:posList></Shape></LSG></wfs:member></wfs:FeatureCollection>'
# (a development plan as the standard of the states writes it: what matters lies three levels deep)
PLAENE = WFS.replace('GML32', 'application/gml+xml; version=3.2').replace('bfn_sch_Schutzgebiet:Landschaftsschutzgebiete</wfs:Name>', 'xplan:BP_Bereich</wfs:Name></wfs:FeatureType><wfs:FeatureType><wfs:Name>xplan:BP_Plan</wfs:Name><wfs:Title>Pläne</wfs:Title>').replace('<ows:Operation ', '<ows:Fees>dl-de/by-2-0</ows:Fees><ows:Operation ', 1)
PLAN = '<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:xplan="http://www.xplanung.de/xplangml/6/0" xmlns:xlink="http://www.w3.org/1999/xlink" numberMatched="3"><wfs:member><xplan:BP_Plan><gml:boundedBy><gml:Envelope><gml:lowerCorner>1 2</gml:lowerCorner></gml:Envelope></gml:boundedBy><xplan:name>Am Zollhafen</xplan:name><xplan:nummer>N 84</xplan:nummer><xplan:externeReferenz><xplan:XP_SpezExterneReferenz><xplan:referenzURL>https://example.org/n84.pdf</xplan:referenzURL></xplan:XP_SpezExterneReferenz></xplan:externeReferenz><xplan:raeumlicherGeltungsbereich><gml:Polygon><gml:exterior><gml:posList>513000 5402000 513010 5402000 513010 5402010 513000 5402000</gml:posList></gml:exterior></gml:Polygon></xplan:raeumlicherGeltungsbereich><xplan:bereich xlink:href="#b1"/></xplan:BP_Plan></wfs:member></wfs:FeatureCollection>'
# (Berlin: only the titles tell which of them is in force)
BERLIN = WFS.replace('GML32', 'application/gml+xml; version=3.2</ows:Value><ows:Value>application/json; subtype=geojson').replace('<wfs:Name>bfn_sch_Schutzgebiet:Landschaftsschutzgebiete</wfs:Name>', '<wfs:Name>bplan:c_bp_ak</wfs:Name><wfs:Title>Bebauungspläne außer Kraft</wfs:Title></wfs:FeatureType><wfs:FeatureType><wfs:Name>bplan:b_bp_fs</wfs:Name><wfs:Title>Bebauungspläne, festgesetzt</wfs:Title>')
SEITEN = {'collections': [{'id': 'bplan', 'title': 'Bebauungspläne', 'links': [{'rel': 'license', 'href': 'https://www.govdata.de/dl-de/by-2-0'}, {'rel': 'items', 'href': 'x'}]}]}
EINER = {'type': 'FeatureCollection', 'numberMatched': 2, 'features': [{'type': 'Feature', 'geometry': {'type': 'MultiPolygon', 'coordinates': [[[[8.26, 50.01], [8.27, 50.01], [8.27, 50.02], [8.26, 50.01]]]]}, 'properties': {'name': 'Zollhafen', 'nummer': 'N 84', 'scanurl': 'https://example.org/n84.pdf', 'leer': None}}]}
WCS = '<wcs:Capabilities xmlns:wcs="http://www.opengis.net/wcs/2.0"><wcs:CoverageId>nw_dom</wcs:CoverageId><wcs:formatSupported>image/tiff</wcs:formatSupported></wcs:Capabilities>'
FORM = '<x xmlns:gml="http://www.opengis.net/gml/3.2"><gml:Envelope axisLabels="x y" srsName="http://www.opengis.net/def/crs/EPSG/0/25832"/><gml:offsetVector>1 0</gml:offsetVector></x>'
def tiff(gepackt=1): # 2 × 2 floats
    F = [(256, 3, 2), (257, 3, 2), (258, 3, 32), (259, 3, gepackt), (273, 4, 200), (277, 3, 1), (278, 3, 2), (279, 4, 16), (339, 3, 3)]
    return (b'II*\0' + struct.pack('<IH', 8, len(F)) + b''.join(struct.pack('<HHIHH' if a == 3 else '<HHII', t, a, 1, *((v, 0) if a == 3 else (v,))) for t, a, v in F)).ljust(200, b'\0') + struct.pack('<4f', 51.5, 60, 72.25, -9999)
rot = M.pnga(4, 4, bytes(v for _ in range(4) for x in range(4) for v in ((255, 0, 0, 255) if x < 2 else (0, 0, 0, 0))))
def antwort(r):
    u = r.request.url; p = {k.upper(): v for k, v in urllib.parse.parse_qsl(urllib.parse.urlsplit(u).query)}; q = p.get('REQUEST', ''); gefragt.append(u)
    gib = lambda b, t=XML, s=200: r.fulfill(status=s, headers={'access-control-allow-origin': '*', 'content-type': t}, body=b if isinstance(b, bytes) else b.encode())
    if 'lfu.bayern' in u or stumm: return r.abort()
    if '/rest/' in u: return gib(rot, 'image/png') if '/export' in u else gib(json.dumps({'results': [{'layerId': 0, 'layerName': 'LSG', 'attributes': {'OBJECTID': '12', 'NAME': 'Eilenriede'}}]} if '/identify' in u else {'currentVersion': 11.4, 'capabilities': 'Map,Query', 'supportsDynamicLayers': True, 'layers': [{'id': 0, 'name': 'LSG'}]}), JS)
    if '/collections' in u: return gib(json.dumps(EINER if '/items' in u else SEITEN), JS)
    if 'geoportal-raumordnung-bw' in u: return gib(PLAENE if q == 'GetCapabilities' else PLAN)
    if 'plis-bb' in u: return gib(BERLIN) if q == 'GetCapabilities' else gib(json.dumps(EINER), JS) if 'json' in p.get('OUTPUTFORMAT', '') else gib(PLAN)
    if q == 'GetCapabilities': return gib({'WMS': WMS, 'WFS': WFS, 'WCS': WCS}[p['SERVICE']])
    if q == 'GetFeatureInfo': return gib('{"features": []}' if '968' in p['BBOX'][:4] else '{"features": [{"properties": {"NAME": "Eilenriede"}}]}', 'application/geo+json')
    if q == 'GetMap': return gib('<ServiceExceptionReport><ServiceException code="x">Kein Stil erlaubt</ServiceException></ServiceExceptionReport>') if 'SLD_BODY' in p else gib(rot, 'image/png')
    if q == 'GetFeature': return gib(GML) if 'OUTPUTFORMAT' not in p else gib('<html><head><title>Fehler 400</title><style>x</style></head><body>Format unbekannt</body></html>', 'text/html', 400)
    if q == 'DescribeCoverage': return gib(FORM)
    if q == 'GetCoverage': return gib(tiff(5 if 'OUTPUTCRS' in u else 1), 'image/tiff')
    r.abort()
with lib.browser() as b:
    for stumm in (False, True):
        cx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True, permissions=['clipboard-read', 'clipboard-write']); pg = cx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
        cx.route(lambda u: not u.startswith(f'http://localhost:{port}/') and not u.startswith(('data:', 'blob:')), antwort)
        pg.goto(f'http://localhost:{port}/planer/probe/karte_umgebung.html', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=60000); A = pg.evaluate('PROBE_ERGEBNIS'); knopf = pg.get_by_role('button', name='Ergebnis kopieren')
        if stumm: ck('nobody answers: every line says so, and the page still ends', all('keine Verbindung' in t for d in A.values() if isinstance(d, dict) for t in d.values()), {d: list(v.values())[:2] for d, v in A.items() if isinstance(v, dict)}); cx.close(); continue
        n = A['bfn']; ck('nature: the kinds of areas, the names, the form of the outlines', 'Landschaftsschutzgebiete |' in n['WMS'] + ' |' and '"NAME": "Eilenriede"' in n['WMS Auskunft application/geo+json'] and '1 Punkte' not in n['WFS Fläche'] and '3 Punkte' in n['WFS Fläche'] and 'NAME=Eilenriede' in n['WFS Fläche'] and 'GML32' in n['WFS'], n)
        ck('… a picture by its colours, a refusal in its own words', '255/0/0/255 50 %' in n['WMS Bild'] and n['WMS Bild in einer Farbe'].endswith('Kein Stil erlaubt') and n['WFS Fläche als JSON'].endswith('Fehler 400 Format unbekannt'), [n['WMS Bild'], n['WMS Bild in einer Farbe'], n['WFS Fläche als JSON']])
        ck('… and the way the planner asks the map of the waters', 'Farben ändern true' in n['REST'] and '0=LSG' in n['REST Fläche'] and '255/0/0/255' in n['REST Fläche'], [n['REST'], n['REST Fläche']])
        ck('every state is asked for once', re.findall(r'\b([A-Z]{2}) (?:Eilenriede|–)', n['Länder']).__len__() == 16, n['Länder'])
        h = A['nw']; ck('heights: what the planner can read, and how the rest is packed', 'nw_dom' in h['Oberfläche'] and '2×2, 3 Höhen von 51.50 bis 72.25 m' in h['Oberfläche Stück'] and 'gepackt 5' in h['Oberfläche Stück im Netz'] and 'x y in' in h['Oberfläche Form'], h)
        w, o = A['plan-bw'], A['plan-rp']; ck('development plans: the type that is the plan, what one says to the last leaf, where its outline begins', 'xplan:BP_Plan' in w['XPlanung'] and 'Nutzung dl-de/by-2-0' in w['XPlanung'] and all(t in w['XPlanung Plan'] for t in ('BP_Plan', 'gefunden 3', 'nummer=N 84', 'referenzURL=https://example.org/n84.pdf', 'bereich=#b1', '4 Punkte ab 513000 5402000')) and 'lowerCorner' not in w['XPlanung Plan'], w)
        w = A['plan-bb']; ck('… and where only the titles say which plans are in force, and in what form it speaks JSON', w['Plan'].startswith('bplan:b_bp_fs: ') and 'JSON 1 Flächen' in w['Plan als JSON'] and any('OUTPUTFORMAT=application%2Fjson%3B+subtype%3Dgeojson' in u for u in gefragt), w)
        ck('… the same where the answer comes in pages of JSON, empty fields left out', 'bplan=Bebauungspläne' in A['plan-nw']['Sammlungen'] and 'dl-de/by-2-0' in A['plan-nw']['Sammlungen'] and all(t in o['Plan'] for t in ('"nummer":"N 84"', 'MultiPolygon ab 8.26 50.01', 'gefunden 2')) and 'leer' not in o['Plan'] and '"nummer":"N 84"' in A['plan-nw']['Plan'], [A['plan-nw'], o])
        ck('no answer from one of them holds up the others', 'keine Verbindung' in A['by']['WMS'] and '7: HTTP 200' in A['bw']['Hochwasser WMS Auskunft text/plain'], [A['by'], A['bw']['Hochwasser WMS Auskunft text/plain']])
        ck('asked are public parks only, and nobody but these', {urllib.parse.urlsplit(u).hostname for u in gefragt} == set('geodienste.bfn.de www.wcs.nrw.de www.geodatenportal.sachsen-anhalt.de rips-gdi.lubw.baden-wuerttemberg.de www.lfu.bayern.de www.geoportal-raumordnung-bw.de www.geoportal.rlp.de ogc-api.nrw.de plis-bb.de service.gdi-sh.de geodienste.hamburg.de api.hamburg.de geodienste.bremen.de geodatenportal.sachsen-anhalt.de'.split()), sorted({urllib.parse.urlsplit(u).hostname for u in gefragt}))
        knopf.click(); pg.get_by_role('button', name='Kopiert').wait_for(timeout=5000); t = pg.evaluate('navigator.clipboard.readText()'); ck('one click copies all of it, short enough for a chat', t == A['text'] and '## bfn' in t and '## by' in t and '## plan-hb' in t and len(t) < 20000, len(t))
        pg.screenshot(path=os.path.join(OUT, 'seite.png')); ck('nothing sideways', pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        pg.goto(f'http://localhost:{port}/planer/probe/karte_umgebung.html?nur=plan', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=60000); n = pg.evaluate('Object.keys(PROBE_ERGEBNIS)'); ck('one kind of question alone', len(n) == 9 and all(k == 'text' or k.startswith('plan-') for k in n), n); cx.close()
ck.errors(errs); ck.done()
