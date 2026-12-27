"""Words of the other garden in the sentences of the kept modules (naht.py adds WORTE and SEITE to its own): who lives there, what its buildings are called, its village, shop and
office, what is true of its ground only – and where the program speaks to a family, it speaks to one person here. viz3/test/planer_worte.py looks for what is left.

  satz(file, (what stands there, what stands there instead), …)     word for word, wherever it stands in the file, at least once
  wort(files, regular expression, instead)                          a pattern, in one file or several (with a * in the name), at least once in all of them
When a sentence changes in viz3/src, the planner's build stops and names the line here (bauen3d.py).
"""
import re

WORTE = []


def wort(dateien, muster, neu):
    WORTE.append((dateien, muster, neu))


def satz(datei, *paare):
    for alt, neu in paare: WORTE.append((datei, re.escape(alt), neu.replace('\\', '\\\\')))


# the garden's own name, as text without anything that could be markup; in a template string: IM(NAME)
NAME = "String((globalThis.GRUNDSTUECK || {}).name || 'Mein Garten').replace(/[<>&\"]/g, ' ')"
IM = lambda ausdruck: '${' + ausdruck + '}'

# ---------------- which garden it is ----------------
satz('gplan/gplan_model.js',
     ("['Pflanzplan Garten Ratscher' +", f"['Pflanzplan ' + {NAME} +"),
     ('(Ursprung: Südwestecke der Bodenplatte)', '(Ursprung: der Punkt, von dem aus das Grundstück gemessen ist)'),
     ('Einkaufsliste für die Baumschule Kammbach, Kloster Veßra', 'Einkaufsliste für die Baumschule'),
     ("'Garten Ratscher (Auenlehm, Tallage mit Spätfrost; Bodenwerte geschätzt)'", NAME),
     ('an der Kasse in Kloster Veßra', 'an der Kasse'))
satz('gplan/gplan.js',
     (' – ohne die Welt um Ratscher gibt es keine Baumschule zum Einkaufen.', '.'),
     ('-garten-ratscher.txt', '.txt'),
     ('<title>Garten Ratscher</title>', '<title>Pflanzliste</title>'))
satz('gbau/gb_modus.js', ('<p>Garten bei Ratscher · ', f'<p>{IM(NAME)} · '))
satz('gg/gg_gartenplan.js', ('<p>Garten bei Ratscher · ', f'<p>{IM(NAME)} · '))
satz('gg/gg_tagebuch_heft.js', ('<div class="d">Garten bei Ratscher</div>', f'<div class="d">{IM(NAME)}</div>'))
satz('gg/gg_heft.js', ("'Garten bei Ratscher'", NAME))
satz('gg/gg_buch_rein.js', ('`Ratscher · ', f'`{IM(NAME + ".slice(0, 40)")} · '))
satz('gbau/gb_projekte.js', ('Projekte nach Jahren – Garten bei Ratscher', 'Projekte nach Jahren'))
satz('boot/report.js', ('Pavillon Ratscher – Fehlerbericht', 'Gartenplaner – Fehlerbericht'))
satz('world/siteplan.js', (' – ganz hinaus bis Ratscher und ins Tal, „Karte“ statt Luftbild.', '.'))
satz('game/hud.js', ('wo sie über Ratscher wirklich steht', 'wo sie über deinem Garten wirklich steht'))
satz('time/clock.js', ('Leim, Öl und Räuchern brauchen Spielzeit. Beim Verleimen läuft die Uhr in Echtzeit – die offene Zeit des Leims ist echt. Sonne, Mond und Sterne stehen, wo sie über Ratscher zu dieser Stunde wirklich stehen. Nachts: auf das Tagesbett legen und bis zum Morgen schlafen.',
                       'Sonne, Mond und Sterne stehen, wo sie über deinem Garten zu dieser Stunde wirklich stehen.'))
satz('time/daynight.js', ('Die Sonne ist untergegangen. Im Pavillon gehen die Lampen an, die Werkstatt hat Licht mit Bewegungsmelder. Schlafen: auf das Tagesbett legen – oder über die Uhr oben rechts bis morgen warten.',
                          'Die Sonne ist untergegangen. Über die Uhr oben rechts kannst du bis morgen warten.'))
satz('wetter/wetter.js',
     ('Das Wetter ist wie gerade draußen in Ratscher (Open-Meteo).', 'Das Wetter ist wie gerade draußen an deinem Garten (Open-Meteo).'),
     ('Das Wetter ist das echte von Ratscher – ', 'Das Wetter ist das echte an deinem Garten – '),
     ('Wie gerade draußen in Ratscher (Open-Meteo)', 'Wie gerade draußen an deinem Garten (Open-Meteo)'))

# ---------------- its buildings ----------------
for d in ('gbau/gb_bestand.js', 'gbau/gb_umbau_rein.js'):
    satz(d, ("bungalow: 'Bungalow'", "bungalow: 'Haus'"), ("holzhaus: 'Holzhaus'", "holzhaus: 'Haus'"), ("washhouse: 'Waschhaus'", "washhouse: 'Nebengebäude'"))
satz('gg/gg_ideen.js', ("holzhaus: 'Holzhaus'", "holzhaus: 'Haus'"), ("bungalowN: 'Bungalow'", "bungalowN: 'Haus'"), ("bungalowS: 'Bungalow'", "bungalowS: 'Haus'"), ("washhouse: 'Waschhaus'", "washhouse: 'Nebengebäude'"))
satz('gbau/gb_blickrat.js', ('auf den Bungalow', 'auf das Haus'), ('auf das Holzhaus', 'auf das Haus'), ('auf das Waschhaus', 'auf das Nebengebäude'))
satz('gbau/gb_assistent.js', ("['m', 'des Bungalows']", "['n', 'des Hauses']"), ("['n', 'des Holzhauses']", "['n', 'des Hauses']"), ("['n', 'des Waschhauses']", "['n', 'des Nebengebäudes']"))
satz('vs/vs_waerme_haus.js', ("name: 'Bungalow'", "name: 'Haus'"), ("name: 'Holzhaus'", "name: 'Haus'"), ("name: 'Waschhaus'", "name: 'Nebengebäude'"))
satz('vs/vs_kern.js', ('Ofen im Bungalow', 'Ofen im Haus'))
satz('gg/gg_versorgung.js', ('Ofen im Bungalow', 'Ofen im Haus'))
satz('vs/vs_strom_budget.js', ('Kabel zu Holzhaus und Waschhaus, 26 m', 'Kabel zu den anderen Häusern, 26 m'))
satz('vs/vs_wasser_budget.js', ('Eine Bank mit Einsatz im Waschhaus.', 'Eine Bank mit Einsatz im Schuppen.'))
satz('vs/vs_wasser_werk.js', ('im Waschhaus oder Schuppen genügt', 'im Schuppen genügt'))
satz('gbau/gb_wg_plan.js', ('einen Platz im Bungalow.', 'einen Platz im Haus.'), ('Hauswand: Bretter auf Holzgerüst (Falko, 22.12.2026)', 'Hauswand: Bretter auf Holzgerüst'), )
wort('gbau/gb_wg_plan.js', r"(\{ text: 'Hauswand: Bretter auf Holzgerüst', art: )'gemessen'", r"\1'angenommen'")
satz('gbau/gb_regeln.js', ('an Bungalows gebaut', 'an niedrigen Häusern gebaut'), ('im Dezember in den Bungalow.', 'im Dezember ins Haus.'))
satz('gbau/gb_ideen_natur3.js', (' m bis zur Küche im Bungalow', ' m bis zur Küche'))
satz('gbau/gb_ideen_daten.js', ('Beete am Holzhaus', 'Beete am Haus'), ("        'klingenholz',\n", ''))
wort('gbau/gb_ideen*.js', r'm vom Bungalow', 'm vom Haus')
wort('gbau/gb_ideen_gaerten.js', r"^    hier: '.*',$", "    hier: '',")
wort('gbau/gb_ideen_daten.js', r'Werkhof Klingenholz|Klingenholz-Hof', 'Werkhof')
satz('gg/gg_fertig.js', ('title="Bungalow, Holzhaus, Waschhaus, Werkstatt, Garage und Carport tragen heute fünf Farben. ', 'title="'))
satz('gg/gg_schau.js', ('Der Bungalow ist nicht da.', 'Das Haus ist nicht da.'))
satz('gg/gg_gaeste_welt.js', ("name: 'Bungalow'", "name: 'Haus'"))
satz('gg/gg_ernte_kueche.js',
     ('Noch leer. Kräuter trocknen kopfüber unter dem Vordach vom Bungalow, Gläser stehen dort im Regal.', 'Noch leer. Getrocknete Kräuter und Eingemachtes stehen später hier.'),
     (' · Herd im Bungalow', ' · auf dem Herd'))
satz('gg/gg_kochen.js', ('Küche im Bungalow', 'Küche im Haus'), ('Küche im Wohnwagen', 'Küche im Wagen'))
satz('gg/gg_tagebuch_blick.js', ('z. B. Blick zum Bungalow', 'z. B. Blick zum Haus'))
satz('gg/gg_rahmen.js', ('umsetzen bretter klingenholz ', 'umsetzen bretter '))
# the large pavilion is an idea for that one garden; an open one to sit in stays in the shelves
wort('gbau/gb_modus.js', r'<button type="button" data-kat="pavillon"[^<]*</button>', '')
satz('gbau/gb_modus.js', ("pav ? 'Pavillon' : 'Bauten'", "'Bauten'"), ("pav ? 'Pavillon planen' : 'Bauten planen'", "'Bauten planen'"))

# ---------------- who lives there ----------------
satz('game/avatar.js', ("name: 'Falko'", "name: 'Jonas'"), ("name: 'Sarah'", "name: 'Lena'"), ("name: 'Christoph'", "name: 'Paul'"))
satz('core/save.js', ('Spielfigur (m Falko, f Sarah, c Christoph)', 'Spielfigur'))
for d in ('gg/gg_hand.js', 'gg/gg_schau_rein.js', 'gg/gg_schau_texte.js'):
    satz(d, ("name: 'Falko'", "name: 'Jonas'"), ("name: 'Christoph'", "name: 'Paul'"), ("name: 'Sarah'", "name: 'Lena'"), ("name: 'Ronald'", "name: 'Karl'"))
satz('gg/gg_schau_texte.js', ('Der Kranz hängt! Christoph, dein Spruch.', 'Der Kranz hängt! Paul, dein Spruch.'), ('Die Ziegen sind versorgt. Jetzt ihr.', 'Der Kaffee steht. Jetzt ihr.'))
satz('gg/gg_huelle_schau.js', ('Falko, Christoph, Sarah und Ronald bauen es', 'Vier Leute bauen es'))
satz('gg/gg_schau.js', ('Falko, Christoph, Sarah und Ronald bauen es auf', 'Vier Leute bauen es auf'))
satz('gg/gg_schau_ui.js', ('title="${ZU[k + 1]}: ${Q.namen(L.slice(0, k + 1))}', 'title="${ZU[k + 1]}'))  # „Zu zweit – etwa 12 Tage“, whoever they are
satz('gg/gg_schau_leben.js', ("'Hasso'", "'Bello'"))
satz('gg/gg_leben_rein.js', ("'Hasso'", "'Bello'"))
satz('tiere/tiere_hund.js', ("name: 'Hasso'", "name: 'Bello'"), ('title="Hasso läuft mit', 'title="Der Hund läuft mit'))
satz('tiere/tiere.js', ('Ronalds Ziegen – Hasso darf sie hüten, wenn er es gelernt hat.', 'Ziegen – der Hund darf sie hüten, wenn er es gelernt hat.'))
satz('game/play.js', ("'Mit ' + (w.name === 'hubert' ? 'Hubert' : 'Ronald') + ' sprechen'", "'Sprechen'"))
satz('gg/gg_kochen.js', ("L.push(k === 'hubert' ? 'Hubert' : 'Ronald');", "L.push('ein Nachbar');"))
satz('gbau/gb_gaeste_feste.js', ("name: 'Hubert'", "name: 'Heinz'"), ("name: 'Ronald'", "name: 'Karl'"))
satz('gg/gg_gaeste_fenster.js', ("'Hubert und Ronald', 'Die beiden Nachbarn kommen auch'", "'Nachbarn', 'Zwei Nachbarn kommen auch'"))

# ---------------- its nursery: no shop is named, none is asked ----------------
wort('gplan/gplan_model.js', r"' – ' \+\n\s*kammbach\(p\) \+\n\s*' – pflanzen '", "' – pflanzen '")
satz('gplan/gplan_model.js', ("'bei Kammbach: '", "'in der Baumschule: '"))
satz('gplan/gplan_rules.js', (" + '. ' + M.kammbach(p) + '.'", " + '.'"))
satz('gplan/gplan_game.js', ('in der Baumschule Kammbach kaufen', 'in der Baumschule kaufen'))
satz('gplan/gplan_shop.js',
     ('<h3>Baumschule Kammbach</h3><p>Kloster Veßra</p>', '<h3>Baumschule</h3>'),
     ('Die Baumschule Kammbach hat geliefert', 'Die Baumschule hat geliefert'),
     ('Pflanzen in der Baumschule Kammbach kaufen', 'Pflanzen in der Baumschule kaufen'),
     ('Fahr zur Baumschule Kammbach nach Kloster Veßra (Menü → Hingehen → Kloster Veßra).', 'Fahr zur Baumschule.'))

# ---------------- its office, its state's law: general, with a word that states and places differ (rules of the garden's own state: src/grund/klima) ----------------
AMT = 'das Bauamt des Landkreises Hildburghausen'
for d in ('gbau/gb_modus.js', 'gg/gg_rahmen.js', 'gg/gg_gartenplan.js'): satz(d, (AMT, 'dein Bauamt'))
satz('gbau/gb_regeln.js',
     ('Thüringer Bauordnung § 63 Abs. 1 Nr. 1 a; Baugesetzbuch § 35', 'Bauordnung deines Bundeslands; Baugesetzbuch § 35'),
     ('Thüringer Bauordnung § 6 Abs. 5 und 7', 'Musterbauordnung § 6; dein Bundesland kann abweichen'),
     ('Wasserhaushaltsgesetz § 38; Thüringer Wassergesetz § 29', 'Wasserhaushaltsgesetz § 38; Wassergesetz deines Bundeslands'),
     ('Thüringer Feuerungsverordnung; ', 'Feuerungsverordnung deines Bundeslands; '),
     ('Der Randstreifen ist im Außenbereich 10 m breit (im Ort 5 m): dort', 'Der Randstreifen ist meist 5 m breit, außerhalb des Orts je nach Bundesland auch 10 m: dort'),
     ('Im Gewässerrandstreifen (im Außenbereich 10 m, im Ort 5 m) darf', 'Im Gewässerrandstreifen (meist 5 m, je nach Bundesland auch 10 m) darf'),
     (' im Außenbereich voraussichtlich eine Genehmigung.', ' vielleicht eine Genehmigung.'),
     ('Verfahrensfrei sind eingeschossige Gebäude bis 30 m² Grundfläche nur außerhalb des Außenbereichs. Der Garten ist kein Baugrundstück: dort ist Neues nur ausnahmsweise zulässig, Umbau von Bestehendem eher. Vor dem Bauen beim Bauamt des Landkreises Hildburghausen nachfragen – eine Bauvoranfrage klärt es verbindlich',
      'Kleine eingeschossige Gebäude sind im Ort bis zu einer bestimmten Größe verfahrensfrei. Wie groß sie sein dürfen, steht in der Bauordnung deines Bundeslands. Außerhalb des Orts (Außenbereich) ist Neues nur ausnahmsweise zulässig. Vor dem Bauen beim Bauamt nachfragen – eine Bauvoranfrage klärt es verbindlich'),
     ('Pergolen und Terrassen gelten als unbedeutende Anlagen und sind verfahrensfrei.', 'Pergolen und Terrassen sind meist verfahrensfrei.'),
     ('Thüringer Bauordnung § 63 Abs. 1 Nr. 15 e; die übrigen', 'Musterbauordnung § 61 Abs. 1 Nr. 15 e; dein Bundesland kann abweichen. Die übrigen'))
# the distances of hedges to the boundary are worked out after one state's law; which one is said, and that others differ
HECKE = ('Thüringer Nachbarrechtsgesetz § 45 Abs. 1: Hecken', 'Gerechnet nach dem Thüringer Nachbarrechtsgesetz (§ 45), in deinem Bundesland können andere Abstände gelten: Hecken')
satz('gbau/gb_regeln.js', HECKE, (' m von der Grenze – nötig sind ${dz(need)} m.', ' m von der Grenze – als Anhalt gelten ${dz(need)} m.'), ('das reicht (nötig ${dz(need)} m)', 'das reicht meist (Anhalt ${dz(need)} m)'))
satz('gbau/gb_linie.js', HECKE, (' m von der Grenze – nötig sind ${komma(need)} m.', ' m von der Grenze – als Anhalt gelten ${komma(need)} m.'), ('das reicht (nötig ${komma(need)} m)', 'das reicht meist (Anhalt ${komma(need)} m)'))
satz('gplan/gplan_rules.js', (' m bis zur Grenze – nach Thüringer Nachbarrecht mindestens ', ' m bis zur Grenze – nach dem Nachbarrecht in Thüringen mindestens '), ("g.text +\n              ' (' +", "'In deinem Bundesland können andere Abstände gelten. ' +\n              g.text +\n              ' (' +"))
satz('gbau/gb_gelaende.js', ('Thüringer Bauordnung § 38 (Umwehrungen)', 'Musterbauordnung § 38 (Umwehrungen); dein Bundesland kann strenger sein'))
satz('gbau/gb_frei_statik.js', ('Thüringer Bauordnung: Umwehrung ab 1 m Absturzhöhe (Hinweis', 'Musterbauordnung § 38: Umwehrung ab 1 m Absturzhöhe, dein Bundesland kann strenger sein (Hinweis'))
for d in ('gbau/gb_haus_schaefer.js', 'gbau/gb_haus_jurte.js'): satz(d, ('(Thüringer Bauordnung § 2 Abs. 1)', '(Bauordnungen der Länder, meist § 2 Abs. 1)'))
satz('vs/vs_strom.js',
     ('Ehrlich gerechnet: hier im Tal weht zu wenig Wind.', 'Ehrlich gerechnet: In den meisten Gärten weht zu wenig Wind.'),
     ('Im Tal, zwischen Bäumen und Dächern, weht er zu schwach und in Wirbeln. Bis 10 m Höhe geht es in Thüringen meist ohne Bauantrag (§ 63 ThürBO).', 'Zwischen Bäumen und Dächern weht er zu schwach und in Wirbeln. Ob es einen Bauantrag braucht, regelt dein Bundesland.'),
     ('Länger als 9 m: dafür braucht es einen Bauantrag.', 'Länger als 9 m: dafür braucht es meist einen Bauantrag.'),
     ('sind in Thüringen verfahrensfrei (§ 63 ThürBO).', 'sind in vielen Bundesländern verfahrensfrei (Musterbauordnung § 61).'))
satz('vs/vs_produkte_wasser.js', ('Ein Thüringer Merkblatt nennt drei Monate – am besten früh im Landratsamt fragen.', 'Manche Ämter wollen es früher wissen – am besten zeitig fragen.'), ('WHG § 49; ThürWG § 41 (Merkblatt Weimarer Land, 2020)', 'WHG § 49'))
satz('vs/vs_waerme_arten.js', ('so verlangt es die Thüringer Feuerungsverordnung (§ 9)', 'so verlangt es die Feuerungsverordnung (§ 9)'))
satz('gg/gg_waerme.js', ('verlangt die Thüringer Feuerungsverordnung (§ 3)', 'verlangt die Feuerungsverordnung (§ 3)'))
satz('gg/gg_wochenende_rein.js', ('Bauamt: Im Außenbereich braucht „${P.name}“ voraussichtlich eine Genehmigung. Erst', 'Bauamt: „${P.name}“ braucht vielleicht eine Genehmigung. Erst'), ('Vor dem Graben kurz fragen, ob „${P.name}“ im Außenbereich stehen darf.', 'Vor dem Graben kurz fragen, ob „${P.name}“ hier stehen darf.'))
satz('gbau/gb_frei_werk.js', ('Lasst jemanden vom Fach auf den Plan schauen.', 'Lass jemanden vom Fach auf den Plan schauen.'), ('Im Außenbereich vor dem Bauen beim Bauamt fragen.', 'Vor dem Bauen beim Bauamt fragen.'))
satz('gbau/gb_wg_plan.js', ('Das Grundstück liegt im Außenbereich. Fragt deshalb zuerst beim Bauamt nach, am besten mit einem Bild aus diesem Plan. Messt dann', 'Frag zuerst beim Bauamt nach, am besten mit einem Bild aus diesem Plan. Miss dann'))

# ---------------- snow and wind: reckoned for zone 2 and 1, from the garden's own height above the sea; that this is taken for granted is said ----------------
satz('gbau/gb_last.js', ("const ORT = { name: 'Ratscher', hoehe: 375, A: 400, zone: 2, wind: 1, qp: 0.5 };",
                         "const HOCH = Math.max(0, Math.round(+((globalThis.GRUNDSTUECK || {}).ort || {}).hoehe || 0)),\n    ORT = { name: 'dein Garten', hoehe: HOCH, A: Math.max(400, Math.ceil(HOCH / 50) * 50), zone: 2, wind: 1, qp: 0.5 };"))
satz('gg/gg_last.js',
     ('Eine Vorbemessung mit den Lasten für Ratscher, kein Standsicherheitsnachweis. Bevor ihr baut, schaut ein Zimmermann oder Statiker darüber.', 'Eine Vorbemessung mit angenommenen Lasten, kein Standsicherheitsnachweis. An deinem Ort können Schnee und Wind stärker sein. Bevor du baust, schaut ein Zimmermann oder Statiker darüber.'),
     ('<p>Schneelastzone ${O.zone}, gerechnet für ${O.A} m Höhe (der Garten liegt auf ${O.hoehe} m): ', '<p>Angenommen ist Schneelastzone ${O.zone}, gerechnet für ${O.A} m über dem Meer: '),
     ('. Windzone ${O.wind}, Böe ', '. Angenommen ist Windzone ${O.wind}, Böe '))

# ---------------- soil, frost and brook: what is taken for granted, not what is known ----------------
satz('gplan/gplan_rules.js',
     ("'Auenlehm am Bach, frisch bis feucht, pH etwa 6 (geschätzt – eine Bodenprobe ersetzt das später)'", "'lehmig, frisch bis feucht, pH etwa 6 (angenommen – eine Bodenprobe zeigt, wie er wirklich ist)'"),
     ('Am Bach steht das Grundwasser hoch; im Auenlehm staut sich nach Regen das Wasser, die Wurzeln faulen.', 'Am Bach steht das Grundwasser hoch, nach Regen staut sich das Wasser, und die Wurzeln faulen.'),
     ('Im Tal am Bach sammelt sich in klaren Nächten kalte Luft – Spätfröste bis in den Mai sind wahrscheinlich.', 'In klaren Nächten sind Spätfröste bis in den Mai möglich, am ehesten in Senken.'),
     ('Die Böschung fällt dort 1,5 m zum Wasser ab.', 'Die Böschung fällt dort zum Wasser ab.'),
     ('passt zum Auenlehm des Gartens', 'passt zu lehmigem Boden'), ('passt nur bedingt zum Auenlehm des Gartens', 'passt nur bedingt zu lehmigem Boden'))

# ---------------- its wood: the ravine that gives the firewood ----------------
satz('vs/vs_stufen.js', ('Holz aus der Klinge hat sie, Strom vom Dach hat sie im Winter nicht.', 'Holz lässt sich lagern, Strom vom Dach ist im Winter knapp.'), ('mit einem Korb Scheite aus der Klinge.', 'mit einem Korb Scheite.'))
satz('gg/gg_waerme.js', ('. Die Klinge gibt jedes Jahr etwa ${de(wald.rm)} Raummeter Brennholz her, ohne weniger zu werden.</p>', '.</p>'))

# ---------------- animals: where they live in this country ----------------
satz('tiere/tiere_arten.js',
     ('Überall im Wechsel von Wald und Feld um Ratscher – am Waldrand der Klinge, auf', 'Überall, wo Wald und Feld sich abwechseln – am Waldrand, auf'),
     ('In den dichten Jungbeständen und Brombeeren der Wälder um die Klinge, nachts auf Wiesen, Äckern und manchmal mitten im Dorf.', 'In dichtem Jungwald und in Brombeeren, nachts auf Wiesen, Äckern und manchmal mitten im Ort.'),
     ('In Thüringen nur in ausgewiesenen Rotwildgebieten; um Ratscher selten, als Wechselwild aus den großen Wäldern des Thüringer Walds.', 'In großen Wäldern, in manchen Bundesländern nur in ausgewiesenen Rotwildgebieten.'),
     ('an Hängen im Wald – gern an der Klinge –, nachts', 'an Hängen im Wald, nachts'),
     ('Auf den offenen Feldern und Wiesen zwischen Ratscher und dem Wald – tags', 'Auf offenen Feldern und Wiesen – tags'),
     ('heute auch in Thüringen weit verbreitet: an Bächen, im Wald und mitten im Dorf.', 'heute weit verbreitet: an Bächen, im Wald und mitten im Ort.'),
     ('Holzstapel und Motorräume in Ratscher.', 'Holzstapel und Motorräume.'),
     ('über den Wiesen und Feldern um Ratscher, brütet', 'über Wiesen und Feldern, brütet'),
     ('„hiääh“ über der Klinge.', '„hiääh“ über dem Wald.'),
     ('auch an steilen Hängen wie in der Klinge.', 'auch an steilen Hängen.'),
     ('Über dem Wald an der Klinge und den Feldern, als Paar', 'Über Wald und Feldern, als Paar'),
     ('sein Trommeln hört man in der Klinge.', 'sein Trommeln hört man weit.'),
     ('In den großen Wäldern des Thüringer Walds; jagt', 'In großen, ruhigen Wäldern der Mittelgebirge; jagt'),
     ('Seit 2024 werden im Thüringer Wald Luchse ausgewildert; die Luchsin Vreni wurde bei Ilmenau mit Nachwuchs fotografiert. Um Ratscher ein Glücksfall.', 'Ausgewildert im Harz, im Bayerischen Wald, im Pfälzerwald und seit 2024 im Thüringer Wald. Ihn zu sehen, ist ein Glücksfall.'),
     ('In den Fichten der Klinge – seit den Dürresommern ab 2018 sind im Thüringer Wald riesige Fichtenflächen abgestorben.', 'In Fichten – seit den Dürresommern ab 2018 sind in Deutschland riesige Fichtenflächen abgestorben.'),
     ('Ronalds Ziegen Lotte, Frieda und Bock Egon auf der Weide östlich des Gartens.', 'Auf Weiden am Dorfrand.'))
satz('tiere/garten_tierchen_rein.js', ('unterwegs zwischen seinen Fischplätzen am Stausee.', 'unterwegs zwischen seinen Fischplätzen.'))
satz('tiere/tiere.js', ('Rotwild! In Thüringen lebt es nur in ausgewiesenen Rotwildgebieten – dieses ist auf der Durchreise.', 'Rotwild! Dieses ist auf der Durchreise.'))
satz('gbau/gb_stile.js', ('Wie im Thüringer Wald: ein', 'Wie in den Mittelgebirgen: ein'))
satz('gg/gg_spass_rad.js', ('Der Dichter kam aus Goldlauter bei Suhl.', 'Das Lied gibt es seit 1824.'))
satz('garden/details_haus1_innen.js', ("['Rennsteig',", "['Wandern',"), ("['Suhl',", "['Bonn',"))

# ---------------- the modes: planning only – no village, no games, nothing to change to ----------------
wort('modus/modus.js', r"    \{\n      id: 'grenzland',[\s\S]*?\n  \];\n", '  ];\n')
satz('modus/modus.js',
     ("    let bar = $('mmodus');\n", "    if (menu) return; // one mode only: no bar that offers others\n    let bar = $('mmodus');\n"),
     ('<h1 id="md-h">Pavillon Ratscher</h1>', '<h1 id="md-h">Gartenplaner</h1>'),
     ('Garten, Dorf und Umgebung bei Ratscher im Thüringer Wald. Was möchtest du tun?', 'Was möchtest du tun?'),
     ('Garten, Dorf und Umgebung frei erkunden: Leute treffen, Auto und Traktor fahren, Bäume fällen, Aufgaben erledigen.', 'Durch den Garten gehen, ohne zu planen.'))
# the introduction: how to move and where the menu is – without neighbours and tasks
wort('game/tutorial.js', r"    \{\n      id: 'hingehen',[\s\S]*?(?=    \{\n      id: 'fertig',)", '')
wort('game/tutorial.js', r"  const hubert = \(\) => NPCS\.hubert;\n  const away = .*\n", '')
satz('game/tutorial.js',
     ('Dort findest du alles: Orte, Aufgaben, Einstellungen und Hilfe. Öffne es jetzt.', 'Dort findest du Einstellungen und Hilfe. Öffne es jetzt.'),
     ("'Mehr findest du im Menü: <b>Gestalten</b> – Möbel, Garten und Fassade planen; <b>Erleben</b> – besondere Abende im Dorf; ' +\n        '<b>Einstellungen</b> – Ton, Spielfigur und KI-Gespräche. Die Einführung", "'Mehr brauchst du nicht zum Umsehen. Die Einführung"),
     ('Willkommen im Garten bei Ratscher!', 'Willkommen in deinem Garten!'),
     ("'Hier gehst du durch Falkos Garten, wie er heute ist, redest mit den Nachbarn Hubert und Ronald, erledigst Aufgaben und ' +\n      'besuchst das Dorf. Eine kurze Einführung zeigt dir in etwa zwei Minuten, wie alles geht.'", "'Eine kurze Einführung zeigt dir in etwa einer Minute, wie du dich bewegst.'"))

# ---------------- one person plans here: „du“, not „ihr“ ----------------
GEHT = ('Offene Löcher abdecken, wenn ihr geht.', 'Offene Löcher abdecken, bevor du gehst.')
for d in ('gbau/gb_frei_werk.js', 'gbau/gb_wg_plan.js', 'gbau/gb_werk_texte.js'): satz(d, GEHT)
for d in ('gbau/gb_wg_plan.js', 'gbau/gb_werk_texte.js'): satz(d, ('Das Regenwasser ist hier euer Wasseranschluss.', 'Das Regenwasser ist gut zum Gießen.'))
satz('gbau/gb_heft_seiten.js',
     ('Schreibt sie nach dem Sägen', 'Schreib sie nach dem Sägen'), ('Tragt eure Maße ein.', 'Trag deine Maße ein.'), ("t: 'So messt ihr'", "t: 'So misst du'"),
     ("'mit euch ' + MIT.toLowerCase()", "'mit ' + MIT.toLowerCase()"), ('meint im ganzen Heft: Ihr steht ', 'meint im ganzen Heft: Du stehst '), ('} und schaut ${SZ.amHaus', '} und schaust ${SZ.amHaus'))
satz('gbau/gb_huelle_plan.js',
     ('auch während ihr arbeitet:', 'auch während der Arbeit:'), (' Klopft die Wand ab und sucht mit einem dünnen Nagel, wo die Ständer stehen. Schaut nach, ob', ' Klopf die Wand ab und such mit einem dünnen Nagel, wo die Ständer stehen. Schau nach, ob'),
     ('Schaut nach, wie die Wand', 'Schau nach, wie die Wand'), ('Ihr wisst, wo jeder Ständer steht', 'Du weißt, wo jeder Ständer steht'), ('das von eurer Säge', 'das von der eigenen Säge'))
satz('gg/gg_ordnung.js', ('Wer kommt, was ihr schafft', 'Wer kommt, was zu schaffen ist'))
satz('gg/gg_rahmen.js', ('Eure Werkstatt auswählen', 'Eine Werkstatt auswählen'), ('Ideen für euren Garten', 'Ideen für deinen Garten'))
satz('gg/gg_neu.js', ('Ein Brett läuft durch eure Halle', 'Ein Brett läuft durch die Halle'), ('Klemmen, Aufbau, eure Fräsen', 'Klemmen, Aufbau, Fräsen'))
satz('gg/gg_pflege_seiten.js', ('Mit euren Helfern', 'Mit deinen Helfern'), ('Das passt zu eurem Garten', 'Das passt zu deinem Garten'), (' euch rund ', ' dir rund '))
satz('gg/gg_pflege.js', (', ohne eure ', ', ohne deine '), ('So macht ihr es.', 'So machst du es.'), ('Und wenn ihr wegfahrt?', 'Und wenn du wegfährst?'), ('Das macht ihr schon', 'Das machst du schon'), (' kommt ihr nicht, auch', ' kommst du nicht, auch'))
satz('gg/gg_wochenende_rein.js', ('Das braucht ihr, die Läden sind heute zu', 'Das brauchst du, die Läden sind heute zu'))
satz('gg/gg_wochenende.js', (': wie weit seid ihr?', ': wie weit bist du?'), ('Wie weit seid ihr?', 'Wie weit bist du?'))
satz('pflege/pf_urlaub.js', ('Fragt die Nachbarn.', 'Frag die Nachbarn.'))
satz('gbau/gb_gaeste_worte.js',
     ('Und die Zucchini verschenkt ihr alle?', 'Und die Zucchini verschenkst du alle?'), ('Hört ihr das Plätschern?', 'Hörst du das Plätschern?'), ('Habt ihr die selbst gebaut?', 'Hast du die selbst gebaut?'),
     ('Das habt ihr selbst gebaut?', 'Das hast du selbst gebaut?'), ('Schaut euch das an!', 'Schau dir das an!'), ('Wie seid ihr denn darauf gekommen?', 'Wie bist du denn darauf gekommen?'),
     ('Wie lange habt ihr daran gebaut?', 'Wie lange hast du daran gebaut?'), ('Schön habt ihr’s hier!', 'Schön hast du’s hier!'), ('Auf euch und auf den Garten!', 'Auf dich und auf den Garten!'),
     ('Ihr seid die Besten!', 'Das ist der beste Tag!'), ('Habt ihr das gesehen?', 'Hast du das gesehen?'), ('Kennt ihr das noch?', 'Kennst du das noch?'), ('Ihr hattet auch so viele Zucchini?', 'Hattest du auch so viele Zucchini?'),
     ('Kommt ihr am Sonntag mit wandern?', 'Kommst du am Sonntag mit wandern?'), ('Was könnt ihr empfehlen?', 'Was kannst du empfehlen?'), ('Euer Garten wird jedes Mal schöner.', 'Dein Garten wird jedes Mal schöner.'))

# ---------------- what is put right in the garden of today goes with the garden, there is no website to publish it on ----------------
wort('gg/gg_bestand.js', r'Für andere Geräte: den Planstand veröffentlichen\. ', 'Für ein anderes Gerät oder für Freunde: ')
wort('gg/gg_bestand.js', r'title="Öffnet „Teilen“: Planstand für alle veröffentlichen"', 'title="Den ganzen Garten als Link oder als Datei verschicken"')

# ---------------- the plant data lies beside the other garden's page (…/gartenplaner/*.json) and is not touched: its sentences are made general when they are read ----------------
DATEN = [
    ('nicht in der Kammbach-Sortimentsübersicht; ', ''),
    ('Der häufigste Laubbaum der Thüringer Wälder', 'Der häufigste Laubbaum in deutschen Wäldern'),
    ('im Thüringer Wald zu Hause', 'in den Mittelgebirgen zu Hause'), ('des Thüringer Waldes', 'der Mittelgebirge'),
    ('Einer der seltensten Bäume Thüringens', 'Einer der seltensten Bäume Deutschlands'), (' – in Thüringen wird die Art gezielt gefördert', ''),
    ('Ob die Ziegenweide des Nachbarn dazu zählt', 'Ob das Grundstück des Nachbarn dazu zählt'),
    ('Für die Tallage am Bach nur an der warmen Pavillonwand denkbar.', 'In kühlen Lagen nur an einer warmen Hauswand.'),
    ('Grenzt die Ziegenweide des Nachbarn im Osten an, junge Gehölze dort', 'Grenzt eine Weide an, junge Gehölze dort'),
    ('Bis dahin gilt die Schätzung pH um 6 (Auenlehm).', 'Bis dahin rechnet der Planer mit lehmigem Boden, pH um 6.'),
    ('Auenlehm', 'Lehm'),
]
ALLGEMEIN = '[' + ', '.join(f'[{a!r}, {b!r}]' for a, b in DATEN) + '].reduce((t, [a, b]) => t.split(a).join(b), %s)'
satz('gplan/gplan.js',
     ('return await r.json();', f"return JSON.parse({ALLGEMEIN % '(await r.text())'});"),
     ("dropBroken(r.errors, 'regeln.json', 'fakten', regeln.fakten) : []", "dropBroken(r.errors, 'regeln.json', 'fakten', regeln.fakten).filter(f => f.id !== 'klima-region') : []"))
satz('gg/gg_waldgarten.js', ('.then(r => (r && r.ok ? r.json() : null))', f".then(r => (r && r.ok ? r.text() : 'null')).then(w => JSON.parse({ALLGEMEIN % 'w'}))"))
satz('gplan/gp_waldgarten.js', (' blüht früh, und im Tal gibt es Spätfrost: ', ' blüht früh, und Spätfrost kann die Blüten treffen: '))
satz('bewuchs/bw_arten.js', ('alle Stationen bis 75 km um Schleusingen in 250–750 m', 'alle Stationen in Südthüringen und bis 75 km rundum in 250–750 m'), ('Landkreis Hildburghausen', 'ein Landkreis in Südthüringen'))
satz('gbau/gb_mehr_bach.js', ('das Ufer gehört zum Gewässerrandstreifen: im Außenbereich 10 m, im Ort 5 m.', 'das Ufer gehört zum Gewässerrandstreifen, meist 5 m, je nach Bundesland auch 10 m.'))

# ---------------- the page itself (viz3/shell): the same words in its menu; (what stands there exactly once, instead) or (from, up to, instead) as in naht.py ----------------
CHIP = '            <button class="chip" data-spot="'
SEITE = {
    'head.html': [('<title>Pavillon Ratscher</title>', '<title>Gartenplaner</title>')],
    'menu.html': [
        ('title="Aufgaben mit Ronald und Hubert, in der Werkstatt und am Ofen (Taste J)"', 'title="Aufgaben (Taste J)"'),
        ('<small>Garten, Pavillon, Nachbarn, Dorf, Ausflüge, Fahrzeuge</small>', '<small>In den Garten, von oben, von außen</small>'),
        ('<small>Zusammen spielen, Szenen, Tageszeit und Licht</small>', '<small>Tageszeit und Licht</small>'),
        # the places of the other garden, its neighbours, trips, vehicles, the pavilion: none of them is here
        (CHIP + 'carport"', '          </div></section>', ''),
        ('          <section class="msec" aria-label="Nachbarn">', '          </div>\n          <!-- Erleben', ''),
        ('zum Beispiel den Skatabend in der alten Schule', 'zum Beispiel einen Abend am Feuer'),
        ('wie sie über Ratscher wirklich stehen', 'wie sie über deinem Garten wirklich stehen'),
        ('title="Einrichtung der Gartengebäude: Bungalow, Atelier und Wohnwagen – Stil mit einem Klick, Akzentfarbe"', 'title="Einrichtung der Gebäude: Stil mit einem Klick, Akzentfarbe"'),
        ('title="Falko">Falko</button>', 'title="Jonas">Jonas</button>'), ('title="Sarah, Falkos Freundin">Sarah</button>', 'title="Lena">Lena</button>'), ('title="Christoph, Falkos Bruder">Christoph</button>', 'title="Paul">Paul</button>'),
        ('title="Mit Hubert, Ronald und den Leuten im Dorf frei reden – per Stimme, sie antworten mit KI (eigener Claude-Schlüssel)"', 'title="Frei reden – per Stimme, mit KI (eigener Schlüssel)"'),
        ('gehen, umschauen, Menü, mit Hubert reden, Aufgaben', 'gehen, umschauen, Menü'),
    ],
    'panel_3d.html': [
        ('title="Ratscher und Umgebung zeigen – noch einmal: zurück zum Garten">Ratscher</button>', 'title="Die Umgebung zeigen – noch einmal: zurück zum Garten">Umgebung</button>'),
        ('Gebäude verschieben, Zäune ziehen, Ratscher und Umgebung"', 'Gebäude verschieben, Zäune ziehen"'),
        ('Luftbild und Gelände © GDI-Th (dl-de/by-2-0) · Karte © OpenStreetMap-Mitwirkende (ODbL) · Copernicus DEM © DLR/Airbus, EU/ESA', ''),
    ],
}
