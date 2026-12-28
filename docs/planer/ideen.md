# Ideen aus Pinterest, Instagram und Fotos (Zwischenstand, 28.12.2026)

Ein Bild, ein Link oder eine ganze Pinnwand kommt in den Planer; der sagt, was darauf ist, und stellt eine passende Ecke oder genau dieses Ding in 3D in den Garten. Erkannt wird auf dem Gerät, ohne KI-Dienst.

| Datei | Was darin steht |
|---|---|
| `viz3/src/grund/ideen/ideen.js` | Fenster „Ideen“, Einfügen, Hineinziehen, Link, Datei |
| `id_quelle.js`, `id_pinterest.js`, `viz3/planer/pinnwand.html` | Links lesen; öffentliche Pinnwände über Pinterests eigene Einbettung, in einem abgeschotteten Rahmen |
| `id_auge.js`, `viz3/src/grund/lazy/ideen.js`, `viz3/planer/blick/` | kleines Bildmodell (6 MB) und Ausschneiden (3 MB), laufen neben der Seite |
| `id_worte.js`, `id_text.js`, `id_sicht.js`, `id_farbe.js` | 169 Begriffe, Texte, Urteil, Farben |
| `id_werk.js`, `id_ecke.js`, `id_pflanzen.js` | aus der Idee wird eine Ecke für `GGSZENEN` |
| `id_ding.js`, `id_form.js`, `id_eigen.js` | ein Ding im Bild antippen: ausgeschnitten und als Körper gestellt |
| `id_modell.js`, `id_teile.js` | fertige 3D-Modelle (GLB) |
| `id_lager.js` | Bilder und Dinge bleiben in diesem Browser (`gp-ideen`) |

## Entscheidungen

- Fremde Bilder reisen nie in Links oder Dateien mit. In einem geteilten Garten steht an ihrer Stelle eine schlichte Form.
- Instagram wird nicht ausgelesen (Bedingungen von Meta). Der Beitrag erscheint groß, die Person schneidet selbst aus und fügt ein.
- Kein Schlüssel, kein Server, kein bezahlter Dienst.

## Noch offen

- Übergabe an den Haupt-Thread: Browsertest `planer_ideenbild`, englische Sätze, Quellenangaben, Eintrag in „Was alles geht“, `tools/check.sh`.
- Echte Probe mit Pinterest und Instagram (hier nur nachgestellt).
- Ein größeres Bildmodell ist in Arbeit; der Tausch betrifft nur `viz3/planer/blick/`.

## Tests

`node --test viz3/test/unit/planer_ideenbild.test.mjs` (15). Bauen: `bash viz3/planer/bauen.sh viz3/dist/planer`.
