// The page's half of GSAP.spr: tells the program what there is on the page, and writes down where everything is in each picture.
// Its text is copied into what's built, so it can use nothing from outside itself.
//   program: its functions (`fns`), and its memory; doc: the page
function gsapHost(program, doc, complain) {
  // (the numbers are those in gsap.spr)
  const { fns } = program, win = doc.defaultView, g = fns.gsap_stage_(), s = g.s, el = [null], known = new Map(), MANY = 6, MANY_CELLS = 7, LISTENS = 8, ACROSS = 16, OPACITY = 12, CELL = 8;
  const CLICK = 1, HOVER = 2, DOWN = 3, UP = 4, KEY = 5, MOVE = 6, RESIZE = 7, turns = !!fns.gsap_turn_;
  let app, asked = 0, before = 0, dead = false, busy = false, cleaning = false, resting = false, texts = [''], shapes = [], over = null, tidy = program.memory.used;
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
  // The answers to what the program asks: where things stand as numbers, and everything else as words
  const answers = () => {
    const A = ints(s.asks), numbers = [], said = []; stats.asks += s.asks.length / 3; words();
    for (let i = 0; i < A.length; i += 6) {
      const x = el[A[i]], n = A[i + 2], w = A[i + 4]; if (n) { said.push(!x ? '' : w ? comes(x, texts[n], texts[w]) : now(x, texts[n])); continue; }
      if (!x) { numbers.push(1, 0); continue; } const c = win.getComputedStyle(x), t = c.transform; numbers.push(+c.opacity);
      if (t === 'none') numbers.push(0); else { const m = t.slice(t.indexOf('(') + 1, -1).split(','); numbers.push(m.length); for (const v of m) numbers.push(+v); }
    }
    fns.gsap_told_(g, numbers, said);
  };
  const words = () => { if (s.texts.words.length > texts.length) texts = s.texts.words.read(); };

  // ---- writing ----
  const cent = Array.from({ length: 100 }, (_, i) => (i ? '.' + String(i).padStart(2, '0').replace(/0$/, '') : '')), whole = Array.from({ length: 4096 }, (_, i) => String(i));
  const fix = (v) => { const n = Math.round(Math.abs(v) * 100), w = Math.floor(n / 100), t = (w < 4096 ? whole[w] : String(w)) + cent[n - w * 100]; return v < 0 && n ? '-' + t : t; };      // (two digits after the point)
  const fine = (v) => String(Math.round(v * 10000) / 10000);
  // How a thing stands, as a style sheet says it. use: which of its numbers have ever been moved. (Often the next one stands just as the last one.)
  let last = -1, used = 0, stood = '';
  const stands = (N, r, use) => {
    if (last >= 0 && use === used) { let i = 0; while (i < 15 && (N[r + i] === N[last + i] || i === OPACITY)) i++; if (i === 15) return stood; }
    let t = '';
    if (use & 4) t = `translate(${fine(N[r + 3] + N[r + 13])}%,${fine(N[r + 4] + N[r + 14])}%) `;
    if (use & 2) t += `translate3d(${fix(N[r])}px,${fix(N[r + 1])}px,${fix(N[r + 2])}px)`; else t += `translate(${fix(N[r])}px,${fix(N[r + 1])}px)`;
    if (N[r + 5]) t += ` rotate(${fix(N[r + 5])}deg)`;
    if (use & 16 || N[r + 6] || N[r + 7]) t += ` rotateY(${fix(N[r + 7])}deg) rotateX(${fix(N[r + 6])}deg)`;
    if (N[r + 10] || N[r + 11]) t += ` skew(${fix(N[r + 10])}deg,${fix(N[r + 11])}deg)`;
    const w = fine(N[r + 8]), h = fine(N[r + 9]); if (w !== '1' || h !== '1') t += w === h ? ` scale(${w})` : ` scale(${w},${h})`;
    last = r; used = use; return stood = t;
  };
  // Is it as it was before anything was moved? Then what we've written goes away again, and the page's own rules hold.
  const home = (N, H, r) => { for (let i = 0; i < ACROSS; i++) if (N[r + i] !== H[r + i] && i !== OPACITY) return false; return true; };
  const nobody = ['', '', ''], before_us = (x, st) => (/transform|opacity|visibility/.test(x.getAttribute('style')) ? [st.transform, st.opacity, st.visibility] : nobody);
  const write = () => {
    const C = ints(s.now), many = C[2 * MANY], cells = C[2 * MANY_CELLS];
    if (many) {
      const Q = ints(s.changed), D = ints(s.dirty), R = ints(s.row), U = ints(s.uses), N = s.num.view(), H = s.home.view(), t = win.performance.now(); last = -1;
      for (let k = 0; k < many; k++) {
        const e = Q[2 * k], x = el[e]; if (!x) continue; const d = D[2 * e], r = R[2 * e], use = U[2 * e]; let st = styles[e]; if (!st) { st = styles[e] = x.style; own[e] = before_us(x, st); }
        // (back where it was? What we've written goes away later on: taking a transform away and giving it back makes the browser lay things out anew)
        if (d & 1) { st.transform = stands(N, r, use); if (N[r] === H[r] && home(N, H, r)) back.set(e, t); }
        if (d & 2) { const v = N[r + OPACITY]; st.opacity = Math.round(v * 10000) / 10000; if (v === H[r + OPACITY]) back.set(e, t); if (use & 128) st.visibility = v > 0 ? own[e][2] === 'hidden' ? 'inherit' : own[e][2] : 'hidden'; }
      }
    }
    if (cells) {
      words(); for (const n in memo) memo[n].at = -1;
      const Q = ints(s.stirred), Z = ints(s.cells), X = s.extra.view();
      for (let k = 0; k < cells; k++) {
        const c = Q[2 * k], at = 2 * c, x = el[Z[at]]; if (!x) continue; const name = Z[at + 2], shape = Z[at + 6], f = Z[at + 8], n = Z[at + 10], exact = Z[at + 14], w = writers[c / CELL] || (writers[c / CELL] = writer(x, texts[name]));
        if (exact) { w.words(texts[exact]); continue; }
        // (often it's the same for many of them)
        const m = memo[name] || (memo[name] = { at: -1, shape: 0, text: '' }); let same = m.at >= 0 && m.shape === shape; for (let i = 0; same && i < n; i++) same = X[f + i] === X[m.at + i];
        if (!same) { const p = shapes[shape] || (shapes[shape] = parts(texts[shape])); m.at = f; m.shape = shape; m.text = filled(p, X, f, w.low); }
        w.put(w.on, m.text);
      }
    }
  };
  const memo = {}, back = new Map();
  // Whatever has been where it was before anything was moved for a while (`REST` ms), and nothing moves any more, gets its own style back, so that
  // the page's rules hold again.
  const REST = 200, home_again = () => {
    const t = win.performance.now(), those = []; for (const [e, since] of back) if (t - since >= REST) those.push(e); if (!those.length) return;
    const go = fns.gsap_rests_(g, those).read(), R = ints(s.row), N = s.num.view(), H = s.home.view();
    for (const e of go) {
      back.delete(e); const r = R[2 * e], st = styles[e]; if (!el[e]) continue;
      if (home(N, H, r)) st.transform = own[e][0]; if (N[r + OPACITY] === H[r + OPACITY]) { st.opacity = own[e][1]; if (st.visibility) st.visibility = own[e][2]; }
    }
  };
  // A shape, taken apart: words, and what comes after each of them: a number with 0 to 6 digits after its point (8 more: and commas between the thousands), one that's
  // written as it is (16), a length (17), or a colour (18: four numbers)
  const parts = (text) => {
    const p = text.split(/([\uE000-\uE01F])/), words = [], kinds = []; let before = p[0];
    for (let i = 1; i < p.length; i += 2) {
      let how = p[i].charCodeAt(0) - 0xE000; const paint = how === 16 && before.endsWith('rgba('); words.push(paint ? before.slice(0, -5) : before);
      if (paint) { how = 18; i += 6; } before = p[i + 1]; if (paint) before = before.slice(1); else if (how === 16 && before.startsWith('px')) how = 17; kinds.push(how);
    }
    return { words, kinds, end: before, sum: words[0] === 'calc(' };
  };
  const filled = (p, X, f, low) => {
    let t = '', j = f; if (p.sum) low = 0;
    for (let i = 0; i < p.kinds.length; i++) {
      const how = p.kinds[i]; t += p.words[i]; if (how === 18) { t += paint(X[j], X[j + 1], X[j + 2], X[j + 3]); j += 4; continue; }
      let v = X[j]; if (v < 0 && low && (low === 1 || (j - f) % low === 6)) v = 0; j++; t += how === 17 ? fix(v) : how === 16 ? fine(v) : counted(v, how);
    }
    return t + p.end;
  };
  // Browsers keep colours as whole numbers.
  const two = Array.from({ length: 256 }, (_, i) => (i + 256).toString(16).slice(1)), level = (v) => (v > 0 ? v < 255 ? Math.round(v) : 255 : 0);
  const paint = (r, g, b, a) => { a = Math.round(a * 1000) / 1000; return a >= 1 ? '#' + two[level(r)] + two[level(g)] + two[level(b)] : `rgba(${level(r)},${level(g)},${level(b)},${a > 0 ? a : 0})`; };
  const counted = (v, how) => { const t = v.toFixed(how & 7); return how & 8 ? t.replace(/\B(?=(?:\d{3})+(?!\d))/g, (m, i) => (t.indexOf('.') >= 0 && i > t.indexOf('.') ? '' : ',')) : t; };
  // What can't be below 0, however far a movement goes beyond its end: 1: all numbers of it, 8 or 7: how blurred a shadow is (its colour comes first, and that many numbers belong to each)
  const lowest = (n) => (/^(?:width|height|min-|max-|padding|border|font-size|line-height|outline-width|flex-|gap|row-gap|column-|stroke-|perspective|filter|backdrop-filter|r$|rx$|ry$|\[(?:r|rx|ry|width|height)\])/.test(n) ? 1 : n === 'box-shadow' ? 8 : n === 'text-shadow' ? 7 : 0);
  // The properties that are moved most often: browsers are quicker when the name stands in the program.
  const quick = { width: (o, t) => { o.width = t; }, height: (o, t) => { o.height = t; }, left: (o, t) => { o.left = t; }, top: (o, t) => { o.top = t; }, color: (o, t) => { o.color = t; }, 'background-color': (o, t) => { o.backgroundColor = t; }, 'border-radius': (o, t) => { o.borderRadius = t; }, 'box-shadow': (o, t) => { o.boxShadow = t; }, filter: (o, t) => { o.filter = t; } };
  // How a property is written: `put` with numbers, `words` just as the program says it. No words at all put back what was there before.
  const writer = (x, n) => {
    if (n === 'text') { const was = x.textContent, put = (o, t) => { const c = o.firstChild; if (c && c === o.lastChild && c.nodeType === 3) c.data = t; else o.textContent = t; }; return { on: x, low: 0, put, words: (t) => put(x, t || was) }; }
    if (n[0] === '[') { const a = n.slice(1, -1), was = x.getAttribute(a), put = (o, t) => o.setAttribute(a, t); return { on: x, low: lowest(n), put, words: (t) => { if (!t && was === null) x.removeAttribute(a); else put(x, t || was); } }; }
    const st = x.style, was = st.getPropertyValue(n), key = camel(n), put = quick[n] || (n.startsWith('--') || !(key in st) ? (o, t) => o.setProperty(n, t) : (o, t) => { o[key] = t; });
    return { on: st, low: lowest(n), put, words: (t) => { t = t || was; const before = st.getPropertyValue(n); put(st, t); if (t && t !== before && st.getPropertyValue(n) === before) put(st, t + 'px'); } };
  };

  // ---- time ----
  const picture = (dt) => {
    let after = fns.gsap_step_(g, dt); for (let left = 60; after & 4 && left; left--) { write(); answers(); after = fns.gsap_step_(g, -1); }
    write(); if (s.said.length) for (const w of fns.gsap_said_(g).read()) win.console.warn('GSAP.spr: ' + w);
    return after;
  };
  const tell = (kind, to, from, key) => { stats.turns++; fns.gsap_event_(g, app, kind, to, from, key); listen(); };
  // Everything that has to be done now: a step, and whatever the program does about it
  const go = (dt) => { let after = picture(dt); for (let left = 20; after & 2 && turns && left; left--) { look(); tell(0, 0, 0, ''); after = picture(0); } if (after & 1 && !asked) asked = win.requestAnimationFrame(frame); if (!asked) before = 0; later(); };
  const guarded = (f) => { if (dead) return; if (busy) { waiting.push(f); return; } busy = true; try { f(); while (waiting.length) waiting.shift()(); } catch (e) { over_and_out(e); } finally { busy = false; } };
  const frame = (t) => { asked = 0; guarded(() => { stats.frames++; const dt = before ? (t - before) / 1000 : 0; before = t; go(dt); }); };
  // What can wait until the browser has nothing else to do
  const idle = (f) => (win.requestIdleCallback || ((f) => win.setTimeout(f, 50)))(() => { if (!dead) guarded(f); });
  const later = () => {
    if (back.size && !resting) { resting = true; win.setTimeout(() => idle(() => { resting = false; home_again(); later(); }), REST); }
    if (program.memory.used - tidy > 8e6 && !cleaning) { cleaning = true; idle(() => { cleaning = false; tidy = program.collect(); }); }
  };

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
