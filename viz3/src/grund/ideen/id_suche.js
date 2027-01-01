// ===================== planer: a search for pictures right here, in free collections (IDSUCHE) =====================
// F20 (Falko, 1.1.2027, 13:17): „… oder zumindest innerhalb des Planers dann die Google-Bildsuche aktivieren, um da eben interessante Bilder zu finden, die ich dann in 3D-Objekte
// verwandeln will.“ Google lets no other page do that since that very day. Openverse (most of it is Flickr) and Wikimedia Commons answer every page, cost nothing, want no key, and say of
// each picture who made it and under which licence; and what they show may be read, so a thing can be cut out of it. Nobody is asked before somebody has searched, and nothing goes
// there but the words.
//   IDSUCHE.suche(wort, { seite = 1 })   → Promise<[{ klein, gross, b, h, titel, von, lizenz, url }]>: twenty at a time, the best first; [] where there is nothing (more);
//                                          it throws where nobody answered
// Two things make it a search for a garden:
//   the words    they know English better than German: „Gartenbank aus Holz, weiß“ is asked as „white wooden garden bench“ and „garden bench“, and as „Gartenbank“ (DINGE, WIE)
//   whom         where this website has a door to Pixabay and Pexels (erprobung/dienst/bildsuche.js, EIGEN): that one first, their photographs are of today; where fewer than twenty of them
//                show the very thing, Commons as well, which answers everybody; Openverse, which gives a stranger a dozen answers a day, only where that is not enough
//   the order    a thing whose title or keyword says the word comes first; maps, museums, landscapes, rooms, parties and animals go back (HINTEN), what nobody wants to see in a
//                garden planner does not come at all (NIE), and of one photographer there are two at most among twenty
//   IDSUCHE.EIGEN.von()                  → the address of that door with everything but the question behind it, '' where there is none (ideen.js)          IDSUCHE.EIGEN.haus  whose pictures came
// Pure, for the tests: frage(wort), anfragen(F, seite), lies.openverse(json), lies.commons(json), lies.tuer(json), wert(e, F), waehle(L, n).
import { IDTEXT } from './id_text.js';
export const IDSUCHE = (() => {
  const SEITE = 20,
    // (who has not answered after so long is left out, and who is later than the first with enough pictures by so much is not waited for: what he brings comes with „Mehr zeigen“)
    FRIST = 6000,
    NACHZUG = 1200,
    JE = 2,
    // (somebody put it into the drawer of that thing by hand: worth more than a word somewhere in its text, less than its title)
    FACH = 1.5,
    // (photographs of today, sorted already where they come from: those that show the thing stand before everything out of an archive, those that do not among it)
    HEUTE = 4.5;

  // ---------------- the words ----------------
  // what it is called there / what else one may ask for : the words people here use for it. Both services want every word of a question, so each has few of them.
  const DINGE = `
garden / garden design : Garten, Gartenidee, Gartenideen, Gartengestaltung
pergola / garden pergola : Pergola, Rankpergola, Laubengang
gazebo / garden pavilion : Pavillon, Gartenpavillon, Sitzpavillon
garden greenhouse / greenhouse : Gewächshaus, Glashaus, Tomatenhaus, Treibhaus
greenhouse* old windows / greenhouse* recycled windows : Gewächshaus aus alten Fenstern, Gewächshaus alte Fenster, Altglas
orangery / victorian greenhouse : Orangerie
sunroom / conservatory* glass : Wintergarten
garden shed / wooden shed : Gartenhaus, Gartenhäuschen, Gartenhütte, Gartenschuppen, Gerätehaus, Geräteschuppen, Schuppen, Hütte, Holzhütte, Gartenkammer
garden summerhouse / garden room : Gartenlaube, Laube, Sommerhaus, Gartenzimmer
garden office / garden studio : Gartenbüro, Gartenstudio, Atelier, Gartenatelier, Werkstatt
log cabin / wooden cabin : Blockhaus, Blockhütte, Holzhaus
allotment shed / allotment garden : Schrebergarten, Schrebergartenhaus, Schrebergartenlaube, Kleingarten, Datsche
barrel sauna / outdoor sauna : Fasssauna, Saunafass
outdoor sauna / sauna cabin : Sauna, Saunahaus, Gartensauna, Außensauna
hot tub / wooden hot tub : Badezuber, Badefass, Whirlpool, Jacuzzi, Hottub
garden pool / backyard pool : Pool, Schwimmbecken, Swimmingpool, Schwimmbad
plunge pool / small pool : Minipool, Tauchbecken
swimming pond / natural pool : Schwimmteich, Naturpool
pool house / poolside cabana : Poolhaus
tree house / treehouse : Baumhaus
japanese tea house / tea house garden : Teehaus
shepherds hut / shepherd hut : Schäferwagen, Schäferkarren
circus wagon / wooden caravan : Zirkuswagen
bauwagen / wooden trailer : Bauwagen
tiny house / small cabin : Tinyhaus, Tiny House, Minihaus
yurt / glamping tent : Jurte, Glamping
party tent / garden marquee : Zelt, Partyzelt, Festzelt
outdoor kitchen / summer kitchen : Außenküche, Outdoorküche, Outdoor Küche, Gartenküche, Sommerküche
barbecue grill / backyard barbecue : Grill, Kugelgrill, Gasgrill, Holzkohlegrill, Grillplatz, Grillecke, Barbecue, BBQ
brick barbecue / stone barbecue : Grillkamin, Steingrill, Gemauerter Grill
barbecue smoker / smokehouse : Smoker, Räucherofen
pizza oven / outdoor pizza oven : Pizzaofen, Steinbackofen, Steinofen
bread oven / clay oven : Backofen, Lehmofen, Brotbackofen, Backhaus
fire pit / stone fire pit : Feuerstelle, Feuerplatz, Feuergrube, Feuerecke
campfire / campfire bench : Lagerfeuer
fire bowl / fire pit bowl : Feuerschale
fire basket / brazier : Feuerkorb
swedish torch / swedish candle fire : Schwedenfeuer
outdoor fireplace / patio fireplace : Gartenkamin, Kamin, Außenkamin, Terrassenkamin
outdoor cinema / backyard movie : Freiluftkino, Gartenkino, Outdoorkino, Kino
outdoor shower / garden shower : Gartendusche, Außendusche, Dusche, Outdoordusche
firewood stack / wood pile : Holzstapel, Holzlager, Brennholz, Kaminholz, Holzunterstand
garden bridge / wooden footbridge : Brücke, Gartenbrücke, Holzbrücke
wooden jetty / garden boardwalk : Steg, Holzsteg, Bootssteg
carport / wooden carport : Carport
garage / wooden garage : Garage
bike shed / bicycle shed : Fahrradschuppen, Fahrradhaus, Fahrradgarage, Fahrradunterstand
bin store / wheelie bin : Mülltonnenbox, Mülltonne, Müllbox, Mülltonnenhaus
door canopy / porch roof : Vordach
covered patio / patio roof : Terrassendach, Terrassenüberdachung, Überdachung
awning / patio awning : Markise
old well / water well : Ziehbrunnen, Brunnenhaus, Schachtbrunnen
old barn / wooden barn : Scheune
garden windmill / windmill : Windmühle
wind wheel / pinwheel : Windrad
outdoor bar / tiki bar : Gartenbar, Bar, Theke, Strandbar, Außenbar
garden pagoda / pagoda : Pagode
torii gate / torii : Torii
garden folly / folly ruin : Ruine, Gartenruine
garden grotto / grotto : Grotte
root cellar / earth cellar : Erdkeller
outhouse / compost toilet : Plumpsklo, Toilettenhäuschen, Gartentoilette, Komposttoilette
patio furniture / outdoor sofa : Lounge, Loungeecke, Loungemöbel, Gartensofa, Sofa, Sitzecke, Sofaecke, Gartenmöbel, Sitzgruppe, Sitzplatz, Terrassenmöbel
pallet furniture / pallet sofa : Palettenmöbel, Palettensofa, Palette, Europalette, Palettenbank
garden table / patio table : Gartentisch, Tisch
outdoor dining / garden table* chairs : Gartenparty, Esstisch, Tafel, Essplatz, Essecke
bistro table / bistro chairs : Bistrotisch, Frühstücksplatz, Bistroset, Bistro, Kaffeetisch
picnic table / beer garden table : Picknicktisch, Biertisch, Bierbank, Biertischgarnitur, Bierzeltgarnitur
garden bench / park bench : Bank, Gartenbank, Sitzbank, Parkbank
stone bench / garden stone seat : Steinbank
tree bench / bench* around tree : Baumbank, Rundbank
log bench / tree trunk bench : Stammbank, Baumstamm, Baumstammbank
tree stump / tree stump stool : Baumstumpf, Holzklotz
hammock / garden hammock : Hängematte
hanging chair / egg chair : Hängesessel, Hängekorb, Hängestuhl, Schwebesessel, Hängeei
garden swing / swing seat : Schaukel, Gartenschaukel, Hollywoodschaukel, Schaukelbank
tree swing / rope swing : Baumschaukel
sun lounger / deck chair : Sonnenliege, Gartenliege, Liege, Liegestuhl
outdoor daybed / garden daybed : Daybed, Sonneninsel, Gartenbett
garden chair / garden chairs : Stuhl, Gartenstuhl
adirondack chair / adirondack chairs : Adirondack, Holzsessel, Gartensessel, Sessel
strandkorb / beach chair : Strandkorb
picnic blanket / garden picnic : Picknickdecke, Picknick
garden cushions / outdoor cushions : Kissen, Bodenkissen, Sitzkissen
garden parasol / patio umbrella : Sonnenschirm, Ampelschirm, Schirm
shade sail / sun sail : Sonnensegel, Segel
string lights garden / fairy lights garden : Lichterkette, Partylichter
garden lantern / outdoor lantern : Laterne, Windlicht, Gartenlaterne
stone lantern / japanese lantern : Steinlaterne, Japanlaterne
tiki torch / garden torch : Fackel, Gartenfackel
garden lights / path lights : Wegleuchte, Wegbeleuchtung, Gartenbeleuchtung, Gartenleuchte, Solarleuchte, Gartenlampe, Lampe, Licht
globe lights / garden globe light : Leuchtkugel, Kugelleuchte
garden candles / outdoor candles : Kerze, Kerzenlicht
lamp post / street lamp : Straßenlaterne, Laternenpfahl
garden pond / fish pond : Teich, Gartenteich
koi pond / japanese pond : Koiteich
water lily pond / water lilies : Seerosenteich, Seerose
wildlife pond / natural pond : Naturteich, Biotop
garden stream / small stream : Bachlauf, Bach, Gartenbach
garden waterfall / small waterfall : Wasserfall
garden fountain / fountain : Brunnen, Gartenbrunnen, Springbrunnen, Wasserspiel
stone fountain / garden water feature : Quellstein, Sprudelstein, Steinbrunnen
container pond / barrel pond : Miniteich, Wasserschale, Balkonteich
zinc tub / tin bath : Zinkwanne
water pump / hand pump : Wasserpumpe, Handpumpe, Schwengelpumpe, Pumpe
stone trough / water trough : Steintrog, Wassertrog, Trog, Tränke
water wheel / garden water wheel : Wasserrad, Mühlrad
rain barrel / water butt : Regentonne, Regenfass, Wassertonne
watering can / garden watering can : Gießkanne
wheelbarrow / old wheelbarrow : Schubkarre
garden hose / garden tap : Gartenschlauch, Wasserhahn
gravel garden / gravel path : Kies, Kiesgarten, Kiesfläche, Kiesweg, Splitt, Schotter
flagstone patio / stone patio : Natursteinplatten, Steinplatten, Natursteinterrasse, Polygonalplatten, Steinterrasse
wooden deck / garden decking : Holzdeck, Holzterrasse, Terrassendielen, Deck, Podest
garden patio / patio : Terrasse, Freisitz, Veranda
brick path / brick paving : Klinker, Ziegelweg, Ziegelpflaster, Klinkerweg
cobblestone path / cobblestones : Pflaster, Kopfsteinpflaster, Pflasterweg, Pflasterstein
stepping stones / garden stepping stones : Trittsteine, Trittplatten
garden path / garden walkway : Gartenweg, Weg, Pfad
garden steps / stone steps garden : Gartentreppe, Treppe, Stufe, Steintreppe, Außentreppe
terraced garden / hillside garden : Hanggarten, Hang, Böschung
bark path / wood chip path : Rindenmulch, Mulch, Mulchweg
garden lawn / lawn : Rasen, Rasenfläche
dry stone wall / garden stone wall : Trockenmauer, Natursteinmauer, Steinmauer
gabion wall / gabion : Gabione, Gabionenwand, Gabionenmauer
garden wall / walled garden : Mauer, Gartenmauer, Wand
picket fence / white picket fence : Staketenzaun, Lattenzaun, Jägerzaun
garden fence / wooden fence : Zaun, Gartenzaun, Holzzaun, Bretterzaun
privacy fence / garden privacy screen : Sichtschutz, Sichtschutzwand, Sichtschutzzaun, Lamellenzaun
wattle fence / woven fence : Flechtzaun, Weidenzaun, Weidengeflecht
garden hedge / clipped hedge : Hecke
box hedge / boxwood hedge : Buchsbaumhecke, Buchshecke
rose arch / rose arbor : Rosenbogen, Rosenlaube
garden arch / trellis arch : Rankbogen, Gartenbogen, Torbogen, Bogen
garden obelisk / obelisk trellis : Obelisk, Rankobelisk, Rankturm
garden gate / wooden gate : Gartentor, Tor, Pforte, Gartentür, Gartenpforte, Tür
garden trellis / trellis : Rankgitter, Rankhilfe, Spalier, Rankgerüst
living wall / green wall : Grüne Wand, Vertikaler Garten, Fassadenbegrünung
climbing plants / climbing plant wall : Kletterpflanze
raised garden bed / raised bed : Hochbeet
cold frame / cold frame garden : Frühbeet, Frühbeetkasten
polytunnel / hoop house : Folientunnel, Folienhaus, Foliengewächshaus
compost bin / compost heap : Kompost, Komposter, Komposthaufen
potting bench / potting table : Pflanztisch
vegetable garden / kitchen garden : Gemüsegarten, Gemüsebeet, Gemüse, Nutzgarten, Selbstversorger
herb garden / herb pots : Kräutergarten, Kräuter, Kräuterbeet
herb spiral / herb garden : Kräuterspirale, Kräuterschnecke
flower bed / flower border : Blumenbeet, Blume, Beet, Blütenmeer
perennial border / herbaceous border : Staudenbeet, Staude
ornamental grasses / ornamental grass : Gras, Gräser, Ziergras, Ziergräser, Gräserbeet
pampas grass / pampas : Pampasgras
shade garden / woodland garden : Schattenbeet, Schattengarten, Waldgarten
rock garden / rockery : Steingarten, Alpinum
wildflower meadow / meadow garden : Blumenwiese, Wildblume, Wildblumenwiese, Bienenwiese, Wiese
potted plants / patio pots : Kübelpflanze, Topfpflanze, Kübel
flower pot / terracotta pots : Blumentopf, Topf, Pflanztopf, Terrakottatopf
garden planter / wooden planter : Pflanzkübel, Pflanzkasten, Pflanzgefäß, Pflanztrog
garden urn / stone urn : Amphore, Vase, Pflanzschale, Steinvase
hanging basket / hanging flower basket : Blumenampel, Hängeampel, Ampel
window box / flower window box : Blumenkasten, Balkonkasten, Balkonblume
plant stand / plant shelf : Blumentreppe, Pflanzenregal, Blumenständer, Blumenregal
fruit tree / orchard : Obstbaum, Obstgarten, Streuobst, Streuobstwiese
apple tree / apple orchard : Apfelbaum
cherry tree / cherry orchard : Kirschbaum
pear tree / plum tree : Birnbaum, Pflaumenbaum, Zwetschgenbaum
berry bush / currant bush : Beere, Beerenstrauch, Naschobst, Himbeere, Johannisbeere, Naschgarten
sandbox / sandpit : Sandkasten, Sandkiste
climbing frame / playground climbing : Klettergerüst, Spielturm
garden playground / playground : Spielplatz
garden slide / playground slide : Rutsche
playhouse / wooden playhouse : Spielhaus, Kinderhaus, Kinderspielhaus
mud kitchen / play kitchen* outdoor : Matschküche
seesaw / playground seesaw : Wippe
trampoline / garden trampoline : Trampolin
teepee / tipi tent : Tipi
table tennis table / ping pong table : Tischtennisplatte, Tischtennis
basketball hoop / backyard basketball : Basketballkorb
soccer goal / football goal : Fußballtor
insect hotel / bee hotel : Insektenhotel, Bienenhotel, Bienenhaus
birdhouse / bird house : Vogelhaus, Nistkasten, Vogelhäuschen
bird feeder / bird table : Futterhaus, Vogelfutterhaus, Futterstelle
bird bath / birdbath : Vogeltränke, Vogelbad, Vogelbecken
aviary / garden aviary : Voliere, Vogelkäfig
chicken coop / hen house : Hühnerstall, Hühnerhaus, Huhn
rabbit hutch / rabbit run : Kaninchenstall, Hasenstall
dog house / dog kennel : Hundehütte
beehive / beehives : Bienenstock, Imkern, Bienenkasten, Bienenkorb
garden sculpture / garden statue : Skulptur, Statue, Gartenfigur, Steinfigur, Figur
buddha statue / garden buddha : Buddha, Buddhastatue
garden gnome / gnome : Gartenzwerg
scarecrow / garden scarecrow : Vogelscheuche
wind chime / garden wind chime : Windspiel
garden bunting / bunting : Wimpelkette, Girlande, Wimpel
garden boulder / garden rocks : Findling, Felsen, Feldstein
wine barrel / barrel planter : Holzfass, Weinfass, Fass
sundial / garden sundial : Sonnenuhr
weather vane / weathervane : Wetterhahn, Wetterfahne
gazing ball / garden globe : Rosenkugel, Gartenkugel, Dekokugel
garden mirror / outdoor mirror : Gartenspiegel
mailbox / letter box : Briefkasten
wagon wheel / old cart : Wagenrad, Leiterwagen, Karren
lavender / lavender garden : Lavendel
hydrangea / hydrangea bush : Hortensie
rose garden / rose bush : Rose, Rosengarten, Rosenbeet, Rosenstrauch
climbing roses / climbing rose : Kletterrose, Ramblerrose
peony / peonies garden : Pfingstrose
coneflower / echinacea : Sonnenhut
salvia garden / catmint : Ziersalbei, Steppensalbei, Salbei, Katzenminze
delphinium / delphiniums garden : Rittersporn
foxglove / foxgloves garden : Fingerhut
hollyhock / hollyhocks : Stockrose, Malve
lupin / lupine : Lupine
oxeye daisy / daisies garden : Margerite, Gänseblümchen
sunflower / sunflowers garden : Sonnenblume
tulips garden / tulip : Tulpe
daffodils / daffodil : Narzisse, Osterglocke
crocus / snowdrops : Krokus, Schneeglöckchen, Frühblüher
allium / allium garden : Zierlauch, Allium
daylily / lily garden : Taglilie, Lilie
dahlia / dahlia garden : Dahlie, Zinnie
aster / autumn asters : Aster, Herbstaster
poppy / poppies : Mohn, Klatschmohn, Mohnblume
hosta / hosta garden : Funkie, Hosta
fern garden / ferns : Farn
miscanthus / fountain grass : Chinaschilf, Lampenputzergras, Federgras
bamboo garden / bamboo : Bambusgarten, Bambushecke
japanese maple / acer palmatum : Fächerahorn, Japanischer Ahorn
olive tree / olive tree* pot : Olivenbaum, Olive, Olivenbäumchen
lemon tree / lemon tree* pot : Zitronenbaum, Zitrone, Zitronenbäumchen, Orangenbaum
palm tree / palm garden : Palme, Hanfpalme
topiary / boxwood ball : Buchs, Buchsbaum, Buchskugel, Buchsbaumkugel, Formschnitt
rhododendron / azalea : Rhododendron, Azalee
lilac / lilac bush : Flieder
magnolia tree / magnolia : Magnolie
cherry blossom tree / cherry blossom : Kirschblüte, Zierkirsche
birch tree / birch trees garden : Birke
pine tree / bonsai garden : Kiefer, Bergkiefer, Schwarzkiefer, Bonsai
weeping willow / willow tree : Trauerweide
clematis / clematis trellis : Clematis, Waldrebe
wisteria / wisteria pergola : Blauregen, Glyzinie
ivy wall / ivy : Efeu
grapevine / vine pergola : Weinrebe, Traube, Weinlaub, Weinranke
geraniums / geranium pots : Geranie, Pelargonie, Petunie
succulents / succulent garden : Sukkulente, Hauswurz
cactus garden / cactus : Kaktus, Kakteen, Agave
tomato plant / tomatoes garden : Tomate
strawberry plant / strawberries garden : Erdbeere
pumpkins / pumpkin patch : Kürbis
privet hedge / yew hedge : Liguster, Eibe, Eibenhecke
laurel hedge / cherry laurel : Kirschlorbeer, Lorbeerhecke
maple tree / japanese maple : Ahorn, Kugelahorn
oak tree / old oak : Eiche
linden tree / lime tree : Linde
walnut tree / chestnut tree : Walnussbaum, Nussbaum, Kastanie, Kastanienbaum
fir tree / spruce tree : Tanne, Fichte, Nadelbaum
hornbeam hedge / beech hedge : Hainbuche, Hainbuchenhecke, Buchenhecke, Buche
thuja hedge / cedar hedge : Thuja, Lebensbaum, Thujahecke
garden tree / tree garden : Baum
flowering shrub / garden shrub : Strauch, Busch
front garden / front yard : Vorgarten
courtyard garden / courtyard : Innenhof, Hinterhof, Hof, Atrium
roof garden / rooftop terrace : Dachterrasse, Dachgarten
balcony garden / balcony plants : Balkon, Balkonpflanze
cottage garden / english cottage garden : Bauerngarten, Cottagegarten, Landhausgarten, Cottage
zen garden / japanese garden : Zengarten, Zen, Japangarten
beer garden / biergarten : Biergarten
permaculture garden / forest garden : Permakultur
upcycled garden / garden junk planter : Upcycling, Alte Dinge bepflanzt, Alte Dinge
garden plan / planting plan : Gartenplan, Pflanzplan
garden entrance / front door plants : Eingang, Hauseingang
geodesic dome / garden dome : Kuppel, Gartenkuppel, Gartendom, Geodom, Dom
garden igloo / bubble tent : Iglu, Garteniglu
arbor bench / garden arbour : Laubenbank, Bogenbank
fire table / gas fire pit : Feuertisch
bar table / high table outdoor : Stehtisch
water wall / wall fountain : Wasserwand, Wandbrunnen
reflecting pool / garden water basin : Wasserbecken
water feature / garden water : Wasser
dry creek bed / dry stream garden : Trockenbach, Bachbett
deck box / garden storage box : Auflagenbox, Kissenbox, Gartentruhe
garden storage cabinet / tool shed : Gartenschrank, Geräteschrank
garden shelf / plant shelf : Gartenregal, Kräuterregal
bike rack / bicycle rack : Fahrradständer
swing set / wooden swing set : Schaukelgestell
climbing wall / bouldering wall : Kletterwand, Boulderwand
rope bridge / suspension bridge : Hängebrücke
zip line / backyard zipline : Seilbahn, Seilrutsche
observation tower / garden tower : Turm, Aussichtsturm
deer stand / hunting stand : Hochsitz, Jägerstand
duck house / duck pond house : Entenhaus
dovecote / pigeon loft : Taubenschlag, Taubenhaus
hedgehog house / hedgehog box : Igelhaus
bat box / bat house : Fledermauskasten
tortoise enclosure / turtle enclosure : Schildkrötengehege
cat enclosure / catio : Katzengehege, Katzenhaus
outdoor curtains / patio curtains : Vorhang
outdoor rug / patio rug : Teppich, Outdoorteppich
folding screen / garden screen : Paravent
millstone / garden millstone : Mühlstein
stone stele / standing stone : Stele
stone circle / garden stone circle : Steinkreis
dead hedge / log pile garden : Benjeshecke, Totholz, Totholzhaufen, Totholzhecke
garden railing / deck railing : Geländer, Handlauf
garden ramp / wooden ramp : Rampe
solar panels / solar panel garden : Photovoltaik, Solaranlage, Solarpanel
clothesline / clothesline garden : Wäscheleine, Wäschespinne
outdoor stove / wood stove : Ofen, Kaminofen
garden column / stone column : Säule
garden temple / rotunda garden : Tempel, Rundtempel
small chapel / chapel garden : Kapelle
totem pole / garden totem : Totempfahl
old boat garden / rowing boat : Boot, Ruderboot
telephone box / phone booth : Telefonzelle
concrete pavers / patio pavers : Betonplatten, Gehwegplatten, Terrassenplatten, Platten`;
  // colours, what it is made of, its form and its manner. („alt“ for a shed says as much as „aus Holz“)
  const WIE = `
red : rot
blue : blau
green : grün
yellow : gelb
white : weiß
black : schwarz
grey : grau, anthrazit
brown : braun
pink : rosa, pink
orange : orange
turquoise : türkis
colorful : bunt, farbig
wooden : Holz, hölzern, Altholz, Lärche, Lärchenholz, Eichenholz, Teak, Teakholz, Bretter
stone : Stein, Naturstein, Granit, Sandstein
metal : Metall, Blech
iron : Eisen, Gusseisen, schmiedeeisern, Schmiedeeisen, eisern
steel : Stahl, Edelstahl
rusty : Rost, rostig, Cortenstahl, Edelrost
glass : Glas, gläsern, verglast
concrete : Beton, Sichtbeton
brick : Ziegel, Backstein, Ziegelstein
bamboo : Bambus
willow : Weide
wicker : Korb, Rattan, Polyrattan, geflochten
copper : Kupfer
slate : Schiefer
terracotta : Terrakotta, Ton
thatched : Reet, reetgedeckt, Stroh
pallet : Paletten
round : rund
octagonal : achteckig
hexagonal : sechseckig
square : quadratisch, viereckig, eckig
small : klein, winzig
large : groß, riesig
open : offen
covered : überdacht
modern : modern, schlicht, minimalistisch, puristisch
old : alt, antik, historisch
rustic : rustikal, urig
japanese : japanisch, asiatisch, Japan
english : englisch, England
victorian : viktorianisch
mediterranean : mediterran, italienisch, toskanisch, Toskana
scandinavian : skandinavisch, schwedisch, nordisch
greek : griechisch
french : französisch, Provence
moroccan : marokkanisch, orientalisch
boho : Boho
formal : formal, klassisch, barock, symmetrisch
tropical : tropisch, Dschungel, exotisch
natural : naturnah, wild, verwildert
romantic : romantisch, verwunschen, verspielt
cozy : gemütlich
night : Nacht, nachts, Abend, abends, beleuchtet
spring : Frühling
autumn : Herbst
winter : Winter
christmas : Weihnachten, weihnachtlich
country : ländlich, Landhaus
kids : Kinder, Kind`;
  const LEER = new Set(
    'aus mit im in am an auf fuer und oder der die das den dem des ein eine einen einem einer eines von vom zum zur bei beim unter ueber ohne neben als wie etwas ich suche moechte mein meine meinen idee ideen bild bilder foto fotos inspiration schoen schoene schoener schoenes schoenen draussen selbst gebaut gebaute gebautes bauen machen the a an of with and for in on ideas'.split(' ') // prettier-ignore
  );
  const woerter = s => String(s || '').normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean); // prettier-ignore
  const eben = s => woerter(s).map(IDTEXT.glatt).join(' ');
  let BUCH = null;
  function buch() {
    if (BUCH) return BUCH;
    BUCH = { ding: new Map(), wie: new Map(), lang: 1 };
    for (const [text, ziel] of [
      [DINGE, BUCH.ding],
      [WIE, BUCH.wie],
    ])
      // prettier-ignore
      for (const z of text.trim().split('\n')) {
        const [en, de] = z.split(' : ');
        // (* stands at the word a phrase is about, where that is not its last)
        const d = en.split(' / ').map(s => ({ en: s.replace('*', ''), kopf: /(\w+)\*/.exec(s)?.[1] || s.replace(/ (garden|pot)$/, '').split(' ').pop() })); // prettier-ignore
        d.namen = de.split(', ').map(eben);
        for (const w of de.split(', ')) {
          const k = eben(w);
          if (!ziel.has(k)) ziel.set(k, d);
          BUCH.lang = Math.max(BUCH.lang, k.split(' ').length);
        }
      }
    return BUCH;
  }
  // „Gartenhäuser“, „hölzerne“, „Bänke“: the word without its ending, and without the dots of its plural
  function steht(M, w) {
    if (M.has(w)) return M.get(w);
    for (const e of ['n', 'e', 's', 'en', 'er', 'es', 'em', 'se', 'ern', 'sen']) {
      if (w.length - e.length < 3 || !w.endsWith(e)) continue;
      const k = w.slice(0, -e.length),
        u = k.replace(/aeu/g, 'au').replace(/([aou])e/g, '$1');
      if (M.has(k)) return M.get(k);
      if (u !== k && M.has(u)) return M.get(u);
    }
    const u = w.replace(/aeu/g, 'au').replace(/([aou])e/g, '$1');
    return (u !== w && M.get(u)) || null;
  }
  // „Metallpavillon“, „Teichbrücke“: the last part says what it is, the first one which. (no entry of the list: those are found before. „Traktor“ is no Tor: where the last part is that
  // short, the first one has to be a word too)
  const VORN = /^(garten|haus|hof|eck|wald|wand|vor|seiten|sitz|natur|feld|obst|wein|dach|park|strand|sommer|winter|doppel|mini|design|antik)s?$/; // prettier-ignore
  function zerlegt(w) {
    const B = buch();
    for (let i = 3; i <= w.length - 3; i++) {
      const ding = steht(B.ding, w.slice(i));
      if (!ding) continue;
      const v = w.slice(0, i),
        vorn = steht(B.wie, v) || steht(B.ding, v);
      if (!vorn && w.length - i < 5 && !VORN.test(v)) continue;
      // (of „garden pond“ the pond)
      return { ding, wie: vorn && vorn[0].en !== 'garden' ? [vorn[0].kopf] : [] };
    }
    return null;
  }
  const einmal = L => [...new Set(L.filter(Boolean))];
  // (Commons keeps its pictures sorted by hand under the plural of a thing: „Garden sheds“. Of our 314 lines 237 have such a drawer under one of their two names, counted on 1 January 2027)
  const mehrzahl = w => (/(s|x|ch|sh)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's');
  const faecher = L => einmal(L.flatMap(e => [mehrzahl(e), e])).map(s => s[0].toUpperCase() + s.slice(1));
  // what somebody types → what is asked: { wort, en: all of it in English, erst, zweit: the thing alone, de: the thing as it was typed, wie: [which], kopf: [the words it is about],
  // fach: [the drawers of Commons it may lie in], namen: [what else it is called in German] }
  function frage(wort) {
    const B = buch(),
      R = woerter(wort).slice(0, 12),
      W = R.map(IDTEXT.glatt),
      wie = [],
      fremd = [];
    let D = [];
    for (let i = 0; i < W.length;) {
      let k = Math.min(B.lang, W.length - i),
        ding = null;
      for (; k > 0; k--) if ((ding = steht(B.ding, W.slice(i, i + k).join(' ')))) break;
      if (ding) {
        D.push({ ding, de: R.slice(i, (i += k)).join(' ') });
        continue;
      }
      const w = W[i],
        de = R[i++],
        a = !LEER.has(w) && steht(B.wie, w),
        z = !a && !LEER.has(w) && zerlegt(w);
      if (a) wie.push(a[0].en);
      else if (z) {
        wie.push(...z.wie);
        D.push({ ding: z.ding, de });
      } else if (!LEER.has(w)) fremd.push(de);
    }
    const nur = L => L.filter(r => !LEER.has(IDTEXT.glatt(r))).join(' ') || L.join(' ');
    // („Bank im Garten“ is a bench. „rot“ alone is something red in a garden, and a Japanese garden is asked for as that, not as any garden)
    if (D.length > 1) D = D.some(d => d.ding[0].en !== 'garden') ? D.filter(d => d.ding[0].en !== 'garden') : D.slice(0, 1); // prettier-ignore
    const ganz = !D.length ? wie.length > 0 : D[0].ding[0].en === 'garden' && wie.length + fremd.length > 0,
      [e, z] = D.length ? D[0].ding : [],
      sache = D.length ? D.flatMap(d => d.ding[0].en.split(' ')).filter(w => D.length < 2 || w !== 'garden') : ganz && !fremd.length ? ['garden'] : [], // prettier-ignore
      en = sache.length ? einmal([...wie, ...sache, ...fremd.map(w => w.toLowerCase())]).join(' ') : ''; // prettier-ignore
    return {
      wort: eben(wort),
      // (everything that says something, as it was typed)
      alles: nur(R),
      en,
      erst: ganz || !e ? en : e.en,
      zweit: ganz || !e ? '' : z ? z.en : '',
      de: ganz || !e ? nur(R) : [D[0].de, ...fremd].join(' '),
      wie: einmal(wie),
      kopf: einmal(ganz || !e ? [] : [e.kopf, z && z.kopf]),
      fach: ganz || !e ? [] : faecher([e.en, ...(z ? [z.en] : [])]),
      namen: ganz || !e ? [] : D[0].ding.namen,
    };
  }

  // ---------------- the two services ----------------
  // (no museums; and not Commons, which is asked itself)
  const QUELLEN = 'flickr,stocksnap,rawpixel,geographorguk,wordpress,nappy,justtakeitfree';
  const openverse = (q, seite) => 'https://api.openverse.org/v1/images/?' + new URLSearchParams({ q, page: String(seite), page_size: '20', license_type: 'commercial,modification', source: QUELLEN }); // prettier-ignore
  // (only the widths that lie ready there: 330, 1280)
  const commons = (q, seite, sprache) =>
    'https://commons.wikimedia.org/w/api.php?' +
    new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', uselang: sprache, generator: 'search', gsrnamespace: '6', gsrlimit: '24', gsroffset: String((seite - 1) * 24), gsrsearch: q + ' filetype:bitmap', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '330', iiextmetadatafilter: 'LicenseShortName|Artist|ObjectName|Categories|ImageDescription', iiextmetadatalanguage: sprache }); // prettier-ignore
  // (shut: there is no key for it, or this browser is not let in. Then nobody knocks again as long as the page is open)
  const EIGEN = { von: () => '', haus: new Set(), zu: false };
  // (en: what Pexels is asked with at once; it has only so many answers an hour for everybody together)
  const tuer = (q, seite, sprache, en) => EIGEN.von() + '&' + new URLSearchParams({ q, sprache, seite: String(seite), ...(en && sprache === 'de' ? { en } : {}) }); // prettier-ignore
  function anfragen(F, seite = 1) {
    const frei = F.en || F.de,
      // (words we do not know are in the language of the screen)
      hier = !F.en && globalThis.document?.documentElement.lang === 'en' ? 'en' : 'de';
    return [
      ...(EIGEN.zu || !EIGEN.von() ? [] : [[F.alles, hier], [F.en, 'en']]).filter(([q]) => q).map(([q, s]) => ({ bei: 'tuer', q, adr: tuer(q, seite, s, F.en) })), // prettier-ignore
      ...einmal([frei, frei === F.erst ? F.zweit : F.erst]).map(q => ({ bei: 'openverse', q, adr: openverse(q, seite) })), // prettier-ignore
      ...einmal([F.erst || frei, F.de]).filter((q, i, L) => !i || eben(q) !== eben(L[0])).map((q, i) => ({ bei: 'commons', q, adr: commons(q, seite, i || !F.en ? 'de' : 'en') })), // prettier-ignore
      ...(F.fach.length ? [`incategory:"${F.fach.join('|')}"`] : []).map(q => ({ bei: 'commons', q, fach: true, adr: commons(q, seite, 'en') })), // prettier-ignore
    ];
  }
  // (what they say about a picture is somebody's text, never markup: its tags go, and it is only ever set as text)
  const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', apos: "'" };
  const klar = s => String(s ?? '').replace(/<(style|script)[^]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, x, n) => (n ? ZEICHEN[n.toLowerCase()] ?? ' ' : String.fromCodePoint(Math.min(0x10ffff, d ? +d : parseInt(x, 16))))).replace(/\s+/g, ' ').trim(); // prettier-ignore
  const kurz = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  // („DSC_0123“, „IMG 2034“, „20120506“ say nothing)
  const titel = s => (/^(\W|_)*(img|dsc[fn]?|p|pict?|photo|foto|image|untitled|ohne titel|unbenannt|cimg|mg)?[\W_]*[\d\W_]*(\.(jpe?g|png))?$/i.test(s) ? '' : kurz(s, 90)); // prettier-ignore
  const sicher = (u, wo) => {
    try {
      const a = new URL(u);
      // (Commons writes behind each of its addresses who asked: nobody needs that)
      for (const k of [...a.searchParams.keys()]) if (k.startsWith('utm_')) a.searchParams.delete(k);
      return a.protocol === 'https:' && (!wo || wo.test(a.hostname)) ? a.href : '';
    } catch {
      return '';
    }
  };
  const LIZENZ = { cc0: 'CC0', pdm: 'Public Domain' };
  const lies = {
    // (the door: photographs of today, „kostenlos“ as they are, both houses want to be named. Pixabay has keywords: two of them stand below the picture, all of them count. Pexels has a sentence
    // about what is to be seen)
    tuer: j => {
      const je = { Pixabay: 0, Pexels: 0 };
      return ((j && j.L) || []).map(r => {
        const px = r.bei === 'pexels',
          lizenz = px ? 'Pexels' : 'Pixabay',
          wo = px ? /(^|\.)pexels\.com$/ : /(^|\.)pixabay\.com$/,
          worte = klar(r.worte);
        return {
          klein: sicher(r.klein, wo),
          winzig: sicher(r.winzig, wo),
          gross: sicher(r.gross, wo),
          b: +r.b || 0,
          h: +r.h || 0,
          titel: '',
          name: kurz(px ? worte : worte.split(/\s*,\s*/).slice(0, 2).join(', '), 60), // prettier-ignore
          von: kurz(klar(r.von), 60),
          lizenz,
          url: sicher(r.url, wo),
          nr: (px ? 'x' : 'p') + r.nr,
          schlag: px ? worte.replace(/close-up/gi, 'closeup') : worte.replace(/,/g, ' | '),
          heute: true,
          rang: je[lizenz]++,
        };
      });
    },
    openverse: j =>
      ((j && j.results) || []).map(r => {
        // Flickr keeps every picture in several sizes side by side: _n is 320 points long, _b 1024
        const f = /^(https:\/\/(?:[\w-]+\.)*staticflickr\.com\/\S+?\/\d+_[0-9a-f]+)(?:_[bczmnstq])?\.jpg$/.exec(
            r.url || ''
          ),
          daumen = sicher(r.thumbnail, /(^|\.)openverse\.org$/),
          l = String(r.license || '').toLowerCase();
        return {
          klein: f ? f[1] + '_n.jpg' : daumen,
          // (everything else Openverse hands on itself, and lets every page read it)
          get gross() {
            return f && (flickr || !daumen) ? sicher(r.url) : daumen && daumen + '?full_size=true';
          },
          b: +r.width || 0,
          h: +r.height || 0,
          titel: titel(klar(r.title)),
          von: kurz(klar(r.creator), 60),
          lizenz: l && (LIZENZ[l] || `CC ${l.toUpperCase()} ${r.license_version || ''}`.trim()),
          url: sicher(r.foreign_landing_url),
          nr: 'o' + r.id,
          flickr: !!f,
          schlag: (r.tags || []).map(t => t && t.name).filter(Boolean).join(' | '), // prettier-ignore
        };
      }),
    commons: j =>
      ((j && j.query && j.query.pages) || [])
        .slice()
        .sort((a, b) => (a.index || 0) - (b.index || 0))
        .map(p => {
          const i = (p.imageinfo || [])[0];
          if (!i || !/^image\/(jpeg|png|webp)$/.test(i.mime || '')) return null;
          const m = k => klar(i.extmetadata && i.extmetadata[k] && i.extmetadata[k].value),
            // (its small pictures lie at thumb.… since the end of 2026: measured in Falko's browser on 1 January 2027, when not one of them came through)
            wo = /^(upload|thumb)\.wikimedia\.org$/,
            klein = sicher(i.thumburl || i.url, wo);
          return {
            klein,
            gross: i.width > 1280 && klein.includes('/330px-') ? klein.replace('/330px-', '/1280px-') : sicher(i.url, wo), // prettier-ignore
            b: +i.width || 0,
            h: +i.height || 0,
            titel: titel(m('ObjectName') || klar(p.title).replace(/^[^:]*:/, '').replace(/\.\w+$/, '').replace(/_/g, ' ')), // prettier-ignore
            von: kurz(m('Artist'), 60),
            lizenz: kurz(m('LicenseShortName'), 40),
            url: sicher(i.descriptionurl, /(^|\.)wikimedia\.org$/),
            nr: 'c' + p.pageid,
            schlag: m('Categories'),
            text: klar(p.title) + ' ' + kurz(m('ImageDescription'), 400),
          };
        }),
  };

  // ---------------- what comes first ----------------
  // (every word of them counts only where nobody asked for it: who looks for a birdhouse gets birds)
  const HINTEN = [
    [3, 'computer laptop smartphone phone tablet cybersecurity hacker software internet app website illustration vector clipart vektorillustration vektor'], // prettier-ignore
    [3, 'map maps atlas drawing sketch engraving etching lithograph painting watercolor watercolour illustration postcard poster stamp diagram blueprint logo manuscript screenshot render rendering minecraft lego miniature dollhouse karte stadtplan lageplan grundriss zeichnung gemaelde kupferstich aquarell postkarte ansichtskarte skizze wappen plakat modellbau'], // prettier-ignore
    [2, 'museum museums gallery exhibition exhibit archive archives auction ausstellung freilichtmuseum galerie archiv train trains railway railroad locomotive engine depot goods tram aircraft airport airplane ship harbour stadium factory warehouse military army navy expo cricket lokomotive bahnhof flughafen hafen kaserne'], // prettier-ignore
    [1.5, 'landscape panorama skyline aerial mountain mountains valley sunset sunrise beach coast cityscape city downtown castle cathedral church cemetery tomb grave landschaft luftbild aussicht gebirge berg tal strand kueste schloss burg kirche dom friedhof grab'], // prettier-ignore
    [1.5, 'interior indoor indoors bedroom bathroom hotel lobby office restaurant shop mall innenraum innenansicht interieur schlafzimmer badezimmer laden'], // prettier-ignore
    [1.5, 'wedding bride groom party portrait selfie people woman women man men girl girls boy boys kid child children baby family crowd concert festival musician singer guitarist actor actress politician author writer journalist speaker musiker saenger schauspieler politiker autor ceremony parade conference meeting president dance dancing music band jazz theatre competition championship athlete gymnastics sports hochzeit feier portraet frau mann maedchen junge kind kinder familie konzert fest umzug'], // prettier-ignore
    [1.5, 'bird birds cat cats dog dogs squirrel butterfly insect insects bee bees spider duck heron frog fox deer robin sparrow vogel voegel katze hund eichhoernchen schmetterling biene spinne ente reiher frosch fuchs'], // prettier-ignore
    [1, 'macro closeup detail details texture background pattern abstract wallpaper bokeh snow winter abandoned derelict makro nahaufnahme detailansicht textur hintergrund muster abstrakt tapete schnee verfallen'], // prettier-ignore
    [1, 'blackandwhite monochrome bw sepia schwarzweiss schwarzweissfoto 1850s 1860s 1870s 1880s 1890s 1900s 1910s 1920s 1930s 1940s'], // prettier-ignore
  ].map(([w, s]) => [w, new Set(s.split(' '))]);
  // (… and what is no thing for a garden when it stands first among the keywords: the flower on the pond, the tomato in the greenhouse, the flame on the fire, the child in the sand)
  const STATT = new Set('waterlily lily lotus nymphaea flower flowers blossom tulip tomato cucumber lettuce salad seedling sprout pumpkin basil strawberry pepper herb carp koi fish flame flames ember embers glow fireworks toy toys excavator bucket teacup cup hat shoe sneaker book easter seerose seerosen seerosenblatt lotusblume blume blumen bluete blueten tulpe tomate tomaten gurke salat kopfsalat blattsalat setzling saemling kuerbis basilikum erdbeere paprika chili karpfen fisch flamme flammen glut feuerwerk spielzeug bagger eimer teetasse tasse hut schuh sneaker buch ostern'.split(' ')); // prettier-ignore
  // (photographs of before there was colour, and everything that is a picture of a picture)
  const ALT =
    / (black and white|schwarz weiss|historic(al)? (images?|photographs?|photos?)|old photographs?|historische (fotos?|aufnahmen?|ansicht(en)?)|glass plate) /;
  const GARTEN = new Set('garden gardens gardening backyard yard patio allotment garten gaerten gartens kleingarten terrasse hof'.split(' ')); // prettier-ignore
  // (Commons shows everything there is of a sauna or a shower)
  const NIE = /\b(nud[ei]\w*|naked\w*|topless|erotic\w*|porn\w*|sex|sexy|sexual\w*|bdsm|bondage|fetish\w*|penis\w*|vulva\w*|breasts?|nipples?|genital\w*|masturbat\w*|lingerie|underwear|naturis[mt]\w*|nackt\w*|akt|aktfoto\w*|fkk|erotik\w*|corpses?|dead body|execution\w*|massacre\w*|murder\w*|concentration camp\w*|auschwitz|nazi\w*|swastika\w*|hakenkreuz\w*|leiche\w*|konzentrationslager\w*)\b/; // prettier-ignore
  const hat = (T, w) => ['', 's', 'es', 'n', 'en', 'e'].some(e => T.includes(` ${w}${e} `));
  // what the words of the question are to a picture: whole phrases, and the word each of them is about
  function mass(F) {
    if (F.mass) return F.mass;
    const S = einmal([F.erst, F.en, F.zweit, F.de].map(eben)),
      de = eben(F.de).split(' ').filter(w => !LEER.has(w) && !steht(buch().wie, w) && w !== 'garten' && w !== 'garden'); // prettier-ignore
    return (F.mass = { S: S.map(s => [s, s.split(' ')]), kopf: einmal([...F.kopf, ...de, ...(F.namen || [])]), eigen: new Set(S.flatMap(s => s.split(' '))) }); // prettier-ignore
  }
  // 1 a phrase stands there as it is, less where only its words do, half where it is the one it is about
  function trifft(T, M, eng) {
    const i = M.S.findIndex(([s, W]) => hat(T, s) || (eng && W.length > 1 && eng.includes(W.join(''))));
    return i >= 0 ? 1 - 0.04 * i : M.S.some(([, W]) => W.every(w => hat(T, w))) ? 0.85 : M.kopf.some(w => hat(T, w)) ? 0.55 : 0; // prettier-ignore
  }
  // (the photographs of today say what they show in order, the thing itself first, then what else there is: „teacup, saucer, grass, …, garden bench“ is a cup. A sentence does the same: „a wooden
  // bench near green plants“. Measured on 1 January 2027 at twelve words: docs/planer/ideen.md)
  function stelle(e, M) {
    const saetze = e.schlag.includes('|'),
      W = saetze ? e.schlag.split('|').map(w => ` ${eben(w)} `) : [` ${eben(e.schlag)} `],
      i = W.findIndex(w => trifft(w, M, w.replace(/ /g, '')) > 0.5);
    if (i < 0 || saetze) return i;
    const vor = [...M.S.map(([s]) => s), ...M.kopf].map(w => W[0].indexOf(` ${w}`)).filter(j => j >= 0);
    return vor.length ? W[0].slice(0, Math.min(...vor)).split(' ').length >> 1 : 3;
  }
  // how well a picture answers: what its title says counts most, then its keywords; rang: its place with the service that found it
  function wert(e, F, rang = 0) {
    const M = mass(F),
      t = ` ${eben(e.titel)} `,
      s = ` ${eben(e.schlag)} `,
      d = ` ${eben(e.text)} `;
    if (NIE.test(t) || NIE.test(s) || NIE.test(d)) return -99;
    // („gardenshed“ is one keyword)
    let v =
      3 * trifft(t, M) +
      1.6 * trifft(s, M, s.replace(/ /g, '')) +
      (e.fach ? FACH : 0) +
      (e.heute ? HEUTE : 0) -
      0.04 * rang;
    if (v < 0.5) v -= trifft(d, M) ? 0.6 : 1.6;
    const i = e.heute ? stelle(e, M) : -1;
    if (e.heute) v += i < 0 ? -1 : i < 2 ? 1.2 : i < 4 ? 0.6 : i < 7 ? 0 : -0.9;
    for (const w of F.wie) v += hat(t, w) ? 0.8 : hat(s, w) ? 0.5 : 0;
    const T = t.split(' '),
      S = s.split(' '),
      // (who or what stands first among its keywords is what the picture is about)
      vorn = e.heute ? eben(e.schlag.split('|').slice(0, 2).join(' ')).split(' ').slice(0, 5) : [];
    let quer = false;
    if (T.some(w => GARTEN.has(w))) v += 0.6;
    else if (S.some(w => GARTEN.has(w))) v += 0.4;
    for (const [g, W] of HINTEN) {
      // (the drawers of Commons are in the plural: „Postcards of …“)
      const da = w => (W.has(w) || (w.length > 4 && w.endsWith('s') && W.has(w.slice(0, -1)))) && !M.eigen.has(w) && !M.eigen.has(w.replace(/s$/, '')); // prettier-ignore
      if (vorn.some(da)) quer = true;
      if (T.some(da) || vorn.some(da)) v -= g;
      else if (S.some(da)) v -= e.heute && g > 2 ? g : g / 2;
    }
    if (vorn.some(w => STATT.has(w) && !M.eigen.has(w))) ((v -= 1.3), (quer = true));
    // (a photograph of today that shows the very thing, and nothing else before it)
    e.passt = i >= 0 && i < 4 && !quer;
    if (ALT.test(t) || ALT.test(s)) v -= 2;
    // (a year before there was colour in a photograph)
    if (/ (1[5-8]\d\d|19[0-4]\d) /.test(t)) v -= 1;
    if (e.b && e.h) {
      const q = e.b / e.h;
      if (q > 2.2 || q < 0.45) v -= 1.5;
      if (Math.min(e.b, e.h) < 400) v -= 1;
    }
    return v;
  }
  // the best n of them; of one person not more than two, the others wait. What is taken is out of L
  function waehle(L, n = SEITE) {
    const aus = [],
      je = new Map();
    L.sort((a, b) => b.wert - a.wert);
    for (let i = 0; i < L.length && aus.length < n;) {
      const e = L[i],
        k = eben(e.von),
        z = je.get(k) || 0;
      if (k && z >= JE) {
        i++;
        continue;
      }
      je.set(k, z + 1);
      aus.push(...L.splice(i, 1));
    }
    // (rather a third one of somebody than a page that is half empty)
    if (aus.length < n) aus.push(...L.splice(0, n - aus.length));
    return aus;
  }

  // ---------------- asking ----------------
  // Flickr lets every page read its pictures. Should it stop doing so, Openverse hands them on: one small picture, asked once, shows it
  let flickr = true,
    geprueft = false;
  function pruefe(e) {
    if (geprueft || !e || typeof Image === 'undefined') return;
    geprueft = true;
    const m = new Image();
    m.crossOrigin = 'anonymous';
    m.referrerPolicy = 'no-referrer';
    m.onerror = () => (flickr = false);
    m.src = e.klein;
  }
  // Openverse answers somebody without an account about a dozen questions, then none for a day (measured on 1 January 2027: „available in 86271 seconds“). So it is asked only where Commons
  // has too little, one question at a time, and after a no not before the time it names
  let pause = 0;
  const SCHON = new Map();
  function hole(adr) {
    // (who goes back to a word of before gets the same answer)
    if (!SCHON.has(adr)) {
      if (SCHON.size > 60) SCHON.clear();
      SCHON.set(adr, holt(adr));
      SCHON.get(adr).catch(() => SCHON.delete(adr));
    }
    return SCHON.get(adr);
  }
  async function holt(adr) {
    // (our own door asks up to three times before it says no)
    const A = new AbortController(),
      eigen = !!EIGEN.von() && adr.startsWith(EIGEN.von()),
      t = setTimeout(() => A.abort(), eigen ? 2 * FRIST : FRIST);
    try {
      const r = await fetch(adr, { signal: A.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (r.status === 429 && adr.startsWith('https://api.openverse.org/')) {
        const s = /in (\d+) second/.exec((await r.json().catch(() => ({}))).detail || '');
        pause = Date.now() + 1000 * Math.min(86400, s ? +s[1] : 600);
      }
      if (eigen && [403, 404, 429, 503].includes(r.status)) EIGEN.zu = true;
      if (!r.ok) throw new Error('Bildsuche: ' + r.status);
      return await r.json();
    } finally {
      clearTimeout(t);
    }
  }
  // what is there of the last question: { F, L: what was found and not shown yet, da: what was ever found, blatt: how far it has been asked, leer: there is no more }
  let K = null;
  const gute = k => k.L.reduce((n, e) => n + (e.wert > 0.5), 0);
  function nimm(k, L, fach = false) {
    let neu = 0;
    L.forEach((e, i) => {
      if (!e || !e.klein || !e.gross || !e.url) return;
      // (found by its words already, and now in the drawer as well)
      const schon = fach && k.L.find(x => x.nr === e.nr);
      if (schon && !schon.fach) {
        schon.fach = true;
        schon.wert += FACH;
      }
      e.fach = fach;
      // (the same picture under two questions, or put there twice)
      const doppelt = e.titel ? `${eben(e.titel)}|${eben(e.von)}|${e.b}x${e.h}` : e.nr;
      if (k.da.has(e.nr) || (e.b && k.da.has(doppelt))) return;
      k.da.add(e.nr).add(doppelt);
      neu++;
      if (e.heute) EIGEN.haus.add(e.lizenz);
      e.wert = wert(e, k.F, e.rang ?? i);
      if (e.wert > -9) k.L.push(e);
    });
    pruefe(k.L.find(e => e.flickr));
    return neu;
  }
  async function frageMehr(k) {
    const Q = anfragen(k.F, ++k.blatt);
    let ohne = 0,
      stumm = 0, // (of them: questions Commons did not answer)
      neu = 0,
      n = 0;
    const genug = () => gute(k) >= SEITE,
      treffer = () => k.L.filter(e => e.passt).length,
      eine = q => (
        n++,
        hole(q.adr).then(
          j => void (neu += nimm(k, lies[q.bei](j), q.fach)),
          () => void (ohne++, (stumm += q.bei === 'commons'))
        )
      ),
      [erst, ...dann] = Q.filter(q => q.bei === 'tuer');
    // the door first, where there is one, as it was typed. (not two questions at once: Pixabay does not like that)
    if (erst) await eine(erst);
    // unless there are twenty by then that show the thing: the door in English, Commons, its two questions and the drawer, side by side; once there are enough, who is late is not waited for
    if (treffer() < SEITE)
      await new Promise(gut => {
        const C = [...(EIGEN.zu ? [] : dann), ...Q.filter(q => q.bei === 'commons')].map(eine);
        let offen = C.length,
          t = 0;
        for (const p of C) p.then(() => (--offen ? !t && genug() && (t = setTimeout(gut, NACHZUG)) : (clearTimeout(t), gut()))); // prettier-ignore
      });
    for (const q of Q.filter(e => e.bei === 'openverse')) if (!genug() && Date.now() >= pause) await eine(q);
    k.leer = !neu && !ohne;
    // (nothing, and Commons did not answer one of them: whether there is something nobody knows then)
    if (!k.L.length && (stumm || ohne === n)) throw new Error('Bildsuche: niemand antwortet');
  }
  async function suche(wort, { seite = 1 } = {}) {
    const F = frage(wort);
    if (!F.wort) return [];
    if (seite < 2 || !K || K.F.wort !== F.wort) K = { F, L: [], da: new Set(), blatt: 0, leer: false };
    const k = K;
    // (what is there already is not asked for again: without a key Openverse answers only so many questions a day)
    if (gute(k) < SEITE && !k.leer) await frageMehr(k);
    return waehle(k.L);
  }
  return { suche, frage, anfragen, lies, wert, waehle, EIGEN };
})();
