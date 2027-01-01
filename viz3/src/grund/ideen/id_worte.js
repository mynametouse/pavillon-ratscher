// ===================== planer: what a picture of a garden can hold, and what that is here (IDWORTE, pure) =====================
// One list for everything that looks at an idea: the words of a pin (id_text.js), the small model that looks at the picture (id_blick.js; its vectors are made from `en`,
// viz3/extra/planer-ideen/), the chips one clicks and the corner that is built from them (id_ecke.js).
//   id     the concept          name   as it is called on a chip          g   the group: bau | sitzen | licht | wasser | boden | grenze | beet | kind | deko | pflanze | stil | zeit | stoff | sonst
//   en     how somebody would describe a picture of it – the model compares pictures with these sentences
//   wort   what people write below their pictures (German and English, lower case; a word counts as itself and inside a German compound when it is longer than four letters)
//   was    what stands for it in the planner: { bau: type, o: options } | { ding: [ids, the first there is] } | { pflanze: [ids] } | { belag } | { beet } | { grenze } | { seil }
//   fuer   the wish it stands for (entwurf/entwurf_fragen.js): 'kinder', 'gemuese', 'wasser' …
// Nothing here knows the page or three.js.
export const IDWORTE = (() => {
  const B = (id, name, en, wort, was, mehr) => ({ id, name, en: en.split('|'), wort: wort.split(' | '), was, ...mehr });
  const gruppe = (g, L) => L.map(b => ({ g, ...b }));
  const LISTE = [
    ...gruppe('bau', [
      B('pergola', 'Pergola', 'a wooden pergola in a garden|a pergola over a patio|a pergola covered with climbing plants', 'pergola | pergolen | laubengang | rankpergola', { bau: 'pergola' }), // prettier-ignore
      B('pavillon', 'Pavillon', 'a garden gazebo|a wooden garden pavilion with a roof', 'pavillon | gazebo | gartenlaube offen | sitzpavillon', { bau: 'sitzpavillon' }), // prettier-ignore
      B('gewaechshaus', 'Gewächshaus', 'a greenhouse in a garden|a small glass greenhouse full of plants', 'gewächshaus | greenhouse | glashaus | tomatenhaus', { bau: 'gewaechshaus' }, { fuer: 'gemuese' }), // prettier-ignore
      B('altglas', 'Gewächshaus aus alten Fenstern', 'a greenhouse made of old windows|a small greenhouse built from reclaimed old wooden windows|a rustic glass garden shed made of salvaged window frames|a white vintage greenhouse built from old windows|a wooden potting shed with old window panes and terracotta pots|a garden house made of recycled window frames', 'gewächshaus aus alten fenstern | gewächshaus alte fenster | alte fenster gewächshaus | gewächshaus aus fenstern | fenstergewächshaus | altglas | old window greenhouse | greenhouse made of old windows | greenhouse from old windows | recycled window greenhouse | reclaimed window greenhouse | greenhouse out of old windows', { haus: 'altglas', bau: 'gewaechshaus' }, { fuer: 'gemuese', suche: 'Gewächshaus' }), // prettier-ignore
      B('orangerie', 'Wintergarten', 'a conservatory with plants and chairs|an orangery with large windows|a glass sunroom with plants', 'wintergarten | orangerie | conservatory | sunroom', { bau: 'orangerie' }), // prettier-ignore
      B('gartenhaus', 'Gartenhaus', 'a small wooden garden shed|a painted garden house with flowers|a summerhouse in a garden', 'gartenhaus | gartenlaube | laube | schrebergarten | summerhouse | garden shed | she shed | garden house', { bau: 'laube' }), // prettier-ignore
      B('sauna', 'Sauna', 'an outdoor sauna in a garden|a barrel sauna in a garden', 'sauna | saunahaus | fasssauna | saunafass', { bau: 'fass-sauna' }), // prettier-ignore
      B('badezuber', 'Badezuber', 'a wooden hot tub in a garden|an outdoor whirlpool on a terrace', 'badezuber | badefass | hot tub | whirlpool | jacuzzi | hottub', { bau: 'badezuber' }), // prettier-ignore
      B('pool', 'Pool', 'a swimming pool in a garden|a small plunge pool on a terrace', 'pool | schwimmbecken | swimming pool | plunge pool | minipool', { ding: ['al-pool'], bau: 'teich-lang' }), // prettier-ignore
      B('baumhaus', 'Baumhaus', 'a tree house in a garden', 'baumhaus | treehouse | tree house', { bau: 'baumhaus' }, { fuer: 'kinder' }), // prettier-ignore
      B('teehaus', 'Teehaus', 'a japanese tea house in a garden', 'teehaus | tea house | teahouse', { bau: 'teehaus' }), // prettier-ignore
      B('wagen', 'Schäferwagen', "a shepherd's hut on wheels in a garden|a wooden gypsy caravan in a garden|a tiny house on wheels in a garden", 'schäferwagen | bauwagen | zirkuswagen | shepherd hut | tiny house', { bau: 'schaeferwagen' }), // prettier-ignore
      B('jurte', 'Jurte', 'a yurt in a meadow|a glamping tent in a garden', 'jurte | yurt | glamping', { bau: 'jurte' }), // prettier-ignore
      B('aussenkueche', 'Außenküche', 'an outdoor kitchen on a terrace|an outdoor kitchen with a built-in grill and worktop', 'außenküche | aussenküche | outdoorküche | outdoor küche | outdoor kitchen | gartenküche', { bau: 'hirnkueche' }, { fuer: 'gaeste' }), // prettier-ignore
      B('grill', 'Grill', 'a barbecue grill on a patio|a kettle grill in a garden', 'grill | grillplatz | grillecke | barbecue | bbq | grillen', { ding: ['al-gasgrill', 'grill'] }, { fuer: 'gaeste' }), // prettier-ignore
      B('pizzaofen', 'Pizzaofen', 'an outdoor pizza oven|a clay oven in a garden', 'pizzaofen | lehmofen | steinbackofen | pizza oven', { ding: ['pizzaofen'] }, { fuer: 'gaeste' }), // prettier-ignore
      B('feuerstelle', 'Feuerstelle', 'a fire pit with seating around it in a garden|a round stone fire pit|a campfire with log benches around it', 'feuerstelle | feuerplatz | lagerfeuer | feuerecke | fire pit | firepit | campfire | bonfire', { ding: ['lagerfeuer', 'feuerschale'] }, { fuer: 'feuer' }), // prettier-ignore
      B('feuerschale', 'Feuerschale', 'a metal fire bowl in a garden|a burning fire basket on a terrace', 'feuerschale | feuerkorb | fire bowl | schwedenfeuer', { ding: ['feuerschale', 'feuerkorb'] }, { fuer: 'feuer' }), // prettier-ignore
      B('kamin', 'Kamin draußen', 'an outdoor fireplace with a chimney on a patio|a stone barbecue fireplace', 'gartenkamin | outdoor kamin | outdoor fireplace | grillkamin', { ding: ['steingrill', 'feuerkorb'] }, { fuer: 'feuer' }), // prettier-ignore
      B('kino', 'Freiluftkino', 'an outdoor movie screen in a garden at night|a backyard movie night', 'freiluftkino | gartenkino | outdoor kino | movie night | open air kino', { bau: 'freiluftkino' }, { fuer: 'gaeste' }), // prettier-ignore
      B('dusche', 'Gartendusche', 'an outdoor shower in a garden', 'gartendusche | außendusche | outdoor shower | aussendusche', { bau: 'dusche' }), // prettier-ignore
      B('holzlager', 'Holzstapel', 'stacked firewood against a wall|a firewood shelter in a garden', 'holzstapel | brennholz | holzlager | kaminholz | firewood', { bau: 'holzlager' }), // prettier-ignore
      B('bruecke', 'Kleine Brücke', 'a small wooden bridge in a garden|a red japanese garden bridge', 'gartenbrücke | holzbrücke | garden bridge | brücke', { bau: 'holzsteg' }), // prettier-ignore
    ]),
    ...gruppe('sitzen', [
      B('lounge', 'Loungeecke', 'an outdoor lounge sofa with cushions on a terrace|an outdoor sectional sofa with a coffee table|a cosy outdoor seating area with cushions', 'lounge | loungeecke | loungemöbel | gartensofa | outdoor sofa | sitzecke | sofaecke | seating area | gartenlounge', { ding: ['al-lounge', 'strohsofa'] }, { fuer: 'gaeste' }), // prettier-ignore
      B('paletten', 'Palettenmöbel', 'outdoor furniture made of wooden pallets|a pallet sofa with cushions', 'paletten | palettenmöbel | palettensofa | europaletten | pallet | pallets', { ding: ['ide-paletten', 'al-lounge', 'strohsofa'] }), // prettier-ignore
      B('esstisch', 'Tafel im Freien', 'a long wooden table set for dinner in a garden|an outdoor dining table with chairs under trees', 'esstisch | tafel | gartentisch | essplatz | essecke | outdoor dining | dining area | al fresco | gartenparty', { ding: ['tafel', 'picknicktisch'] }, { fuer: 'gaeste' }), // prettier-ignore
      B('bistro', 'Bistrotisch', 'a small bistro table with two chairs in a garden|a breakfast table for two on a terrace', 'bistro | bistrotisch | bistroset | kaffeetisch | frühstücksplatz | bistro set', { ding: ['gartengarnitur', 'tisch-rund'] }), // prettier-ignore
      B('picknicktisch', 'Picknicktisch', 'a wooden picnic table with benches', 'picknicktisch | bierbank | biertisch | picnic table', { ding: ['picknicktisch'] }), // prettier-ignore
      B('bank', 'Gartenbank', 'a wooden garden bench|a bench among flowers in a garden', 'bank | gartenbank | sitzbank | bench | sitzplatz im grünen', { ding: ['bank', 'sz-gartenbank'] }), // prettier-ignore
      B('baumbank', 'Rundbank am Baum', 'a circular bench around a tree', 'baumbank | rundbank | tree bench', { ding: ['baumbank'] }), // prettier-ignore
      B('stammbank', 'Sitze aus Baumstamm', 'a bench made of a log|tree stump stools around a table', 'baumstamm | stammbank | baumstumpf | log bench | tree stump | holzklotz', { ding: ['stammbank', 'sitzkloetze'] }), // prettier-ignore
      B('haengematte', 'Hängematte', 'a hammock in a garden|a person relaxing in a hammock between trees', 'hängematte | hammock', { ding: ['haengematte'] }), // prettier-ignore
      B('haengesessel', 'Hängesessel', 'a hanging egg chair on a terrace|a hanging wicker chair in a garden', 'hängesessel | hängekorb | hängestuhl | schwebesessel | egg chair | hanging chair | swing chair', { ding: ['haengesessel'] }), // prettier-ignore
      B('schaukel', 'Schaukel', 'a wooden swing hanging from a tree|a garden swing bench', 'schaukel | hollywoodschaukel | gartenschaukel | swing | porch swing', { ding: ['al-hollywood'], bau: 'schaukel' }), // prettier-ignore
      B('liege', 'Sonnenliege', 'sun loungers next to a pool|a wooden sun lounger in a garden|deck chairs on a lawn', 'sonnenliege | gartenliege | liegestuhl | sun lounger | sunbed | deckchair | daybed', { ding: ['sonnenliege', 'liegestuhl'] }), // prettier-ignore
      B('holzsessel', 'Breite Holzsessel', 'adirondack chairs in a garden|wide wooden armchairs on a lawn', 'adirondack | muskoka | holzsessel | gartensessel', { ding: ['lehnsessel'] }), // prettier-ignore
      B('strandkorb', 'Strandkorb', 'a german hooded beach chair in a garden', 'strandkorb | beach chair', { ding: ['al-strandkorb', 'lehnsessel'] }), // prettier-ignore
      B('kissen', 'Kissen und Decken', 'a picnic blanket with cushions on the grass|colourful floor cushions and rugs outdoors', 'picknick | picknickdecke | bodenkissen | picnic | outdoor teppich | kissen', { ding: ['sz-wiesendecke', 'picknick'] }), // prettier-ignore
      B('schirm', 'Sonnenschirm', 'a parasol over a garden table|a large white umbrella on a terrace', 'sonnenschirm | ampelschirm | parasol | patio umbrella', { ding: ['sonnenschirm'] }), // prettier-ignore
      B('segel', 'Sonnensegel', 'a triangular shade sail over a patio', 'sonnensegel | shade sail', { ding: ['al-sonnensegel', 'sonnenschirm'] }), // prettier-ignore
    ]),
    ...gruppe('licht', [
      B('lichterkette', 'Lichterkette', 'string lights hanging over a patio in the evening|fairy lights in a garden at night|festoon lights over a table', 'lichterkette | lichterketten | string lights | fairy lights | festoon | partylichter', { seil: 'birnen' }), // prettier-ignore
      B('laterne', 'Laternen', 'lanterns with candles on a terrace|a lantern standing on the ground in a garden', 'laterne | laternen | windlicht | windlichter | lantern | lanterns', { ding: ['laternen-gruppe', 'laterne'] }), // prettier-ignore
      B('fackel', 'Fackeln', 'bamboo torches burning in a garden at night', 'fackel | fackeln | gartenfackel | tiki torch', { ding: ['fackeln'] }), // prettier-ignore
      B('wegleuchte', 'Wegleuchten', 'path lights along a garden path at night|landscape lighting in a garden at night', 'wegleuchten | wegbeleuchtung | gartenbeleuchtung | solarleuchten | path lights | garden lighting', { ding: ['wegleuchten'] }), // prettier-ignore
      B('leuchtkugel', 'Leuchtkugeln', 'glowing light balls on a lawn at night', 'leuchtkugel | leuchtkugeln | kugelleuchten | light balls', { ding: ['leuchtkugeln'] }), // prettier-ignore
      B('kerze', 'Kerzen', 'candles burning on a table outdoors', 'kerze | kerzen | kerzenlicht | candles | candlelight', { ding: ['glaeser-licht', 'kerze'] }), // prettier-ignore
    ]),
    ...gruppe('wasser', [
      B('teich', 'Teich', 'a garden pond with water lilies|a koi pond in a garden|a natural pond with plants on its bank', 'teich | gartenteich | koiteich | naturteich | schwimmteich | biotop | pond | seerosen', { bau: 'teich-frei' }, { fuer: 'wasser' }), // prettier-ignore
      B('bachlauf', 'Bachlauf', 'a small stream running over stones through a garden|a garden waterfall over rocks', 'bachlauf | gartenbach | wasserfall | waterfall | garden stream', { bau: 'wasserlauf' }, { fuer: 'wasser' }), // prettier-ignore
      B('brunnen', 'Quellstein', 'a stone fountain in a garden|water bubbling out of a stone', 'brunnen | gartenbrunnen | springbrunnen | quellstein | sprudelstein | wasserspiel | fountain', { bau: 'quellstein' }, { fuer: 'wasser' }), // prettier-ignore
      B('miniteich', 'Miniteich', 'a small pond in a wooden barrel|a container water garden with water lilies|a bowl with water plants', 'miniteich | wasserschale | zinkwanne | balkonteich | mini pond | container pond', { ding: ['zinkwannenteich', 'wasserschale'] }, { fuer: 'wasser' }), // prettier-ignore
    ]),
    ...gruppe('boden', [
      B('kies', 'Kies', 'a gravel garden with plants|a gravel patio with chairs', 'kies | kiesgarten | kiesfläche | kiesweg | splitt | gravel | schotter', { belag: 'kies' }), // prettier-ignore
      B('naturstein', 'Natursteinplatten', 'flagstone paving in a garden|a patio of natural stone slabs', 'naturstein | natursteinplatten | polygonalplatten | flagstone | steinplatten | sandstein | natursteinterrasse', { belag: 'platten' }), // prettier-ignore
      B('holzdeck', 'Holzdeck', 'a wooden deck with furniture in a garden|a wooden terrace behind a house', 'holzdeck | holzterrasse | terrassendielen | deck | wooden deck | decking', { belag: 'holz' }), // prettier-ignore
      B('klinker', 'Klinker und Pflaster', 'a brick paved garden path|a cobblestone path in a garden', 'klinker | pflaster | kopfsteinpflaster | ziegelweg | brick path | cobblestone', { belag: 'splitt', rand: 'klinker' }), // prettier-ignore
      B('trittsteine', 'Trittsteine', 'stepping stones in a lawn|stepping stones in gravel leading through a garden', 'trittsteine | trittplatten | stepping stones | stepping stone', { weg: 'tritt' }), // prettier-ignore
      B('weg', 'Geschwungener Weg', 'a winding garden path between flower beds|a narrow path leading through a lush garden', 'gartenweg | weg | wege | pfad | garden path | pathway | walkway', { weg: 'kies' }), // prettier-ignore
      B('stufen', 'Gartentreppe', 'stone steps in a garden|garden stairs on a slope between plants', 'gartentreppe | treppe | stufen | hang | hanggarten | garden steps | garden stairs | terraced garden', { bau: 'schwellenstufen' }), // prettier-ignore
      B('mulch', 'Rindenmulch', 'a bark mulch path in a garden', 'rindenmulch | mulch | mulchweg', { belag: 'mulch' }), // prettier-ignore
      B('rasen', 'Rasen', 'a large neat lawn in a garden', 'rasen | rasenfläche | lawn', { rasen: 'kurz' }), // prettier-ignore
    ]),
    ...gruppe('grenze', [
      B('steinmauer', 'Natursteinmauer', 'a dry stone wall in a garden with plants|a low natural stone wall', 'trockenmauer | natursteinmauer | steinmauer | stone wall | gabionen | gabione', { grenze: 'mauer-frei', o: { mauer: 'trocken' } }), // prettier-ignore
      B('holzzaun', 'Holzzaun', 'a wooden picket fence with flowers|a rustic wooden garden fence', 'zaun | gartenzaun | holzzaun | staketenzaun | lattenzaun | picket fence', { grenze: 'zaun-frei', o: { zaun: 'zaun' } }), // prettier-ignore
      B('sichtschutz', 'Sichtschutz aus Holz', 'a wooden slat privacy screen in a garden|a modern horizontal wood fence with plants', 'sichtschutz | sichtschutzwand | sichtschutzzaun | lamellenzaun | privacy screen | privacy fence', { grenze: 'sichtschutz' }), // prettier-ignore
      B('flechtzaun', 'Flechtzaun', 'a woven willow fence in a garden', 'weidenzaun | flechtzaun | weidengeflecht | wattle fence | weide geflochten', { grenze: 'zaun-frei', o: { zaun: 'weidenzaun' } }), // prettier-ignore
      B('hecke', 'Geschnittene Hecke', 'a clipped hedge around a garden|low boxwood hedges in a formal garden', 'hecke | hecken | buchsbaumhecke | hedge | boxwood', { grenze: 'hecke-frei', o: { hecke: 'schnitt' } }), // prettier-ignore
      B('rosenbogen', 'Rosenbogen', 'a garden arch covered with roses|an arched trellis over a garden path', 'rosenbogen | rankbogen | rose arch | garden arch | torbogen', { ding: ['rosenbogen-alt'], bau: 'rosenbogen' }), // prettier-ignore
      B('gartentor', 'Gartentor', 'a wooden garden gate|an old gate leading into a garden', 'gartentor | gartentür | pforte | garden gate', { bau: 'gartentor' }), // prettier-ignore
      B('rankgitter', 'Grüne Wand', 'a trellis with climbing plants on a wall|a house wall covered with climbing plants|a vertical garden wall', 'rankgitter | rankhilfe | spalier | vertikaler garten | grüne wand | fassadenbegrünung | kletterpflanzen | trellis | vertical garden | green wall', { ding: ['al-rankgitter', 'spalierbirne'] }), // prettier-ignore
    ]),
    ...gruppe('beet', [
      B('hochbeet', 'Hochbeet', 'wooden raised garden beds with vegetables|a raised planter bed in a garden', 'hochbeet | hochbeete | raised bed | raised beds | raised garden bed | planter box', { bau: 'hochbeet' }, { fuer: 'gemuese' }), // prettier-ignore
      B('gemuesebeet', 'Gemüsegarten', 'a vegetable garden with rows of vegetables|a kitchen garden with beds', 'gemüsegarten | gemüsebeet | gemüse | bauerngarten | selbstversorger | vegetable garden | kitchen garden | potager', { beet: 'gemuese' }, { fuer: 'gemuese' }), // prettier-ignore
      B('kraeuter', 'Kräuter', 'a herb garden|pots of herbs on a shelf|a herb spiral', 'kräuter | kräutergarten | kräuterspirale | kräuterbeet | herb garden | herbs', { ding: ['sz-kraeuterspirale', 'kraeuterkisten'], beet: 'kraeuter' }, { fuer: 'gemuese' }), // prettier-ignore
      B('staudenbeet', 'Staudenbeet', 'a perennial flower border|a colourful flower bed in a garden|a lush border full of blooming perennials', 'staudenbeet | stauden | blumenbeet | blumen | blütenmeer | flower bed | perennial | flower border | cut flowers', { beet: 'stauden' }), // prettier-ignore
      B('graeser', 'Gräserbeet', 'ornamental grasses in a garden|a modern garden with ornamental grasses|pampas grass', 'gräser | ziergräser | gräserbeet | pampasgras | präriegarten | präriebeet | ornamental grass | ornamental grasses | pampas grass', { beet: 'graeser' }), // prettier-ignore
      B('schattenbeet', 'Schattenbeet', 'a shade garden with ferns and hostas|a woodland garden under trees', 'schattenbeet | schattengarten | schattenpflanzen | waldgarten | farne | shade garden | woodland garden', { beet: 'schatten' }), // prettier-ignore
      B('steingarten', 'Steingarten', 'a rock garden with alpine plants|a rockery with succulents', 'steingarten | alpinum | rock garden | rockery | sukkulentenbeet', { beet: 'steingarten' }), // prettier-ignore
      B('blumenwiese', 'Blumenwiese', 'a wildflower meadow in bloom|a natural garden with tall grass and wildflowers', 'blumenwiese | wildblumen | wildblumenwiese | bienenwiese | wildflower | wildflowers | meadow | naturgarten', { wiese: 'bunt' }, { fuer: 'natur' }), // prettier-ignore
      B('kuebel', 'Kübelpflanzen', 'many potted plants on a terrace|large plant pots next to a door|terracotta pots with plants', 'kübel | kübelpflanzen | blumentopf | blumentöpfe | terrakotta | pflanzkübel | töpfe | planters | flower pots | container garden | terracotta', { ding: ['terrakotta-gruppe', 'al-graeserkuebel'] }), // prettier-ignore
      B('ampel', 'Blumenampeln', 'hanging baskets with flowers', 'blumenampel | hängeampel | hanging basket | hanging baskets', { ding: ['blumenampel'] }), // prettier-ignore
      B('blumenkasten', 'Blumenkästen', 'a window box full of flowers', 'blumenkasten | balkonkasten | balkonblumen | window box', { ding: ['blumenkasten', 'geranien'] }), // prettier-ignore
      B('obst', 'Obstbäume', 'fruit trees in a garden|an apple tree full of apples', 'obstbaum | obstbäume | apfelbaum | obstgarten | streuobst | fruit tree | orchard', { pflanze: ['apfel-rebella', 'birne-conference'] }, { fuer: 'obst' }), // prettier-ignore
      B('beeren', 'Beerensträucher', 'berry bushes with ripe berries in a garden', 'beeren | beerensträucher | himbeeren | johannisbeeren | naschgarten | naschobst | berries', { pflanze: ['johannisbeere-rot', 'himbeere-herbst', 'stachelbeere'] }, { fuer: 'obst' }), // prettier-ignore
      B('upcycling', 'Alte Dinge bepflanzt', 'an old wheelbarrow planted with flowers|old boots and tins used as flower pots', 'upcycling | upcycled | schubkarre bepflanzt | gummistiefel bepflanzt | vintage deko | zinkwanne bepflanzt', { ding: ['blumenkarre', 'stiefelblumen'] }), // prettier-ignore
    ]),
    ...gruppe('kind', [
      B('sandkasten', 'Sandkasten', "a children's sandbox in a garden", 'sandkasten | sandkiste | sandpit | sandbox', { bau: 'sandkasten' }, { fuer: 'kinder' }), // prettier-ignore
      B('spielturm', 'Spielturm', 'a playground with a slide and swings in a garden|a wooden climbing frame for children', 'spielplatz | spielturm | klettergerüst | rutsche | playground | playset', { ding: ['al-spielturm'], bau: 'schaukel' }, { fuer: 'kinder' }), // prettier-ignore
      B('spielhaus', 'Spielhaus', "a children's playhouse in a garden", 'spielhaus | kinderhaus | playhouse', { ding: ['al-spielhaus', 'sz-tipi'] }, { fuer: 'kinder' }), // prettier-ignore
      B('trampolin', 'Trampolin', 'a trampoline in a garden', 'trampolin | trampoline', { ding: ['al-trampolin'] }, { fuer: 'kinder' }), // prettier-ignore
      B('tipi', 'Tipi', 'a teepee tent in a garden', 'tipi | teepee | indianerzelt', { ding: ['sz-tipi'] }, { fuer: 'kinder' }), // prettier-ignore
      B('insektenhotel', 'Insektenhotel', 'an insect hotel|a bug hotel made of wood', 'insektenhotel | bienenhotel | insect hotel | bug hotel', { ding: ['insektenhaus'] }, { fuer: 'natur' }), // prettier-ignore
      B('vogelhaus', 'Vogelhaus', 'a birdhouse in a garden|a bird feeder with birds', 'vogelhaus | nistkasten | futterhaus | vogelhäuschen | birdhouse | bird feeder', { bau: 'futterhaus' }, { fuer: 'natur' }), // prettier-ignore
      B('vogelbad', 'Vogeltränke', 'a stone bird bath in a garden', 'vogeltränke | vogelbad | vogelbecken | bird bath | birdbath', { ding: ['vogeltraenke'] }, { fuer: 'natur' }), // prettier-ignore
      B('huehner', 'Hühnerstall', 'a chicken coop in a garden|chickens in a garden', 'hühner | hühnerstall | hühnerhaus | chicken coop', { bau: 'pf-huehner' }), // prettier-ignore
      B('bienen', 'Bienenstock', 'beehives in a garden', 'bienenstock | imkern | beehive | bienenkasten', { ding: ['sz-bienenstock'] }, { fuer: 'natur' }), // prettier-ignore
    ]),
    ...gruppe('deko', [
      B('skulptur', 'Skulptur', 'a stone statue in a garden|a buddha statue in a garden|a modern garden sculpture', 'skulptur | statue | buddha | gartenfigur | steinfigur | sculpture', {}), // prettier-ignore
      B('zwerg', 'Gartenzwerg', 'a garden gnome', 'gartenzwerg | gnome', { ding: ['gartenzwerg'] }), // prettier-ignore
      B('windspiel', 'Windspiel', 'a wind chime hanging in a garden', 'windspiel | windspiele | wind chime', { ding: ['windspiel'] }), // prettier-ignore
      B('wimpel', 'Wimpelkette', 'bunting flags at a garden party', 'wimpelkette | girlande | bunting', { seil: 'wimpel' }), // prettier-ignore
      B('findling', 'Findlinge', 'large boulders between plants in a garden|big natural rocks in a garden', 'findling | findlinge | felsen | feldsteine | boulder | boulders', { bau: 'steinhaufen' }), // prettier-ignore
      B('fass', 'Holzfass', 'a wooden barrel used as a planter|an old wine barrel in a garden', 'holzfass | weinfass | regentonne | wine barrel | barrel planter', { ding: ['fasshortensie', 'holzfass'] }), // prettier-ignore
    ]),
    ...gruppe('pflanze', [
      B('lavendel', 'Lavendel', 'lavender plants in a garden|a border of purple lavender', 'lavendel | lavender', { pflanze: ['lavendel'] }), // prettier-ignore
      B('hortensie', 'Hortensien', 'hydrangeas in a garden|a blue hydrangea bush|white panicle hydrangeas', 'hortensie | hortensien | hydrangea | hydrangeas | annabelle', { pflanze: ['bauernhortensie', 'rispenhortensie'] }), // prettier-ignore
      B('rose', 'Rosen', 'roses blooming in a garden|a rose garden|a rose bush', 'rose | rosen | rosengarten | rosenbeet | roses | rose garden', { pflanze: ['beetrose'], beet: 'rosen' }), // prettier-ignore
      B('kletterrose', 'Kletterrosen', 'climbing roses on a house wall', 'kletterrose | kletterrosen | climbing rose | climbing roses | ramblerrose', { pflanze: ['kletterrose'] }), // prettier-ignore
      B('pfingstrose', 'Pfingstrosen', 'pink peonies in a garden', 'pfingstrose | pfingstrosen | peony | peonies', { pflanze: ['pfingstrose'] }), // prettier-ignore
      B('sonnenhut', 'Sonnenhut', 'purple coneflowers in a garden|echinacea flowers', 'sonnenhut | echinacea | coneflower | rudbeckia', { pflanze: ['sonnenhut', 'sonnenhut-gelb'] }), // prettier-ignore
      B('salbei', 'Ziersalbei', 'purple salvia flowers in a garden bed|catmint along a path', 'ziersalbei | steppensalbei | salvia | katzenminze | nepeta | catmint', { pflanze: ['steppensalbei', 'katzenminze'] }), // prettier-ignore
      B('rittersporn', 'Rittersporn', 'blue delphinium flowers|foxgloves and tall flower spikes in a cottage garden', 'rittersporn | delphinium | fingerhut | foxglove | stockrose | stockrosen | lupine | lupinen', { pflanze: ['rittersporn'] }), // prettier-ignore
      B('margerite', 'Margeriten', 'white daisies in a garden', 'margerite | margeriten | daisy | daisies', { pflanze: ['margerite'] }), // prettier-ignore
      B('sonnenblume', 'Sonnenblumen', 'sunflowers in a garden', 'sonnenblume | sonnenblumen | sunflower | sunflowers', { pflanze: ['sonnenblume'] }), // prettier-ignore
      B('tulpe', 'Tulpen', 'tulips blooming in spring', 'tulpe | tulpen | tulip | tulips', { pflanze: ['tulpe'] }), // prettier-ignore
      B('narzisse', 'Narzissen', 'yellow daffodils in spring', 'narzisse | narzissen | osterglocke | osterglocken | daffodil | daffodils', { pflanze: ['narzisse'] }), // prettier-ignore
      B('krokus', 'Krokusse', 'crocuses and snowdrops in early spring', 'krokus | krokusse | schneeglöckchen | frühblüher | crocus | snowdrops', { pflanze: ['krokus'] }), // prettier-ignore
      B('allium', 'Zierlauch', 'purple allium flower globes in a garden', 'allium | zierlauch | alliums', { pflanze: ['schnittlauch'] }), // prettier-ignore
      B('taglilie', 'Taglilien', 'orange daylilies in a garden', 'taglilie | taglilien | daylily | lilien', { pflanze: ['taglilie'] }), // prettier-ignore
      B('dahlie', 'Dahlien', 'dahlias in bloom|zinnias and dahlias in a cutting garden', 'dahlie | dahlien | dahlia | dahlias | schnittblumen | zinnien', { ding: ['strauss-dahlien'], pflanze: ['phlox'] }), // prettier-ignore
      B('aster', 'Herbstastern', 'purple asters blooming in autumn', 'aster | astern | herbstastern', { pflanze: ['herbstaster'] }), // prettier-ignore
      B('mohn', 'Mohn', 'red poppies in a meadow', 'mohn | klatschmohn | mohnblumen | poppy | poppies', { wiese: 'mohn' }), // prettier-ignore
      B('funkie', 'Funkien', 'hosta plants with large leaves in the shade', 'funkie | funkien | hosta | hostas', { pflanze: ['funkie'] }), // prettier-ignore
      B('farn', 'Farne', 'ferns in a garden|a tree fern in a garden', 'farn | farne | fern | ferns', { pflanze: ['straussenfarn'] }), // prettier-ignore
      B('chinaschilf', 'Ziergräser', 'tall miscanthus grass in a garden|fountain grass with fluffy seed heads', 'chinaschilf | miscanthus | lampenputzergras | federgras | pennisetum', { pflanze: ['chinaschilf', 'lampenputzergras'] }), // prettier-ignore
      B('bambus', 'Bambus', 'bamboo in a garden as a screen', 'bambus | bamboo', { pflanze: ['fargesia'] }), // prettier-ignore
      B('ahorn', 'Fächerahorn', 'a red japanese maple in a garden', 'fächerahorn | japanischer ahorn | japanese maple | acer palmatum', { pflanze: ['faecherahorn'] }), // prettier-ignore
      B('olive', 'Olivenbaum', 'an olive tree in a pot|olive trees in a mediterranean garden', 'olive | olivenbaum | olivenbäume | olive tree | olivenbäumchen', { ding: ['olive'] }), // prettier-ignore
      B('zitrus', 'Zitronenbaum', 'a lemon tree in a terracotta pot', 'zitrone | zitronenbaum | zitronenbäumchen | zitrus | orangenbaum | lemon tree', { ding: ['zitrone'] }), // prettier-ignore
      B('palme', 'Palmen', 'palm trees in a garden|a palm in a pot on a terrace', 'palme | palmen | palm tree | hanfpalme', { ding: ['feige', 'fensterblatt'] }), // prettier-ignore
      B('buchs', 'Kugeln aus Buchs', 'round clipped boxwood balls in a garden|topiary balls in pots', 'buchs | buchsbaum | buchskugeln | buchsbaumkugeln | topiary | formschnitt | kugelförmig', { pflanze: ['buchsbaum'] }), // prettier-ignore
      B('rhododendron', 'Rhododendron', 'a rhododendron bush in bloom|azaleas in bloom', 'rhododendron | azalee | azaleen | azalea', { pflanze: ['rhododendron'] }), // prettier-ignore
      B('flieder', 'Flieder', 'a lilac bush in bloom', 'flieder | lilac', { pflanze: ['flieder'] }), // prettier-ignore
      B('magnolie', 'Magnolie', 'a magnolia tree in bloom', 'magnolie | magnolien | magnolia', { pflanze: ['tulpenmagnolie'] }), // prettier-ignore
      B('kirschbluete', 'Zierkirsche', 'a cherry tree with pink blossom', 'kirschblüte | zierkirsche | kirschbaum | cherry blossom | sakura', { pflanze: ['zierkirsche'] }), // prettier-ignore
      B('birke', 'Birken', 'white birch trunks in a garden', 'birke | birken | birch', { pflanze: ['birke'] }), // prettier-ignore
      B('kiefer', 'Kiefer', 'a cloud pruned pine tree in a japanese garden|a mountain pine in a garden', 'kiefer | bonsai | schwarzkiefer | bergkiefer | pine | niwaki', { pflanze: ['bergkiefer', 'waldkiefer'] }), // prettier-ignore
      B('clematis', 'Clematis', 'a purple clematis climbing on a trellis', 'clematis | waldrebe', { pflanze: ['clematis'] }), // prettier-ignore
      B('blauregen', 'Blauregen', 'wisteria hanging from a pergola', 'blauregen | glyzinie | wisteria', { pflanze: ['blauregen'] }), // prettier-ignore
      B('efeu', 'Efeu', 'ivy growing on a wall', 'efeu | ivy', { pflanze: ['efeu'] }), // prettier-ignore
      B('wein', 'Weinreben', 'grape vines growing over a pergola', 'weinrebe | weinreben | weinlaub | trauben | grapevine | wilder wein', { pflanze: ['wein-regent', 'wilder-wein'] }), // prettier-ignore
      B('geranie', 'Geranien', 'red geraniums in pots', 'geranie | geranien | pelargonien | petunien | geranium | petunia', { ding: ['geranien'] }), // prettier-ignore
      B('sukkulente', 'Sukkulenten', 'succulents in a bowl|cacti and agaves in a dry garden', 'sukkulente | sukkulenten | kakteen | kaktus | agave | hauswurz | succulent | succulents | cactus', { ding: ['sukkulente', 'kakteen'] }), // prettier-ignore
      B('tomate', 'Tomaten', 'tomato plants with ripe tomatoes', 'tomate | tomaten | tomato | tomatoes', { ding: ['tomatendach', 'tomate'], pflanze: ['tomate'] }, { fuer: 'gemuese' }), // prettier-ignore
      B('erdbeere', 'Erdbeeren', 'strawberry plants with ripe strawberries', 'erdbeere | erdbeeren | strawberry | strawberries', { ding: ['erdbeerturm'], pflanze: ['gartenerdbeere'] }, { fuer: 'obst' }), // prettier-ignore
      B('kuerbis', 'Kürbisse', 'pumpkins growing in a garden|pumpkins as autumn decoration at a door', 'kürbis | kürbisse | pumpkin | pumpkins', { pflanze: ['kuerbis'] }, { fuer: 'gemuese' }), // prettier-ignore
    ]),
    // the looks of a garden: they choose floor, plants and colours of a corner, and the kind of whole garden that is proposed
    ...gruppe('stil', [
      B('modern', 'modern', 'a modern minimalist garden with clean lines|a contemporary garden with concrete and grasses', 'modern | moderner garten | minimalistisch | minimalist | schlicht | contemporary | puristisch', {}, { farbe: 'grau' }), // prettier-ignore
      B('laendlich', 'ländlich', 'an english cottage garden full of flowers|a country garden with a picket fence', 'cottage | cottage garden | cottagegarten | landhaus | ländlich | englischer garten | bauerngarten | country', {}, { farbe: 'natur' }), // prettier-ignore
      B('mediterran', 'mediterran', 'a mediterranean garden with olive trees, lavender and terracotta pots|an italian courtyard with gravel', 'mediterran | mediterraner garten | toskana | italienisch | provence | mediterranean | griechisch', {}, { farbe: 'ocker' }), // prettier-ignore
      B('japanisch', 'japanisch', 'a japanese garden with maple, moss and stone lantern|a zen garden with raked gravel', 'japanisch | japanischer garten | japangarten | zen | zengarten | japanese garden | asiatisch', {}, { farbe: 'schwarz' }), // prettier-ignore
      B('naturnah', 'naturnah', 'a wild natural garden with native plants|an overgrown romantic wild garden', 'naturnah | naturgarten | wildgarten | wild | permakultur | wilder garten | natural garden', {}, { farbe: 'grau', fuer: 'natur' }), // prettier-ignore
      B('rustikal', 'rustikal', 'a rustic garden with old wood and stone', 'rustikal | rustic | altholz | landhausstil | farmhouse', {}, { farbe: 'grau' }), // prettier-ignore
      B('romantisch', 'romantisch', 'a romantic garden corner with roses and candles', 'romantisch | romantic | verspielt | shabby | shabby chic', {}, { farbe: 'weiss' }), // prettier-ignore
      B('boho', 'Boho', 'a boho patio with rugs, cushions and macrame', 'boho | bohemian | hippie | ibiza', {}, { farbe: 'honig' }), // prettier-ignore
      B('tropisch', 'tropisch', 'a tropical garden with palms and large lush leaves|a jungle garden', 'tropisch | dschungel | tropical | jungle | exotisch | bali', {}, { farbe: 'honig' }), // prettier-ignore
      B('formal', 'klassisch', 'a formal garden with clipped box hedges and symmetry', 'formal | klassisch | barock | symmetrisch | formaler garten | french garden | knot garden', {}, { farbe: 'weiss' }), // prettier-ignore
      B('skandinavisch', 'skandinavisch', 'a scandinavian terrace with light wood and white textiles', 'skandinavisch | scandi | hygge | nordisch | scandinavian', {}, { farbe: 'natur' }), // prettier-ignore
      B('klein', 'kleiner Garten', 'a small narrow city garden|a small balcony with plants and a chair|a rooftop terrace with plants', 'kleiner garten | kleine gärten | reihenhausgarten | reihenhaus | balkon | dachterrasse | small garden | small backyard | balcony | rooftop | innenhof | courtyard', {}), // prettier-ignore
    ]),
    ...gruppe('zeit', [
      B('abend', 'Abendstimmung', 'a garden at night with warm lights|a cosy terrace in the evening light', 'abend | abends | nacht | night | abendstimmung | sommerabend | cozy | gemütlich', {}), // prettier-ignore
      B('fruehling', 'Frühling', 'a garden in spring with blooming bulbs', 'frühling | frühlingsgarten | spring | ostern', {}), // prettier-ignore
      B('herbst', 'Herbst', 'a garden in autumn with orange leaves', 'herbst | herbstgarten | autumn | fall', {}), // prettier-ignore
      B('winter', 'Winter', 'a garden in winter covered with snow', 'winter | weihnachten | winter garden | advent | christmas', {}), // prettier-ignore
    ]),
    // what a corner is made of
    ...gruppe('stoff', [
      B('corten', 'Cortenstahl', 'corten steel planters in a garden|rusty steel garden edging', 'corten | cortenstahl | edelrost | rost | rusty', {}, { rand: 'stahl' }), // prettier-ignore
      B('beton', 'Beton', 'concrete planters and a concrete wall in a garden|large concrete paving slabs', 'beton | sichtbeton | betonplatten | concrete', {}, { rand: 'stahl' }), // prettier-ignore
      B('holzhell', 'Helles Holz', 'light natural wood garden furniture', 'lärche | teak | helles holz | akazie', {}, { farbe: 'natur' }), // prettier-ignore
      B('holzdunkel', 'Dunkles Holz', 'dark stained wood garden structures|a black wooden pergola', 'schwarz | anthrazit | dunkles holz | black fence | black', {}, { farbe: 'schwarz' }), // prettier-ignore
      B('weiss', 'Weiß gestrichen', 'white painted wooden garden furniture|a white pergola', 'weiß | weiss | white', {}, { farbe: 'weiss' }), // prettier-ignore
    ]),
    // … and what is no garden at all: said so, instead of finding a pergola in a plate of pasta
    ...gruppe('sonst', [
      B('drinnen', 'ein Zimmer', 'a living room interior|a bedroom|an indoor kitchen', '', {}), // prettier-ignore
      B('essen', 'Essen', 'a plate of food|a cake', '', {}), // prettier-ignore
      B('mensch', 'ein Mensch', 'a portrait of a person|a selfie|a person posing in an outfit', '', {}), // prettier-ignore
      B('text', 'Text', 'a screenshot of text|a poster with text|a page of a book', '', {}), // prettier-ignore
      B('plan', 'ein gezeichneter Plan', 'a landscape design plan drawn from above|a hand drawn garden plan', 'gartenplan | garden plan | planting plan | pflanzplan', {}), // prettier-ignore
      B('tier', 'ein Tier', 'a close-up of a dog|a cat|a bird', '', {}), // prettier-ignore
      B('fahrzeug', 'ein Fahrzeug', 'a car on a street|a motorcycle|an aeroplane', '', {}), // prettier-ignore
      B('stadt', 'eine Stadt', 'city buildings and a street|a skyscraper', '', {}), // prettier-ignore
      B('landschaft', 'eine Landschaft', 'mountains and a lake|a sandy beach and the sea|a forest from far away', '', {}), // prettier-ignore
      B('ding', 'ein einzelner Gegenstand', 'a product photo on a white background|a close-up of a gadget', '', {}), // prettier-ignore
    ]),
  ];
  const VON = new Map(LISTE.map(b => [b.id, b]));
  // what the chips are called together, in the order they are shown
  const GRUPPEN = [
    ['stil', 'Stil'],
    ['bau', 'Bauten und Plätze'],
    ['sitzen', 'Sitzen und Liegen'],
    ['wasser', 'Wasser'],
    ['licht', 'Licht'],
    ['boden', 'Boden und Wege'],
    ['grenze', 'Mauer, Zaun, Hecke'],
    ['beet', 'Beete'],
    ['pflanze', 'Pflanzen'],
    ['kind', 'Kinder und Tiere'],
    ['deko', 'Deko'],
    ['stoff', 'Material'],
    ['zeit', 'Stimmung'],
  ];
  return { LISTE, VON, GRUPPEN, von: id => VON.get(id) || null };
})();
