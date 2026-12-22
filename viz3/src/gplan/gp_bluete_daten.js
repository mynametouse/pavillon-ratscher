// ===================== natur-ernte: what blooms how – form, middle, how showy, scent, bees (GPBLDATEN, data) =====================
// The plant data (pflanzen.json) say when a plant blooms and in which colour; what the bloom calendar (gplan/gp_bluete.js) needs besides stands here:
// one line per kind [form of the blossom, colour of its middle, showy 0–2, scent 0–2, bees 0–2]. showy 0: one does not see it from the path (catkins of
// oak and beech, currants, vines) – it does not count when the calendar looks for gaps. scent 2: one smells it in passing. bees 2: much nectar or pollen.
// ERST: kitchen plants picked before they flower (or in their second year only) – no blossom in the calendar, only their harvest.
// BEETE: the kinds of the planner's own beds and meadows (gbau/gb_gruen_arten.js, bewuchs/bw_arten.js beet) by their name in the garden.
/* prettier-ignore */
export const GPBLDATEN = {
  ERST: ['pfluecksalat', 'mangold', 'gruenkohl', 'lauch', 'moehre', 'zwiebel', 'petersilie', 'rhabarber', 'knoblauch'],
  ART: {
    'apfel-rebella': ['schale', '#e6c65a', 2, 1, 2], 'apfel-rewena': ['schale', '#e6c65a', 2, 1, 2], 'apfel-remo': ['schale', '#e6c65a', 2, 1, 2], 'apfel-topaz': ['schale', '#e6c65a', 2, 1, 2],
    wildapfel: ['schale', '#e6c65a', 2, 1, 2], quitte: ['schale', '#e0b84a', 2, 1, 2],
    'zwetsche-wangenheim': ['schale', '#dcb84e', 2, 1, 2], 'zwetsche-stanley': ['schale', '#dcb84e', 2, 1, 2], 'zwetsche-jojo': ['schale', '#dcb84e', 2, 1, 2],
    mirabelle: ['schale', '#dcb84e', 2, 1, 2], reneklode: ['schale', '#dcb84e', 2, 1, 2], 'reneklode-graf-althans': ['schale', '#dcb84e', 2, 1, 2],
    pfirsich: ['schale', '#c04a62', 2, 0, 1], nektarine: ['schale', '#c04a62', 2, 0, 1], aprikose: ['schale', '#c8683e', 2, 1, 1],
    'birne-conference': ['schale', '#8c3a4c', 2, 0, 1], 'birne-clapps': ['schale', '#8c3a4c', 2, 0, 1], 'birne-williams': ['schale', '#8c3a4c', 2, 0, 1],
    'birne-concorde': ['schale', '#8c3a4c', 2, 0, 1], 'birne-vereinsdechant': ['schale', '#8c3a4c', 2, 0, 1],
    'suesskirsche-regina': ['schale', '#e0c86a', 2, 1, 2], 'suesskirsche-namare': ['schale', '#e0c86a', 2, 1, 2], 'sauerkirsche-jade': ['schale', '#e0c86a', 2, 1, 2],
    vogelkirsche: ['schale', '#e0c86a', 2, 1, 2], schlehe: ['schale', '#e0b45a', 2, 1, 2], weissdorn: ['schale', '#c06a7c', 2, 1, 2], mispel: ['schale', '#c89a5a', 2, 0, 1],
    aronia: ['schale', '#c25576', 2, 0, 1], speierling: ['dolde', '#d8c890', 1, 0, 2], elsbeere: ['dolde', '#d8c890', 1, 0, 2], eberesche: ['dolde', '#d8c890', 2, 0, 2],
    felsenbirne: ['stern', '#c8b45a', 2, 1, 1], kornelkirsche: ['kreuz', '#c89a1a', 2, 1, 2], hundsrose: ['rose5', '#e2b93a', 2, 1, 1], 'brombeere-dornenlos': ['schale', '#b8ae7a', 1, 0, 2],
    'himbeere-herbst': ['schale', '#b8ae7a', 1, 0, 2], 'himbeere-sommer': ['schale', '#b8ae7a', 1, 0, 2], walderdbeere: ['schale', '#e2bd35', 1, 0, 1], gartenerdbeere: ['schale', '#e2bd35', 1, 0, 1],
    holunder: ['dolde', '#efe6b4', 2, 2, 1], 'gemeiner-schneeball': ['dolde', '#e6ebc0', 2, 0, 1], liguster: ['rispe', '#e8d890', 1, 2, 2], faulbaum: ['stern', '#a8b070', 0, 0, 2],
    pfaffenhuetchen: ['kreuz', '#9aa860', 0, 0, 1], goumi: ['glocke', '#cfa850', 1, 2, 2], erbsenstrauch: ['falter', '#c89a1a', 2, 0, 2], maibeere: ['glocke', '#c8b85a', 1, 0, 2],
    kulturheidelbeere: ['glocke', '#8aa05a', 1, 0, 2], 'johannisbeere-gold': ['traube', '#c0502a', 2, 2, 1], 'johannisbeere-rot': ['traube', '#a0a85a', 0, 0, 2],
    'johannisbeere-schwarz': ['traube', '#8a5a4a', 0, 0, 2], jostabeere: ['traube', '#8a5a6a', 0, 0, 2], stachelbeere: ['glocke', '#8a6a4a', 0, 0, 2],
    'sanddorn-weiblich': ['kaetzchen', '#a08a3a', 0, 0, 0], 'sanddorn-maennlich': ['kaetzchen', '#a08a3a', 0, 0, 0],
    salweide: ['katze', '#e6cf4a', 2, 1, 2], korbweide: ['katze', '#d2c03a', 1, 0, 2], hasel: ['kaetzchen', '#c8b050', 1, 0, 1], schwarzerle: ['kaetzchen', '#7a4a5a', 0, 0, 1],
    'walnuss-nr26': ['kaetzchen', '#8a9050', 0, 0, 0], stieleiche: ['kaetzchen', '#a09040', 0, 0, 0], rotbuche: ['kaetzchen', '#8a9050', 0, 0, 0],
    hainbuche: ['kaetzchen', '#988a4a', 0, 0, 0], maulbeere: ['kaetzchen', '#8a9850', 0, 0, 0], eibe: ['kaetzchen', '#a87830', 0, 0, 0], waldkiefer: ['kaetzchen', '#c8a42a', 0, 0, 0],
    laerche: ['kaetzchen', '#c87a8a', 0, 0, 0], feldahorn: ['traube', '#a8b03a', 0, 0, 2], bergahorn: ['traube', '#a8b03a', 1, 0, 2], winterlinde: ['dolde', '#e6d27a', 1, 2, 2],
    'beinwell-bocking-14': ['glocke', '#6a4a88', 1, 0, 2], schnittlauch: ['kugel', '#a66ab8', 2, 0, 2], narzisse: ['narzisse', '#e89a1e', 2, 1, 1], baerlauch: ['dolde', '#cfe0a8', 2, 1, 1],
    kapuzinerkresse: ['trichter', '#b8401a', 2, 1, 1], schafgarbe: ['dolde', '#d8cf9a', 2, 1, 1], tomate: ['stern', '#d8a820', 0, 0, 1], buschbohne: ['falter', '#d8d8b0', 0, 0, 1],
    erbse: ['falter', '#d0a8c8', 1, 0, 1], zucchini: ['trichter', '#d89a1a', 1, 0, 2], kuerbis: ['trichter', '#d89a1a', 1, 0, 2], kartoffel: ['stern', '#e0b820', 1, 0, 0],
    dill: ['dolde', '#c8b030', 1, 1, 2], thymian: ['kopf', '#8a62a8', 1, 2, 2], salbei: ['aehre', '#5e4a9a', 2, 1, 2], rosmarin: ['aehre', '#6a7ab8', 1, 2, 2], minze: ['aehre', '#9a80c0', 1, 2, 2],
    liebstoeckel: ['dolde', '#c8b030', 1, 1, 1], lavendel: ['aehre', '#5c4a9c', 2, 2, 2], ringelblume: ['korb', '#a85a14', 2, 0, 1], sonnenblume: ['korb', '#4a2c14', 2, 0, 2],
    phlox: ['rispe', '#b04a90', 2, 2, 1], sonnenhut: ['korb', '#8a3e1e', 2, 0, 2], akelei: ['akelei', '#e6d8a0', 2, 0, 2], weissklee: ['kugel', '#d8c8b0', 1, 1, 2], waldmeister: ['kreuz', '#d8dcb0', 1, 2, 1],
    'wein-venus': ['traube', '#a8b45a', 0, 1, 0], 'wein-regent': ['traube', '#a8b45a', 0, 1, 0], 'kiwibeere-weiki': ['schale', '#5a4a3a', 1, 1, 1], 'kiwibeere-maennlich': ['schale', '#5a4a3a', 1, 1, 1],
    pfluecksalat: ['korb', '#c89a1a', 0, 0, 0], mangold: ['traube', '#8aa05a', 0, 0, 0], gruenkohl: ['kreuz', '#c8a42a', 0, 0, 0], lauch: ['kugel', '#a88ab8', 0, 0, 0], moehre: ['dolde', '#d8d8c0', 0, 0, 0],
    zwiebel: ['kugel', '#c0a0c0', 0, 0, 0], petersilie: ['dolde', '#c8c870', 0, 0, 0], rhabarber: ['rispe', '#d8c890', 0, 0, 0], knoblauch: ['kugel', '#b898b8', 0, 0, 0],
  },
  // the garden's trees of today (site.js: their kind) – what everyone sees blooming on the plot already; days for about 400 m
  HEUTE: {
    apple: { name: 'Apfelbaum', farbe: '#f7e1e6', tage: [[122, 140]], m: ['schale', '#e6c65a', 2, 1, 2], ernte: [252, 285], frucht: '#c8463a' },
    cherry: { name: 'Kirschbaum', farbe: '#fbf8f4', tage: [[110, 128]], m: ['schale', '#e0c86a', 2, 1, 2], ernte: [182, 206], frucht: '#6a1020' },
    willow: { name: 'Weide am Bach', farbe: '#dccb52', tage: [[78, 105]], m: ['katze', '#e6cf4a', 2, 1, 2] },
    alder: { name: 'Erle am Bach', farbe: '#8a5a4a', tage: [[62, 88]], m: ['kaetzchen', '#7a4a3a', 0, 0, 1] },
  },
  BEETE: {
    tulpe: ['Tulpe', 'tulpe', '#3a2a1a', 2, 0, 0], narzisse: ['Narzisse', 'narzisse', '#e89a1e', 2, 1, 1], stiefmuetterchen: ['Stiefmütterchen', 'schale', '#e6b820', 2, 0, 0],
    vergissmeinnicht: ['Vergissmeinnicht', 'schale', '#e6c84a', 2, 0, 1], geranie: ['Geranie', 'schale', '#a01820', 2, 0, 0], begonie: ['Eis-Begonie', 'schale', '#e6c84a', 2, 0, 0],
    tagetes: ['Studentenblume', 'korb', '#a85a14', 2, 1, 1], heide: ['Besenheide', 'aehre', '#a04a80', 2, 0, 2], chrysantheme: ['Garten-Chrysantheme', 'korb', '#a86a1a', 2, 1, 1],
    lavendel: ['Lavendel', 'aehre', '#5c4a9c', 2, 2, 2], katzenminze: ['Katzenminze', 'aehre', '#6e70b8', 2, 1, 2], sonnenhut_gelb: ['Gelber Sonnenhut', 'korb', '#2e1c12', 2, 0, 1],
    sonnenhut_rot: ['Roter Sonnenhut', 'korb', '#8a3e1e', 2, 0, 2], fetthenne: ['Hohe Fetthenne', 'dolde', '#a04a5a', 2, 0, 2], aster: ['Herbst-Aster', 'korb', '#d8a62a', 2, 0, 2],
    pfingstrose: ['Pfingstrose', 'rose', '#e0b84a', 2, 2, 1], frauenmantel: ['Frauenmantel', 'dolde', '#9db257', 1, 0, 0], stockrose: ['Stockrose', 'trichter', '#e8d890', 2, 0, 2],
    beetrose: ['Beetrose', 'rose', '#e0b84a', 2, 1, 1], bodendeckerrose: ['Bodendeckerrose', 'rose', '#e0b84a', 2, 1, 1], fingerstrauch: ['Fingerstrauch', 'schale', '#c89a1a', 2, 0, 1],
    immergruen: ['Kleines Immergrün', 'schale', '#e8e8f4', 1, 0, 1], dahlie: ['Dahlie', 'rose', '#e0b84a', 2, 0, 1], sonnenblume: ['Sonnenblume', 'korb', '#4a2c14', 2, 0, 2],
    erdbeere: ['Erdbeere', 'schale', '#e2bd35', 1, 0, 1], kartoffel: ['Kartoffel', 'stern', '#e0b820', 1, 0, 0],
    rittersporn: ['Rittersporn', 'aehre', '#e8e8f0', 2, 0, 2], eisenkraut: ['Eisenkraut', 'dolde', '#5b4a68', 2, 0, 2], phlox: ['Flammenblume', 'rispe', '#b04a90', 2, 2, 1], rose: ['Strauchrose', 'rose', '#d8b24a', 2, 2, 1],
    salbei: ['Steppen-Salbei', 'aehre', '#7a56b8', 2, 1, 2], margerite: ['Margerite', 'korb', '#e0ac22', 2, 0, 1], schafgarbe: ['Schafgarbe', 'dolde', '#a9ad72', 2, 1, 1], tuerkenmohn: ['Türkischer Mohn', 'mohn', '#24161c', 2, 0, 1],
    taglilie: ['Taglilie', 'lilie', '#e6c85a', 2, 1, 1], zierlauch: ['Zierlauch', 'kugel', '#a878c0', 2, 0, 2], storchschnabel: ['Storchschnabel', 'schale', '#d8d4f0', 2, 0, 2], purpurgloeckchen: ['Purpurglöckchen', 'traube', '#b88a80', 1, 0, 1],
    thymian: ['Thymian', 'kopf', '#8a62a8', 1, 2, 2], steinkraut: ['Steinkraut', 'dolde', '#c89a1a', 2, 1, 1], wolfsmilch: ['Wolfsmilch', 'dolde', '#a0b04c', 2, 0, 1],
    w_mohn: ['Klatschmohn', 'mohn', '#22181c', 2, 0, 1], w_kornblume: ['Kornblume', 'korb', '#4a3a8c', 2, 0, 2], w_margerite: ['Wiesen-Margerite', 'korb', '#dfa922', 2, 0, 1], w_schafgarbe: ['Wiesen-Schafgarbe', 'dolde', '#a7ab84', 2, 1, 1],
    w_hahnenfuss: ['Hahnenfuß', 'schale', '#c8a01a', 2, 0, 1], w_glockenblume: ['Glockenblume', 'glocke', '#e8e4f0', 2, 0, 2], w_rotklee: ['Rotklee', 'kugel', '#e0a8c0', 2, 1, 2], w_moehre: ['Wilde Möhre', 'dolde', '#9fae7c', 2, 0, 1],
  },
};
