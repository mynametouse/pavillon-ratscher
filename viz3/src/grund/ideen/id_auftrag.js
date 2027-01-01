// ===================== planer: what is asked of an AI that looks at a picture (IDAUFTRAG, pure) =====================
// Whoever understands pictures – the chat somebody has anyway (id_ki.js), later perhaps a service – gets the piece of the picture and this text, and answers with a building plan
// (bau_plan.js, docs/planer/ideen.md „Die Bauanleitung“). First it has to think as somebody who builds such things: what it is, which known size gives the measure, how many of each, what
// must be behind. Tried with the planner's own things, photographed from the front and looked at from behind afterwards: docs/planer/ideen-eigene-ki.md.
//   IDAUFTRAG.text({ sprache, name })   the whole of it; name: what somebody called the thing, if they did. Nothing about the garden or the person is in it
//     … { wo: [x, y] or true }          asked by the planner itself (id_claude.js), where nobody counts the letters: what else is worth saying, and where in the picture it was tapped (0 … 1)
//     … { wo, kurz: true }              put into a chat by hand, and nothing could be cut out: the photograph as it is with a ring where it was tapped, and only as many letters as a chat reads
//   IDAUFTRAG.besser({ sprache })       the second round: the photograph on the left, what was built of it on the right
//   IDAUFTRAG.nochmal(warum, sprache)   one sentence for the chat when its answer cannot be built: 'kein' (no plan in it) | 'halb' (it broke off)
//   IDAUFTRAG.ist(text)                 our own question is in this text        IDAUFTRAG.danach(text) what comes after it: a whole conversation that was copied holds the example too
//   IDAUFTRAG.ganz(text)                the plan in it is closed: it did not break off
// It stays below 5,000 letters: from there on ChatGPT makes a file of what is pasted instead of a question (since 25 March 2026), and a chat reads the question more carefully.
export const IDAUFTRAG = (() => {
  const SPRACHE = { de: 'German', en: 'English', fr: 'French', it: 'Italian', es: 'Spanish', nl: 'Dutch', pl: 'Polish', da: 'Danish', sv: 'Swedish', cs: 'Czech', pt: 'Portuguese', tr: 'Turkish' }, // prettier-ignore
    welche = s => String(s || 'de').slice(0, 2).toLowerCase(), // prettier-ignore
    VORN = {
      de: 'Bitte beschreibe das Ding auf dem Foto als Bauanleitung, aus der mein Gartenplaner es in 3D baut. Antworte nur mit dem JSON, wie unten beschrieben.',
      en: 'Please describe the thing in the photo as a building plan from which my garden planner builds it in 3D. Answer with the JSON only, as described below.',
    };
  const MUSTER =
    '{"v":1,"name":"Pflanzkasten","size":[0.8,1.5,0.4],"view":{"turn":25,"tilt":10},"guess":"Hinten mit denselben Brettern geschlossen.","mats":{"w":{"kind":"wood","color":"#a9794e","worn":0.3},"b":{"kind":"wood","color":"#a9794e","pattern":"planks","joint":[0.8,0.1]},"e":{"kind":"soil","color":"#4a3a2c"}},"groups":{},"parts":[{"is":"bar","from":[0.37,0,0.17],"to":[0.37,0.5,0.17],"thick":0.05,"mat":"w","mirror":"xz"},{"is":"box","at":[0,0.35,0.19],"size":[0.78,0.3,0.02],"mat":"b","mirror":"z"},{"is":"box","at":[0.38,0.35,0],"size":[0.02,0.3,0.36],"mat":"b","mirror":"x"},{"is":"box","at":[0,0.47,0],"size":[0.74,0.03,0.36],"mat":"e"},{"is":"bar","from":[-0.3,0.5,-0.17],"to":[-0.3,1.5,-0.17],"thick":[0.03,0.015],"mat":"w","repeat":{"n":5,"step":[0.15,0,0]}},{"is":"plant","kind":"vine","at":[0,0.48,-0.12],"size":[0.5,0.8,0.15],"color":"#5f7d45"}]}';
  const GANZ = (
    L,
    was,
    wo,
    kurz
  ) => `${wo ? GETIPPT(was, wo, kurz) : `You see a photo of a thing for a garden${was}. Write the plan from which a program builds exactly this thing in 3D, whole, to be walked round: back, underside and inside too. In full colour is what a program took for it. It cuts roughly: what it missed (legs, wheels, a frame, a roof, ropes) belongs to it, and if it caught only a part or the contents (a seat, the shelves of a greenhouse), the whole thing is meant, never the ground or other things. A second picture, if any: the same, nearer.`}

First think:
1. What is it, what is it made of, how is such a thing built, how does it stand, what carries what?
2. Measure by what has a known size: seat 0.45 m high, table 0.74, arm rest 0.65, door 2.0, step 0.17, brick 0.24 x 0.07. Nearer looks larger.
3. Count slats, panes, posts, spokes, stripes, cushions; compare the gaps with the parts.
4. What must be behind, underneath, inside? Build it as such things are really made, with "seen": false.
5. Large parts first, then what joins them, then the details that make it this very thing: handles, hinges, feet, patterns, wear, plants.
6. Check: every part touches another or the ground, together they are as large as "size", nothing is written twice.

Answer with one JSON code block and nothing else:
{"v":1,"name":"what it is, in ${L}, 1 to 4 words","size":[width,height,depth],"view":{"turn":degrees the camera stands to the right of its front (left: negative),"tilt":degrees above level},${wo ? '' : '"cut":"whole" or "part" in full colour,'}"guess":"one sentence in ${L}: what you assumed about the hidden sides","mats":{"a name":{...}},"groups":{"a name":[parts]},"parts":[parts]}

Metres. Origin on the ground under its middle, x to the right, y up, z towards somebody who stands before its front.

mats: "kind" wood|paint (painted wood)|metal|rust|stone|concrete|brick|clay|glass|cloth|wicker|plastic|felt (roofing)|glow (flame or lamp)|soil|gravel|water|leaves|straw, "color" "#rrggbb" as in daylight. If wanted: "color2" (stripes, joints), "worn" 0-1 (0.3 a few chips, 0.8 half the paint gone), "gloss" 0-1, "clear" 0-1, "pattern" boards (upright)|planks (level)|tiles|shingles|corrugated|stripes (even, upright)|checks, "joint" [w,h] of one brick, board or stripe, "bands" [["#rrggbb",width],...] for stripes that are not alike, from below up (on a seat from back to front; with "pattern":"stripes" upright, from left to right).

Every part has "mat" and "is": one of the eleven words that begin the next lines, never a name of your own ("note" takes that). And:
box (boards, walls, cushions): "at" centre, "size" [w,h,d], "rot" [x,y,z] degrees, "round" edge radius, large for cushions.
bar (posts, legs, beams, ropes): "from", "to", "thick" n or [a,b], "round" true.
tube (whatever is bent): "path" [[x,y,z],...], "thick" n or [across the bend, within it], "closed" true for a ring, "round" false for flat iron.
chain: "path", "thick", "link" length of one.
lathe (whatever is turned): "at" [x,z], or [x,y,z] with "rot"; "profile" [[radius,y],...] from the foot up outside, over the rim and down inside if hollow; "sides" 6 if six-cornered.
plate (any outline: gables, curved sides, ornaments): "plane" front (u=x,v=y)|side (u=z,v=y)|top (u=x,v=z), "at" its place on the third axis, "thick", "outline" [[u,v],...], "holes" [[[u,v],...]], "smooth" true.
panel (roofs, panes, awnings): "corners" 3 or 4 points, "thick", "sag".
loft (grown or modelled): "rings" [[x,y,z,width,depth,square 0-1,turn],...], "axis" x|y|z.
ball: "at", "size".
plant: "kind" succulent|herb|grass|shrub|vine|flower, "at" foot, "size", "color", "bloom"; no "mat".
group: "use" a name in groups, "at", "rot", "scale"; no "mat".
Any part may have "repeat": {"n":5,"step":[x,y,z]} or {"n":8,"around":[x,y,z],"axis":"y","angle":360} or a list of two of them (the part itself is the first), and "mirror": "x" (left and right)|"z" (front and back)|"xz" (all four corners).

20 to 90 entries. Example, a planter:
${MUSTER}`;
  // … asked by the planner itself: the photograph as it is, and where somebody tapped
  const GETIPPT = (was, wo, kurz) =>
    `You see a photo of a garden. Somebody tapped on one thing in it${was}${Array.isArray(wo) ? `, about ${Math.round(wo[0] * 100)} % from the left and ${Math.round(wo[1] * 100)} % from the top of this picture; the thin pink ring marks that place and is not part of the photo${kurz ? '' : ' (more than one ring: all of them are on that same thing)'}` : ''}. Write the plan from which a program builds exactly that thing in 3D, whole, to be walked round: back, underside and inside too. The whole thing is meant, with all that belongs to it (legs, wheels, a frame, a roof, ropes, what stands in it), and nothing else of the photo. A second picture, if any: the same, nearer.`;
  // (1.1.2027, a garden house on a deck, photographed at dusk: the tree behind it grew on its roof, its dark grey came out navy blue, its paper lamp lost its corners)
  // (Falko, 1.1.2027, F23: one wants to sit on it, walk into it, and see how it is built and why in that order)
  const MEHR = L => `

More about this:
- What only shows behind, above, before or beside the thing is no part of it: a tree behind a roof, a hedge, grass, the terrace or deck it stands on, water, steps, a railing, lanterns and pots around it. Follow the edge of a roof: green above it that hangs in the air or belongs to a tree is not planted on it.
- A building: find its upright corners and where its level edges run to, and from that its real width, depth and height. Openings are openings: a pane with "clear" 0.85 or more, a room behind it with floor, walls and ceiling, and whatever one sees standing in it. A recess has its depth, a door its joints, hinges and handle. A post or wall is one whole body and its panels lie on it: in a joint one sees the dark of that body, never daylight. Smooth panels without a grain are "plastic", "gloss" 0.2.
- "color" is the thing's own colour in plain daylight, not what the photo shows: dusk and shade make everything darker and bluer, lamps make it orange. Dark grey stays a grey, white stays white. Look at the lightest evenly lit place of a surface.
- What shines in the photo is "glow". Walls lit by a lamp keep their own material and colour.
- Shapes as they are: what has corners is a box, not a lathe. What is round and smooth (a dome, the vault of an oven, a big ball) is one body, a "lathe" or "loft", never flat panels set round a circle; the mouth of an oven is a dark arch with its frame on the front of that body, the fire in it.
- What is used together is one thing. Somebody who taps on a table wants it with all its chairs (one chair as a group, used as often as they stand there, the hidden ones too) and what lies on them; who taps on one chair wants that chair alone.
- What leans on a wall or is carried by a wall (a pergola or a roof at a house, a wall fountain) gets a piece of that wall where the photo has it: 0.2 thick, a little wider than the thing, as high as it is needed, plain, in the wall's colour, without the rooms, windows and furniture there. No posts that the photo does not show.
- Nothing lies in the same place twice: a cladding stands a little before its wall, a joint a little before the cladding. Joints, boards and cladding end where their wall ends, none sticks out at a corner.
- Before you answer, walk round it in your mind: on every side, the hidden ones too, the cladding reaches from corner to corner and from the ground to the roof.
- A building one can enter: walls all round with the opening for its door left free, a floor, a ceiling or the underside of the roof. The leaf of a door is a group of its own that stands closed in that opening, two leaves are two groups.
- After "guess" add "price":[from,to]: what just such a thing costs new in Germany today, in euros, ready to use as in the photo. An honest span, no wish: a designer's garden house is not a tool shed.
- Then "made": "bought" if it comes whole (a chair, a lamp, a pot, a grill), "kit" if it comes in parts that one only puts together, "built" if somebody builds it there (a garden house, a pergola, a brick oven).
- Unless it is "bought", then "steps": 3 to 9, in the order in which one really builds it, [{"name":"1 to 3 words in ${L}","why":"one plain sentence in ${L} for somebody who has never built anything: why this comes now"},...]: what carries comes before what it carries, a roof before what must stay dry, loose things last. Every entry in "parts" then ends with "step": the number of its step, from 1; entries inside "groups" need none.
- Then "use": [...], what one can do with it, only what is really there, often nothing:
  {"do":"sit","at":[x,y,z],"turn":0,"wide":1.2} "at" the middle of the seat, on top of it; "turn" where one looks: 0 to z, 90 to x; one entry for each chair, one for a whole bench. "lie" in the same way.
  {"do":"light","mat":"the glow one switches on"} {"do":"fire","at":[x,y,z]}
  {"do":"door","group":"its leaf","hinge":[x,z],"open":95} the upright axis it turns about, degrees seen from above, counted from x to z; or "slide":[dx,dz] instead of both.
  {"do":"room","from":[x,z],"to":[x,z],"floor":y,"high":h} the free room inside, between the inner faces of its walls.`;
  const BESSER = {
      de: 'Links das Foto, rechts, was nach deiner Bauanleitung gebaut wurde, von derselben Seite. Vergleiche genau: Umriss und Verhältnisse, Anzahl der Teile, Farben, was fehlt, was zu viel ist. Dann schick die verbesserte Anleitung, wieder vollständig und nur als JSON in einem Codeblock.',
      en: 'On the left the photo, on the right what was built after your plan, seen from the same side. Compare closely: outline and proportions, how many of each part, colours, what is missing, what is too much. Then send the improved plan, whole again and only as JSON in one code block.',
    },
    NOCHMAL = {
      kein: { de: 'Bitte antworte nur mit der Bauanleitung als JSON in einem Codeblock, genau in der Form aus meiner ersten Nachricht.', en: 'Please answer with the building plan only, as JSON in one code block, exactly in the form of my first message.' }, // prettier-ignore
      halb: { de: 'Das JSON bricht ab. Bitte schick es noch einmal vollständig in einem Codeblock, mit höchstens 40 Einträgen in "parts".', en: 'The JSON breaks off. Please send it once more, whole, in one code block, with at most 40 entries in "parts".' }, // prettier-ignore
    };
  const in_ = (q, s) => q[welche(s)] || q.en,
    MARKE = 'Write the plan from which a program builds',
    ENDE = MUSTER.slice(-24);
  return {
    text({ sprache = 'de', name = '', wo = null, kurz = false } = {}) {
      // (only what somebody wrote as its name: a few words, no quotes, no line of its own)
      const n = String(name)
        .replace(/[^\p{L}\p{N} ,.&-]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 60);
      return `${in_(VORN, sprache)}\n\n${GANZ(SPRACHE[welche(sprache)] || 'English', n ? ` (${n})` : '', wo, kurz)}${wo && !kurz ? MEHR(SPRACHE[welche(sprache)] || 'English') : ''}`;
    },
    besser: ({ sprache = 'de' } = {}) => in_(BESSER, sprache),
    nochmal: (warum, sprache = 'de') => in_(NOCHMAL[warum] || NOCHMAL.kein, sprache),
    ist: t => t.includes(MARKE),
    // (a browser makes other line ends and blanks of it, the last words of the example stay)
    danach: t => (!t.includes(MARKE) ? t : t.includes(ENDE) ? t.slice(t.lastIndexOf(ENDE) + ENDE.length) : ''),
    ganz(t) {
      // (without its words, a brace in them would count)
      const s = t.slice(Math.max(0, t.indexOf('{'))).replace(/"(?:[^"\\]|\\.)*"/g, '');
      let n = 0;
      for (const c of s) {
        n += /[{[]/.test(c) - /[}\]]/.test(c);
        if (!n) return s[0] === '{';
      }
      return false;
    },
    MAX: 5000,
  };
})();
