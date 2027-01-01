// ===================== planer: signed in at Hugging Face, for whoever wants to (IDKONTO) =====================
// Without an account the free demos (id_dienst.js) give very little time a day, with a free one more. Signing in happens on Hugging Face's own page, in a small window: no password
// passes through here. What comes back is a key that may do nothing but say who is asking (scopes openid and profile); it lies in this tab alone and is gone with it. Nothing about it is
// secret or registered: who we are stands in a file of ours that Hugging Face reads (planer/.well-known/oauth-cimd), and its answer comes to a small page of ours (planer/hf/) that
// hands it on to this one. OAuth with PKCE, as in https://huggingface.co/docs/hub/oauth.
//   await IDKONTO.geht()      can one sign in from this address: does that file name the page the answer comes to
//   IDKONTO.wer()             { name } or null      IDKONTO.schluessel()   the key, '' without one or when its time is over
//   await IDKONTO.auf()       '' signed in, 'zu' no window could be opened, 'nein' not allowed there or nobody came back, 'netz' it could not be asked for      IDKONTO.ab()   signed out
export const IDKONTO = (() => {
  const AMT = 'https://huggingface.co/oauth/',
    PLATZ = 'gp-hf',
    WARTET = 10 * 60e3;
  let K = null, // { schluessel, name, bis }
    wir = null; // the file about us, asked for once
  try {
    K = JSON.parse(sessionStorage.getItem(PLATZ));
  } catch (e) {
    K = null;
  }
  const gilt = () => !!K && K.bis > Date.now() + 30e3,
    merke = k => {
      K = k;
      try {
        if (k) sessionStorage.setItem(PLATZ, JSON.stringify(k));
        else sessionStorage.removeItem(PLATZ);
      } catch (e) {
        // (then it holds until the page is left)
      }
    },
    b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), // prettier-ignore
    zufall = n => b64(crypto.getRandomValues(new Uint8Array(n))),
    hier = pfad => new URL(pfad, location.href).href;
  function ausweis() {
    return (wir =
      wir ||
      fetch(hier('.well-known/oauth-cimd'))
        .then(r => (r.ok ? r.json() : null))
        .then(w => (w && w.client_id && (w.redirect_uris || []).includes(hier('hf/')) ? w : null))
        .catch(() => null));
  }
  const geht = async () => !!(await ausweis());
  async function auf() {
    // (at once: a browser opens a window only within the click)
    const f = window.open('', 'gp-hf', 'popup=1,width=560,height=780');
    if (!f) return 'zu';
    const w = await ausweis(),
      pruef = zufall(48),
      stand = zufall(18),
      zurueck = hier('hf/');
    if (!w) return (f.close(), 'nein');
    const probe = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pruef))),
      q = { client_id: w.client_id, redirect_uri: zurueck, response_type: 'code', scope: 'openid profile', state: stand, code_challenge: probe, code_challenge_method: 'S256' }, // prettier-ignore
      rohr = new BroadcastChannel('gp-hf'),
      antwort = new Promise(ja => {
        const uhr = setTimeout(() => ja(null), WARTET);
        rohr.onmessage = ev => ev.data && ev.data.state === stand && (clearTimeout(uhr), ja(ev.data));
      });
    f.location = AMT + 'authorize?' + new URLSearchParams(q);
    const a = await antwort;
    rohr.close();
    if (!a || !a.code) return 'nein';
    try {
      const body = new URLSearchParams({ grant_type: 'authorization_code', code: a.code, redirect_uri: zurueck, client_id: w.client_id, code_verifier: pruef }), // prettier-ignore
        r = await fetch(AMT + 'token', { method: 'POST', credentials: 'omit', body }),
        d = r.ok ? await r.json() : {};
      if (!d.access_token) return 'nein';
      const kopf = { authorization: 'Bearer ' + d.access_token },
        u = await fetch(AMT + 'userinfo', { credentials: 'omit', headers: kopf }).then(e => (e.ok ? e.json() : {})).catch(() => ({})); // prettier-ignore
      merke({ schluessel: d.access_token, name: u.preferred_username || u.name || '', bis: Date.now() + 1000 * (d.expires_in || 3600) }); // prettier-ignore
      return '';
    } catch (e) {
      return 'netz';
    }
  }
  return {
    geht,
    auf,
    ab: () => merke(null),
    wer: () => (gilt() ? { name: K.name } : null),
    schluessel: () => (gilt() ? K.schluessel : ''),
  };
})();
