// ===================== planer: what somebody brings as an idea (IDQUELLE, pure) =====================
// A link from the address bar or from „Teilen“, a picture dragged over from another tab, something out of the clipboard: here it becomes one plain answer.
//   IDQUELLE.link(text)     → the first address in it that says something, or null:
//        { art: 'pin', pin, url }                        one pin of Pinterest
//        { art: 'brett', nutzer, brett, teil, url }      a board (teil: a section of it, or '')
//        { art: 'profil', nutzer, url }                  somebody's boards – one of them is needed
//        { art: 'kurz', url }                            pin.it/…: says nothing before a browser has opened it
//        { art: 'insta', code, url }                     a post or a reel of Instagram
//        { art: 'bild', url, gross, pin? }               the address of a picture itself (gross: the same one, larger)
//        { art: 'seite', url }                           any other page
//   IDQUELLE.bringt({ dateien, html, uri, text })        what a drag or the clipboard holds: { dateien: [pictures], link, bild (address of the picture), alt (what the page says
//                           about it), eigen: true when it is a file of one's own } or null
//   IDQUELLE.worte(url)     what the address of a page itself says: „/ideas/feuerstelle-garten-pergola/9575…/“, „?q=rosenbogen“ → „feuerstelle garten pergola“, „rosenbogen“
//   IDQUELLE.name(q)        where it comes from, as one says it: „Pinterest“, „Instagram“, the name of the page
// Nothing is asked of any service here, and nothing of the page or three.js is known.
export const IDQUELLE = (() => {
  const PIN_HOST = /(^|\.)pinterest\.[a-z]{2,3}(\.[a-z]{2})?$/i,
    BILD_HOST = /(^|\.)pinimg\.com$/i,
    INSTA_HOST = /(^|\.)(instagram\.com|instagr\.am)$/i,
    ENDE = /\.(jpe?g|png|webp|avif|gif)$/i,
    // (a photo of the iPhone as it is stored there: Windows gives it no type, and it was „kein Bild“)
    DATEI = /\.(jpe?g|png|webp|avif|gif|hei[cf])$/i,
    // first parts of a Pinterest address that are no person
    KEINER = new Set(
      'pin search ideas idea today topics categories login signup settings resource oauth business about _tools videos explore email convert discover download privacy terms _ help source'.split(' ') // prettier-ignore
    ),
    // second parts that are no board
    KEIN_BRETT = new Set('_saved _created _pins _boards boards pins followers following _community _shop'.split(' '));
  const lies = s => {
    try {
      const u = new URL(s);
      return /^https?:$/.test(u.protocol) ? u : null;
    } catch (e) {
      return null;
    }
  };
  const klar = s => {
    try {
      return decodeURIComponent(s);
    } catch (e) {
      return s;
    }
  };
  // the same picture of Pinterest, as large as its pages show it
  const gross = u => u.replace(/^(https?:\/\/i\.pinimg\.com\/)(\d+x\d*(?:_RS)?|originals)\//i, '$1736x/');
  function eine(s) {
    const u = lies(s);
    if (!u) return null;
    const teile = u.pathname.split('/').filter(Boolean).map(klar),
      host = u.hostname;
    if (/^pin\.it$/i.test(host)) return teile.length ? { art: 'kurz', url: `https://pin.it/${teile[0]}` } : null;
    if (PIN_HOST.test(host)) {
      if (teile[0] === 'pin' && teile[1]) {
        const n = /(\d{6,})$/.exec(teile[1]);
        return n ? { art: 'pin', pin: n[1], url: `https://www.pinterest.com/pin/${n[1]}/` } : null;
      }
      if (!teile.length || KEINER.has(teile[0].toLowerCase())) return { art: 'seite', url: u.href };
      const voll = L => 'https://www.pinterest.com/' + L.map(encodeURIComponent).join('/') + '/';
      if (!teile[1] || KEIN_BRETT.has(teile[1].toLowerCase()))
        return { art: 'profil', nutzer: teile[0], url: voll([teile[0]]) };
      const teil = teile[2] && !teile[2].startsWith('_') ? teile[2] : '';
      return { art: 'brett', nutzer: teile[0], brett: teile[1], teil, url: voll([teile[0], teile[1], ...(teil ? [teil] : [])]) }; // prettier-ignore
    }
    if (INSTA_HOST.test(host)) {
      const i = teile.findIndex(t => /^(p|reel|reels|tv)$/i.test(t));
      if (i >= 0 && /^[\w-]{5,40}$/.test(teile[i + 1] || ''))
        return { art: 'insta', code: teile[i + 1], url: `https://www.instagram.com/p/${teile[i + 1]}/` };
      return { art: 'seite', url: u.href };
    }
    // (a picture out of Google's or Bing's search, dragged or copied: its own address stands in the link)
    const w = (/(^|\.)google\.[a-z.]{2,6}$/.test(host) && u.pathname === '/imgres' && u.searchParams.get('imgurl')) || (/(^|\.)bing\.com$/.test(host) && u.searchParams.get('mediaurl')); // prettier-ignore
    if (w && lies(w)) return { art: 'bild', url: w, gross: gross(w) };
    if (BILD_HOST.test(host) || ENDE.test(u.pathname)) return { art: 'bild', url: u.href, gross: gross(u.href) };
    return { art: 'seite', url: u.href };
  }
  const RANG = { pin: 0, brett: 1, insta: 2, kurz: 3, bild: 4, profil: 5, seite: 6 };
  // an address stands in a sentence, with a full stop behind it, or without https:// in front
  function link(text) {
    const s = String(text || '').slice(0, 20000),
      L = [];
    for (const m of s.matchAll(/\bhttps?:\/\/[^\s<>"'`]+/gi)) L.push(m[0].replace(/[),.;:!?\]]+$/, ''));
    if (!L.length)
      for (const m of s.matchAll(
        /(^|[\s(])((?:[a-z]{2,3}\.|www\.)?(?:pinterest\.[a-z.]{2,6}|pin\.it|instagram\.com)\/[^\s<>"'`]+)/gi
      ))
        // prettier-ignore
        L.push('https://' + m[2].replace(/[),.;:!?\]]+$/, ''));
    const G = L.map(eine).filter(Boolean);
    return G.sort((a, b) => RANG[a.art] - RANG[b.art])[0] || null;
  }
  const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  const entziffer = s =>
    String(s || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (g, e) => {
      if (e[0] !== '#') return ZEICHEN[e.toLowerCase()] ?? g;
      const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 31 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
    });
  const attr = (tag, name) => {
    const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
    return m ? entziffer(m[2] ?? m[3] ?? m[4]) : '';
  };
  // „Dies könnte enthalten: …“ is how Pinterest begins what it says about a picture to people who cannot see it
  const VORN = /^\s*(dies(es bild)? (könnte|kann) (folgendes )?enthalten|this (may|might|could) contain|may be an? (image|photo) of|könnte ein (bild|foto) von|bild(quelle)?|image|foto|photo)\s*[:–-]?\s*/i; // prettier-ignore
  const saeubere = s =>
    entziffer(s).replace(VORN, '').replace(/\s*\.?\s*(sein|be)\.?$/i, '').replace(/\s+/g, ' ').trim().slice(0, 600); // prettier-ignore
  function bringt({ dateien = [], html = '', uri = '', text = '' } = {}) {
    const bilder = Array.from(dateien).filter(f => f && (/^image\//.test(f.type || '') || DATEI.test(f.name || '')));
    const h = String(html || '').slice(0, 400000),
      img = /<img\b[^>]*>/i.exec(h),
      a = /<a\b[^>]*>/i.exec(h);
    let bild = '',
      alt = '';
    if (img) {
      // (the largest of its sizes)
      const srcset = attr(img[0], 'srcset')
        .split(',')
        .map(s => s.trim().split(/\s+/))
        .filter(q => /^https?:/.test(q[0] || ''))
        .sort((p, q) => (parseFloat(q[1]) || 1) - (parseFloat(p[1]) || 1));
      const src = attr(img[0], 'src');
      bild = gross((srcset[0] && srcset[0][0]) || (/^https?:/.test(src) ? src : ''));
      alt = saeubere(attr(img[0], 'alt') || attr(img[0], 'title'));
    }
    const erste = String(uri || '')
      .split(/\r?\n/)
      .filter(z => z && z[0] !== '#')
      .join(' ');
    const K = [link(erste), a && link(attr(a[0], 'href')), link(text)].filter(Boolean);
    let q = K.sort((x, y) => RANG[x.art] - RANG[y.art])[0] || null;
    if (!bild && q && q.art === 'bild') bild = q.gross;
    if (bild && q && q.art === 'bild') q = K.find(x => x.art !== 'bild') || q;
    if (!bilder.length && !bild && !q) return null;
    return { dateien: bilder, link: q, bild, alt, eigen: bilder.length > 0 && !bild && !q };
  }
  function name(q) {
    if (!q) return 'eigenes Bild';
    if (['pin', 'brett', 'profil', 'kurz'].includes(q.art) || /pinimg\.com/.test(q.url || '')) return 'Pinterest';
    if (q.art === 'insta') return 'Instagram';
    const u = lies(q.url || '');
    if (!u) return 'eigenes Bild';
    return PIN_HOST.test(u.hostname) ? 'Pinterest' : INSTA_HOST.test(u.hostname) ? 'Instagram' : u.hostname.replace(/^www\./, ''); // prettier-ignore
  }
  function worte(url) {
    const u = lies(url);
    if (!u) return '';
    const s =
      u.searchParams.get('q') ||
      u.pathname
        .split('/')
        .map(klar)
        .join(' ')
        .replace(/\.\w{2,5}$/, '');
    return s
      .replace(/\d{4,}|[-_+./]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 200);
  }
  return { link, bringt, name, worte, gross };
})();
