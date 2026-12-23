// ===================== natur-stimmung: light, haze, ground mist and wet surfaces of the garden (STIMMUNG) =====================
// Falko, 22.12.2026: „Licht, Wetter, Stimmung: Morgennebel, Tau, Regen auf dem Dach, Abendlicht, Lampen und Glut“. The day's course
// (time/daynight.js) and the weather (wetter/wx_sky.js) give the light its place and strength; here it gets its mood while one is in the
// garden mode (GG): the sun warm and the shade blue when it stands low, colour at midday instead of grey, haze between the garden and
// the woods, mist lying over brook and meadow on clear mornings, everything wet after rain. What for how much: render/stimmung_rein.js.
// No new shader program: the haze and the wet surfaces are lines in three's shared pieces (as foto/luft.js; with their numbers at zero
// they are skipped), the sky's lines sit in its own program, the colours in the grade pass (render/render.js STIMFARBE). Nothing runs per
// frame but a look at the clock four times a second.
//   ?nostimmung     as before (pieces unchanged)
//   STIMMUNG.state(), STIMMUNG.schalte(v) (compare), STIMMUNG.M / N (uniforms); v25-blick: snow on what stands low (stimR)
import * as THREE from 'three';
import { cam, QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { audio } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { WETTER } from '../wetter/wetter.js';
import { RENDER, STIMFARBE } from './render.js';
import { WERTE } from './werte.js';
import { STIMREIN } from './stimmung_rein.js';
import { sky } from '../garden/env.js';
import { STREAM } from '../garden/stream_geo.js';
export const STIMMUNG = (() => {
  const AUS = QS.has('nostimmung');
  // M: the ground mist – x its density per metre at the eye's height (0: none), y the height of its floor (world y), z 1 / its thickness,
  //    w how high the eye stands above the floor, in thicknesses (x and w for each camera, below)
  // N: x how wet what lies open is (0–1), y how much snow lies, z the world height roofs begin at (above it whatever faces the sky is
  //    white), w a slow drift of the mist
  // R (v25-blick): where snow lies on what stands low, too – a terrace, a bench, a hedge, a stone: [0] the garden's box (x, z from – to), then the six roofs
  //    nearest to the eye, two each: [middle x, z, half its length, half its width], [its axis x, z, the height its roof begins at, 0]
  const NR = 6,
    M = new Float32Array([0, 0, 0.62, 0]),
    N = new Float32Array([0, 0, 0, 0]),
    DACH = new Float32Array(4 * (1 + 2 * NR));
  const S = {
    ok: false,
    an: !AUS,
    q: null,
    himmel: false,
    L: null,
    acc: 1,
    nebelMal: 1,
    sig: '',
    nebel: 0,
    dichte: 0,
    tau: 0,
    frisch: 0,
    nass: 0,
    boden: NaN,
  };
  const C = THREE.ShaderChunk;
  // ---------------- the shared pieces ----------------
  // the mist lies on the meadows like water in a shallow bowl: densest at its floor, thinning with the height (a metre and a half), in
  // drifts – seen from standing height the far end of the garden sinks into it while the crowns stand clear. The mean density between the
  // eye and the point × the way through it, added to the haze. (length( vLuft ), not the haze's own luD: that one is there only with FogExp2 – without
  // the wide land, ?nogeo=1, the fog is linear and no program with fog would compile)
  const HAZE = 'float luD = length( vLuft ), luX = vLuft.y * luftA.y;';
  const WET = 'clearcoat_normal_fragment_maps';
  if (
    !AUS &&
    C.fog_fragment.includes(HAZE) &&
    C.fog_pars_fragment.includes('uniform vec4 luftG;') &&
    C[WET] !== undefined
  ) {
    C.fog_pars_fragment = C.fog_pars_fragment.replace(
      'uniform vec4 luftG;',
      `uniform vec4 luftG;
	uniform vec4 stimM;
	uniform vec4 stimN;
	#define STIM_SCHNEE stimN.y
	uniform vec4 stimR[ ${1 + 2 * NR} ];
	float stDach( vec4 a, vec4 b, vec3 p, float k ) {
		vec2 d = p.xz - a.xy;
		return smoothstep( -0.15, 1.1, min( a.z - abs( dot( d, b.xy ) ), a.w - abs( d.x * b.y - d.y * b.x ) ) + k ) * step( p.y, b.z );
	}`
    );
    C.fog_fragment = C.fog_fragment.replace(
      'vec3 luftC =',
      `if ( stimM.x > 0.0 ) {
		float stD = max( cameraPosition.y + vLuft.y - stimM.y, 0.0 ) * stimM.z - stimM.w;
		vec2 stP = ( cameraPosition.xz + vLuft.xz ) * vec2( 0.13, 0.17 ) + stimN.w;
		float stW = sin( stP.y * 0.42 ), stN = 0.62 + 0.38 * sin( stP.x + 1.7 * stW ) * sin( stP.y + 1.3 * stW + 0.4 * stP.x );
		float stT = stimM.x * stN * min( length( vLuft ), 420.0 ) * ( abs( stD ) > 0.02 ? ( 1.0 - exp( - stD ) ) / stD : 1.0 - 0.5 * stD );
		fogFactor = 1.0 - ( 1.0 - fogFactor ) * exp( - stT );
	}
	vec3 luftC =`
    );
    // wet: what faces the sky most, walls a little – glossier, and darker as far as it soaks up water: gravel, soil and wood (rough, not
    // green) by almost a half, leaves and paint hardly
    // (v25-drinnen: under a roof it stays dry and free of snow – core/assets.js RAUM_DRIN: in the room that has its own light; the bed of a tree house stands
    // higher than an eaves. Asked only while it is wet or white; the block between works with what is left)
    C[WET] += `
#ifdef USE_FOG
	#ifdef RAUM_DRIN
		vec4 stDrin = stimN;
		if ( stimN.x + stimN.y > 0.003 ) stDrin.xy *= 1.0 - RAUM_DRIN;
		#define stimN stDrin
	#endif
	if ( stimN.x + stimN.y > 0.003 ) {
		float stO = dot( normal, viewMatrix[ 1 ].xyz );
		float stU = stimN.x * ( 0.25 + 0.75 * smoothstep( 0.05, 0.75, stO ) );
		float stG = clamp( 4.0 * ( diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) ) / ( diffuseColor.g + 0.001 ), 0.0, 1.0 );
		diffuseColor.rgb *= 1.0 - stU * ( 0.12 + 0.34 * smoothstep( 0.5, 0.85, roughnessFactor ) * ( 1.0 - stG ) );
		roughnessFactor = mix( roughnessFactor, min( roughnessFactor, 0.3 ), 0.8 * stU );
		// snow: wetter/wx_boden.js whitens the ground by letting it glow (an almost even grey) – flat, no shadow on it. Here that glow
		// becomes the snow's own colour in the light there is; and above the eaves all that faces the sky carries some
		if ( stimN.y > 0.003 ) {
			float stE = emissive.r > 0.02 && emissive.r < 0.99 && abs( emissive.r - emissive.b ) < 0.07 && abs( emissive.r - emissive.g ) < 0.035 ? 1.0 : 0.0;
			// v25-blick: … and in the garden everything low that lies open (it was white only above the eaves: bare terraces, benches and hedges in deep snow);
			// nothing under a roof, the ground under a carport neither. A little uneven, a dusting on leaves; water and glass let it slide
			vec3 stQ = cameraPosition + vLuft;
			vec2 stB = step( stimR[ 0 ].xy, stQ.xz ) * step( stQ.xz, stimR[ 0 ].zw );
			float stK = 0.12 * sin( stQ.x * 5.3 ) * sin( stQ.z * 4.7 ); // (the edge a little uneven)
			float stD = max( max( max( stDach( stimR[ 1 ], stimR[ 2 ], stQ, stK ), stDach( stimR[ 3 ], stimR[ 4 ], stQ, stK ) ), max( stDach( stimR[ 5 ], stimR[ 6 ], stQ, stK ), stDach( stimR[ 7 ], stimR[ 8 ], stQ, stK ) ) ),
				max( stDach( stimR[ 9 ], stimR[ 10 ], stQ, stK ), stDach( stimR[ 11 ], stimR[ 12 ], stQ, stK ) ) );
			// (what a roof keeps bare keeps its own colour: wetter/wx_boden.js damped it for the glow of the snow, it lay there like asphalt. The wind blows a
			// little in from the sides)
			diffuseColor.rgb *= 1.0 + stE * stD * ( 1.0 / ( 1.0 - 0.72 * stimN.y ) - 1.0 );
			stD *= 0.93;
			float stL = stB.x * stB.y * smoothstep( 0.12, 0.3, roughnessFactor ) * step( emissive.r, 0.15 );
			stL *= 0.9 + 0.2 * sin( stQ.x * 7.3 + 1.7 * sin( stQ.z * 5.1 ) ) * sin( stQ.z * 6.7 + 1.3 * sin( stQ.x * 4.3 ) );
			#ifdef USE_ALPHATEST
				// (a dusting on leaves, in small clumps on steep ones too – a tuft of sedge stood in fresh green in the snow; what lies flat, like the sward of
				// a planned meadow, is gone under it: it lay there as grey plates)
				float stV = sin( stQ.x * 21.0 + 2.9 * sin( stQ.z * 9.1 + stQ.y * 4.1 ) ) + sin( stQ.z * 19.0 + 3.1 * sin( stQ.x * 7.7 - stQ.y * 5.3 ) ) + sin( stQ.y * 23.0 + 2.7 * sin( stQ.x * 8.3 + stQ.z * 6.9 ) );
				stL *= mix( 0.68 * smoothstep( 0.15, 0.7, stO + 0.13 * stV ), 1.0, smoothstep( 0.93, 0.99, stO ) );
			#else
				stL *= smoothstep( 0.55, 0.85, stO );
			#endif
			stO = smoothstep( 0.35, 0.7, stO );
			float stS = stimN.y * min( 1.0, max( max( stE * ( 0.35 + 0.65 * stO ), stL ) * ( 1.0 - stD ), stO * step( stimN.z, stQ.y ) ) );
			diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.8, 0.83, 0.88 ), stS );
			roughnessFactor = mix( roughnessFactor, 0.72, stS );
			totalEmissiveRadiance *= 1.0 - 0.94 * stE * stimN.y;
		}
	}
	#ifdef RAUM_DRIN
		#undef stimN
	#endif
#endif
`;
    for (const k of Object.keys(THREE.ShaderLib)) {
      const L = THREE.ShaderLib[k];
      if (!L || !L.uniforms || !L.uniforms.fogColor) continue;
      L.uniforms.stimM = { value: M };
      L.uniforms.stimN = { value: N };
      L.uniforms.stimR = { value: DACH };
    }
    WERTE.ALLE.add('stimM');
    WERTE.ALLE.add('stimN');
    WERTE.ALLE.add('stimR');
    S.ok = true;
  } else if (!AUS) console.warn('Stimmung: three-Shader geändert, Nebel und Nässe aus');
  // ---------------- the sky: its horizon coloured by the low sun, the zenith deeper, the mist in front of it ----------------
  const HU = {
    stK: { value: 0 },
    stH: { value: new Float32Array([1, 1, 1]) },
    stG: { value: new Float32Array([1, 1, 1]) },
    stZ: { value: new Float32Array([1, 1, 1]) },
    // the glow round the low sun; the mist's depth straight up through it
    stS: { value: new Float32Array([0, 0, 0]) },
    stN: { value: 0 },
    stF: { value: new Float32Array([0.6, 0.6, 0.6]) },
    // the shower that has just passed: how dark it stands opposite the sun
    stR: { value: 0 },
  };
  {
    const m = DN.skyMat,
      E = 'gl_FragColor = vec4(c, 1.0);';
    if (!AUS && m && m.fragmentShader.includes(E) && !m.fragmentShader.includes('stHimmel')) {
      Object.assign(m.uniforms, HU);
      m.fragmentShader = m.fragmentShader
        .replace(
          'void main(){',
          `uniform float stK, stN, stR; uniform vec3 stH, stG, stZ, stS, stF;
     vec3 stHimmel(vec3 c, vec3 d, vec3 sd){
       float u = max(d.y, 0.0), a = 0.5 + 0.5 * dot(normalize(d.xz + vec2(1e-5)), normalize(sd.xz + vec2(1e-5))), s = max(dot(d, sd), 0.0);
       if (stK > 0.002) { vec3 t = mix(mix(stG, stH, a * a * a), stZ, smoothstep(0.02, 0.6, u)); c *= mix(vec3(1.0), t, stK);
         c += stS * (0.5 * pow(s, 9.0) + 1.1 * pow(s, 70.0)) * (1.0 - 0.6 * u); }
       if (stR > 0.0) c *= mix(vec3(1.0), vec3(0.32, 0.38, 0.47), stR * (1.0 - smoothstep(0.03, 0.42, a)) * (1.0 - smoothstep(0.35, 0.95, u)));
       if (stN > 0.0) c = mix(c, stF, 1.0 - exp(-stN / max(d.y, 0.012)));
       return c; }
     void main(){`
        )
        .replace(E, 'c = stHimmel(c, d, normalize(sunD)); ' + E);
      S.himmel = true;
    }
  }
  // ---------------- the moment ----------------
  const gg = () => !!(window.GG && window.GG.on);
  const aktiv = () => S.an && gg() && DN.active && DN.mode === 'auto' && P.mode !== 'top';
  function frage(s) {
    const st = s || DN.state;
    if (!st) return null;
    const w = WETTER.S.w,
      c = WETTER.S.cur;
    return {
      el: st.sunEl,
      // before the sun's highest stand it climbs (azimuth east of south)
      steigt: st.sunAz < 180,
      cover: c.cover,
      rain: c.rain,
      snow: c.snow,
      wind: c.wind,
      temp: w && Number.isFinite(w.temp) ? w.temp : null,
      nass: WETTER.S.wet,
      schnee: WETTER.S.snowC,
      monat: new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth() + 1,
    };
  }
  const setze = (a, b) => {
    for (let i = 0; i < b.length; i++) a[i] = b[i];
  };
  function neutral() {
    setze(STIMFARBE.a, [1, 1, 1, 1]);
    setze(STIMFARBE.s, [1, 1, 1]);
    setze(STIMFARBE.l, [1, 1, 1]);
    HU.stK.value = 0;
    HU.stN.value = 0;
    HU.stR.value = 0;
    setze(HU.stS.value, [0, 0, 0]);
    M[0] = S.dichte = 0;
    N[0] = N[1] = 0;
    ecken(0);
    S.L = null;
    S.nebel = S.tau = S.nass = S.frisch = 0;
  }
  // ---- the light of the moment (DN.hook.look, after the weather's): L the look, s the sky's state, before they are applied ----
  const vorher = DN.hook.look;
  function blick(L, s) {
    if (vorher) vorher(L, s);
    // (an error here must not take the weather with it: time/daynight.js lets go of a hook that throws)
    try {
      if (aktiv()) stimme(L, s);
      else neutral();
    } catch (e) {
      console.warn('Stimmung', e);
      S.an = false;
      neutral();
    }
  }
  function stimme(L, s) {
    const q = STIMREIN.lage(frage(s));
    S.L = q;
    L.sunC.r *= q.sonne[0];
    L.sunC.g *= q.sonne[1];
    L.sunC.b *= q.sonne[2];
    L.sun *= q.sonneK;
    L.hemi *= q.himmelK;
    s.env *= q.himmelK;
    s.gi *= q.himmelK;
    // the image light in the shade: the sky's blue while the sun is low
    L.tint[0] *= 1 - 0.09 * q.tief;
    L.tint[1] *= 1 - 0.02 * q.tief;
    L.tint[2] *= 1 + 0.1 * q.tief;
    // … and in the blue hour the photographed dusk is violet: towards the blue
    L.tint[0] *= 1 - 0.27 * q.blau;
    L.tint[1] *= 1 - 0.02 * q.blau;
    // moonlight one can find one's way by
    s.moonI *= 1 + 1.6 * q.nacht;
    s.env *= 1 + 0.5 * q.nacht;
    // haze: the day's or ours, whichever is thicker; its colour takes some of the low sun's
    L.fogD = Math.max(L.fogD, q.dunst);
    S.nebel = Math.min(1, q.nebel * S.nebelMal);
    // the photographs' horizon is brown at a low sun; real haze is light – pearly rose in the evening, nearly white over a morning
    // meadow (the glow towards the sun comes on top, foto/luft.js), brighter than the land behind it
    const g0 = 0.2126 * L.fog.r + 0.7152 * L.fog.g + 0.0722 * L.fog.b,
      kf = 0.75 * q.tief + 0.25 * S.nebel * (1 - q.tief),
      hell = 1 + 0.35 * q.tief + 0.6 * S.nebel * STIMREIN.sst(-3, 5, s.sunEl),
      warm = 1 - 0.6 * S.nebel;
    L.fog.r = (L.fog.r + (g0 * (1 + 0.09 * warm) - L.fog.r) * kf) * hell;
    L.fog.g = (L.fog.g + (g0 * (1 - 0.02 * warm) - L.fog.g) * kf) * hell;
    L.fog.b = (L.fog.b + (g0 * (1 + 0.05 * S.nebel) - L.fog.b) * kf) * hell;
    const F = STIMFARBE;
    setze(F.a, [q.satt, q.kontrast, 0.75, q.heller]);
    setze(F.s, q.schatten);
    setze(F.l, q.licht);
    HU.stK.value = q.himmel;
    setze(HU.stH.value, q.hH);
    setze(HU.stG.value, q.hG);
    setze(HU.stZ.value, q.hZ);
    const g = 0.55 * q.tief * (1 - WETTER.S.cur.cover) * Math.max(0.15, L.gS);
    setze(HU.stS.value, [g, g * 0.6, g * 0.26]);
    setze(HU.stF.value, [L.fog.r, L.fog.g, L.fog.b]);
    if (!Number.isFinite(S.boden)) {
      const z = KERN.ground(30, 0);
      if (Number.isFinite(z)) S.boden = z;
    }
    M[1] = (Number.isFinite(S.boden) ? S.boden : 0) - 0.25;
    S.dichte = S.nebel < 0.01 ? 0 : 0.045 * S.nebel;
    S.tau = q.tau;
    S.frisch = q.frisch;
    HU.stR.value = WETTER.S.preset && WETTER.S.rec && WETTER.S.rec.BOGEN ? q.frisch : 0;
    ecken(S.nebel);
  }
  // the darkened corners (N8AO) are laid over the finished picture, mist and all: in the mist they fade with it
  let AO0 = null;
  function ecken(n) {
    const c = RENDER.ao && RENDER.ao.configuration;
    if (!c) return;
    if (AO0 === null) AO0 = c.intensity;
    const v = AO0 * (1 - 0.7 * Math.min(1, n * 1.4));
    if (Math.abs(c.intensity - v) > 0.02) c.intensity = v;
  }
  if (!AUS) DN.hook.look = blick;
  // for each camera (the sky is the first thing it draws): how deep its eye stands in the mist – worked out once here instead of for every
  // point of the picture –, and what of the mist lies above it, in front of the sky
  if (S.himmel && sky) {
    const prev = sky.onBeforeRender;
    sky.onBeforeRender = function (r, sc, c, ...rest) {
      prev.call(this, r, sc, c, ...rest);
      M[3] = Math.max(0, c.matrixWorld.elements[13] - M[1]) * M[2];
      M[0] = S.dichte * Math.exp(-M[3]);
      HU.stN.value = M[0] / M[2];
    };
  }
  const bump = () => {
    DN.hook.v++;
    markDirty();
  };
  // ---- four times a second: does the moment's mood need the light anew? (the sun and the weather ask by themselves) ----
  function takt(dt) {
    if (AUS || (S.acc += dt) < 0.25) return;
    const vt = S.acc;
    S.acc = 0;
    const an = aktiv();
    if (an !== S.war) {
      S.war = an;
      if (!an) neutral();
      bump();
    }
    if (!an) return;
    // the mist drifts a hand's breadth a second with the air – seen in the pictures drawn anyway, it never asks for one
    if (S.dichte) N[3] = (N[3] + Math.min(vt, 1) * 0.016) % 628.3;
    // wet: not indoors (what one stands in is dry), not under snow; snow on what is high up: not indoors either (an upper floor stays bare)
    const drin = !!(audio.inside && audio.inside()),
      n = drin ? 0 : WETTER.S.wet * (1 - WETTER.S.snowC),
      sn = WETTER.S.snowC;
    if (Math.abs(sn - N[1]) > 0.015 || (sn === 0 && N[1] > 0)) {
      N[1] = sn;
      markDirty();
    }
    N[2] = drin ? 1e5 : (Number.isFinite(S.boden) ? S.boden : 0) + 2.35;
    daecher();
    if (Math.abs(n - N[0]) > 0.015 || (n === 0 && N[0] > 0)) {
      N[0] = n;
      S.nass = n;
      markDirty();
    }
  }
  // v25-blick: the garden's box and the roofs nearest to the eye (audio/klang_haus.js knows them all, where a draft has left them) – asked while snow lies
  function daecher() {
    const K = window.KLANGHAUS,
      V = new Float32Array(DACH.length);
    for (let i = 0; i < NR; i++) V[4 + i * 8 + 6] = -1e6; // (an empty place holds no roof)
    if (!K || !K.daecher || !(N[1] > 0)) V[0] = V[1] = 1e6;
    else {
      const G = STREAM.GARTEN,
        X = G.map(q => q[0]),
        Y = G.map(q => q[1]),
        ex = cam.position.x,
        ey = -cam.position.z,
        weit = r => Math.hypot(r.c[0] - ex, r.c[1] - ey) - Math.max(r.hx, r.hy);
      V.set([Math.min(...X), -Math.max(...Y), Math.max(...X), -Math.min(...Y)]);
      // v25-sinn: round a burning fire the snow has melted, a good metre far – it is kept bare like a small roof (its place as it stands in GGABEND's list)
      const feuer = !window.GGABEND
        ? []
        : [...window.GGABEND.L.values()]
            .filter(l => l.an && l.fl > 0.2 && l.cd >= 14)
            .map(l => {
              const h = 0.9 + 0.02 * Math.min(l.cd, 60);
              return { c: [l.p[0], -l.p[2]], hx: h, hy: h, az: 45, plan: true, h: l.p[1] + 2.2 };
            });
      [...K.daecher(), ...feuer]
        .sort((a, b) => weit(a) - weit(b))
        .slice(0, NR)
        .forEach((r, i) => {
          const a = (r.az * Math.PI) / 180,
            u = Math.sin(a),
            v = Math.cos(a),
            dx = ex - r.c[0],
            dy = ey - r.c[1],
            // (of the house one stands in nothing is snowed on, its loft neither)
            drin = Math.abs(dx * u + dy * v) < r.hx && Math.abs(dy * u - dx * v) < r.hy && N[2] > 1e4,
            z = r.plan ? r.h : Math.max(0, KERN.ground(r.c[0], r.c[1]) || 0) + r.h;
          V.set([r.c[0], -r.c[1], r.hx, r.hy, u, -v, drin ? 1e5 : z - 0.1, 0], 4 + i * 8);
        });
    }
    let neu = false;
    for (let i = 0; i < V.length; i++)
      if (Math.abs(V[i] - DACH[i]) > 1e-3) {
        DACH[i] = V[i];
        neu = true;
      }
    if (neu && N[1] > 0) markDirty();
  }
  KERN.tick(takt, 'render/stimmung');
  function schalte(v) {
    S.an = !AUS && v !== false;
    S.acc = 1;
    takt(0);
    return S.an;
  }
  // more or less mist than the hour alone would bring (the mood „Morgennebel“)
  function nebel(k) {
    S.nebelMal = Number.isFinite(k) ? Math.max(0, k) : 1;
    bump();
  }
  const state = () => ({
    ok: S.ok,
    himmel: S.himmel,
    an: S.an,
    aktiv: aktiv(),
    nebel: +S.nebel.toFixed(3),
    tau: +S.tau.toFixed(3),
    nass: +S.nass.toFixed(3),
    dunst: scene.fog ? scene.fog.density : null,
    lage: S.L,
    M: [...M],
    N: [...N],
    dach: [...DACH].map(v => +v.toFixed(2)),
    farbe: { a: [...STIMFARBE.a], s: [...STIMFARBE.s], l: [...STIMFARBE.l] },
  });
  return { S, M, N, HU, state, schalte, nebel, aktiv, bump };
})();
window.STIMMUNG = STIMMUNG;
