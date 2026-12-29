// The page's half of GSAP.spr: tells the program what there is on the page, and writes down where everything is in each picture.
// Its text is copied into what's built, so it can use nothing from outside itself.
//   program: its functions (`fns`), and its memory; doc: the page
function gsapHost(program, doc, complain) {
  // (the numbers are those in gsap.spr)
  const { fns } = program, win = doc.defaultView, g = fns.gsap_stage_(), s = g.s, el = [null], known = new Map(), MANY = 6, MANY_CELLS = 7, LISTENS = 8, ACROSS = 16, OPACITY = 12, CELL = 8;
  const CLICK = 1, HOVER = 2, DOWN = 3, UP = 4, KEY = 5, MOVE = 6, RESIZE = 7, turns = !!fns.gsap_turn_;
  let app, asked = 0, before = 0, dead = false, busy = false, texts = [''], shapes = [], over = null, tidy = program.memory.used;
  const waiting = [], styles = [], own = [], writers = [], stats = { frames: 0, turns: 0, asks: 0 };
  const over_and_out = (e) => { dead = true; complain(String(e && e.message || e)); throw e; };
  const ints = (l) => { const v = l.view(); return new Int32Array(v.buffer, v.byteOffset, 2 * v.length); };      // (every second one is the lower half of a number)

  // ---- what there is ----
  const nothing = /^(?:script|style|template|noscript|br|wbr)$/;
  const read = () => {
    const words = [''], number = new Map([['', 0]]), word = (w) => { let n = number.get(w); if (n === undefined) { number.set(w, n = words.length); words.push(w); } return n; };
    const flat = []; let next = s.row.length;
    for (const x of [doc.documentElement, doc.body, ...doc.body.getElementsByTagName('*')]) {
      if (nothing.test(x.localName)) continue;
      let e = known.get(x); if (!e) { known.set(x, e = next++); el[e] = x; }
      const classes = (x.getAttribute('class') || '').split(/\s+/).filter(Boolean), more = []; for (const a of x.attributes) if (a.name !== 'class' && a.name !== 'id' && a.name !== 'style' && a.value.length < 100) more.push(word(a.name), word(a.value));
      flat.push(e, known.get(x.parentNode) || 0, word(x.localName), word(x.id || ''), classes.length, more.length / 2); for (const c of classes) flat.push(word(c)); for (const m of more) flat.push(m);
    }
    fns.gsap_page_(g, words, flat);
  };
  let changed = false; const watch = new win.MutationObserver(() => { changed = true; }), look = () => { if (watch.takeRecords().length || changed) { changed = false; read(); } };
  const facts = () => fns.gsap_know_(g, [win.innerWidth, win.innerHeight, win.scrollY, where[0], where[1], win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, parseFloat(win.getComputedStyle(doc.documentElement).fontSize) || 16]);
  let where = [0, 0];

  // ---- one property of one element ----
  const camel = (n) => n.replace(/^-ms-/, 'ms-').replace(/-(\w)/g, (m, c) => c.toUpperCase());
  const now = (x, n) => (n === 'text' ? x.textContent : n[0] === '[' ? x.getAttribute(n.slice(1, -1)) || '' : win.getComputedStyle(x).getPropertyValue(n).trim());
  // What the words come to on this element
  const comes = (x, n, words) => {
    if (n[0] === '[' || n === 'text') return words;
    const st = x.style, was = st.getPropertyValue(n), how = st.getPropertyPriority(n); st.setProperty(n, words, 'important'); if (st.getPropertyValue(n) === was && was !== words) st.setProperty(n, words + 'px', 'important');
    const c = now(x, n); if (was) st.setProperty(n, was, how); else st.removeProperty(n); return c;
  };
  const answers = () => {
    const I = ints(s.asks), names = s.ask.read(), said = []; stats.asks += s.asks.length;
    for (let i = 0; i < names.length / 2; i++) { const x = el[I[2 * i]], n = names[2 * i], w = names[2 * i + 1]; if (!x) said.push(''); else if (n) said.push(w ? comes(x, n, w) : now(x, n)); else { const c = win.getComputedStyle(x); said.push(c.opacity + '|' + c.transform); } }
    fns.gsap_told_(g, said);
  };

  // ---- writing ----
  const cent = Array.from({ length: 100 }, (_, i) => (i ? '.' + String(i).padStart(2, '0').replace(/0$/, '') : '')), whole = Array.from({ length: 4096 }, (_, i) => String(i));
  const fix = (v) => { const n = Math.round(Math.abs(v) * 100), w = Math.floor(n / 100), t = (w < 4096 ? whole[w] : String(w)) + cent[n - w * 100]; return v < 0 && n ? '-' + t : t; };      // (two digits after the point)
  const fine = (v) => String(Math.round(v * 10000) / 10000);
  // How a thing stands, as a style sheet says it. use: which of its numbers have ever been moved
  const stands = (N, r, use) => {
    let t = '';
    if (use & 4) t = `translate(${fine(N[r + 3] + N[r + 13])}%,${fine(N[r + 4] + N[r + 14])}%) `;
    if (use & 2) t += `translate3d(${fix(N[r])}px,${fix(N[r + 1])}px,${fix(N[r + 2])}px)`; else t += `translate(${fix(N[r])}px,${fix(N[r + 1])}px)`;
    if (N[r + 5]) t += ` rotate(${fix(N[r + 5])}deg)`;
    if (use & 16 || N[r + 6] || N[r + 7]) t += ` rotateY(${fix(N[r + 7])}deg) rotateX(${fix(N[r + 6])}deg)`;
    if (N[r + 10] || N[r + 11]) t += ` skew(${fix(N[r + 10])}deg,${fix(N[r + 11])}deg)`;
    const w = fine(N[r + 8]), h = fine(N[r + 9]); if (w !== '1' || h !== '1') t += w === h ? ` scale(${w})` : ` scale(${w},${h})`;
    return t;
  };
  // Is it as it was before anything was moved? Then what we've written goes away again, and the page's own rules hold.
  const home = (N, H, r) => { for (let i = 0; i < ACROSS; i++) if (N[r + i] !== H[r + i] && i !== OPACITY) return false; return true; };
  const write = () => {
    const C = ints(s.now), many = C[2 * MANY], cells = C[2 * MANY_CELLS];
    if (many) {
      const Q = ints(s.changed), D = ints(s.dirty), R = ints(s.row), U = ints(s.uses), N = s.num.view(), H = s.home.view();
      for (let k = 0; k < many; k++) {
        const e = Q[2 * k], x = el[e]; if (!x) continue; const d = D[2 * e], r = R[2 * e], use = U[2 * e]; let st = styles[e]; if (!st) { st = styles[e] = x.style; own[e] = [st.transform, st.opacity, st.visibility]; }
        if (d & 1) st.transform = N[r] === H[r] && home(N, H, r) ? own[e][0] : stands(N, r, use);
        if (d & 2) { const v = N[r + OPACITY]; st.opacity = v === H[r + OPACITY] ? own[e][1] : fine(v); if (use & 128) st.visibility = v > 0 ? own[e][2] === 'hidden' ? 'inherit' : own[e][2] : 'hidden'; }
      }
    }
    if (cells) {
      if (s.texts.words.length > texts.length) texts = s.texts.words.read();
      const Q = ints(s.stirred), Z = ints(s.cells), X = s.extra.view();
      for (let k = 0; k < cells; k++) {
        const c = Q[2 * k], at = 2 * c, x = el[Z[at]]; if (!x) continue; const exact = Z[at + 14], shape = Z[at + 6]; let put = writers[c / CELL]; if (!put) { put = writers[c / CELL] = writer(x, texts[Z[at + 2]]); put.low = lowest(texts[Z[at + 2]]); }
        if (exact) { put(texts[exact], exact); continue; }
        const p = shapes[shape] || (shapes[shape] = texts[shape].split(/([\uE000-\uE01F])/)); let t = p[0], f = Z[at + 8]; const low = t === 'calc(' ? 0 : put.low;
        for (let i = 1; i < p.length; i += 2) { let v = X[f++]; if (v < 0 && (low === 1 || low > 1 && i % low === 13)) v = 0; t += number(v, p[i].charCodeAt(0) - 0xE000) + p[i + 1]; }
        put(t, 0);
      }
    }
  };
  const number = (v, how) => { if (how === 16) return fine(v); const t = v.toFixed(how & 7); return how & 8 ? t.replace(/\B(?=(?:\d{3})+(?!\d))/g, (m, i) => (t.indexOf('.') >= 0 && i > t.indexOf('.') ? '' : ',')) : t; };
  // What can't be below 0, however far a movement goes beyond its end: 1: all numbers of it, 16 or 14: how blurred a shadow is (its colour comes first)
  const lowest = (n) => (/^(?:width|height|min-|max-|padding|border|font-size|line-height|outline-width|flex-|gap|row-gap|column-|stroke-|perspective|filter|backdrop-filter|r$|rx$|ry$|\[(?:r|rx|ry|width|height)\])/.test(n) ? 1 : n === 'box-shadow' ? 16 : n === 'text-shadow' ? 14 : 0);
  // How a property is written; no words at all put back what was there before
  const writer = (x, n) => {
    if (n === 'text') { const was = x.textContent; return (t, exact) => { t = exact && !t ? was : t; const c = x.firstChild; if (c && c === x.lastChild && c.nodeType === 3) c.data = t; else x.textContent = t; }; }
    if (n[0] === '[') { const a = n.slice(1, -1), was = x.getAttribute(a); return (t, exact) => { if (exact && !t) { if (was === null) x.removeAttribute(a); else x.setAttribute(a, was); } else x.setAttribute(a, t); }; }
    const st = x.style, was = st.getPropertyValue(n), key = camel(n); if (n.startsWith('--') || !(key in st)) return (t, exact) => st.setProperty(n, exact && !t ? was : t);
    return (t, exact) => { t = exact && !t ? was : t; const before = st[key]; st[key] = t; if (exact && t && t !== before && st[key] === before) st[key] = t + 'px'; };
  };

  // ---- time ----
  const picture = (dt) => {
    let after = fns.gsap_step_(g, dt); for (let left = 60; after & 4 && left; left--) { write(); answers(); after = fns.gsap_step_(g, -1); }
    write(); if (s.said.length) for (const w of fns.gsap_said_(g).read()) win.console.warn('GSAP.spr: ' + w);
    return after;
  };
  const tell = (kind, to, from, key) => { stats.turns++; fns.gsap_event_(g, app, kind, to, from, key); listen(); };
  // Everything that has to be done now: a step, and whatever the program does about it
  const go = (dt) => { let after = picture(dt); for (let left = 20; after & 2 && turns && left; left--) { look(); tell(0, 0, 0, ''); after = picture(0); } if (after & 1 && !asked) asked = win.requestAnimationFrame(frame); if (!asked) before = 0; };
  const guarded = (f) => { if (dead) return; if (busy) { waiting.push(f); return; } busy = true; try { f(); while (waiting.length) waiting.shift()(); } catch (e) { over_and_out(e); } finally { busy = false; } };
  const frame = (t) => { asked = 0; guarded(() => { stats.frames++; const dt = before ? (t - before) / 1000 : 0; before = t; go(dt); if (program.memory.used - tidy > 8e6) tidy = program.collect(); }); };

  // ---- what happens ----
  const thing = (x) => { while (x && !known.has(x)) x = x.parentNode; return x ? known.get(x) : 0; };
  const event = (kind, to, from, key) => guarded(() => { look(); tell(kind, thing(to), thing(from), key); go(0); });
  let heard = 0;
  const listen = () => {
    const all = ints(s.now)[2 * LISTENS], fresh = all & ~heard; heard |= all; if (!fresh) return; const on = (kind, name, f) => { if (fresh & (1 << kind)) (name === 'resize' ? win : doc).addEventListener(name, f, { passive: true }); };
    on(CLICK, 'click', (e) => event(CLICK, e.target, null, '')); on(DOWN, 'pointerdown', (e) => event(DOWN, e.target, null, '')); on(UP, 'pointerup', (e) => event(UP, e.target, null, ''));
    on(KEY, 'keydown', (e) => { if (!e.isComposing) event(KEY, e.target, null, e.key); });
    on(HOVER, 'pointerover', (e) => { if (e.target !== over) { const from = over; over = e.target; event(HOVER, over, from, ''); } });
    if (fresh & (1 << HOVER)) doc.documentElement.addEventListener('pointerleave', () => { if (over) { const from = over; over = null; event(HOVER, null, from, ''); } });
    on(MOVE, 'pointermove', (e) => { where = [e.clientX, e.clientY]; if (!moving) { moving = true; win.requestAnimationFrame(() => { moving = false; guarded(() => { facts(); look(); tell(MOVE, 0, 0, ''); go(0); }); }); } });
    on(RESIZE, 'resize', () => guarded(() => { facts(); look(); tell(RESIZE, 0, 0, ''); go(0); }));
  };
  let moving = false;

  guarded(() => {
    watch.observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'id'] }); read(); facts(); app = fns.gsap_start_(g); if (turns) { if (app === undefined) app = 0; tell(0, 0, 0, ''); } go(0);
  });
  return { go, line: g, app, stats, el, known, picture, program };
}
