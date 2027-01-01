# Ein Ding aus einem Bild mit allen Seiten, freiwillig bei Hugging Face

Die Hauptsache ist, was der Planer selbst baut (`ideen.md`), und was er nach der Anleitung der eigenen KI baut (`ideen-eigene-ki.md`). Dies ist nur der Zusatzweg für alle ohne eigene KI: Wer ein Ding angetippt hat, kann es von einer freien Vorführung bei Hugging Face rechnen lassen. Falko hat ihn am 1.1.2027 gewählt („Freie Vorführung bei Hugging Face“, 00:37) und die Anmeldung dazu („Ja, freiwillig, mit kostenlosem Konto“, 01:46). Seit er das erste Ergebnis gesehen hat (02:07: „dein 3d modell … ist wesentlich besser als das von hugging face!“), steckt hier nichts Größeres mehr drin.

**Der Weg hat einen Schalter und ist zu** (`funktionen.js`, `vorfuehrung`, Stand `test`), denn er schickt auf Wunsch ein Bild hinaus. Wo der Schalter zu ist, führt nichts dorthin: auf GitHub immer, auf der öffentlichen Seite auch. Offen ist er auf der Testseite mit Konten, dort schaltet ihn Falko in der Verwaltung. Zum Freigeben überall: in der Liste `stand: 'frei'`.

## Was geschieht

1. Im Fenster „Ideen“, ganz unten unter „Mit meiner KI nachbauen“, steht „Keine eigene KI? Freie Vorführung bei Hugging Face“. Der Klick zeigt erst, was wohin geht: nur dieser Ausschnitt, nichts vom Garten. Das × führt zurück.
2. **„Ausschnitt hinschicken“** ist der einzige Klick, nach dem etwas hinausgeht. Vorher fragt die Seite dort nichts, auch nicht, ob es die Vorführung gibt.
3. Das Ding darf schon im Garten stehen. Kommt das Modell nach etwa einer Minute, tauscht es sich dort von selbst ein; „Lieber das vom eigenen Gerät“ nimmt das andere wieder, „Noch ein Versuch“ rechnet mit einer neuen Zahl.
4. Geht es nicht, steht ein Satz da, sonst nichts: Zeit für heute verbraucht (und wann es weitergeht), gerade voll, geschlossen, nicht erreichbar. Was dort Geld kostet, nennt der Planer nicht.
5. Unter „Wer rechnet da, und geht es auch von Hand?“ steht der Weg ohne uns: Ausschnitt speichern, dort hochladen, die GLB-Datei ins Fenster ziehen.

## Wer rechnet

| Der Reihe nach | Vorführung | Rechenzeit, die ein Modell belegt |
|---|---|---|
| TRELLIS.2 | [Upsampler/trellis-2](https://huggingface.co/spaces/Upsampler/trellis-2) | 45 s |
| TRELLIS.2 Turbo | [hugging-apps/trellis-2-turbo](https://huggingface.co/spaces/hugging-apps/trellis-2-turbo) | 100 s |
| TRELLIS | [trellis-community/TRELLIS](https://huggingface.co/spaces/trellis-community/TRELLIS) | 120 s |

- **Lizenz:** TRELLIS und TRELLIS.2 sind von Microsoft, MIT. Von ihrem Code läuft nichts bei uns; es geht ein Bild hin und eine GLB-Datei zurück.
- **Zeit am Tag:** ohne Konto 2 Minuten, mit kostenlosem 5 ([ZeroGPU](https://huggingface.co/docs/hub/spaces-zerogpu)). Belegt wird die vorgemerkte Zeit, nicht die gebrauchte. Ohne Anmeldung reicht es an vielen Tagen für kein einziges. Deshalb nennt der Planer keine Anzahl.
- **Anmeldung** (`id_konto.js`): auf der Seite von Hugging Face in einem eigenen Fenster, OAuth mit PKCE, nur `openid profile`. Kein Kennwort geht durch den Planer, es gibt kein Geheimnis und nichts ist dort eingetragen: Wer wir sind, steht in `planer/hf/oauth-cimd`, das `bauen.sh` nach `planer/.well-known/oauth-cimd` legt. Der Schlüssel liegt nur in diesem Tab (`sessionStorage gp-hf`) und geht nur an den einen Aufruf, der rechnet.

## Dateien

| Datei | Aufgabe |
|---|---|
| `id_dienst.js` | spricht mit den Vorführungen (das Protokoll von Gradio: `upload`, `queue/join`, `queue/data`). Welche Felder ein Aufruf hat, steht in deren `/config` und wird am selben Tag gelesen |
| `id_echt.js` | die Zeile, die hierher führt (`tuer`), und der Kasten im Fenster: was wohin geht, wie weit es ist, tauschen und zurück |
| `id_konto.js` | die freiwillige Anmeldung |
| `planer/hf/index.html`, `planer/hf/oauth-cimd` | die kleine Seite, auf die Hugging Face zurückschickt, und wer wir sind |

## Was an echten Antworten gemessen ist

- Ein Modell von TRELLIS.2 Turbo (Falkos Gewächshaus): 14,2 MB, 296.087 Dreiecke. `id_modell.js` holt es in rund 5 Sekunden herein und dünnt es auf 44.998 aus. Die Vorderseite stimmt in der Form, das Glas ist milchig, die Töpfe verschwimmen, hinten klafft ein Loch.
- Die Vorführungen lassen nur Anfragen ohne Cookies von fremden Seiten zu (`credentials: 'omit'`).
- **Keine Prüfung fragt die echten Vorführungen**, und ihre Grenze wird nicht umgangen, auch nicht von anderen Rechnern aus.

## Offen

- Ob die Zeit eines angemeldeten Kontos wirklich zählt, wenn der Planer fragt, steht nirgends. Das zeigt erst ein Versuch am echten Ort.
- Auf die Seite zum Datenschutz der öffentlichen Seite gehört ein Satz: Auf Wunsch geht ein Bildausschnitt an Hugging Face.

## Tests

`test/unit/planer_ideendienst.test.mjs` (kleiner Server spielt Gradio) und `test/planer_ideen_dienst.py` (`hin`, `nein`, `konto`, `handy`: dasselbe im Browser, die Anmeldung ist gespielt).
