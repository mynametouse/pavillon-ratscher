# Konten, zwei Seiten, Schalter

Falko, 31.12.2026, 13:04: „… sollen sie weiter darauf zugreifen können und bearbeiten können und von den Verbesserungen dann gegebenenfalls auch profitieren können. Eigentlich bräuchten sie so etwas wie ein
eigenes Konto … Es wäre auch schön, sozusagen eine Art Stage-Variante zu haben … und eben eine Production-Variante, die eben für alle zugänglich ist … Es braucht natürlich auch irgendwie eine Möglichkeit, dass
ich erfolgreich getestete Features freigeben kann oder dass Claude sie eben freigeben kann … dass bestimmte Nutzer Features bekommen, die andere nicht haben … Grundsätzlich soll auf der Stage aber erstmal alles
freigegeben sein zum Testen. Überleg dir ein gutes Konzept und setz es um.“

## Das Konzept

**Ein Programm, zwei Seiten, ein Konto, Schalter je Funktion.** Nicht zwei Fassungen nebeneinander: Die müsste man doppelt pflegen, und Gärten aus der einen gingen in der anderen kaputt.

| | Testseite `gartenprobe.pages.dev` | Öffentliche Seite `mein-gartenplaner.pages.dev` |
|---|---|---|
| Für wen | wer mittestet | alle, sobald Falko sie öffnet |
| Was | alles, auch das Neueste | nur, was freigegeben ist |
| Neue Fassung | zuerst (`live-erprobung`) | derselbe Commit später (`live-offen`), der Lauf prüft das |
| Test mit Aufgaben und Fragen | ja | nein |
| Konten und Gärten | dieselben | dieselben |

**Ausliefern und Freigeben sind zweierlei.** Eine neue Funktion liegt schon auf beiden Seiten, ist auf der öffentlichen aber aus. Freigeben ist ein Klick in der Auswertung, wirkt beim nächsten Öffnen der Seite
und lässt sich genauso zurückdrehen.

| Schalter „Öffentliche Seite“ | Bedeutung |
|---|---|
| Noch nicht (`test`) | nur auf der Testseite |
| Für alle (`frei`) | freigegeben |
| Nur bestimmte Konten (`zusatz`) | Zusatzfunktion: geschenkt, später gekauft oder abonniert |
| Überall ausschalten (`aus`) | Notbremse |

Dazu je Funktion „Testseite: Für alle / Nur bestimmte Konten“. Wer ein **Recht** an einer Funktion hat, hat sie auf beiden Seiten (außer bei „aus“), auf Wunsch bis zu einem Tag. Konten, die über die Testseite
kamen, tragen ein Kennzeichen: Falko kann allen Testern auf einmal etwas geben.

**Wer gibt frei?** Voreingestellt nur Falko. Erlaubt er es („Auch Claude“), darf Claude eine Funktion vom Test für alle freigeben und zurücknehmen, frühestens nach drei Tagen im Test, nie eine Zusatzfunktion.
Das setzt der Dienst durch, nicht der gute Wille.

## Was wo liegt

| Teil | Wo |
|---|---|
| Liste der Funktionen, Regel, wer was hat | `viz3/src/grund/funktionen.js` (`FUNKTIONEN`) |
| Dienst: Anmelden, Gärten, Rechte, Verwaltung | `viz3/planer/konto/dienst/konten.js`, Tabellen `schema.js`; wer auf eine Frage antwortet `weiche.js`; Tor der öffentlichen Seite `tor.js` (drei Stellungen: zu, nur die Landingpage, alles offen); wer testen möchte `liste.js` (`landingpage.md`) |
| Im Browser: Fenster, Abgleich, Code fürs Handy | `viz3/planer/konto/konto.js`, `stil.js`; Vergleich zweier Geräte ohne Browser `abgleich.js`; Schlüssel aus dem Passwort `schluessel.js` |
| Falkos Verwaltung, neben den Rückmeldungen | `viz3/planer/erprobung/verwaltung.js` (`/auswertung#funktionen`, `#konten`), `anmeldungen.js` (`#anmeldungen`) |
| Zusammenbau beider Seiten | `viz3/planer/erprobung/bauen.py`, öffentliche mit `SEITE=offen`; Texte in `seiten/` mit `<!--TEST-->` und `<!--OFFEN-->` |
| Haken im Planer | `window.PLANER_KONTO`, `PLANER_ABLAGE`, `PLANER_VORHER`, `SEITE_ICH` in `laden.js`, `gaerten.js`, `ablage/gaerten.js`. Ohne Dienst (GitHub) gibt es sie nicht, und alles ist wie zuvor |
| Tests | `viz3/test/unit/planer_konto.test.mjs`, `viz3/test/planer_konto.py` (`regal`, `garten`, `verwaltung`), Cloudflares Laufzeit `tools/erprobung/laufzeit.sh` |

## Eine neue Funktion kommt dazu

1. Eine Zeile in `FUNKTIONEN.LISTE` mit `stand: 'test'`. Name und Satz liest Falko.
2. Im Programm dort, wo sie anfängt: `if (FUNKTIONEN.hat('<id>'))`. Bei etwas, das es schon gibt, genügen `weg` (was dorthin führt, verschwindet) und `tor` (die Funktion selbst ist zu).
3. Eine Aufgabe in `viz3/planer/erprobung/aufgaben.js` mit `funktion: '<id>'` und `neu: '<Tag>'`, damit sie jemand beurteilt. Wer den Test schon fertig hat, bekommt nur diese eine („Neu zum Ausprobieren“).
   Neben dem Schalter steht dann, wie viele sie benutzt haben, wie leicht sie war und was sie schreiben (`probe` in `rechnen.js`).
4. Auf die Testseite. Falko oder Claude gibt frei.
5. Ist sie ein paar Wochen für alle da und niemand will sie einzeln vergeben: Zeile und Abfragen wieder heraus.

Einen Schalter braucht, was jemand sieht und worüber man streiten kann. Fehler beheben und Bestehendes besser machen nicht.

## Konto

- **Anmelden** mit E-Mail und Passwort. Der Browser macht daraus in 600.000 Runden einen Schlüssel; nur der reist, und im Dienst liegt nur ein Prüfwert davon. Wer die Datenbank stiehlt, muss für jedes geratene
  Passwort alle Runden gehen. Zehn falsche Versuche, dann eine Viertelstunde Pause.
- **Kein Mailversand bisher:** Die Adresse ist der Anmeldename und wird nicht geprüft. Passwort vergessen: am anderen Gerät einen Code holen, oder Falko klickt „Passwort vergessen“ und schickt den Link.
- **Anderes Gerät:** Code oder Muster für die Kamera, zehn Minuten, einmal.
- **Angemeldet** hält ein Cookie, das kein Skript lesen kann, ein halbes Jahr ab dem letzten Besuch; je Seite eins, denn Cookies gelten je Adresse.
- **Beides ist nicht an die Adresse gebunden.** Zieht der Planer auf eine eigene Domain, gelten Konten und Passwörter weiter. Passkeys wären an die Adresse gebunden, darum gibt es sie noch nicht.

## Gärten auf mehreren Geräten

Jedes Gerät arbeitet auf seinem eigenen Regal weiter, mit und ohne Netz; `abgleich.js` vergleicht nur, was seit dem letzten Mal neu ist.

- Auf zwei Geräten geändert: Der spätere Stand gilt, der andere liegt unter „Frühere Stände“. Gelöscht hier und geändert dort: Er bleibt.
- Bevor ein Garten aufgeht, kommt sein neuester Stand (`vorher`, höchstens sechs Sekunden).
- Dem Garten, der gerade offen ist, wird nichts untergeschoben. Ein Fenster fragt einmal: „Neuen Stand laden“ oder „Hier weiterplanen“. Wer hier weiterplant, hat mit der nächsten Änderung den späteren Stand; der
  andere liegt unter „Frühere Stände“ (`ABLAGE.dazu`).
- Was aus dem Konto kommt, muss auch im Fach des Programms gelten (`RAUM.vor` nimmt nur, was neuer ist als das, was dort liegt, und dort liegt vielleicht nur ein zugeklappter Hinweis von eben): `frischer` in
  `abgleich.js`. Und die Seite, die gerade neu lädt, schreibt nichts mehr (`PLANER_WECHSEL`).
- Was zum Gerät gehört, bleibt dort: Grafikstufe, einfache Ansicht nach einem Absturz, Ton (`GERAET` in `raum.js`). Sonst brächte ein Garten vom Handy dessen einfache Bilder auf den großen Rechner mit.
- Abgeglichen wird fünf Sekunden nach einer Änderung, höchstens alle 25 Sekunden, und alle 90 Sekunden einmal nachgesehen, ob ein anderes Gerät etwas hat.
- Der Dienst zählt Fassungen (`v`); wer auf einer alten aufsetzt, bekommt 409 und vergleicht neu. Er öffnet Gärten nie, er reicht sie gepackt durch.
- Er hebt auf, wie die letzten sieben Arbeitstage an einem Garten ausgingen (`garten_alt`, `GET /api/garten/<id>?alt`): Ein Fehler in einer neuen Fassung darf niemanden seinen Garten kosten.
- Grenzen: 60 Gärten je Konto, 1,4 Mio. Zeichen je Garten (die Beispiele brauchen gepackt 15.000 bis 28.000, ein echtes Grundstück mit Plan geschätzt bis 60.000). Die kostenlose Datenbank fasst 500 MB, geschätzt reicht das für rund 500 Konten.
- Nicht dabei: eigene Bilder der Ideen, die bleiben auf dem Gerät.

## Datenschutz

Zwei Datenbanken, beide in der EU: `gartenprobe` mit den Antworten des Tests (Zufallszahl, spätestens am 31.3.2027 gelöscht) und `gartenkonten` mit Adressen und Gärten (bis jemand sein Konto löscht, oder nach
zwei Jahren ohne Besuch). Sie werden nicht verknüpft. **Claude bekommt weder Adressen noch Gärten zu lesen, so steht es auf der Seite**; darum fragt keine Sitzung `gartenkonten` ab, auch nicht über GitHub.

## Was zum Verkaufen noch fehlt

1. Eine eigene Adresse (Domain), dann ein Mailversand: Adresse bestätigen, Passwort selbst zurücksetzen, Rechnungen.
2. Ein Zahlungsdienst, der nach dem Kauf eine Zeile in `recht` schreibt (`woher: 'gekauft' | 'abo'`, `bis`). Der Rest ist da.
3. AGB, Widerruf, Preise mit Steuer, Impressum einer Firma: vorher prüfen lassen.
4. Programmteile, die Geld kosten, liefert der Dienst dann nur an Berechtigte aus. Heute liegt das ganze Programm offen im Browser, ein Schalter dort hält nur Ehrliche ab.
5. Open-Meteo (Klima, Wetter) ist für Verkauftes nicht frei, dafür braucht es einen Vertrag oder eine andere Quelle.
