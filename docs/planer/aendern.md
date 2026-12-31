# Grundstück ändern

Wer schon geplant hat und merkt, dass die Grenze nicht stimmt, ein Baum fehlt oder das neue Haus jetzt steht, öffnet die Karte noch einmal. Alles Geplante bleibt an seinem Platz (28.12.2026).

**Wo:** „Meine Gärten“, die drei Punkte einer Karte: „Grenze ändern“ (`neu.html?aendern=<id>`, beginnt bei der Grenze, ein Klick auf „Grenze übernehmen“ führt zurück) und „Haus, Bäume, Wege ändern“ (`neu.html?g=<id>`); im 3D-Garten das Menü oder links das Regal „Bestand“ (`SITE.aendern`). Auch „Zurück“ im Browser führt aus einem eben angelegten 3D-Garten hierher. Es ist eine Seite mit zwei Schritten, oben wechselt man zwischen ihnen. Erfundene Grundstücke liegen auf keiner Karte, dort fehlen die beiden Zeilen.

## Ablauf (`viz3/planer/start.js`, `S.alt`)

1. `RAUM.heim()` holt nach, was der 3D-Garten beim Verlassen nicht mehr ins Regal schreiben konnte. `AENDERN.auf` nimmt dazu, was in 3D am Bestand berichtigt wurde (Regal „Heute“: ein Baum verschoben, größer, steht gar nicht da).
2. Je nach Wunsch beginnt es bei der **Grenze** oder bei **Haus, Bäume, Wege** (Schritt 3 des neuen Gartens), oben stehen beide. Die gespeicherte Grenze liegt dort wie ein Flurstück (`GRENZE.bisher`): Nachbarstücke lassen sich dazuklicken und wieder wegnehmen, Punkte und Seiten ziehen, „Rückgängig“ geht bis zu ihr zurück und nicht weiter.
3. „Speichern und in 3D öffnen“ schreibt unter demselben Namen, der Stand davor liegt sofort unter „Frühere Stände“ (`ABLAGE.schreib(paket, { merken: true })`). Hat sich nichts geändert, wird nichts geschrieben.

## Was dabei gilt (`src/grund/ablage/aendern_rein.js`, rein, mit Test)

- **Der Ursprung bleibt.** Ein neuer Garten bekommt ihn in die Mitte der Grenze (`grenze.paket`), ein geänderter behält ihn (`grenze.um(ort)`), sonst verrutschte jeder Meter des Entwurfs.
- **Neue Grenze, neu sortiert** (`umgrenzt`): Was jetzt außen liegt, gehört zur Umgebung, was jetzt innen liegt, zum Grundstück. Namen (`haus1`) bleiben, mit allem, was daran hängt: Türen, Dachfarbe, Aussehen. Der Name von etwas, das weggenommen wurde, wird nicht noch einmal vergeben, denn der Entwurf meint es damit noch.
- **Der Entwurf zählt die Bäume von heute durch** (`best.baeume`: gefällt ist „Nummer 3“). Jeder Baum, der dazukommt, wegfällt oder über die Grenze wandert, verschiebt diese Nummern. `fertig` schreibt sie in allen Entwürfen um; ein in 3D gesetzter Baum zählt hinter denen des Pakets weiter.
- **Zäune** liegen, sobald in 3D einer geändert wurde, als ganze Liste im Entwurf (`site.fences`). Was auf der Karte anders wurde, folgt der Karte, der Rest bleibt.
- **Was nicht mehr passt**, etwa ein Beet jenseits der neuen Grenze, bleibt stehen, und der Berater sagt es.
- **Türen:** Eine Tür, die jemand gesetzt hat, bleibt an ihrem Haus. Geratene bleiben so, wie der Garten sie kennt, solange niemand sie angefasst hat (`tuerenWieVorher`): Die Karte rät mit dem, was sie heute weiß, und eine Terrassentür, die beim Speichern still auf eine andere Wand springt, nähme der geplanten Terrasse den Ausgang.
- **Neu gefragt** werden Starkregen, Schutzgebiete und Bebauungsplan, wenn das Grundstück um mehr als 5 m² gewachsen ist, und das Gelände, wenn es nicht mehr bis zur Grenze reicht (höchstens 12 s, und nur aus einer Quelle, die so genau ist wie die alte, `mitBoden`; sonst geht der Boden am alten Rand eben weiter). Bäume schlägt das Luftbild nur auf dem neuen Stück vor (`nur`).
- Eine Grenze, die mit der alten nichts gemeinsam hat, ist ein anderes Grundstück: Ist noch nichts geplant (`AENDERN.geplant`), zieht der Garten unter seinem Namen dorthin um und wird neu angesehen. Sonst sagt das die Seite und verweist auf „Neuer Garten“.
- **Zweites Fenster:** Ist derselbe Garten daneben noch in 3D offen, schreibt er beim nächsten Handgriff seinen Entwurf ins Regal, mit den Nummern von vorher. `laden.js` rechnet sie dafür um.

Dieselbe Sortierung nutzt der **neue Garten**: Wer im dritten Schritt etwas gesetzt hat und noch einmal zur Grenze zurückgeht, findet danach alles wieder (vorher begann das Suchen von vorn, und ein selbst gezeichnetes Haus war weg).

## Prüfen

`node --test viz3/test/unit/planer_aendern.test.mjs` und im Browser `planer_aendern` (Teile `karte`, `neu`, `zweiter`, `3d`), alles mit einem erfundenen Dorf, ohne Netz.
