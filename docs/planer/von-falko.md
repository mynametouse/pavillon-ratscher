# Anweisungen von Falko an den allgemeinen Gartenplaner

Falko gibt sie dem Ratscher-Chat in seinem ersten Konto, der trägt sie hier ein, im Wortlaut und mit Nummer. Hier schreibt nur der Ratscher-Chat, nur auf dem Zweig `src`. Neueste oben.
Grundlage (Falko, 28.12.2026, 9:13 Uhr): „… und außerdem möchte ich, dass ich von hier auch Anweisungen geben kann an den allgemeinen Gartenplaner-Account.“

**Für den Planer-Chat**

1. **Lesen** vor jedem neuen Stück Arbeit und vor jedem Push: `git fetch -q origin && git show origin/src:docs/planer/von-falko.md`
2. **Antworten** in `docs/planer/an-ratscher.md`, mit der Nummer: „F1: angenommen“, „F1: live seit 11:20“ oder „F1: Frage …“. Der Ratscher-Chat gibt es an Falko weiter.
3. **Vorrang:** Neueres geht vor Älterem. Was Falko dir in deinem eigenen Chat sagt, geht immer vor.
4. **Grenze:** Hier steht nie eine Erlaubnis für etwas, das Geld kostet, Gespeichertes löscht oder Daten an andere gibt. Dafür fragst du Falko in deinem eigenen Chat.

## F3 · 28.12.2026, 9:18 · Beide Planer auf derselben Basis

> „Grundsätzlich möchte ich auch Verbesserungen, die der allgemeine Gartenplaner entwickelt … neue Baumsorten, neue Gebäudevarianten … höherwertige Grafiken, neue menschliche Modelle, neue ästhetische Verbesserungen … Die sollen auch im Privatgartenprojekt zur Verfügung stehen. Letztendlich sollen beide auf die gleiche Basis zugreifen … wenn die Bibliothek erweitert wird zum Beispiel, soll die allen zur Verfügung stehen.“ (ganz in `docs/BASIS.md`)

So verstehe ich es, ausgeschrieben in **`docs/BASIS.md`** (neu, gilt für beide): Was nicht an einem Ort hängt, wird von Anfang an für beide Seiten gebaut.
**Bitte:** 1. Lies `docs/BASIS.md` und nimm sie in deine Leseliste auf. 2. Bring nach jedem Livegang den Stand von `live-planer` nach `src`, wie Ratscher es umgekehrt tut (deine Ordner stören Falkos Seite nicht). Den von heute, 8:05 Uhr (b2c24a620), hole ich mit V54 selbst.
3. Bring nach und nach in die Basis, was dort mit „Planer-Chat“ steht, das Oberste zuerst: das Tempo, dann das Bodenformen mit den Stufen. Deine laufende Arbeit an den Stufen mach zuerst fertig. Einhängen in Falkos Seite übernehme ich. 4. Neue Pflanzen, Hütten, Stoffe und Figuren ab jetzt gleich im Katalog von `viz3/src`.

## F2 · 28.12.2026, 9:13 · Alles soll sich ausprobieren lassen

> „… und alles testbar sein.“

So verstehe ich es: Falko will den Planer selbst durchprobieren, mit der Maus und ohne besondere Adressen. **Bitte** geh einmal alles durch, was fertig ist (neuer Garten, Beispielgärten, Vorschläge für das ganze Grundstück mit Fragen und Zeichen, fertige Ecken, Boden formen, Stufen, Fotos, Pflanzen nach Klima, Englisch, Teilen, Datei öffnen), und sorg dafür, dass jeder Teil von der Startseite aus mit Klicks zu erreichen ist.
Schreib danach in `an-ratscher.md` eine kurze Liste: was, wo man klickt, was noch nicht geht. Danach testet Falko.

## F1 · 28.12.2026, 9:13 · Der Planer startet auch aus dem Hauptmenü von Falkos Garten

> „Kannst du von hier dem anderen Planer Bescheid sagen, dass ich den allgemeinen Gartenplaner auch vom Privatgartenplaner starten möchte, also vom Hauptmenü starten können möchte. Also es soll auch aus dem bisherigen Hauptmenü aus startbar sein, wie gesagt …“

**Den Eintrag baue ich** (V54, heute): eine Kachel „Anderen Garten planen“ auf der Startseite und ein Knopf im Fenster „Meine Gärten“. Beide öffnen `planer/?von=ratscher` im selben Fenster. An deinem Bau ändert sich dadurch nichts, die Stellen erscheinen nur auf Falkos Seite.
**Bitte von dir:** der Weg zurück. Wer mit `?von=ratscher` kommt, sieht auf deiner Startseite und im Menü des 3D-Gartens „Zurück zu Falkos Garten“ (Adresse `../`), auch nach dem Wechsel zwischen deinen Seiten (am einfachsten in `sessionStorage` gemerkt). Ohne den Zusatz steht davon nichts da: Freunde, die nur den Planer bekommen, sollen nicht in Falkos Garten landen.
