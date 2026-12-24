# Fertigung: die echten Handgeräte und der Stromerzeuger (V34)

Falko, 24.12.2026, 16:29: „… da habe ich auch so einen … Fräser bestellt. Den kannst du dir auch nochmal rausholen, damit es eben der Originale ist. Da ist auch die … Schleifmaschine … 150er Durchmesser … Strom nutzen wir eben vom Aggregat, also … vom Benzingenerator … 230 Volt, damit läuft auch die Blochbandsäge und der Trommelschleifer, … einzeln, weil sonst zu viel Strom gezogen würde.“

Gehört zu [natur-fertigung.md](natur-fertigung.md). Marken, Typnamen, Firmenfarben und Schriftzüge stehen nirgends, auch nicht in Kommentaren: Form und Maße nach dem Original, Farben neutral.

## Was man sieht

- **Kantenfräse mit Kabel** (`FMWERK.fraese`, `fert/fert_mod_handwerk.js`): 550 W, 1,4 kg, 19 cm hoch auf einem Fuß von 9 × 9 cm. Schwarze Sohle, gegossener Korb mit zwei Fenstern und klarem Schutz zu dem hin, der arbeitet, geschlitzte Hülse mit Klemmhebel und Rändelrad, blanker Motor mit Skala und Zahnstange, schlanker Griff, oben flach, Kabel hinten mit Knickschutz. Vorher stand da ein Akkugerät.
- **Exzenterschleifer** (`FMWERK.schleifer`): flach, bürstenlos, Teller 150 mm, 10 cm hoch. Langes Paddel, das der Handballen drückt, dahinter der schlanke Teil mit den Tasten, darunter das Rohr für den Schlauch.
- **Kabel und Schlauch** (`FKABEL`, `fert/fert_kabel.js`): Das Kabel der Fräse liegt auf Brett und Bank, biegt sich über die hintere Kante und hängt zur Kabeltrommel hinunter. Der Schlauch des Schleifers geht in einem Bogen zum Sauger, sein Kabel läuft mit ihm. Beides wird in jedem Bild neu aus der Lage des Geräts gerechnet, nichts schwingt nach und nichts zittert, derselbe Augenblick sieht immer gleich aus.
- **Stromerzeuger** (`FMSTROM.aggregat`, `fert/fert_mod_strom.js`): Rohrrahmen, 25-Liter-Tank mit Anzeige, Einzylinder mit Rippen, Auspuff hinten, Schalttafel mit Voltmeter, Schlüssel, einer normalen und einer blauen Steckdose, zwei Räder, zwei Griffe.
- **Im Garten** steht er dort, wo bisher ein paar Kästen für ihn standen (`werk/platz_aggregat.js`, `WAGG`), in derselben Gruppe, also wandert er mit der Aufstellung und mit einem Entwurf. Läuft eine Maschine, zittert er leise.
- **In „Vom Block zum Brett“** liegt ein langes Kabel auf dem Boden von ihm zu dem, was gerade läuft (`gg/gg_fertigung_aggregat.js`, `GGFAGG`): zur Blockbandsäge mit blauem Stecker, zum Trommelschleifer, zur Tischkreissäge, zur Kabeltrommel an der Bank. Immer nur zu einer Maschine. Man hört ihn, je nachdem wie nah er steht (`FTON.lauf({ agg })`). Hat ein Entwurf keinen, steht für die Dauer der Geschichte einer daneben.
- **Zum Hinstellen**: „Stromerzeuger“ bei Technik → Strom (`fert-aggregat`, 5,8 kW, 78 × 66 × 58 cm).

## Zahlen

- Leistung 5,8 kW an 230 V einphasig, Tank 25 l, Preis rund 690 €: Shopseite eines Händlers und Falkos Angabe, 24.12.2026. Gewicht und Lautstärke sind angenommen.
- Im Spiel zu Fuß (`garden/garage_play.js`): Tank 25 statt 12 Liter, 1,6 statt 1,1 Liter je Stunde bei einer Maschine (weniger als halbe Last, angenommen), 5,8 statt 2,8 kW. `werk/platz_rein.js` rechnet mit denselben 5,8 kW, wenn es sagt, was gleichzeitig laufen kann.

## Prüfungen

- `viz3/test/unit/fert_kabel.test.mjs`: Das Kabel geht nie durch Brett oder Bank, knickt nicht und springt nicht, wenn die Fräse einmal herumfährt; der Schlauch behält seine Länge; die Haut ist geschlossen; Generator, Trommel und Stecker haben ihre Maße.
- `viz3/test/natur_fertigung.py` (`hand`, `block`): Geräte, Hände, Kabel und Generator im Film.
