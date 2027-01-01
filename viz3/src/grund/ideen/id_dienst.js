// ===================== planer: a thing out of a picture with all its sides, from a free demo (IDDIENST) =====================
// The back of a thing is in no picture. Only a large network can make it up so that one believes it, and none of that size runs in a browser. TRELLIS.2 does it (Microsoft, MIT),
// and Hugging Face lets everybody run it on its machines for nothing, for some minutes a day. Whoever wants that for one thing reads what goes where and clicks (id_echt.js); only
// then the cut-out leaves this device, never the whole picture and nothing of the garden (docs/planer/ideen.md).
//   IDDIENST.LISTE     the demos in the order they are asked. sek: so much time each of them reserves for one model, and that is what a day's time is charged with
//   await IDDIENST.mache({ bild, konto, aus, samen, sag }) → { datei, von }      datei: File (.glb) for IDMODELL.neu      von: the demo it came from
//       bild: Blob, the thing cut out on clear ground, square      konto: the key of who is signed in (id_konto.js) or ''      aus: AbortSignal      samen: another number, another try
//       sag({ was: 'hin' | 'wartet' | 'rechnet' | 'holt', von, vor, rest, teil })
//       throws { grund: 'zeit' | 'konto' | 'voll' | 'zu' | 'netz' | 'ab' | 'nichts', wieder }      wieder: in so many seconds there is time again, 0: they did not say
// It speaks the protocol of every Gradio demo (upload, queue/join, queue/data as a stream) and takes from its /config, on the day, which call has which fields and what they are set
// to. Nothing of theirs is run here. Requests go without cookies: with them Hugging Face lets no other website in.
export const IDDIENST = (() => {
  const SPACE = 'https://huggingface.co/spaces/',
    LISTE = [
      { id: 'upsampler', name: 'TRELLIS.2', von: 'Upsampler', sek: 45, ruf: 'image_to_glb', host: 'https://upsampler-trellis-2.hf.space', seite: SPACE + 'Upsampler/trellis-2' }, // prettier-ignore
      { id: 'turbo', name: 'TRELLIS.2 Turbo', von: 'Hugging Apps', sek: 100, ruf: 'generate', host: 'https://hugging-apps-trellis-2-turbo.hf.space', seite: SPACE + 'hugging-apps/trellis-2-turbo' }, // prettier-ignore
      { id: 'trellis', name: 'TRELLIS', von: 'trellis-community', sek: 120, ruf: 'generate_and_extract_glb', host: 'https://trellis-community-trellis.hf.space', seite: SPACE + 'trellis-community/TRELLIS' }, // prettier-ignore
    ],
    // what each of them is asked for, by the words beside its fields: fine enough to be this very thing, no finer than a garden can hold (id_modell.js thins it to 45,000 triangles)
    WUNSCH = [
      [/^seed/i, samen => samen],
      [/^random/i, () => false],
      [/^resolution/i, () => '1024'],
      [/decimation|face budget/i, () => 45000],
      [/^texture size/i, () => 1024],
    ],
    // when none of them made one: the refusal that says most to somebody who wants to know when it goes on
    RANG = ['zu', 'nichts', 'voll', 'zeit'],
    HOECHSTENS = 160e6,
    fehler = (grund, mehr = {}) => Object.assign(new Error('Dienst: ' + grund), { grund, wieder: 0, ...mehr });

  // ---------------- what they say ----------------
  // their own words for a refusal (with a link to what costs money, which is not passed on) under one of our names
  function deute(text) {
    const t = String(text || ''),
      m = t.match(/(\d+):(\d\d):(\d\d)/);
    if (/quota|runs? limit|daily/i.test(t)) return fehler('zeit', { wieder: m ? m[1] * 3600 + m[2] * 60 + +m[3] : 0 });
    if (/no gpu|busy|too many|queue|expired|capacity/i.test(t)) return fehler('voll');
    return fehler('nichts', { text: t });
  }
  // one call as /config describes it, its fields filled in. What has bounds stays within them; what one can only choose only becomes what there is to choose
  function anruf(cfg, name, bild = null, samen = 0) {
    const d = (cfg.dependencies || []).find(e => e.api_name === name);
    if (!d) return null;
    const von = new Map(cfg.components.map(k => [k.id, k]));
    let da = false;
    const data = d.inputs.map(id => {
      const { type, props: p = {} } = von.get(id) || {},
        w = WUNSCH.find(e => e[0].test(p.label || '')),
        v = w && w[1](samen);
      if (type === 'image' && !da) return ((da = true), bild);
      if (!w) return p.value ?? null;
      if (p.choices) return p.choices.some(c => (Array.isArray(c) ? c[1] : c) === v) ? v : p.value;
      return typeof v === 'number' ? Math.min(p.maximum ?? Infinity, Math.max(p.minimum ?? -Infinity, v)) : v;
    });
    return { fn_index: d.id ?? cfg.dependencies.indexOf(d), data };
  }
  // what a stream of events says, one after the other
  async function* strom(antwort) {
    const lies = antwort.body.getReader(),
      wort = new TextDecoder();
    let rest = '';
    for (;;) {
      const { done, value } = await lies.read();
      if (done) return;
      const L = (rest + wort.decode(value, { stream: true })).split('\n');
      rest = L.pop();
      for (const z of L) if (z.startsWith('data:')) yield JSON.parse(z.slice(5));
    }
  }
  // the model among what comes back: the first file that is one, wherever it is put
  function glb(q) {
    if (!q || typeof q !== 'object') return '';
    if (typeof q.path === 'string' && /\.glb$/i.test(q.path)) return q.path;
    for (const e of Object.values(q)) {
      const p = glb(e);
      if (p) return p;
    }
    return '';
  }

  // ---------------- one demo ----------------
  // given up when somebody says so, and when nothing was heard for a while
  function wache(aus) {
    const k = new AbortController(),
      ab = () => k.abort();
    let uhr = 0;
    if (aus && aus.aborted) ab();
    else if (aus) aus.addEventListener('abort', ab);
    return {
      signal: k.signal,
      warte: sek => (clearTimeout(uhr), (uhr = setTimeout(ab, sek * 1000))),
      zu: () => (clearTimeout(uhr), aus && aus.removeEventListener('abort', ab), ab()),
    };
  }
  async function eine(D, { bild, konto, samen, sag }, W) {
    const hash = crypto.randomUUID().replace(/-/g, '').slice(0, 12),
      json = { 'content-type': 'application/json' },
      hol = async (adr, o = {}, sek = 40) => {
        W.warte(sek);
        const r = await fetch(adr, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: W.signal, ...o });
        if (r.ok) return r;
        const t = await r.text().catch(() => '');
        if (konto && (r.status === 401 || r.status === 403)) throw fehler('konto');
        throw r.status === 429 || /busy|full/i.test(t.slice(0, 400)) ? fehler('voll') : fehler('zu');
      };
    sag({ was: 'hin', von: D });
    const cfg = await (await hol(D.host + '/config')).json(),
      wurzel = D.host + (cfg.api_prefix || ''),
      hat = name => !!anruf(cfg, name);
    if (!hat(D.ruf)) throw fehler('zu');
    // (a demo that throws everything away when its visitor leaves knows by this line that there is one)
    if (cfg.connect_heartbeat) fetch(wurzel + '/heartbeat/' + hash, { credentials: 'omit', signal: W.signal }).catch(() => {}); // prettier-ignore
    const f = new FormData();
    f.append('files', bild, 'ding.png');
    const [pfad] = await (await hol(wurzel + '/upload', { method: 'POST', body: f }, 90)).json();
    let stueck = { path: pfad, orig_name: 'ding.png', mime_type: 'image/png', meta: { _type: 'gradio.FileData' } };

    async function rufe(name, schluessel = '') {
      const A = anruf(cfg, name, stueck, samen),
        kopf = schluessel ? { ...json, authorization: 'Bearer ' + schluessel } : json,
        b = { ...A, event_data: null, trigger_id: null, session_hash: hash },
        r = await hol(wurzel + '/queue/join', { method: 'POST', headers: kopf, body: JSON.stringify(b) }),
        { event_id } = await r.json();
      try {
        for await (const m of strom(await hol(wurzel + '/queue/data?session_hash=' + hash))) {
          // (also when nothing happens they say so every quarter of a minute)
          W.warte(75);
          if (m.event_id && m.event_id !== event_id) continue;
          if (name === D.ruf && m.msg === 'estimation') sag({ was: 'wartet', von: D, vor: m.rank || 0 });
          if (name === D.ruf && m.msg === 'process_starts') sag({ was: 'rechnet', von: D, rest: m.eta || D.sek });
          if (m.msg === 'process_completed') {
            const o = m.output || {};
            if (m.success && !o.error) return o.data || [];
            throw deute(o.error || o.title);
          }
          if (m.msg === 'unexpected_error' || m.msg === 'close_stream') break;
        }
      } catch (e) {
        // (whoever stops leaves the machine to the next)
        if (W.signal.aborted) fetch(wurzel + '/cancel', { method: 'POST', credentials: 'omit', headers: json, body: JSON.stringify({ session_hash: hash, fn_index: A.fn_index, event_id }), keepalive: true }).catch(() => {}); // prettier-ignore
        throw e;
      }
      throw fehler('nichts');
    }
    if (hat('start_session')) await rufe('start_session');
    // (some bring the picture into their form in a step of its own)
    if (hat('preprocess_image')) stueck = (await rufe('preprocess_image'))[0];
    const p = glb(await rufe(D.ruf, konto));
    if (!p) throw fehler('nichts');

    sag({ was: 'holt', von: D, teil: 0 });
    const a = await hol(wurzel + '/file=' + encodeURI(p), {}, 60),
      alle = +a.headers.get('content-length') || 0,
      lies = a.body.getReader(),
      L = [];
    for (let n = 0; ;) {
      const { done, value } = await lies.read();
      if (done) break;
      W.warte(40);
      L.push(value);
      if ((n += value.length) > HOECHSTENS) throw fehler('nichts');
      if (alle) sag({ was: 'holt', von: D, teil: n / alle });
    }
    const datei = new File(L, 'ding.glb', { type: 'model/gltf-binary' });
    if ((await datei.slice(0, 4).text()) !== 'glTF') throw fehler('nichts');
    return { datei, von: D };
  }

  // ---------------- one after the other ----------------
  async function mache({ bild, konto = '', aus, samen = 0, sag = () => {} }) {
    let F = null;
    for (const D of LISTE) {
      const W = wache(aus);
      try {
        return await eine(D, { bild, konto, samen, sag }, W);
      } catch (e) {
        const netz = globalThis.navigator && navigator.onLine === false,
          f = aus && aus.aborted ? fehler('ab') : e.grund ? e : fehler(netz ? 'netz' : 'zu', { text: String(e) });
        if (!F || RANG.indexOf(f.grund) >= RANG.indexOf(F.grund)) F = f;
        // (who has no time left for the first has none for those that reserve more)
        if (['ab', 'netz', 'konto', 'zeit'].includes(f.grund)) break;
      } finally {
        W.zu();
      }
    }
    throw F;
  }
  return { LISTE, mache, deute, anruf, glb };
})();
