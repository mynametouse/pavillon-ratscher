---
name: produktfilm
description: Produktfilme und kurze Clips aus echten Aufnahmen des Gartenplaners machen oder ändern (Werbefilm, Ladebildschirm, einzelne Funktion vorführen). Benutzen, sobald jemand ein Video vom Planer möchte, eine Szene, die Stimme, die Musik oder den Text darin ändern will oder einen neuen Clip für eine neue Funktion braucht.
---

# Produktfilm

Alles Technische steht in `docs/planer/produktfilm.md`. Hier steht, wie man arbeitet.

## Was gut ankommt (Falkos Urteil vom 31.12.2026)

- **Das Produkt selbst, von der ersten Sekunde an.** Keine Zeichnung, kein Maskottchen, keine Metapher. Abgelehnt wurde ein gezeichneter Film mit einem Maulwurf.
- **Der Weg eines Menschen:** Adresse → Grundstück wird erkannt → 3D → ganzer Garten auf einen Klick → umbauen → Jahreszeiten → Ernte, Kosten, Plan → Abend.
- **Lust machen, nicht aufzählen:** Sätze unter sieben Wörtern, eine Szene ein Gedanke, alle drei Sekunden etwas Neues, am Ende groß und dann still.
- **Echte Geräusche** zu dem, was man sieht.

## Ablauf

1. **Fragen zum Anklicken** (höchstens vier): Stimme, Stimmung, wo der Film läuft, was hinein muss. Dann ein Drehplan als Seite, bevor gezeichnet wird.
2. **Vorher ansehen:** Jede Szene im offenen Browser mit einem Bild am Anfang und am Ende prüfen (`PF.oeffne`, `PF.bild`), erst dann auf GitHub zeichnen. Eine schlechte Kamera kostet dort eine halbe Stunde.
3. **Erste ganze Fassung früh zeigen**, mit Standbildern, wo Szenen fehlen (`film.py` stellt sie selbst ein und sagt es). Danach verfeinern.
4. **Nur die geänderte Szene** neu schneiden, dann `fuegen`. Neuer Ton: nur `tonplan.py` und `fertig.py`.
5. **Prüfliste** am Ende von `produktfilm.md` abarbeiten, bevor jemand den Film bekommt: alle 0,3 Sekunden ein Bild, auf Menschen, Zeiger und Nähte achten.

## Regeln

- Öffentliche Orte oder erfundene Grundstücke. Pakete mit Grenzen, Antworten der Ämter und Filmbilder nie ins Repo.
- Zahlen im Bild stimmen mit dem überein, was man sieht.
- Bezahltes nur mit Falkos Ja. ElevenLabs: nur das kostenlose Monatskontingent, eine Aufnahme nie zum Probieren wiederholen.
- Nennungen (Luftbild, Karte, Musik, Stimme) stehen im Abspann und lesbar.
- Findet der Film einen Fehler im Planer, wird er dort repariert und nicht weggeschnitten.
