// ===================== planer: what may be built without a permit, and how near to the boundary, state by state (RECHTBAUTEN, data) =====================
// In our own words after the building codes of the states; read on the date in quellen (stand). A number that is not there was not found in an official source: recht.js then says
// so and sends to the building office, it never guesses. docs/planer/klima.md
//   abstandsflaeche: faktor × height of the wall, at least min (m)     grenzbau: a low building may stand at the boundary: wand, laenge, gesamt (m)
//   schuppen: raum (m³) or flaeche (m²) without a permit, aussen (m³) outside the village     garage, pavillon, gewaechshaus: flaeche, raum     terrassendach: flaeche, tiefe
//   zaun: hoehe     becken: raum     aufschuettung: hoehe, flaeche         t text, p paragraph, q source, unsicher: what is not certain
/* prettier-ignore */
export const RECHTBAUTEN = {
  BW: {
    gesetz: 'LBO', stand: '2026-12-27',
    terrassendach: { flaeche: 30, t: 'Terrassenüberdachungen bis 30 m² sind verfahrensfrei, Dachterrassen und deren Überdachungen nicht; Bedingungen wie die Lage beim Bauamt erfragen.', p: 'Anhang zu § 50 Abs. 1 Nr. 1 Buchst. l LBO', q: 'bauo', unsicher: 'Nur eine Abfrage der Handreichung, Wiedergabe teils unklar; Gesetzestext nicht geprüft.' },
    quellen: {
      bauo: { titel: 'Handreichung zur Reform der Landesbauordnung 2025, Stand 22.05.2025 (nicht der Gesetzestext)', url: 'https://mlw.baden-wuerttemberg.de/fileadmin/redaktion/m-mlw/intern/Dateien/03_Bauen-Wohnen/Baurecht/1_LBO/Handreichung_LBO-Reform_2025barrierefrei.pdf', herausgeber: 'Ministerium für Landesentwicklung und Wohnen Baden-Württemberg', stand: '2026-12-27' },
    },
  },
  BY: {
    gesetz: 'BayBO', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m; in Städten über 250 000 Einwohnern gilt oft die volle Wandhöhe.', p: 'Art. 6 Abs. 5 und 5a BayBO', q: 'bauo6' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 15, t: 'An der Grenze zulässig sind Garagen und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m mittlere Wandhöhe und 9 m Länge je Grenze, auf dem Grundstück zusammen höchstens 15 m.', p: 'Art. 6 Abs. 7 Nr. 1 BayBO', q: 'bauo6' },
    schuppen: { raum: 75, aussen: 20, t: 'Ohne Genehmigung: Gebäude bis 75 m³ Brutto-Rauminhalt, nicht im Außenbereich; dort nur bis 20 m³ ohne Aufenthaltsräume, Toiletten und Feuerstätten.', p: 'Art. 57 Abs. 1 Nr. 1 Buchst. a BayBO', q: 'bauo57' },
    garage: { flaeche: 50, t: 'Garagen und überdachte Stellplätze bis 50 m² ohne Genehmigung, nicht im Außenbereich.', p: 'Art. 57 Abs. 1 Nr. 1 Buchst. b BayBO', q: 'bauo57' },
    terrassendach: { flaeche: 30, t: 'Terrassenüberdachungen bis 30 m² Fläche ohne Genehmigung.', p: 'Art. 57 Abs. 1 Nr. 1 Buchst. g BayBO', q: 'bauo57' },
    zaun: { hoehe: 2, t: 'Mauern, Einfriedungen und Sichtschutzzäune bis 2 m Höhe ohne Genehmigung, nicht im Außenbereich.', p: 'Art. 57 Abs. 1 Nr. 7 Buchst. a BayBO', q: 'bauo57' },
    becken: { t: 'Schwimmbecken sind ohne Genehmigung, nicht im Außenbereich.', p: 'Art. 57 Abs. 1 Nr. 10 Buchst. a BayBO', q: 'bauo57' },
    aufschuettung: { flaeche: 500, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe und 500 m² Fläche ohne Genehmigung.', p: 'Art. 57 Abs. 1 Nr. 9 BayBO', q: 'bauo57' },
    quellen: {
      bauo57: { titel: 'Bayerische Bauordnung (BayBO), Art. 57 Verfahrensfreie Bauvorhaben', url: 'https://www.gesetze-bayern.de/Content/Pdf/BayBO-57?all=False', herausgeber: 'Freistaat Bayern (gesetze-bayern.de)', stand: '2026-12-27' },
      bauo6: { titel: 'Bayerische Bauordnung (BayBO), Art. 6 Abstandsflächen', url: 'https://www.gesetze-bayern.de/Content/Pdf/BayBO-6?all=False', herausgeber: 'Freistaat Bayern (gesetze-bayern.de)', stand: '2026-12-27' },
    },
  },
  BE: {
    gesetz: 'BauO Bln', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m; bei Gebäudeklassen 1 und 2 mit höchstens drei Geschossen genügen 3 m.', p: '§ 6 Abs. 5 BauO Bln', q: 'synopse' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 15, t: 'In den Abstandsflächen und an der Grenze zulässig: Garagen und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m mittlere Wandhöhe, je Grenze 9 m, Dachneigung höchstens 45°, je Grundstück zusammen 15 m.', p: '§ 6 Abs. 8 BauO Bln', q: 'synopse' },
    terrassendach: { flaeche: 30, t: 'Terrassenüberdachungen bis 30 m² Fläche sind verfahrensfrei.', p: '§ 61 Abs. 1 BauO Bln', q: 'leitfaden', unsicher: 'Nur einmal belegt (Leitfaden); Nummer, Buchstabe und zulässige Tiefe nicht geprüft.' },
    zaun: { hoehe: 2, t: 'Geschlossene Einfriedungen und Mauern bis 2 m gehen meist ohne Genehmigung; zur Straße im Vorgarten nennt Neukölln 1,25 m, durchbrochen. Im Einzelfall prüfen.', p: '§ 6 Abs. 8 und § 61 Abs. 1 BauO Bln', q: 'neukoelln', unsicher: 'Aus einem Bezirks-Merkblatt; § 61 im Wortlaut nicht gelesen.' },
    quellen: {
      synopse: { titel: 'Synopse zur Änderung der Bauordnung für Berlin (unverbindliche Arbeitshilfe)', url: 'https://www.berlin.de/sen/stadt/_assets/service/rechtsvorschriften/bereich-bauen/synopseaendbauobln_durchgeb.pdf', herausgeber: 'Senatsverwaltung Berlin', stand: '2026-12-27' },
      leitfaden: { titel: 'Leitfaden zum Baunebenrecht', url: 'https://www.berlin.de/sen/bauen/_assets/baurecht-und-bauplanung/bauaufsicht/leitfaden_baunebenrecht.pdf', herausgeber: 'Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen Berlin', stand: '2026-12-27' },
      neukoelln: { titel: 'Merkblatt Gartengestaltung in Neukölln (2026)', url: 'https://www.berlin.de/ba-neukoelln/politik-und-verwaltung/aemter/stadtentwicklungsamt/stadtplanung/planungsrechtliche-auskuenfte/20260907_merkblatt-gartengestaltung-in-neukoelln_einfache-sprache.pdf', herausgeber: 'Bezirksamt Neukölln von Berlin', stand: '2026-12-27' },
    },
  },
  BB: {
    gesetz: 'BbgBO', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m; bei Gebäudeklassen 1 und 2 mit höchstens drei Geschossen genügen 3 m.', p: '§ 6 Abs. 5 BbgBO', q: 'stand2023' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 15, t: 'In den Abstandsflächen und an der Grenze zulässig: Garagen und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m grenznahe Wandhöhe, je Grenze 9 m, Dachneigung höchstens 45°, je Grundstück zusammen 15 m.', p: '§ 6 Abs. 8 BbgBO', q: 'stand2023', unsicher: 'Aus dem Stand 2023 gelesen; die Änderung 2026 konnte nicht im Wortlaut geprüft werden.' },
    schuppen: { raum: 75, t: 'Ohne Baugenehmigung: Gebäude ohne Aufenthaltsräume, Toiletten oder Feuerstätten bis 75 m³ Brutto-Rauminhalt, nicht im Außenbereich; nicht für Garagen, Ställe und Verkaufsgebäude.', p: '§ 61 Abs. 1 (seit der Änderung 2026 Abs. 2) Nr. 1 Buchst. a BbgBO', q: 'stand2023' },
    gewaechshaus: { raum: 50, t: 'Gewächshäuser bis 50 m³ Brutto-Rauminhalt ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 (seit der Änderung 2026 Abs. 2) Nr. 1 Buchst. f BbgBO', q: 'stand2023', unsicher: 'Aus dem Stand 2023 gelesen; die Änderung 2026 konnte nicht im Wortlaut geprüft werden.' },
    garage: { wand: 3, flaeche: 50, t: 'Garagen, Carports und Fahrradabstellplätze bis 3 m mittlere Wandhöhe und 50 m² Brutto-Grundfläche je Grundstück ohne Genehmigung, nicht im Außenbereich. Im Bebauungsplangebiet gibt es eine weitergehende Regel (Buchst. c).', p: '§ 61 Abs. 1 (seit der Änderung 2026 Abs. 2) Nr. 1 Buchst. d BbgBO', q: 'stand2023', unsicher: 'Aus dem Stand 2023 gelesen; die Änderung 2026 konnte nicht im Wortlaut geprüft werden.' },
    terrassendach: { flaeche: 30, tiefe: 4, t: 'Terrassenüberdachungen bis 30 m² Fläche und 4 m Tiefe ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 (seit der Änderung 2026 Abs. 2) Nr. 1 Buchst. j BbgBO', q: 'stand2023', unsicher: 'Aus dem Stand 2023 gelesen; die Änderung 2026 konnte nicht im Wortlaut geprüft werden.' },
    quellen: {
      bauo: { titel: 'Brandenburgische Bauordnung (BbgBO), Fassung vom 15. November 2018, zuletzt geändert durch Gesetz vom 29. Juni 2026 (GVBl. I Nr. 20)', url: 'https://bravors.brandenburg.de/gesetze/bbgbo_2016', herausgeber: 'Land Brandenburg (BRAVORS)', stand: '2026-12-27' },
      stand2023: { titel: 'BbgBO mit markierten Änderungen, Bearbeitungsstand 19. Oktober 2023', url: 'https://mil.brandenburg.de/sixcms/media.php/9/BbgBO_Aenderungen_markiert-b.pdf', herausgeber: 'Ministerium für Infrastruktur und Landesplanung Brandenburg', stand: '2026-12-27' },
    },
  },
  HB: {
    gesetz: 'BremLBO 2024', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m.', p: '§ 6 Abs. 6 BremLBO', q: 'bauo' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 18, t: 'An die Grenze dürfen Garagen, Carports, Stellplätze und Gebäude ohne Aufenthaltsräume oder Feuerstätten bis 3 m mittlere Wandhöhe, je Grenze höchstens 9 m, auf dem Grundstück zusammen höchstens 18 m.', p: '§ 6 Abs. 8 BremLBO', q: 'bauo' },
    quellen: {
      bauo: { titel: 'Bremische Landesbauordnung vom 29.05.2024 – geprüft am Gesetzentwurf Drs. 21/449 der Bürgerschaft; spätere Änderungen nicht geprüft', url: 'https://static.bremische-buergerschaft.de/drs_abo/2024-05-16_Drs-21-449_d25a3.pdf', herausgeber: 'Bremische Bürgerschaft', stand: '2026-12-27' },
    },
  },
  HH: {
    gesetz: 'HBauO 2025', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 2.5, t: 'Gebäude halten 0,4 H Abstand, mindestens 2,50 m (in Gewerbe- und Industriegebieten 0,2 H, mindestens 2,50 m); ein Bebauungsplan kann anderes festsetzen.', p: '§ 6 Abs. 5 HBauO', q: 'bauo' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 15, t: 'An die Grenze dürfen Garagen und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m mittlere Wandhöhe, je Grenze höchstens 9 m, auf dem Grundstück zusammen höchstens 15 m.', p: '§ 6 Abs. 8 HBauO', q: 'bauo' },
    quellen: {
      bauo: { titel: 'Hamburgische Bauordnung vom 06.01.2025 (Neuerlass, anzuwenden seit 01.01.2026), nichtamtliche Lesefassung; spätere Änderungen nicht geprüft', url: 'https://www.hamburg.de/resource/blob/1120174/a1f3778eb712e7a95605fbc6872df915/hamburgische-bauordnung-hbauo-2025-nichtamtliche-lesefassung-data.pdf', herausgeber: 'Freie und Hansestadt Hamburg', stand: '2026-12-27' },
    },
  },
  HE: {
    gesetz: 'HBO 2018', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 2.5, t: 'Gebäude halten 0,4 H Abstand, mindestens 2,50 m (in Gewerbe- und Industriegebieten 0,2 H).', p: '§ 6 Abs. 5 HBO', q: 'bauo', unsicher: 'Nur eine Abfrage der amtlichen Broschüre; zweiter Beleg fehlt. Besonders das Mindestmaß prüfen: frühere Fassungen nannten 3 m.' },
    grenzbau: { wand: 3, gesamt: 15, t: 'An der Grenze (oder mit mindestens 1 m Abstand): u. a. Garagen mit Abstellraum und untergeordnete Abstellgebäude bis 3 m mittlere Wandhöhe und 25 m² Wandfläche je Grenze; Grenzbebauung insgesamt höchstens 15 m.', p: '§ 6 Abs. 10 HBO', q: 'bauo', unsicher: 'Nur eine Abfrage der amtlichen Broschüre; zweiter Beleg fehlt.' },
    quellen: {
      bauo: { titel: 'Hessische Bauordnung, Lesefassung der Broschüre Stand Oktober 2025, mit dem Dritten Änderungsgesetz (GVBl. 2025 Nr. 66, in Kraft 14.10.2025)', url: 'https://wirtschaft.hessen.de/sites/wirtschaft.hessen.de/files/2025-11/hbo_broschuere_stand_oktober_2025-baupaket_i_2.pdf', herausgeber: 'Hessisches Ministerium für Wirtschaft, Energie, Verkehr, Wohnen und ländlichen Raum', stand: '2026-12-27' },
    },
  },
  MV: {
    gesetz: 'LBauO M-V', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten mindestens 3 m Abstand (Gebäudeklassen 1 bis 3; sonst je nach Fall 0,4 H, mindestens 3 m).', p: '§ 6 Abs. 5 LBauO M-V', q: 'entwurf', unsicher: 'Gelesen aus Gesetzentwurf und Ausschussempfehlung 2026; Beschluss und verkündete Fassung (vermutlich GVOBl. M-V Nr. 16 vom 11. Juni 2026) konnten nicht geprüft werden.' },
    schuppen: { wand: 3, flaeche: 40, t: 'Ohne Baugenehmigung: Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m mittlere Wandhöhe und 40 m² Brutto-Grundfläche, nicht im Außenbereich; eingeschossige Gebäude sonst bis 10 m².', p: '§ 61 Abs. 1 Nr. 1 Buchst. a und b LBauO M-V', q: 'entwurf', unsicher: 'Gelesen aus Gesetzentwurf und Ausschussempfehlung 2026; Beschluss und verkündete Fassung (vermutlich GVOBl. M-V Nr. 16 vom 11. Juni 2026) konnten nicht geprüft werden.' },
    terrassendach: { flaeche: 40, t: 'Terrassenüberdachungen bis 40 m² Fläche ohne Genehmigung; eine Tiefe ist nicht genannt.', p: '§ 61 Abs. 1 Nr. 1 Buchst. g LBauO M-V', q: 'ausschuss', unsicher: 'Gelesen aus Gesetzentwurf und Ausschussempfehlung 2026; Beschluss und verkündete Fassung (vermutlich GVOBl. M-V Nr. 16 vom 11. Juni 2026) konnten nicht geprüft werden.' },
    zaun: { hoehe: 2, t: 'Mauern und Einfriedungen bis 2 m Höhe ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 7 Buchst. a LBauO M-V', q: 'entwurf', unsicher: 'Gelesen aus Gesetzentwurf und Ausschussempfehlung 2026; Beschluss und verkündete Fassung (vermutlich GVOBl. M-V Nr. 16 vom 11. Juni 2026) konnten nicht geprüft werden.' },
    becken: { raum: 100, t: 'Schwimmbecken bis 100 m³ Beckeninhalt ohne Genehmigung, nicht im Außenbereich; Wasserbecken bis 100 m³.', p: '§ 61 Abs. 1 Nr. 10 Buchst. a und Nr. 6 Buchst. f LBauO M-V', q: 'entwurf', unsicher: 'Gelesen aus Gesetzentwurf und Ausschussempfehlung 2026; Beschluss und verkündete Fassung (vermutlich GVOBl. M-V Nr. 16 vom 11. Juni 2026) konnten nicht geprüft werden.' },
    aufschuettung: { flaeche: 30, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe oder Tiefe und 30 m² Grundfläche (im Außenbereich 300 m²) ohne Genehmigung.', p: '§ 61 Abs. 1 Nr. 9 LBauO M-V', q: 'entwurf', unsicher: 'Gelesen aus Gesetzentwurf und Ausschussempfehlung 2026; Beschluss und verkündete Fassung (vermutlich GVOBl. M-V Nr. 16 vom 11. Juni 2026) konnten nicht geprüft werden.' },
    quellen: {
      entwurf: { titel: 'Gesetzentwurf zur Änderung der LBauO M-V, Landtags-Drucksache 8/5681 (Neufassung § 61)', url: 'https://www.dokumentation.landtag-mv.de/parldok/dokument/68905', herausgeber: 'Landtag Mecklenburg-Vorpommern', stand: '2026-12-27' },
      ausschuss: { titel: 'Beschlussempfehlung Drucksache 8/6500 vom 28. April 2026', url: 'https://www.dokumentation.landtag-mv.de/parldok/dokument/71151', herausgeber: 'Landtag Mecklenburg-Vorpommern', stand: '2026-12-27' },
    },
  },
  NI: {
    gesetz: 'NBauO', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand zur Grenze, mindestens 3 m (in Gewerbe- und Industriegebieten weniger).', p: '§ 5 Abs. 2 NBauO', q: 'faq' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 15, t: 'Garagen und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m Höhe dürfen an die Grenze oder bis auf 1 m heran, je Grenze auf höchstens 9 m, auf dem ganzen Grundstück höchstens 15 m.', p: '§ 5 Abs. 8 Sätze 4 und 5 NBauO', q: 'helmstedt', unsicher: 'Der Gesetzestext der geltenden Fassung von § 5 Abs. 8 war nicht abrufbar. 9 m und 15 m stehen im Merkblatt des Landkreises und in den älteren Gesetzesfassungen (bis 2023), 3 m Höhe nur so in den älteren Fassungen und dem Merkblatt.' },
    schuppen: { raum: 75, aussen: 40, t: 'Ohne Baugenehmigung: Gebäude ohne Aufenthaltsräume, Toiletten und Feuerstätten bis 75 m³ Brutto-Rauminhalt, im Außenbereich bis 40 m³.', p: 'Anhang NBauO Nr. 1.1', q: 'bauo' },
    garage: { wand: 3, flaeche: 60, t: 'Garagen ohne Baugenehmigung bis zusammen 60 m² Grundfläche je Baugrundstück und bis 3 m Höhe; weitere Bedingungen (z. B. Lage) im Anhang prüfen.', p: 'Anhang NBauO Nr. 1.2', q: 'bauo', unsicher: 'Ob Carports genau so zählen und ob die Nummer im Außenbereich gilt, wurde nicht am Wortlaut geprüft.' },
    terrassendach: { flaeche: 40, t: 'Terrassenüberdachungen bis 40 m² Grundfläche brauchen keine Baugenehmigung; eine Höchsttiefe nennt der Anhang nicht. Abstände zur Grenze gelten trotzdem.', p: 'Anhang NBauO Nr. 1.8', q: 'bauo' },
    zaun: { hoehe: 2, t: 'Einfriedungen bis 2 m Höhe über Gelände sind ohne Baugenehmigung; Bebauungsplan, Satzung und Nachbarrecht können weniger erlauben.', p: 'Anhang NBauO Nr. 6.1', q: 'bauo', unsicher: 'Zusätze der Nummer (z. B. Außenbereich) wurden nicht vollständig abgerufen.' },
    becken: { raum: 100, t: 'Wasserbecken bis 100 m³ Inhalt sind ohne Baugenehmigung; im Außenbereich nur als Nebenanlage eines nahen Gebäudes.', p: 'Anhang NBauO Nr. 9.6', q: 'bauo' },
    aufschuettung: { hoehe: 3, t: 'Selbstständige Aufschüttungen und Abgrabungen bis 3 m Höhe oder Tiefe sind ohne Baugenehmigung; im Außenbereich zusätzlich höchstens 300 m² Fläche.', p: 'Anhang NBauO Nr. 7.1', q: 'bauo' },
    quellen: {
      bauo: { titel: 'Niedersächsische Bauordnung (NBauO), Anhang „Verfahrensfreie Baumaßnahmen“, Fassung ab 01.07.2025 (NI-VORIS)', url: 'https://voris.wolterskluwer-online.de/browse/document/7fae4c92-7f76-39ab-91af-07e1f8e825ce', herausgeber: 'Land Niedersachsen (NI-VORIS)', stand: '2026-12-27' },
      faq: { titel: 'Fragen / Antworten zur NBauO, Stand 11.07.2025', url: 'https://www.mw.niedersachsen.de/download/219554/FAQ-Katalog_NBauO.pdf', herausgeber: 'Niedersächsisches Wirtschaftsministerium (Oberste Bauaufsicht)', stand: '2026-12-27' },
      helmstedt: { titel: 'Merkblatt Grenzbebauung', url: 'https://www.landkreis-helmstedt.de/downloads/datei/YjM2NWE4ZGRlMDFmZTQwM1ZjRDhDOW5qN1g3dS9MUXpxcWlHcFNFdlkwd0d3cmtjVjJMV1Rab0toUEx4L1hWUk9NaW9QdUNGTXVDN1FCdzVYRVpRTGl5MnNnSHJNOEtKOFlXLzErbk5MdkJJc2hRd3dDUVp3MDNMMVJuUWw3alFPendoR2MwdWppVXludzVz', herausgeber: 'Landkreis Helmstedt', stand: '2026-12-27' },
    },
  },
  NW: {
    gesetz: 'BauO NRW 2018', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m; bei Wohnhäusern bis drei Geschosse (Gebäudeklasse 1 und 2) genügen 3 m, in Gewerbegebieten weniger.', p: '§ 6 Abs. 5 BauO NRW 2018', q: 'synopse' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 18, t: 'Ohne Abstand an die Grenze dürfen Garagen (auch mit Abstellraum) und Gebäude bis 30 m³ ohne Aufenthaltsräume, jeweils bis 3 m mittlere Wandhöhe; je Nachbargrenze höchstens 9 m, auf dem Grundstück zusammen höchstens 18 m.', p: '§ 6 Abs. 8 BauO NRW 2018', q: 'synopse' },
    schuppen: { raum: 75, t: 'Ohne Baugenehmigung: Gebäude bis 75 m³ Brutto-Rauminhalt ohne Aufenthaltsräume, Ställe, Toiletten oder Feuerstätten; im Außenbereich nur für land- oder forstwirtschaftliche Betriebe. An der Grenze gilt die kleinere 30-m³-Regel.', p: '§ 62 Abs. 1 Satz 1 Nr. 1 Buchst. a BauO NRW 2018', q: 'bornheim' },
    garage: { wand: 3, flaeche: 50, t: 'Garagen und überdachte Stellplätze (Carports) sind seit 01.09.2026 ohne Genehmigung bis 50 m² Brutto-Grundfläche und 3 m mittlere Wandhöhe, nicht im Außenbereich.', p: '§ 62 Abs. 1 Satz 1 Nr. 1 Buchst. b BauO NRW 2018', q: 'aend2026' },
    terrassendach: { flaeche: 30, tiefe: 4.5, t: 'Terrassenüberdachungen bis 30 m² Fläche und 4,50 m Tiefe brauchen keine Baugenehmigung.', p: '§ 62 Abs. 1 Satz 1 Nr. 1 Buchst. g BauO NRW 2018', q: 'bornheim' },
    zaun: { hoehe: 2, t: 'Mauern, Stützmauern und Einfriedungen bis 2 m Höhe sind ohne Genehmigung, nicht im Außenbereich; Bebauungsplan und Nachbarrecht können weniger erlauben.', p: '§ 62 Abs. 1 Satz 1 Nr. 7 Buchst. a BauO NRW 2018', q: 'bornheim' },
    becken: { raum: 100, t: 'Schwimmbecken bis 100 m³ Beckeninhalt (auch mit luftgetragener Überdachung) sind ohne Genehmigung, nicht im Außenbereich.', p: '§ 62 Abs. 1 Satz 1 Nr. 10 Buchst. a BauO NRW 2018', q: 'bornheim' },
    aufschuettung: { flaeche: 30, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe oder Tiefe und 30 m² Grundfläche sind ohne Genehmigung (im Außenbereich bis 400 m²).', p: '§ 62 Abs. 1 Satz 1 Nr. 9 BauO NRW 2018', q: 'bornheim', unsicher: 'Nur aus dem Auszug der Stadt Bornheim; ob Höhe und Fläche beide zugleich einzuhalten sind, am Gesetzestext prüfen.' },
    quellen: {
      bauo: { titel: 'Bauordnung für das Land Nordrhein-Westfalen (Landesbauordnung 2018), zuletzt geändert durch Gesetz vom 21.07.2026 (GV. NRW. S. 537), in Kraft seit 01.09.2026', url: 'https://recht.nrw.de/lrgv/gesetz/01092026-landesbauordnung-2018-bauo-nrw-2018/', herausgeber: 'Land Nordrhein-Westfalen (recht.nrw.de)', stand: '2026-12-27' },
      aend2026: { titel: 'Gesetz zur Änderung der BauO NRW 2018 vom 21.07.2026, GV. NRW. 2026 S. 537', url: 'https://recht.nrw.de/gvnrw/2026-s537', herausgeber: 'Land Nordrhein-Westfalen (recht.nrw.de)', stand: '2026-12-27' },
      synopse: { titel: 'Synopse: Zweites Gesetz zur Änderung der BauO NRW (Stand 01.01.2024)', url: 'https://www.mhkbd.nrw/system/files/media/document/file/2024-01-06-mhkbd-bauonrw-synopse-1.1.2024-dina4.pdf', herausgeber: 'MHKBD NRW', stand: '2026-12-27' },
      bornheim: { titel: 'Auszug § 62 BauO NRW 2018 (Stand vor der Änderung 2026)', url: 'https://www.bornheim.de/fileadmin/dokumente/_wirtschaft-bauen/bauen/___62_BauO_NRW_2018.pdf', herausgeber: 'Stadt Bornheim', stand: '2026-12-27' },
    },
  },
  RP: {
    gesetz: 'LBauO', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m.', p: '§ 8 Abs. 6 LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    grenzbau: { wand: 3.2, laenge: 12, gesamt: 18, t: 'Ohne Abstand an die Grenze: Garagen ohne Feuerstätte und Gebäude ohne Aufenthaltsraum bis 3,20 m mittlere Wandhöhe, 12 m je Grenze, zusammen 18 m; Dachneigung bis 45°, Giebel bis 4 m.', p: '§ 8 Abs. 9 LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    schuppen: { raum: 50, aussen: 10, t: 'Ohne Genehmigung: Gebäude bis 50 m³ umbauten Raum, im Außenbereich bis 10 m³, ohne Aufenthaltsraum, Toilette und Feuerstätte.', p: '§ 62 Abs. 1 Nr. 1 Buchst. a LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    garage: { wand: 3.2, flaeche: 50, t: 'Garagen und überdachte Stellplätze bis 50 m² Grundfläche und 3,20 m mittlerer Wandhöhe (Firsthöhe bei Giebeln bis 4 m); weitere Bedingungen beim Bauamt erfragen.', p: '§ 62 Abs. 1 Nr. 1 Buchst. f LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    terrassendach: { raum: 50, t: 'Unbeheizte Anbauten wie Terrassenüberdachungen bis 50 m³ umbauten Raum an Wohngebäuden der Gebäudeklassen 1 bis 3; eine Grenze in m² oder Tiefe ist hier nicht genannt.', p: '§ 62 Abs. 2 Nr. 2 LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    becken: { raum: 100, t: 'Wasserbecken im Freien bis 100 m³ Rauminhalt sind genehmigungsfrei, nicht im Außenbereich.', p: '§ 62 Abs. 1 Nr. 5 Buchst. a LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    aufschuettung: { flaeche: 300, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe oder Tiefe und 300 m² Grundfläche sind genehmigungsfrei.', p: '§ 62 Abs. 1 Nr. 11 Buchst. a LBauO', q: 'bauo', unsicher: 'Nur eine Abfrage einer nichtamtlichen Lesefassung (Synopse des Ministeriums); zweiter Beleg fehlt.' },
    quellen: {
      bauo: { titel: 'Synopse zur Landesbauordnung Rheinland-Pfalz mit den Änderungen vom 22.09.2025 und zuletzt 19.11.2025 (GVBl. S. 672), nichtamtliche Fassung', url: 'https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Baurecht_und_Bautechnik/Bauvorschriften/Bauordnungsrecht/Synopse_mit_unterschiedlichen_Inkrafttretenszeitpunkten_2.0.pdf', herausgeber: 'Ministerium der Finanzen Rheinland-Pfalz', stand: '2026-12-27' },
    },
  },
  SL: {
    gesetz: 'LBO Saarland', stand: '2026-12-27',
    schuppen: { raum: 75, t: 'Ohne Genehmigung: eingeschossige Gebäude bis 75 m³ Brutto-Rauminhalt, nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 1 Buchst. a LBO', q: 'abschrift' },
    garage: { wand: 3, flaeche: 36, t: 'Garagen, überdachte Stellplätze und Fahrradgebäude bis 36 m² Grundfläche und 3 m mittlere Wandhöhe ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 1 Buchst. b LBO', q: 'abschrift' },
    zaun: { hoehe: 2, t: 'Einfriedungen, Sichtschutzwände und Stützmauern bis 2 m Höhe ohne Genehmigung, Einfriedungen nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 7 LBO', q: 'abschrift' },
    becken: { t: 'Schwimmbecken sind ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 8 Buchst. b LBO', q: 'abschrift' },
    aufschuettung: { flaeche: 36, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe und 36 m² Grundfläche ohne Genehmigung, im Außenbereich bis 300 m².', p: '§ 61 Abs. 1 Nr. 12 Buchst. h LBO', q: 'abschrift' },
    pergola: { t: 'Pergolen gehören zur Gartenausstattung und brauchen keine Genehmigung.', p: '§ 61 Abs. 1 Nr. 8 Buchst. a LBO', q: 'abschrift' },
    quellen: {
      abschrift: { titel: 'Landesbauordnung Saarland (LBO), § 61 Verfahrensfreie Vorhaben (Gesetzestext, Abschrift)', url: 'https://gesetze.co/SL/LBO/61', herausgeber: 'gesetze.co (nicht amtlich)', stand: '2026-12-27' },
    },
  },
  SN: {
    gesetz: 'SächsBO', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m; bei Wohngebäuden der Gebäudeklassen 1 und 2 mit höchstens drei Geschossen genügen 3 m.', p: '§ 6 Abs. 5 SächsBO', q: 'bauo' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 15, t: 'An der Grenze zulässig: Garagen mit Abstellraum und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m mittlere Wandhöhe, je Grenze 9 m, je Grundstück insgesamt 15 m.', p: '§ 6 Abs. 8 SächsBO', q: 'bauo' },
    schuppen: { raum: 75, t: 'Ohne Baugenehmigung: Gebäude bis 75 m³ Brutto-Rauminhalt, nicht im Außenbereich. Üblich ist zusätzlich: ohne Aufenthaltsraum, Toilette und Feuerstätte.', p: '§ 61 Abs. 1 Nr. 1 Buchst. a SächsBO', q: 'bauo', unsicher: 'Die Bedingungen (Aufenthaltsraum, Toilette, Feuerstätte) wurden im Wortlaut nicht gelesen.' },
    garage: { wand: 3, flaeche: 50, t: 'Garagen, überdachte Stellplätze (Carports) und Fahrradabstellplätze bis 3 m mittlere Wandhöhe und 50 m² Brutto-Grundfläche je Grundstück ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 1 Buchst. b SächsBO', q: 'bauo' },
    terrassendach: { flaeche: 30, tiefe: 3, t: 'Terrassenüberdachungen bis 30 m² Fläche und 3 m Tiefe ohne Genehmigung.', p: '§ 61 Abs. 1 Nr. 1 Buchst. g SächsBO', q: 'bauo' },
    zaun: { hoehe: 2, t: 'Mauern und Einfriedungen bis 2 m Höhe ohne Genehmigung, nicht im Außenbereich.', p: '§ 61 Abs. 1 Nr. 7 Buchst. a SächsBO', q: 'bauo' },
    becken: { raum: 100, t: 'Schwimmbecken bis 100 m³ Beckeninhalt ohne Genehmigung, nicht im Außenbereich; sonstige Wasserbecken bis 100 m³.', p: '§ 61 Abs. 1 Nr. 10 Buchst. a und Nr. 6 Buchst. g SächsBO', q: 'bauo' },
    aufschuettung: { flaeche: 30, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe oder Tiefe und 30 m² Grundfläche (im Außenbereich 300 m²) ohne Genehmigung.', p: '§ 61 Abs. 1 Nr. 9 SächsBO', q: 'bauo' },
    quellen: {
      bauo: { titel: 'Sächsische Bauordnung (SächsBO), Fassung der Bekanntmachung vom 11. Mai 2016, rechtsbereinigt mit Stand 23. Dezember 2026 (letzte Änderung laut Portal: 25. November 2026, SächsGVBl. S. 420)', url: 'https://www.revosax.sachsen.de/vorschrift/1779-SaechsBO', herausgeber: 'Sächsische Staatskanzlei (REVOSax)', stand: '2026-12-27' },
    },
  },
  ST: {
    gesetz: 'BauO LSA', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten in der Regel 0,4 H Abstand, mindestens 3 m.', p: '§ 6 Abs. 5 BauO LSA', q: 'alt', unsicher: 'Aus veralteter Lesefassung; 0,4 H auch in der Begründung Drs. 8/2672 (2023) genannt, 3 m nicht an neuer Fassung geprüft.' },
    quellen: {
      alt: { titel: 'Nichtamtliche Lesefassung der BauO LSA (auf Basis des Gesetzes vom 20. Dezember 2005; veraltet)', url: 'https://www.merseburg.de/datei/download/id/13872,1055/bauordnung_sachsen_anhalt.pdf', herausgeber: 'Stadt Merseburg', stand: '2026-12-27' },
    },
  },
  SH: {
    gesetz: 'LBO Schleswig-Holstein', stand: '2026-12-27',
    abstandsflaeche: { min: 3, t: 'Gebäude halten in der Regel mindestens 3 m Abstand zur Grenze, höhere Gebäude mehr; den Höhenfaktor bitte in § 6 LBO nachsehen.', p: '§ 6 LBO', q: 'garagen', unsicher: 'Faktor nicht an einer amtlichen Quelle belegt; die 3 m sind aus den Merkblättern (Grenzbereich bis 3 m) abgeleitet.' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 18, t: 'Garagen, Carports und Abstellräume ohne Aufenthaltsräume und Feuerstätten dürfen mit bis zu 3 m mittlerer Wandhöhe an die Grenze, je Grenze höchstens 9 m und zusammen mit Solaranlagen höchstens 18 m.', p: '§ 6 Abs. 8 LBO', q: 'neben', unsicher: 'Die Gesamtlänge 18 m steht nur im Merkblatt Nebenanlagen; der Gesetzestext war nicht abrufbar.' },
    schuppen: { raum: 30, aussen: 10, t: 'Ohne Baugenehmigung: Gebäude ohne Aufenthaltsraum, Toilette und Feuerstätte bis 30 m³ Brutto-Rauminhalt, im Außenbereich nur bis 10 m³.', p: '§ 61 Abs. 1 Nr. 1 Buchst. a LBO', q: 'vorhaben' },
    garage: { wand: 3, flaeche: 30, t: 'Garagen und überdachte Stellplätze (Carports) sind ohne Genehmigung bis 30 m² Brutto-Grundfläche und 3 m mittlere Wandhöhe.', p: '§ 61 Abs. 1 Nr. 1 Buchst. b LBO', q: 'garagen', unsicher: 'Aus den Merkblättern ohne Datum; eine jüngere Gesetzesänderung ließ sich nicht ausschließen.' },
    terrassendach: { flaeche: 30, tiefe: 3, t: 'Überdachungen ebenerdiger Terrassen sind ohne Genehmigung bis 30 m² Fläche und 3 m Tiefe; mit Seitenwänden gilt das nicht mehr.', p: '§ 61 Abs. 1 Nr. 1 LBO', q: 'vorhaben' },
    zaun: { hoehe: 2, t: 'Mauern und geschlossene Einfriedungen bis 2 m Höhe sind ohne Genehmigung, nicht im Außenbereich; der Bebauungsplan kann weniger erlauben.', p: '§ 61 Abs. 1 Nr. 7 Buchst. a LBO', q: 'neben' },
    aufschuettung: { raum: 30, flaeche: 1000, t: 'Selbstständige Aufschüttungen und Abgrabungen sind ohne Genehmigung, wenn die Fläche höchstens 1000 m² und die Menge höchstens 30 m³ beträgt.', p: '§ 61 Abs. 1 Nr. 9 LBO', q: 'vorhaben' },
    quellen: {
      bauo: { titel: 'Landesbauordnung für das Land Schleswig-Holstein (LBO) – amtlicher Volltext; beim Erstellen nicht abrufbar, Änderungsstand daher nicht geprüft', url: 'https://www.gesetze-rechtsprechung.sh.juris.de/bssh/document/jlr-NNLSH00002BBDNN00000000082', herausgeber: 'Land Schleswig-Holstein', stand: '2026-12-27' },
      neben: { titel: 'Merkblatt verfahrensfreie Nebenanlagen (ohne Datum)', url: 'https://www.kiel.de/de/politik_verwaltung/service/_zustaendigkeitsfinder/amt_fuer_bauordnung/merkblatt_kiel_bauordnungsamt_verfahrensfreie_nebenanlagen.pdf', herausgeber: 'Landeshauptstadt Kiel, Bauordnungsamt', stand: '2026-12-27' },
      vorhaben: { titel: 'Merkblatt verfahrensfreie Bauvorhaben (ohne Datum)', url: 'https://www.kiel.de/de/politik_verwaltung/service/_zustaendigkeitsfinder/amt_fuer_bauordnung/merkblatt_kiel_bauordnungsamt_verfahrensfreie_bauvorhaben.pdf', herausgeber: 'Landeshauptstadt Kiel, Bauordnungsamt', stand: '2026-12-27' },
      garagen: { titel: 'Merkblatt verfahrensfreie Garagen und Carports (ohne Datum)', url: 'https://www.kiel.de/de/politik_verwaltung/service/_zustaendigkeitsfinder/amt_fuer_bauordnung/merkblatt_kiel_bauordnungsamt_verfahrensfreie_garagen_carports.pdf', herausgeber: 'Landeshauptstadt Kiel, Bauordnungsamt', stand: '2026-12-27' },
    },
  },
  TH: {
    gesetz: 'ThürBO 2024', stand: '2026-12-27',
    abstandsflaeche: { faktor: 0.4, min: 3, t: 'Gebäude halten 0,4 H Abstand, mindestens 3 m; bei Gebäudeklassen 1 und 2 mit höchstens drei Geschossen genügen 3 m.', p: '§ 6 Abs. 5 ThürBO', q: 'entwurf', unsicher: 'Entwurf 2024 und Erfurter Merkblatt (alte Fassung) stimmen überein; verkündete Fassung nicht gelesen.' },
    grenzbau: { wand: 3, laenge: 9, gesamt: 18, t: 'An der Grenze zulässig: Garagen und Gebäude ohne Aufenthaltsräume und Feuerstätten bis 3 m mittlere Wandhöhe, je Grenze 9 m, je Grundstück zusammen 18 m.', p: '§ 6 Abs. 7 ThürBO', q: 'entwurf', unsicher: 'Entwurf 2024 und Erfurter Merkblatt (alte Fassung) stimmen überein; verkündete Fassung nicht gelesen.' },
    schuppen: { flaeche: 30, t: 'Ohne Genehmigung: eingeschossige Gebäude bis 30 m² Grundfläche, nicht im Außenbereich.', p: '§ 63 Abs. 1 Nr. 1 Buchst. a ThürBO', q: 'abschrift' },
    garage: { wand: 3, flaeche: 60, t: 'Garagen, Carports und Fahrradunterstände bis 60 m² Grundfläche und 3 m mittlere Wandhöhe ohne Genehmigung, nicht im Außenbereich.', p: '§ 63 Abs. 1 Nr. 1 ThürBO', q: 'abschrift' },
    terrassendach: { flaeche: 30, tiefe: 4, t: 'Terrassenüberdachungen bis 30 m² Fläche und 4 m Tiefe ohne Genehmigung.', p: '§ 63 Abs. 1 Nr. 1 ThürBO', q: 'abschrift' },
    zaun: { hoehe: 2, t: 'Mauern, Stützmauern und Einfriedungen bis 2 m Höhe ohne Genehmigung, nicht im Außenbereich.', p: '§ 63 Abs. 1 Nr. 7 Buchst. a ThürBO', q: 'abschrift' },
    becken: { raum: 100, t: 'Schwimmbecken bis 100 m³ Beckeninhalt ohne Genehmigung, nicht im Außenbereich.', p: '§ 63 Abs. 1 Nr. 10 Buchst. a ThürBO', q: 'abschrift' },
    aufschuettung: { flaeche: 30, hoehe: 2, t: 'Aufschüttungen und Abgrabungen bis 2 m Höhe und 30 m² Grundfläche ohne Genehmigung, im Außenbereich bis 300 m².', p: '§ 63 Abs. 1 Nr. 9 ThürBO', q: 'abschrift' },
    pergola: { t: 'Eine Pergola ohne Dach zählt zu den unbedeutenden Anlagen und braucht keine Genehmigung.', p: '§ 63 Abs. 1 Nr. 15 Buchst. e ThürBO', q: 'abschrift' },
    quellen: {
      entwurf: { titel: 'Entwurf Thüringer Bauordnung, Landtags-Drucksache 7/9641 (Neufassung 2024)', url: 'https://parldok.thueringer-landtag.de/ParlDok/dokument/96285/thueringer_bauordnung_thuerbo.pdf', herausgeber: 'Thüringer Landtag', stand: '2026-12-27' },
      abschrift: { titel: 'Thüringer Bauordnung (ThürBO), § 63 Verfahrensfreie Bauvorhaben (Gesetzestext, Abschrift)', url: 'https://gesetze.co/TH/Th%C3%BCrBO/63', herausgeber: 'gesetze.co (nicht amtlich)', stand: '2026-12-27' },
    },
  },
};
