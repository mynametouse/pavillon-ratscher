// ===================== planer: Claude, asked straight from the page (IDCLAUDE) =====================
// For whoever wants one tap instead of copying to and fro (id_ki.js): the page itself asks Claude over the official interface (Messages API), with a key that belongs to who sits
// before it and lies in this browser only (id_direkt.js). There is no server of ours in between, and no key of ours anywhere: what it costs is on their account at Anthropic, within the
// limit they have set there. What goes along is the piece of the picture and the order (id_auftrag.js), nothing of the garden.
// Anthropic advises against keys in pages, because everybody who opens a page can read what is in it. Here none is in it: everybody brings their own, and sees only that one. What that
// leaves to be said stands in docs/planer/ideen-claude.md.
//   IDCLAUDE.ist(text)            '' when it looks like a key, else why not: 'leer' | 'form' | 'andere' (a key, but for something else)
//   await IDCLAUDE.prueft(key)    '' or 'schluessel' | 'sperre' | 'darf' | 'modell': asks for the name of the model only, which costs nothing. '' too when that could not be found out
//   await IDCLAUDE.frag({ schluessel, runden, aus, sag }) → { text, ganz, cent }      ganz: it did not break off      cent: what it cost, in US cents
//       dienst: the address of a door of ours instead of a key (erprobung/dienst/nachbau.js): it has the key and says itself what is asked, and gets the pictures only
//       runden: [{ bild, text }], for a second round [{ bild, text }, the plan it wrote, { bild, text }]      bild: a JPEG in base64      aus: AbortSignal
//       sag({ was: 'hin' | 'wartet' | 'denkt' | 'schreibt', text })      text: what stands there so far
//       throws { grund, wieder, cent, begonnen }      wieder: in so many seconds, as far as they say      begonnen: it had begun to work, so that may be charged
//         'schluessel' none, or a wrong one      'sperre' this account lets no page in      'guthaben' none left      'grenze' the limit set there is reached      'darf' not allowed to
//         'modell' not there for this key        'voll' too much going on there             'nein' it does not want to describe that picture                     'netz' no connection
//         'ab' stopped                           'nichts' anything else
//         from our door also: 'zu' not to be had just now      'heute', 'alle' enough for today: this one, all of them      'wer' not somebody who takes part      'bild' no such picture
// Everything here was written after the official pages of 1 January 2027 (docs/planer/ideen-claude.md names them) and tried against a played service: no test asks the real one.
export const IDCLAUDE = (() => {
  const ADR = 'https://api.anthropic.com/v1/',
    FASSUNG = '2026-10-21',
    // (nine of nine photographs at the first answer, 25 to 65 seconds)
    MODELL = 'claude-sonnet-5-6',
    // US dollars for a million tokens, in and out. What it thinks counts as out
    PREIS = [2, 10],
    MAX = 32000,
    // so often once more, and no longer than this (seconds) before it
    NOCHMAL = 2,
    GEDULD = 20,
    ALS = { authentication_error: 401, billing_error: 402, permission_error: 403, not_found_error: 404, rate_limit_error: 429 }, // prettier-ignore
    fehler = (grund, mehr = {}) => Object.assign(new Error('Claude: ' + grund), { grund, wieder: 0, cent: 0, begonnen: false, ...mehr }); // prettier-ignore
  const kopf = key => ({
    'content-type': 'application/json',
    'x-api-key': key,
    'anthropic-version': FASSUNG,
    // (without this line it lets no page in)
    'anthropic-dangerous-direct-browser-access': 'true',
  });
  const cent = ({ input_tokens: a = 0, output_tokens: b = 0 }) => (a * PREIS[0] + b * PREIS[1]) / 1e4;

  // ---------------- what is asked ----------------
  function koerper(runden) {
    return {
      model: MODELL,
      max_tokens: MAX,
      stream: true,
      output_config: { effort: 'medium' },
      // (the picture first: it is looked at with more care when the order comes after it)
      messages: runden.map(
        q =>
        typeof q === 'string'
          ? { role: 'assistant', content: [{ type: 'text', text: q }] }
          : { role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: q.bild } }, { type: 'text', text: q.text }] } // prettier-ignore
      ),
    };
  }

  // ---------------- what they say ----------------
  function deute(code, { type = '', message = '', details } = {}) {
    const c = ALS[type] || code;
    if (c === 401) return /^CORS/.test(message) ? 'sperre' : 'schluessel';
    if (c === 402 || /credit balance/i.test(message)) return 'guthaben';
    if (/^You have reached your specified/.test(message)) return 'grenze';
    if (details && details.error_code === 'enforced_spend_limit_reached') return 'grenze';
    if (c === 403) return 'darf';
    if (c === 404) return 'modell';
    return [408, 409, 429].includes(c) || c >= 500 ? 'voll' : 'nichts';
  }
  // the events of a stream, one after the other
  async function* ereignisse(antwort, W) {
    const lies = antwort.body.getReader(),
      wort = new TextDecoder();
    let rest = '';
    for (;;) {
      const { done, value } = await lies.read();
      if (done) return;
      W.warte();
      const L = (rest + wort.decode(value, { stream: true })).split('\n');
      rest = L.pop();
      for (const z of L) if (z.startsWith('data:')) yield JSON.parse(z.slice(5));
    }
  }

  // ---------------- there ----------------
  // given up when somebody says so, and when nothing was heard for a while
  function wache(aus, sek) {
    const k = new AbortController(),
      ab = () => k.abort();
    let uhr = 0;
    if (aus && aus.aborted) ab();
    else if (aus) aus.addEventListener('abort', ab);
    const W = {
      signal: k.signal,
      ende: new Promise((_, nein) => k.signal.addEventListener('abort', () => nein(fehler('ab')))),
      warte: () => (clearTimeout(uhr), (uhr = setTimeout(ab, sek * 1000))),
      // (whatever became of it, the line is closed: nobody writes on for a page that has stopped listening)
      zu: () => (clearTimeout(uhr), aus && aus.removeEventListener('abort', ab), ab()),
    };
    W.ende.catch(() => {});
    return W;
  }
  // once more only where it was turned away before it began: whatever has begun is charged, and so would be the second. Where the line broke nobody knows whether it had
  async function hole(was, key, o, W, schlaf, sag, dienst = '') {
    for (let n = 0; ; n++) {
      W.warte();
      const r = await fetch(dienst || ADR + was, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: W.signal, headers: dienst ? { 'content-type': 'text/plain' } : kopf(key), ...o }); // prettier-ignore
      if (r.ok) return r;
      const q = await r.json().catch(() => ({})),
        grund = dienst ? q.grund || (r.status < 500 ? 'nichts' : 'voll') : deute(r.status, q.error),
        // (a browser may keep these two lines to itself: then as their own programs wait)
        soll = r.headers.get('x-should-retry'),
        wieder = +r.headers.get('retry-after') || 0;
      if (grund !== 'voll' || n >= NOCHMAL || soll === 'false' || wieder > GEDULD) throw fehler(grund, { wieder });
      sag({ was: 'wartet' });
      await Promise.race([schlaf(wieder ? wieder * 1000 : 500 * 2 ** n * (1 + Math.random())), W.ende]);
    }
  }
  async function frag({
    schluessel,
    dienst = '',
    runden,
    aus,
    sag = () => {},
    still = 120,
    schlaf = ms => new Promise(r => setTimeout(r, ms)),
  }) {
    // prettier-ignore
    const key = String(schluessel || '').trim(),
      W = wache(aus, still),
      U = {};
    let text = '',
      ende = '';
    try {
      if (!key && !dienst) throw fehler('schluessel');
      if (W.signal.aborted) throw fehler('ab');
      sag({ was: 'hin' });
      // (our door reads line by line: the picture, and for a second round both side by side and the plan it was built after)
      const body = dienst ? [runden[0].bild, ...(runden[2] ? [runden[2].bild, runden[1]] : [])].join('\n') : JSON.stringify(koerper(runden)); // prettier-ignore
      const r = await hole('messages', key, { method: 'POST', body }, W, schlaf, sag, dienst);
      for await (const e of ereignisse(r, W)) {
        if (e.type === 'error') throw fehler(deute(500, e.error));
        // (what is counted there is counted from the beginning, and not every time all of it is named)
        for (const [k, v] of Object.entries((e.message || e).usage || {})) if (Number.isFinite(v)) U[k] = v;
        if (e.type === 'message_start') sag({ was: 'denkt' });
        else if (e.type === 'content_block_delta' && e.delta.type === 'text_delta')
          sag({ was: 'schreibt', text: (text += e.delta.text) }); // prettier-ignore
        else if (e.type === 'message_delta') ende = e.delta.stop_reason || ende;
      }
      if (!ende) throw fehler('netz');
      if (ende === 'refusal') throw fehler('nein', { cent: cent(U) });
      return { text, ganz: ende === 'end_turn', cent: cent(U) };
    } catch (e) {
      const f = aus && aus.aborted ? fehler('ab') : e.grund && e.grund !== 'ab' ? e : fehler('netz');
      f.begonnen = 'input_tokens' in U;
      throw f;
    } finally {
      W.zu();
    }
  }

  // ---------------- the key ----------------
  function ist(text) {
    const t = String(text || '').trim();
    if (!t) return 'leer';
    if (/^sk-ant-(admin|oat|ort)/.test(t)) return 'andere';
    return /^sk-ant-[\w-]{20,}$/.test(t) ? '' : 'form';
  }
  async function prueft(key) {
    const W = wache(null, 8);
    W.warte();
    try {
      const r = await fetch(ADR + 'models/' + MODELL, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: W.signal, headers: kopf(key.trim()) }), // prettier-ignore
        grund = r.ok ? '' : deute(r.status, (await r.json().catch(() => ({}))).error);
      return ['schluessel', 'sperre', 'darf', 'modell'].includes(grund) ? grund : '';
    } catch {
      return '';
    } finally {
      W.zu();
    }
  }
  return { ADR, FASSUNG, MODELL, PREIS, ist, prueft, frag, koerper, deute };
})();
