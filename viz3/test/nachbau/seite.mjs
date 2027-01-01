// v25-haerte: a page without a browser. The whole model (dist/app.js, every module of it) runs in node against this stand-in: documents and events
// are real enough for clicks, keys and panels – capture and bubbling, selectors, forms –, nothing is drawn (a graphics card that says yes to everything
// and does nothing), files come from the dist folder. One start takes seconds instead of minutes, one click a millisecond: that is what lets a test use
// everything once (viz3/test/nachbau/lauf.mjs, v25_haerte.py). What it cannot say: how something looks, whether a panel covers another, shader errors.
// (The first version was made by natur-laden to measure the start.)
import fs from 'node:fs';
import path from 'node:path';
const g = globalThis,
  nix = () => {},
  setze = (k, v) => Object.defineProperty(g, k, { value: v, writable: true, configurable: true, enumerable: true });
export const FEHLT = new Map(),
  GELADEN = [],
  // what the page said in its little line at the edge, in order
  GESAGT = [],
  // listeners hung on the window, the document and every element: what grows for ever is a leak. an, ab: all that were ever put on and taken off; da(): those that can still hear something – what was thrown away with its element is gone
  HOERER = {
    an: 0,
    ab: 0,
    wo: new Map(),
    da: () =>
      [FENSTER, DOK, ...DOK.querySelectorAll('*')].reduce(
        (n, z) => n + (z._l ? Object.values(z._l).reduce((m, L) => m + L.length, 0) : 0),
        0
      ),
  };

// ---------------------------------------------------------------- events ----------------------------------------------------------------
class Ereignis {
  constructor(type, o = {}) {
    Object.assign(
      this,
      // (keys that are not held are false, not missing: „strg !== mod“ is asked in many places)
      {
        bubbles: false,
        cancelable: true,
        composed: true,
        detail: 0,
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        shiftKey: false,
        repeat: false,
      },
      o
    );
    this.type = type;
    this.target = this.currentTarget = null;
    this.defaultPrevented = false;
    this.eventPhase = 0;
    this.timeStamp = performance.now();
    this.isTrusted = true;
    this._halt = this._ende = false;
  }
  preventDefault() {
    if (this.cancelable) this.defaultPrevented = true;
  }
  stopPropagation() {
    this._halt = true;
  }
  stopImmediatePropagation() {
    this._halt = this._ende = true;
  }
  composedPath() {
    const L = [];
    for (let e = this.target; e; e = e.parentNode) L.push(e);
    return [...L, g];
  }
  getModifierState() {
    return false;
  }
  getCoalescedEvents() {
    return [];
  }
}
const zaehle = (wo, t, n) => {
  if (n > 0) HOERER.an++;
  else HOERER.ab++;
  const k = wo + ' ' + t;
  HOERER.wo.set(k, (HOERER.wo.get(k) || 0) + n);
};
class Ziel {
  constructor() {
    this._l = null;
  }
  addEventListener(t, f, o) {
    if (!f) return;
    const fang = o === true || !!(o && o.capture),
      L = ((this._l ||= {})[t] ||= []);
    if (L.some(e => e.f === f && e.fang === fang)) return;
    const e = { f, fang, einmal: !!(o && o.once) };
    L.push(e);
    zaehle(this._name || this.localName || '?', t, 1);
    if (o && o.signal && o.signal.addEventListener)
      o.signal.addEventListener('abort', () => this.removeEventListener(t, f, o));
  }
  removeEventListener(t, f, o) {
    const fang = o === true || !!(o && o.capture),
      L = this._l && this._l[t],
      i = L ? L.findIndex(e => e.f === f && e.fang === fang) : -1;
    if (i < 0) return;
    L.splice(i, 1);
    zaehle(this._name || this.localName || '?', t, -1);
  }
  _ruf(e, fang) {
    const L = this._l && this._l[e.type];
    e.currentTarget = this;
    if (L)
      for (const q of [...L]) {
        if (fang !== null && q.fang !== fang) continue;
        if (q.einmal) this.removeEventListener(e.type, q.f, q.fang);
        try {
          (q.f.handleEvent || q.f).call(q.f.handleEvent ? q.f : this, e);
        } catch (er) {
          melde('Ereignis ' + e.type, er);
        }
        if (e._ende) return;
      }
    const h = this['on' + e.type];
    if (fang !== true && typeof h === 'function')
      try {
        h.call(this, e);
      } catch (er) {
        melde('on' + e.type, er);
      }
  }
  dispatchEvent(e) {
    if (!(e instanceof Ereignis)) e = Object.assign(new Ereignis(e.type), e);
    e.target = e._ziel || this;
    const weg = [];
    if (this instanceof Knoten) for (let k = this.parentNode; k; k = k.parentNode) weg.push(k);
    if (this !== FENSTER && this instanceof Knoten) weg.push(FENSTER);
    for (let i = weg.length - 1; i >= 0 && !e._halt; i--) weg[i]._ruf(e, true);
    if (!e._halt) this._ruf(e, null);
    if (e.bubbles) for (let i = 0; i < weg.length && !e._halt; i++) weg[i]._ruf(e, false);
    return !e.defaultPrevented;
  }
}
// an error in a listener, a timer or a frame: the browser writes it into the console and goes on
export const FEHLER = [];
export const melde = (wo, e) => {
  FEHLER.push(wo + ': ' + String((e && e.stack) || e).slice(0, 1500));
};

// ---------------------------------------------------------------- the tree ----------------------------------------------------------------
class Knoten extends Ziel {
  constructor() {
    super();
    this.childNodes = [];
    this.parentNode = null;
    this.nodeType = 1;
  }
  get parentElement() {
    return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
  }
  get children() {
    return this.childNodes.filter(c => c.nodeType === 1);
  }
  get firstChild() {
    return this.childNodes[0] || null;
  }
  get lastChild() {
    return this.childNodes.at(-1) || null;
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get lastElementChild() {
    return this.children.at(-1) || null;
  }
  get childElementCount() {
    return this.children.length;
  }
  _neben(d, art) {
    const L = this.parentNode ? (art ? this.parentNode.children : this.parentNode.childNodes) : [];
    return L[L.indexOf(this) + d] || null;
  }
  get nextSibling() {
    return this._neben(1);
  }
  get previousSibling() {
    return this._neben(-1);
  }
  get nextElementSibling() {
    return this._neben(1, true);
  }
  get previousElementSibling() {
    return this._neben(-1, true);
  }
  appendChild(c) {
    return this.insertBefore(c, null);
  }
  insertBefore(c, r) {
    if (c._teil) {
      for (const x of [...c.childNodes]) this.insertBefore(x, r);
      return c;
    }
    if (c.parentNode) c.parentNode.removeChild(c);
    const i = r ? this.childNodes.indexOf(r) : -1;
    if (i < 0) this.childNodes.push(c);
    else this.childNodes.splice(i, 0, c);
    c.parentNode = this;
    this._neu = true;
    return c;
  }
  removeChild(c) {
    const i = this.childNodes.indexOf(c);
    if (i >= 0) this.childNodes.splice(i, 1);
    c.parentNode = null;
    this._neu = true;
    if (DOK && DOK.activeElement && c.contains(DOK.activeElement)) DOK.activeElement = DOK.body;
    return c;
  }
  replaceChild(n, c) {
    this.insertBefore(n, c);
    return this.removeChild(c);
  }
  replaceChildren(...a) {
    for (const c of [...this.childNodes]) this.removeChild(c);
    this.append(...a);
  }
  replaceWith(...a) {
    const p = this.parentNode;
    if (!p) return;
    for (const x of a) p.insertBefore(alsKnoten(x), this);
    p.removeChild(this);
  }
  append(...a) {
    for (const x of a) this.appendChild(alsKnoten(x));
  }
  prepend(...a) {
    const r = this.childNodes[0] || null;
    for (const x of a) this.insertBefore(alsKnoten(x), r);
  }
  before(...a) {
    if (this.parentNode) for (const x of a) this.parentNode.insertBefore(alsKnoten(x), this);
  }
  after(...a) {
    const r = this.nextSibling;
    if (this.parentNode) for (const x of a) this.parentNode.insertBefore(alsKnoten(x), r);
  }
  remove() {
    if (this.parentNode) this.parentNode.removeChild(this);
  }
  contains(x) {
    while (x) {
      if (x === this) return true;
      x = x.parentNode;
    }
    return false;
  }
  getRootNode() {
    let e = this;
    while (e.parentNode) e = e.parentNode;
    return e;
  }
  hasChildNodes() {
    return this.childNodes.length > 0;
  }
  get isConnected() {
    return this.getRootNode() === DOK;
  }
  get ownerDocument() {
    return DOK;
  }
}
const alsKnoten = x => (x && typeof x === 'object' ? x : text(x));
const text = v => {
  const t = new Knoten();
  t.nodeType = 3;
  t.nodeName = '#text';
  t.textContent = String(v);
  Object.defineProperty(t, 'data', {
    get: () => t.textContent,
    set: q => {
      t.textContent = String(q);
    },
  });
  return t;
};
class Klassen {
  constructor() {
    this.s = new Set();
  }
  add(...a) {
    a.forEach(x => this.s.add(x));
  }
  remove(...a) {
    a.forEach(x => this.s.delete(x));
  }
  contains(x) {
    return this.s.has(x);
  }
  toggle(x, f) {
    const v = f === undefined ? !this.s.has(x) : !!f;
    if (v) this.s.add(x);
    else this.s.delete(x);
    return v;
  }
  replace(a, b) {
    if (this.s.delete(a)) this.s.add(b);
  }
  get length() {
    return this.s.size;
  }
  [Symbol.iterator]() {
    return this.s[Symbol.iterator]();
  }
}
const kamel = k => k.replace(/-(\w)/g, (_, c) => c.toUpperCase()),
  stil = () =>
    new Proxy(
      {
        setProperty(k, v) {
          this[k] = String(v);
        },
        getPropertyValue(k) {
          return this[k] || '';
        },
        removeProperty(k) {
          delete this[k];
        },
        cssText: '',
      },
      { get: (t, k) => t[k] ?? '' }
    );
// ---- selectors: tag, #id, .class, [attribute], :not( ), :is( ), :first-child, :last-child, :checked, :disabled; ' ', '>', '+', '~' between them
const SEL = new Map();
function lesSel(s) {
  let R = SEL.get(s);
  if (R) return R;
  R = [];
  let i = 0;
  const n = s.length;
  const einfach = () => {
    const T = [];
    while (i < n) {
      const c = s[i];
      let m;
      if (c === '*') i++;
      else if ((m = /^[#.]?(?:[\w-]|\\.|[^\x00-\x7f])+/.exec(s.slice(i)))) {
        i += m[0].length;
        const w = m[0].replace(/\\(.)/g, '$1');
        T.push(
          w[0] === '#'
            ? e => e.id === w.slice(1)
            : w[0] === '.'
              ? e => e.classList.contains(w.slice(1))
              : e => e.localName === w.toLowerCase()
        );
      } else if (c === '[') {
        m =
          /^\[\s*([\w:-]+)\s*(?:([~|^$*]?=)\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|([^\]\s]*))\s*(i)?)?\s*\]/.exec(
            s.slice(i)
          );
        if (!m) throw new Error('Auswahl nicht verstanden: ' + s);
        i += m[0].length;
        const k = m[1],
          op = m[2],
          w = (m[3] ?? m[4] ?? m[5] ?? '').replace(/\\(.)/g, '$1');
        T.push(e => {
          const v = e.getAttribute(k);
          if (v == null) return false;
          return !op
            ? true
            : op === '='
              ? v === w
              : op === '^='
                ? !!w && v.startsWith(w)
                : op === '$='
                  ? !!w && v.endsWith(w)
                  : op === '*='
                    ? !!w && v.includes(w)
                    : op === '~='
                      ? v.split(/\s+/).includes(w)
                      : v === w || v.startsWith(w + '-');
        });
      } else if (c === ':') {
        m = /^::?([\w-]+)(\()?/.exec(s.slice(i));
        i += m[0].length;
        let arg = '';
        if (m[2]) {
          let t = 1,
            j = i;
          while (j < n && t) {
            if (s[j] === '(') t++;
            else if (s[j] === ')') t--;
            j++;
          }
          arg = s.slice(i, j - 1);
          i = j;
        }
        const P = {
          not: e => !passt(e, arg),
          is: e => passt(e, arg),
          where: e => passt(e, arg),
          has: e => !!e.querySelector(arg.replace(/^\s*>/, ':scope >')),
          scope: (e, W) => e === W,
          root: e => e === DOK.documentElement,
          'first-child': e => !e.previousElementSibling,
          'last-child': e => !e.nextElementSibling,
          'only-child': e => !e.previousElementSibling && !e.nextElementSibling,
          'nth-child': e => e.parentNode && e.parentNode.children.indexOf(e) + 1 === +arg,
          checked: e => !!e.checked,
          disabled: e => !!e.disabled,
          enabled: e => !e.disabled,
          focus: e => DOK.activeElement === e,
          empty: e => !e.childNodes.length,
        }[m[1]];
        T.push(P || (() => false));
      } else break;
    }
    return (e, W) => T.every(f => f(e, W));
  };
  let K = [];
  const fertig = () => {
    if (K.length) R.push(K);
    K = [];
  };
  while (i < n) {
    const m = /^\s*([>+~,])?\s*/.exec(s.slice(i));
    i += m[0].length;
    if (i >= n && !m[1]) break;
    if (m[1] === ',') fertig();
    const i0 = i;
    K.push([m[1] && m[1] !== ',' ? m[1] : ' ', einfach()]);
    if (i === i0) throw new Error('Auswahl nicht verstanden: ' + s);
  }
  fertig();
  SEL.set(s, R);
  return R;
}
function trifft(e, K, i, W) {
  if (!K[i][1](e, W)) return false;
  if (!i) return true;
  const v = K[i][0];
  if (v === '>') return !!e.parentElement && trifft(e.parentElement, K, i - 1, W);
  if (v === '+') return !!e.previousElementSibling && trifft(e.previousElementSibling, K, i - 1, W);
  if (v === '~') {
    for (let q = e.previousElementSibling; q; q = q.previousElementSibling) if (trifft(q, K, i - 1, W)) return true;
    return false;
  }
  for (let q = e.parentElement; q; q = q.parentElement) if (trifft(q, K, i - 1, W)) return true;
  return false;
}
const passt = (e, s, W) => lesSel(s).some(K => trifft(e, K, K.length - 1, W));

const LEER = new Set(
    'area br hr img input meta link path circle rect line use source wbr polyline polygon ellipse stop col embed'.split(
      ' '
    )
  ),
  ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', shy: '­' },
  ent = t =>
    t.includes('&')
      ? t.replace(/&(#x?[0-9a-f]+|\w+);/gi, (q, k) =>
          k[0] === '#'
            ? String.fromCodePoint(k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : +k.slice(1))
            : (ENT[k] ?? q)
        )
      : t;
class El extends Knoten {
  constructor(n) {
    super();
    this.localName = n;
    this.tagName = this.nodeName = n.toUpperCase();
    this.classList = new Klassen();
    this.style = stil();
    this.dataset = {};
    this._a = {};
    this.hidden = false;
    this._id = '';
    this._w = undefined;
    this._t = '';
    this._h = null;
    this.scrollTop = this.scrollLeft = this.scrollHeight = this.scrollWidth = 0;
    this.disabled = this.checked = false;
    this.title = '';
    this.namespaceURI = 'http://www.w3.org/1999/xhtml';
  }
  get id() {
    return this._id;
  }
  set id(v) {
    this._id = String(v);
    if (this._id) (IDS.get(this._id) || IDS.set(this._id, new Set()).get(this._id)).add(this);
  }
  // sizes: nobody lays the page out; what is hidden has none
  get offsetWidth() {
    return this._sicht() ? 300 : 0;
  }
  get offsetHeight() {
    return this._sicht() ? 60 : 0;
  }
  get clientWidth() {
    return this === DOK.documentElement || this === DOK.body || this.id === 'stage' || this.localName === 'canvas'
      ? 1280
      : this.offsetWidth;
  }
  get clientHeight() {
    return this === DOK.documentElement || this === DOK.body || this.id === 'stage' || this.localName === 'canvas'
      ? 631
      : this.offsetHeight;
  }
  get offsetLeft() {
    return 0;
  }
  get offsetTop() {
    return 0;
  }
  get offsetParent() {
    return this._sicht() ? this.parentElement : null;
  }
  _sicht() {
    for (let e = this; e && e.nodeType === 1; e = e.parentNode)
      if (e.hidden || e.style.display === 'none') return false;
    return true;
  }
  get value() {
    if (this._w !== undefined) return this._w;
    if (this.localName === 'select') {
      const o = this.querySelector('option[selected]') || this.querySelector('option');
      return o ? o.value : '';
    }
    if (this.localName === 'option') return this._a.value ?? this.textContent;
    if (this.localName === 'textarea') return this.textContent;
    return this._a.value ?? '';
  }
  // (a number field takes only numbers, a slider only what lies between its ends – as the browser does it)
  set value(v) {
    v = v == null ? '' : String(v);
    if (this.localName === 'input' && /^(number|range)$/.test(this.type)) {
      const gut = /^-?(\d+(\.\d+)?|\.\d+)(e[-+]?\d+)?$/i.test(v);
      if (this.type === 'number') v = gut ? v : '';
      else {
        const a = parseFloat(this._a.min ?? 0),
          b = Math.max(a, parseFloat(this._a.max ?? 100));
        v = String(Math.max(a, Math.min(b, gut ? +v : a + (b - a) / 2)));
      }
    }
    this._w = v;
  }
  get defaultValue() {
    return this._a.value ?? '';
  }
  get valueAsNumber() {
    return parseFloat(this.value);
  }
  get type() {
    return this._a.type || (this.localName === 'button' ? 'submit' : this.localName === 'input' ? 'text' : '');
  }
  set type(v) {
    this._a.type = String(v);
  }
  get open() {
    return 'open' in this._a;
  }
  set open(v) {
    const war = this.open;
    if (v) this._a.open = '';
    else delete this._a.open;
    if (war !== !!v && this.localName === 'details')
      queueMicrotask(() => this.dispatchEvent(new Ereignis('toggle', { bubbles: false })));
  }
  get href() {
    return this._a.href || '';
  }
  set href(v) {
    this._a.href = String(v);
  }
  get className() {
    return [...this.classList.s].join(' ');
  }
  set className(v) {
    this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean));
  }
  get textContent() {
    return this._t || this.childNodes.map(c => c.textContent).join('');
  }
  set textContent(v) {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    this._h = null;
    this._neu = false;
    this._t = v == null ? '' : String(v);
    if (this._t && this.id === 'toast') GESAGT.push(this._t);
  }
  get innerText() {
    return this.textContent;
  }
  set innerText(v) {
    this.textContent = v;
  }
  get innerHTML() {
    return this._h !== null && !this._neu ? this._h : this.childNodes.map(aus).join('') || this._t;
  }
  set innerHTML(v) {
    if (DOK && DOK.activeElement && DOK.activeElement !== this && this.contains(DOK.activeElement))
      DOK.activeElement = DOK.body;
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes = [];
    this._t = '';
    parse(String(v), this);
    this._h = String(v);
    this._neu = false;
  }
  get outerHTML() {
    return aus(this);
  }
  set outerHTML(v) {
    const f = new El('frag');
    f._teil = true;
    parse(String(v), f);
    this.replaceWith(...f.childNodes.slice());
  }
  insertAdjacentHTML(w, v) {
    const f = new El('frag');
    f._teil = true;
    parse(String(v), f);
    this.insertAdjacentElement(w, f);
  }
  insertAdjacentElement(w, e) {
    if (w === 'beforebegin') this.parentNode && this.parentNode.insertBefore(e, this);
    else if (w === 'afterend') this.parentNode && this.parentNode.insertBefore(e, this.nextSibling);
    else if (w === 'afterbegin') this.insertBefore(e, this.childNodes[0] || null);
    else this.appendChild(e);
    return e;
  }
  setAttribute(k, v) {
    k = k.toLowerCase();
    this._a[k] = String(v);
    if (k === 'id') this.id = v;
    else if (k === 'class') this.className = v;
    else if (k.startsWith('data-')) this.dataset[kamel(k.slice(5))] = String(v);
    else if (k === 'hidden' || k === 'disabled' || k === 'checked') this[k] = true;
    else if (k === 'title') this.title = String(v);
    else if (k === 'style')
      for (const e of String(v).split(';')) {
        const i = e.indexOf(':');
        if (i > 0) {
          const n = e.slice(0, i).trim();
          this.style[n.startsWith('--') ? n : kamel(n)] = e.slice(i + 1).trim();
        }
      }
  }
  getAttribute(k) {
    if (k.startsWith('data-')) return this.dataset[kamel(k.slice(5))] ?? null;
    if (k === 'id') return this.id || null;
    if (k === 'class') return this.className || null;
    if (k === 'hidden' || k === 'disabled') return this[k] ? '' : null;
    return this._a[k] ?? null;
  }
  hasAttribute(k) {
    return this.getAttribute(k) != null;
  }
  removeAttribute(k) {
    delete this._a[k];
    if (k === 'hidden' || k === 'disabled' || k === 'checked') this[k] = false;
    if (k.startsWith('data-')) delete this.dataset[kamel(k.slice(5))];
    if (k === 'class') this.className = '';
  }
  toggleAttribute(k, f) {
    const v = f === undefined ? !this.hasAttribute(k) : !!f;
    if (v) this.setAttribute(k, '');
    else this.removeAttribute(k);
    return v;
  }
  setAttributeNS(n, k, v) {
    this.setAttribute(k, v);
  }
  get attributes() {
    return Object.entries(this._a).map(([name, value]) => ({ name, value }));
  }
  *_tief() {
    for (const c of this.childNodes)
      if (c.nodeType === 1) {
        yield c;
        yield* c._tief();
      }
  }
  querySelectorAll(s) {
    const o = [];
    for (const e of this._tief()) if (passt(e, s, this)) o.push(e);
    return o;
  }
  querySelector(s) {
    for (const e of this._tief()) if (passt(e, s, this)) return e;
    return null;
  }
  getElementsByTagName(n) {
    return this.querySelectorAll(n);
  }
  getElementsByClassName(n) {
    return this.querySelectorAll('.' + n);
  }
  closest(s) {
    for (let e = this; e && e.nodeType === 1; e = e.parentNode) if (passt(e, s)) return e;
    return null;
  }
  matches(s) {
    return passt(this, s);
  }
  getBoundingClientRect() {
    const w = this.clientWidth,
      h = this.clientHeight;
    return { left: 0, top: 0, right: w, bottom: h, width: w, height: h, x: 0, y: 0 };
  }
  getClientRects() {
    return this.isConnected && this._sicht() ? [this.getBoundingClientRect()] : [];
  }
  focus() {
    if (DOK.activeElement === this) return;
    const alt = DOK.activeElement;
    DOK.activeElement = this;
    if (alt && alt !== DOK.body) alt.dispatchEvent(new Ereignis('blur'));
    this.dispatchEvent(new Ereignis('focus'));
    this.dispatchEvent(new Ereignis('focusin', { bubbles: true }));
  }
  blur() {
    if (DOK.activeElement !== this) return;
    DOK.activeElement = DOK.body;
    this.dispatchEvent(new Ereignis('blur'));
    this.dispatchEvent(new Ereignis('focusout', { bubbles: true }));
  }
  // a click as a hand makes it: what a click does by itself comes with it (a tick, a fold-out, the button of a label)
  click(o = {}) {
    if (this.disabled) return;
    const kasten = this.localName === 'input' && /^(checkbox|radio)$/.test(this.type),
      war = this.checked;
    if (kasten) this.checked = this.type === 'radio' ? true : !this.checked;
    const gut = this.dispatchEvent(
      new Ereignis('click', {
        bubbles: true,
        detail: 1,
        button: 0,
        buttons: 0,
        clientX: 640,
        clientY: 300,
        pointerType: 'mouse',
        ...o,
      })
    );
    if (kasten) {
      if (!gut) this.checked = war;
      else if (war !== this.checked)
        for (const t of ['input', 'change']) this.dispatchEvent(new Ereignis(t, { bubbles: true }));
    }
    const s = gut && this.closest('summary');
    if (s && s.parentElement && s.parentElement.localName === 'details') s.parentElement.open = !s.parentElement.open;
  }
  scrollIntoView() {}
  scrollTo() {}
  scrollBy() {}
  setPointerCapture() {}
  releasePointerCapture() {}
  hasPointerCapture() {
    return false;
  }
  requestPointerLock() {
    DOK.pointerLockElement = this;
    setTimeout(() => DOK.dispatchEvent(new Ereignis('pointerlockchange', { bubbles: true })), 0);
    return Promise.resolve();
  }
  requestFullscreen() {
    return Promise.resolve();
  }
  animate() {
    return { finished: Promise.resolve(), cancel: nix, play: nix, pause: nix, addEventListener: nix };
  }
  getAnimations() {
    return [];
  }
  select() {}
  setSelectionRange() {}
  attachShadow() {
    return el('div');
  }
  showModal() {
    this.open = true;
  }
  close() {
    this.open = false;
  }
  play() {
    return Promise.resolve();
  }
  pause() {}
  load() {}
  getBBox() {
    return { x: 0, y: 0, width: 10, height: 10 };
  }
  createSVGPoint() {
    return { matrixTransform: () => ({ x: 0, y: 0 }) };
  }
  getScreenCTM() {
    return { inverse: () => ({}) };
  }
  getTotalLength() {
    return 100;
  }
  getPointAtLength() {
    return { x: 0, y: 0 };
  }
  cloneNode(tief) {
    const e = el(this.localName);
    for (const [k, v] of Object.entries(this._a)) e.setAttribute(k, v);
    if (tief)
      for (const c of this.childNodes) e.appendChild(c.nodeType === 3 ? text(c.textContent) : c.cloneNode(true));
    if (this._t) e._t = this._t;
    return e;
  }
  get content() {
    return this;
  }
  get options() {
    return this.querySelectorAll('option');
  }
  get selectedIndex() {
    return this.options.findIndex(o => o.value === this.value);
  }
  get files() {
    return this._dateien || [];
  }
  get sheet() {
    return { insertRule: nix, cssRules: [] };
  }
}
const aus = n => {
  if (n.nodeType === 3) return n.textContent;
  const a = Object.entries(n._a)
    .filter(([k]) => k !== 'id' && k !== 'class' && !k.startsWith('data-'))
    .map(([k, v]) => ` ${k}="${v}"`)
    .join('');
  return `<${n.localName}${n.id ? ` id="${n.id}"` : ''}${n.className ? ` class="${n.className}"` : ''}${Object.entries(
    n.dataset
  )
    .map(([k, v]) => ` data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${v}"`)
    .join('')}${a}>${n.innerHTML}</${n.localName}>`;
};
const IDS = new Map();
export function parse(h, wurzel) {
  const st = [wurzel],
    re =
      /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?|\s*\/(?!>))*)\s*(\/?)>|([^<]+|<)/gi;
  let m;
  while ((m = re.exec(h))) {
    if (m[5] != null) {
      if (m[5].trim() || (m[5] && st.at(-1).localName !== 'tr')) st.at(-1).appendChild(text(ent(m[5])));
      continue;
    }
    if (!m[2]) continue;
    const n = m[2].toLowerCase();
    if (m[1]) {
      for (let i = st.length - 1; i > 0; i--)
        if (st[i].localName === n) {
          st.length = i;
          break;
        }
      continue;
    }
    if (n === 'script' || n === 'style') {
      const e = h.toLowerCase().indexOf('</' + n, re.lastIndex);
      re.lastIndex = e < 0 ? h.length : h.indexOf('>', e) + 1;
      continue;
    }
    const e = el(n);
    for (const a of (m[3] || '').matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g))
      e.setAttribute(a[1], ent(a[2] ?? a[3] ?? a[4] ?? ''));
    st.at(-1).appendChild(e);
    if (!m[4] && !LEER.has(n)) st.push(e);
  }
}

// ---------------------------------------------------------------- pictures, drawing ----------------------------------------------------------------
const bildDaten = (w, h) => ({ width: w | 0, height: h | 0, data: new Uint8ClampedArray((w | 0) * (h | 0) * 4) }),
  verlauf = () => ({ addColorStop: nix }),
  ctx2 = c => {
    const o = {
      canvas: c,
      getImageData: (x, y, w, h) => bildDaten(w, h),
      createImageData: (w, h) => (typeof w === 'object' ? bildDaten(w.width, w.height) : bildDaten(w, h)),
      measureText: s => ({
        width: String(s).length * 7,
        actualBoundingBoxAscent: 8,
        actualBoundingBoxDescent: 2,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: String(s).length * 7,
        fontBoundingBoxAscent: 8,
        fontBoundingBoxDescent: 2,
      }),
      createLinearGradient: verlauf,
      createRadialGradient: verlauf,
      createConicGradient: verlauf,
      createPattern: () => ({ setTransform: nix }),
      getTransform: () => ({
        a: 1,
        b: 0,
        c: 0,
        d: 1,
        e: 0,
        f: 0,
        inverse() {
          return this;
        },
      }),
      isPointInPath: () => false,
      getLineDash: () => [],
      getContextAttributes: () => ({}),
    };
    return new Proxy(o, {
      get: (t, k) =>
        k in t
          ? t[k]
          : typeof k === 'string' && /^(fillStyle|strokeStyle|font|filter|globalAlpha|lineWidth)$/.test(k)
            ? ''
            : nix,
      set: (t, k, v) => ((t[k] = v), true),
    });
  };
let nr = 1000;
const GLK = { TEXTURE0: 33984, COLOR_ATTACHMENT0: 36064, NO_ERROR: 0, FRAMEBUFFER_COMPLETE: 36053 };
const KARTE = {
  MAX_TEXTURE_IMAGE_UNITS: 16,
  MAX_VERTEX_TEXTURE_IMAGE_UNITS: 16,
  MAX_TEXTURE_SIZE: 16384,
  MAX_CUBE_MAP_TEXTURE_SIZE: 16384,
  MAX_VERTEX_ATTRIBS: 16,
  MAX_VERTEX_UNIFORM_VECTORS: 4096,
  MAX_VARYING_VECTORS: 30,
  MAX_FRAGMENT_UNIFORM_VECTORS: 1024,
  MAX_SAMPLES: 8,
  MAX_COMBINED_TEXTURE_IMAGE_UNITS: 32,
  MAX_UNIFORM_BUFFER_BINDINGS: 72,
  VERSION: 'WebGL 2.0',
  SHADING_LANGUAGE_VERSION: 'WebGL GLSL ES 3.00',
  RENDERER: 'Nachbau',
  VENDOR: 'Nachbau',
  MAX_ARRAY_TEXTURE_LAYERS: 2048,
  MAX_3D_TEXTURE_SIZE: 2048,
  UNMASKED_RENDERER_WEBGL: 'ANGLE (Nachbau Direct3D11)',
  UNMASKED_VENDOR_WEBGL: 'Nachbau',
  MAX_TEXTURE_MAX_ANISOTROPY_EXT: 16,
};
const grafik = c => {
  const F = {},
    inv = new Map(),
    K = k => {
      if (!(k in GLK)) GLK[k] = ++nr;
      inv.set(GLK[k], k);
      return GLK[k];
    },
    own = {
      canvas: c,
      drawingBufferWidth: 1280,
      drawingBufferHeight: 631,
      drawingBufferColorSpace: 'srgb',
      getContextAttributes: () => ({
        alpha: true,
        antialias: false,
        depth: true,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
      }),
      isContextLost: () => false,
      getParameter: p => {
        const n = inv.get(p);
        return n === 'SCISSOR_BOX' || n === 'VIEWPORT' ? [0, 0, 1280, 631] : n in KARTE ? KARTE[n] : 0;
      },
      getExtension: n =>
        /lose_context|multisampled|OVR|bptc|astc|etc|pvrtc|rgtc|s3tc$|s3tc_srgb|polygon_mode|clip_cull|multi_draw|draw_buffers_float/i.test(
          n
        )
          ? null
          : new Proxy({}, { get: (t, k) => (typeof k === 'string' && k === k.toUpperCase() ? K(k) : nix) }),
      getSupportedExtensions: () => [],
      getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
      getProgramParameter: (p, k) => (/ACTIVE_/.test(inv.get(k)) ? 0 : true),
      getShaderParameter: () => true,
      getProgramInfoLog: () => '',
      getShaderInfoLog: () => '',
      getShaderSource: () => '',
      checkFramebufferStatus: () => 36053,
      getError: () => 0,
      getUniformLocation: () => ({}),
      getAttribLocation: () => 0,
      getUniformBlockIndex: () => 0,
      readPixels: nix,
    };
  return new Proxy(own, {
    get: (t, k) => {
      if (k in t) return t[k];
      if (typeof k !== 'string') return undefined;
      if (k === k.toUpperCase()) return K(k);
      return (F[k] ??= /^(create|fence)/.test(k) ? () => ({}) : nix);
    },
    set: (t, k, v) => ((t[k] = v), true),
  });
};
class Leinwand extends El {
  constructor() {
    super('canvas');
    this.width = 300;
    this.height = 150;
    this._c = {};
  }
  getContext(t) {
    const k = /webgl/.test(t) ? 'gl' : t;
    return (this._c[k] ||= k === 'gl' ? grafik(this) : ctx2(this));
  }
  toDataURL() {
    return 'data:image/png;base64,iVBORw0KGgo=';
  }
  toBlob(f) {
    setTimeout(() => f(new Blob([])), 0);
  }
  convertToBlob() {
    return Promise.resolve(new Blob([]));
  }
  transferToImageBitmap() {
    return { width: this.width, height: this.height, close: nix };
  }
}
// the size of a picture file (png, webp, jpeg) without decoding it
const groesse = b => {
  if (!b || b.length < 30) return [1, 1];
  if (b[0] === 0x89) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.subarray(0, 4).toString() === 'RIFF') {
    const t = b.subarray(12, 16).toString();
    if (t === 'VP8 ') return [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383];
    if (t === 'VP8L') {
      const v = b.readUInt32LE(21);
      return [(v & 16383) + 1, ((v >> 14) & 16383) + 1];
    }
    if (t === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  }
  if (b[0] === 0xff)
    for (let i = 2; i < b.length - 9;) {
      const m = b[i + 1],
        l = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + l;
    }
  return [64, 64];
};
const BLOBS = new Map();
class Bild extends El {
  constructor() {
    super('img');
    this.width = this.height = this.naturalWidth = this.naturalHeight = 0;
    this.complete = false;
  }
  get src() {
    return this._s || '';
  }
  set src(v) {
    this._s = String(v);
    setTimeout(async () => {
      let b = null;
      try {
        b = this._s.startsWith('blob:') ? Buffer.from(await BLOBS.get(this._s).arrayBuffer()) : lies(this._s);
      } catch (e) {}
      if (!b) return this.dispatchEvent(new Ereignis('error'));
      [this.naturalWidth, this.naturalHeight] = [this.width, this.height] = groesse(b);
      this.complete = true;
      this.dispatchEvent(new Ereignis('load'));
    }, 2);
  }
  setAttribute(k, v) {
    super.setAttribute(k, v);
    if (k === 'src' && !this._still) this._s = String(v); // (a picture in the page's own HTML is not fetched)
  }
  decode() {
    return Promise.resolve();
  }
}
const el = n => (n === 'canvas' ? new Leinwand() : n === 'img' ? new Bild() : new El(n));

// ---------------------------------------------------------------- sound: every node there is, all of them silent ----------------------------------------------------------------
const regler = () => {
    const r = { value: 0 };
    for (const k of [
      'setValueAtTime',
      'linearRampToValueAtTime',
      'exponentialRampToValueAtTime',
      'setTargetAtTime',
      'cancelScheduledValues',
      'setValueCurveAtTime',
      'cancelAndHoldAtTime',
    ])
      r[k] = v => {
        // (a sound card refuses what is no number, and so does this one)
        if (typeof v === 'number' && !Number.isFinite(v))
          throw new TypeError(k + ': the provided float value is non-finite');
        return r;
      };
    return r;
  },
  REGLER = new Set(
    'gain frequency Q detune playbackRate delayTime pan threshold knee ratio attack release offset positionX positionY positionZ orientationX orientationY orientationZ forwardX forwardY forwardZ upX upY upZ'.split(
      ' '
    )
  );
class Tonteil extends Ziel {
  constructor(ctx) {
    super();
    this._name = 'ton';
    this.context = ctx;
    for (const k of REGLER) this[k] = regler();
    this.port = { postMessage: nix, onmessage: null };
    this.fftSize = 2048;
    this.frequencyBinCount = 1024;
  }
  connect(z) {
    return z;
  }
  disconnect() {}
  start() {}
  stop() {
    setTimeout(() => this.dispatchEvent(new Ereignis('ended')), 1);
  }
  setPosition() {}
  setOrientation() {}
  setPeriodicWave() {}
  getByteFrequencyData() {}
  getFloatTimeDomainData() {}
  getByteTimeDomainData() {}
}
class Ton extends Ziel {
  constructor() {
    super();
    this._name = 'ton';
    this.sampleRate = 48000;
    this.state = 'running';
    this.destination = new Tonteil(this);
    this.listener = new Tonteil(this);
    this.audioWorklet = { addModule: () => Promise.resolve() };
    this.baseLatency = 0.01;
    for (const k of 'Gain BiquadFilter BufferSource Oscillator Panner StereoPanner Delay Convolver DynamicsCompressor Analyser WaveShaper ChannelSplitter ChannelMerger ConstantSource MediaElementSource MediaStreamSource MediaStreamDestination IIRFilter ScriptProcessor'.split(
      ' '
    ))
      this['create' + k] = () => new Tonteil(this);
  }
  get currentTime() {
    return performance.now() / 1000;
  }
  createBuffer(k, n, r) {
    const D = Array.from({ length: k }, () => new Float32Array(n));
    return {
      numberOfChannels: k,
      length: n,
      sampleRate: r,
      duration: n / r,
      getChannelData: i => D[i],
      copyToChannel: nix,
      copyFromChannel: nix,
    };
  }
  createPeriodicWave() {
    return {};
  }
  decodeAudioData(b, f) {
    const q = this.createBuffer(2, 4800, 48000);
    if (f) f(q);
    return Promise.resolve(q);
  }
  resume() {
    return Promise.resolve();
  }
  suspend() {
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
  startRendering() {
    return Promise.resolve(this.createBuffer(2, 4800, 48000));
  }
}

// ---------------------------------------------------------------- files ----------------------------------------------------------------
let ORDNER = [];
const lies = u => {
  let p = String((u && u.url) || u);
  if (p.startsWith('data:')) {
    const i = p.indexOf(',');
    return Buffer.from(p.slice(i + 1), /;base64/.test(p.slice(0, i)) ? 'base64' : 'utf8');
  }
  p = decodeURIComponent(new URL(p, g.location.href).pathname).replace(/^\//, '');
  GELADEN.push(p);
  for (const d of ORDNER)
    try {
      return fs.readFileSync(path.join(d, p));
    } catch (e) {}
  FEHLT.set(p, (FEHLT.get(p) || 0) + 1);
  return null;
};

// ---------------------------------------------------------------- the window ----------------------------------------------------------------
let FENSTER = null,
  DOK = null;
export function baue({ dist, suche = '', speicher = {} }) {
  ORDNER = [].concat(dist);
  const S = new Map(Object.entries({ 'pav-tier': 'schnell', ...speicher }));
  FENSTER = new Ziel();
  FENSTER._name = 'window';
  setze('window', g);
  setze('self', g);
  setze('top', g);
  setze('parent', g);
  g.addEventListener = (t, f, o) => FENSTER.addEventListener(t, f, o);
  g.removeEventListener = (t, f, o) => FENSTER.removeEventListener(t, f, o);
  g.dispatchEvent = e => FENSTER.dispatchEvent(e);
  setze('localStorage', {
    getItem: k => (S.has(String(k)) ? S.get(String(k)) : null),
    setItem: (k, v) => void S.set(String(k), String(v)),
    removeItem: k => void S.delete(String(k)),
    clear: () => S.clear(),
    key: i => [...S.keys()][i] ?? null,
    get length() {
      return S.size;
    },
  });
  const T = new Map();
  setze('sessionStorage', {
    getItem: k => (T.has(k) ? T.get(k) : null),
    setItem: (k, v) => void T.set(k, String(v)),
    removeItem: k => void T.delete(k),
  });
  const ort = new URL('http://localhost:1/index.html' + suche);
  ort.reload = ort.assign = ort.replace = nix;
  setze('location', ort);
  setze('navigator', {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143',
    platform: 'Win32',
    maxTouchPoints: 0,
    hardwareConcurrency: 8,
    deviceMemory: 8,
    language: 'de-DE',
    languages: ['de-DE'],
    onLine: true,
    clipboard: { writeText: () => Promise.resolve() },
    getGamepads: () => [],
    vibrate: nix,
  });
  setze('innerWidth', 1280);
  setze('innerHeight', 631);
  setze('devicePixelRatio', 1.5);
  setze('screen', { width: 1280, height: 720, orientation: { type: 'landscape-primary', addEventListener: nix } });
  setze('matchMedia', q => ({
    matches: /prefers-reduced-motion/.test(q), // (every change of view is a cut)
    media: q,
    addEventListener: nix,
    removeEventListener: nix,
    addListener: nix,
  }));
  setze('history', { replaceState: nix, pushState: nix, back: nix, state: null });
  // (names are words, digits and dashes here: what CSS.escape does to them is nothing; anything else gets its backslash)
  setze('CSS', { escape: q => String(q).replace(/[^\w\-\u0080-\uffff]/g, z => '\\' + z), supports: () => true });
  setze(
    'getComputedStyle',
    e =>
      new Proxy(
        { getPropertyValue: () => '' },
        {
          get: (t, k) =>
            k in t
              ? t[k]
              : k === 'display'
                ? e && e._sicht && !e._sicht()
                  ? 'none'
                  : 'block'
                : k === 'visibility'
                  ? 'visible'
                  : (e && e.style && e.style[k]) || '',
        }
      )
  );
  // what the page asks the person: noted and answered with yes
  g.GEFRAGT = [];
  setze('confirm', t => (g.GEFRAGT.push('confirm ' + t), true));
  setze('alert', t => void g.GEFRAGT.push('alert ' + t));
  setze('prompt', (t, v) => (g.GEFRAGT.push('prompt ' + t), v || 'Probe'));
  setze('print', nix);
  // a window for printing: what is written into it is kept
  g.GEDRUCKT = [];
  // a window opened for printing: what is written into it can be read again
  setze('open', () => {
    let t = '',
      D = null;
    const dok = () => {
        if (!D) parse(t, (D = el('html')));
        return D;
      },
      w = {
        document: {
          write(s) {
            t += s;
            D = null;
          },
          close: () => g.GEDRUCKT.push(t),
          open() {
            t = '';
            D = null;
          },
          title: '',
          get body() {
            return dok().querySelector('body') || dok();
          },
          createElement: el,
          addEventListener: nix,
          getElementById: id => dok().querySelector('#' + id),
          querySelector: q => dok().querySelector(q),
          querySelectorAll: q => dok().querySelectorAll(q),
          fonts: { ready: Promise.resolve() },
          images: [],
        },
        print: nix,
        focus: nix,
        close: nix,
        addEventListener: nix,
        requestAnimationFrame: f => setTimeout(() => f(performance.now()), 6),
        setTimeout,
        closed: false,
      };
    return w;
  });
  for (const k of ['scrollTo', 'focus', 'blur', 'stop']) setze(k, nix);
  for (const [k, C] of Object.entries({
    Event: Ereignis,
    CustomEvent: Ereignis,
    KeyboardEvent: Ereignis,
    PointerEvent: Ereignis,
    MouseEvent: Ereignis,
    WheelEvent: Ereignis,
    InputEvent: Ereignis,
    TouchEvent: Ereignis,
    ProgressEvent: Ereignis,
    EventTarget: Ziel,
    HTMLElement: El,
    Element: El,
    Node: Knoten,
    HTMLCanvasElement: Leinwand,
    HTMLImageElement: Bild,
    HTMLVideoElement: class extends El {},
    HTMLInputElement: class extends El {},
    ImageBitmap: class {},
    Image: Bild,
    OffscreenCanvas: class {
      constructor(w, h) {
        const c = new Leinwand();
        c.width = w;
        c.height = h;
        return c;
      }
    },
    Path2D: class {
      constructor() {
        return new Proxy({}, { get: () => nix });
      }
    },
    ImageData: class {
      constructor(a, b, c) {
        return typeof a === 'number' ? bildDaten(a, b) : { data: a, width: b, height: c || a.length / 4 / b };
      }
    },
    AudioContext: Ton,
    OfflineAudioContext: Ton,
    Worker: class extends Ziel {
      constructor(u) {
        super();
        // (v26-haerte: the one that draws a garden is waited for. There is none here: the page draws it itself, as where a worker is forbidden)
        if (/lazy\/entwurf\.js/.test(String(u))) throw new Error('kein Worker im Nachbau');
      }
      postMessage() {}
      terminate() {}
    },
    MutationObserver: class {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    IntersectionObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
    DOMParser: class {
      parseFromString(t) {
        const d = new El('document');
        parse(t, d);
        return d;
      }
    },
    DOMMatrix: class {
      constructor() {
        Object.assign(this, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      }
      translateSelf() {
        return this;
      }
      scaleSelf() {
        return this;
      }
      rotateSelf() {
        return this;
      }
      multiplySelf() {
        return this;
      }
      setMatrixValue() {
        return this;
      }
      inverse() {
        return this;
      }
      transformPoint(p) {
        return p;
      }
    },
    Request: class {
      constructor(u, o) {
        this.url = new URL(String(u), g.location.href).href;
        Object.assign(this, o);
      }
    },
  }))
    setze(k, C);
  setze('webkitAudioContext', Ton);
  URL.createObjectURL = b => {
    const k = 'blob:x' + BLOBS.size;
    BLOBS.set(k, b);
    return k;
  };
  URL.revokeObjectURL = nix;
  setze('createImageBitmap', async b => {
    const [w, h] = b instanceof Blob ? groesse(Buffer.from(await b.arrayBuffer())) : [b.width, b.height];
    return { width: w, height: h, close: nix };
  });
  setze('fetch', async u => {
    await new Promise(r => setTimeout(r, 1));
    const p = String((u && u.url) || u);
    if (/^https?:\/\/(?!localhost)/.test(p)) throw new TypeError('Failed to fetch');
    if (p.startsWith('blob:')) return new Response(await BLOBS.get(p).arrayBuffer());
    const b = lies(u);
    return b ? new Response(b, { status: 200 }) : new Response('', { status: 404 });
  });
  // frames: one after another as the browser does it, an error in one ends only that one
  const sicher =
    (wo, f, ...a) =>
    () => {
      try {
        f(...a);
      } catch (e) {
        melde(wo, e);
      }
    };
  setze('requestAnimationFrame', f =>
    setTimeout(
      sicher('Bild', () => f(performance.now())),
      4
    )
  );
  setze('cancelAnimationFrame', id => clearTimeout(id));
  setze('requestIdleCallback', f =>
    setTimeout(
      sicher('Pause', () => f({ timeRemaining: () => 10, didTimeout: false })),
      2
    )
  );
  setze('cancelIdleCallback', id => clearTimeout(id));

  DOK = new El('document');
  DOK._name = 'document';
  DOK.nodeType = 9;
  DOK.head = new El('head');
  DOK.body = new El('body');
  DOK.documentElement = new El('html');
  DOK.appendChild(DOK.documentElement);
  DOK.documentElement.append(DOK.head, DOK.body);
  Object.assign(DOK, {
    createElement: n => el(String(n).toLowerCase()),
    createElementNS: (u, n) => el(String(n)),
    createTextNode: text,
    createComment: () => text(''),
    createDocumentFragment: () => {
      const f = new El('frag');
      f._teil = true;
      return f;
    },
    getElementById: id => {
      for (const e of IDS.get(id) || []) if (e.id === id && e.isConnected) return e;
      return null;
    },
    hidden: false,
    visibilityState: 'visible',
    readyState: 'complete',
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve([]), add: nix, check: () => true },
    baseURI: ort.href,
    activeElement: DOK.body,
    pointerLockElement: null,
    execCommand: nix,
    elementFromPoint: () => null,
    elementsFromPoint: () => [],
    exitPointerLock: () => {
      if (!DOK.pointerLockElement) return;
      DOK.pointerLockElement = null;
      setTimeout(() => DOK.dispatchEvent(new Ereignis('pointerlockchange', { bubbles: true })), 0);
    },
    hasFocus: () => true,
    cookie: '',
    defaultView: g,
    createRange: () => ({ setStart: nix, setEnd: nix, selectNodeContents: nix, getBoundingClientRect: () => ({}) }),
  });
  setze('document', DOK);
  setze('getSelection', () => ({ removeAllRanges: nix, addRange: nix, toString: () => '' }));
  return { S, FENSTER, DOK };
}
export { Ereignis, el };
