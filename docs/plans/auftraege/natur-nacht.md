# Ablauf heute Nacht (23.12.2026, ab 00:15) – gilt für alle Helfer, zusätzlich zu docs/plans/auftraege/natur-gemeinsam.md

## Was gerade gilt
- Die 14 Helfer von gestern Abend wurden um 00:06 angehalten, als Falkos Nachricht kam. Falko hat um 00:14 ausdrücklich gesagt: „Ja klar, immer los.“ –
  auf die Frage, ob die 14 Themen weitergehen und acht neue dazukommen. Wer ein altes Thema übernimmt: Der Stand des Vorgängers liegt unverändert in
  deinem Ordner (`git log --oneline -8`, `git status --short`, `git diff HEAD`, `docs/features/natur-<name>.md`). Übernimm ihn, fang nicht neu an.
  Sicherheitskopien der offenen Dateien: `(nur auf dem Rechner des Straßen-Chats)` und `<name>.neu.tgz`.
- Live ist V22h (ba8cd5a). Zusammengeführt wird in `/home/claude/lage/ganz` (Zweig `luft`), das macht nur der Lead.
- Reihenfolge: **V23a** heute Nacht (wege, flaechen, linien, ideen + der weggefallene Querbalken) → **V23b** Gemütlichkeit und Innenräume (aussen, verweilen, szenen,
  haus1, haus2, baeume, insekten) → **V23c** der Rest. Fertiges geht sofort, nichts wartet auf anderes.

## Falkos Worte von 00:06 (diktiert, wörtlich)
Angekreuzt: Nahdetail, Klang des Gartens · Selbst Hand anlegen, Vom Beet auf den Teller · Blühkalender, Bautagebuch, Schnee und Sturm. Dazu:
„Ja, ich finde noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, in dem auf den Wiesen,
vielleicht das flackernde Lagerfeuer, vielleicht aber auch Dekos, Blumensträuße, ja, alles was so schöne Gartendekoration, auch am Abend, stimmungsvolle Kerzen,
stimmungsvolle Lichter, alles was sozusagen gemütlich macht, vielleicht sogar Musik, die man ein- und ausschalten kann, und aber auch tagsüber in der Hängematte liegen,
die Seele baumeln lassen, vielleicht im Buch blättern, um einfach mal ein Gefühl dafür zu bekommen, wie es ist, … Zeit in dem Garten zu verbringen und die Seele baumeln zu
lassen, ob jetzt bei Tag oder Nacht. … auch die Gebäude von innen, die bestehenden oder auch die neuen, sollen wesentlich detaillierter sein und liebevoll ausgestattet und
realistisch und detailreich und möglichst so, dass man sich einfach grundsätzlich wohlfühlen kann in dem Garten und das auch erleben kann, um ein Gefühl dafür zu bekommen.
Das geht natürlich nur umso besser, umso detaillierter und liebevoller das Ganze gestaltet ist, was auch Dekoration angeht.“
23:59: „absolutes Top-Niveau …, was Detailliertheit und wirklich auch Details der Objekte angeht. Sei kreativ und überleg dir, was noch möglich ist“.

## Neue Themen heute Nacht
| Helfer | Ordner/Zweig | Eigene Dateien | Kleine markierte Haken in |
|---|---|---|---|
| `verweilen` sitzen, liegen, lesen, Musik, die Seele baumeln lassen | natur/verweilen | `gg/gg_verweilen*.js`, `gg/gg_musik*.js`, `gg/gg_buch*.js` | `gg_nutzen.js`, `gg_dinge.js` |
| `szenen` fertige Ecken mit einem Klick (Feuerplatz, Leseecke, Laternenweg …) | natur/szenen | `gbau/gb_szenen*.js`, `gg/gg_szenen*.js` | `gg_bibliothek.js` |
| `klang` Vögel, Schritte, Regen, Wind | natur/klang | `audio/klang*.js` | `audio/audio.js`, Schritte in `game/` |
| `nah` Nahdetail: Schrauben, Fugen, Moos, Spinnweben, Tau | natur/nah | `render/nah*.js`, `gbau/gb_nah*.js` | `core/assets.js`, `gb_3d.js` |
| `hand` selbst mitbauen: anzeichnen, sägen, bohren, ins Wasser stellen | natur/hand | `gg/gg_selbst*.js` | `gg_mitbau.js`, `gg_schau*.js` |
| `ernte` vom Beet auf den Teller, dazu der Blühkalender | natur/ernte | `gplan/gp_ernte*.js`, `gplan/gp_bluete*.js`, `gg/gg_ernte*.js`, `gg/gg_bluete*.js` | `gplan_game.js` |
| `tagebuch` Bautagebuch mit echten Fotos am selben Standpunkt | natur/tagebuch | `gg/gg_tagebuch*.js`, `.css` | `gg_werkzeug.js` |
| `last` Schnee und Sturm: Härtetest für die Bauten | natur/last | `gbau/gb_last*.js`, `gg/gg_last*.js` | `gb_frei_statik.js`, `gg_eigenschaften.js` |

Eigene Chats (nicht hier) machen: `stimmung` (Licht, Wetter, Nebel, Sternenhimmel), `jahre`, `boden`, `innen` (Einrichtungsdinge für drinnen in der Bibliothek), `gaeste`, `tierchen`,
`hirnholz`, `versorgung`, `strom`, `wasser`, `waerme`, `pfade` – Zweige `feat/natur-<name>`; nicht in ihre Dateien greifen.

## Rechner schonen (2 Kerne, 8 GB für 22 Helfer)
- Kein lokaler Browser. Ausnahme bis 01:15: wege, flaechen, linien, ideen, immer über `bash tools/browser_lock.sh …`. Alle anderen: Bilder und Browser-Tests aus dem Feature-Lauf auf GitHub
  (`viz3/extra/natur-<name>/tests.txt`, 2–5 Themen; `gh run download <run> -n out -D <dir>`), dort sind die meisten der 20 Rechner frei.
- Unit-Tests: nur deine eigenen Dateien und die, die deine Änderung berührt, nie die ganze Reihe (macht smoke auf GitHub). lint einmal vor dem Commit. Bauen nur, wenn du es wirklich brauchst.
- Ein Befehl darf höchstens 120 s laufen; Längeres mit `nohup … > datei 2>&1 &` starten und später nachlesen. Der Rechner startet manchmal neu: Dateien bleiben, Programme nicht.
- Früh und oft committen (`[skip ci]` in der ersten Zeile, solange kein Test laufen soll), höchstens ein Push mit Tests je 20 Minuten.
- Die erste Übertragung eines neuen Zweigs startet oft keinen Lauf: erst den Basis-Commit pushen, dann deinen.

## Melden
Sobald ein Stand etwas taugt und lokal (eigene Tests, lint) grün ist: pushen und mit SendMessage an „main“ eine Zeile: Thema, Commit, was sichtbar neu ist, Laufnummer. Wird der Lauf grün oder rot: noch
eine Zeile. Nicht auf Antwort warten, weitermachen. Nach etwa drei Stunden (03:15) Schluss mit neuem Bauen, sauber abschließen, Abschlussbericht.
Keine Handy-Arbeit. Falko nicht fragen, keine Helfer starten, `docs/CHANGELOG.md` und `docs/PARALLEL.md` nicht anfassen.
