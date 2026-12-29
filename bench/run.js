#!/usr/bin/env node
// Times movement in several libraries, in Chromium:  node bench/run.js [rounds] [kind,kind] [library,library]
//   LIBS=folder,folder: where node_modules with gsap, animejs, motion and esbuild are
// What's timed is the page's main thread, as the browser itself adds it up: scripts, and working out styles and layout after them.
// Painting isn't in it: this machine has no graphics card, so it would say nothing about others. The movements go back and forth all the time, so that
// there's something to do in every frame that's looked at.
'use strict';
const path = require('path'), fs = require('fs'), zlib = require('zlib'), { chromium } = require('playwright');
const LIBS = (process.env.LIBS || path.join(__dirname, '..')).split(',').map((d) => path.resolve(d)), at = (f) => path.join(__dirname, f), { build } = require('../build.js');
const NAMES = { sprout: 'GSAP.spr', gsap: 'GSAP', anime: 'anime.js', motion: 'Motion', plain: 'by hand' };
const KINDS = { make: '2,000 movements made', each: '2,000 movements, a frame', one: 'one movement of 2,000 things, a frame', paint: 'colour, width and corners of 1,000, a frame', line: 'a timeline with 500 movements made', seek: 'jump to another time in it' };
const page = (script) => `<!doctype html><html><head><meta charset="utf-8"><title>Dots</title><style>
body { margin: 0; height: 900px; overflow: hidden } .all { position: relative; width: 1000px; height: 700px; contain: strict } .dot { position: absolute; width: 12px; height: 12px; border-radius: 2px; background-color: rgb(60, 120, 200) }
</style></head><body><div class="all">${Array.from({ length: 2000 }, (_, i) => `<div class="dot" style="left:${i * 7 % 480}px;top:${i * 13 % 380}px"></div>`).join('')}</div>${['each', 'one', 'paint', 'line', 'seek'].map((b) => `<button id="${b}">${b}</button>`).join('')}
${script}</body></html>`;
const bundle = async (entry) => { const { build: b } = require(require.resolve('esbuild', { paths: LIBS })); return (await b({ entryPoints: [at(entry)], bundle: true, minify: true, format: 'esm', write: false, nodePaths: LIBS.map((d) => path.join(d, 'node_modules')) })).outputFiles[0].text; };
const js = async (entry) => page(`<script type="module">${(await bundle(entry)).replace(/<\/script/g, '<\\/script')}</script>`);
const MAKE = { sprout: async () => build(page('<script src="dots.spr"></script>'), (f) => fs.readFileSync(at(f), 'utf8')), gsap: () => js('gsap.js'), anime: () => js('anime.js'), motion: () => js('motion.js'), plain: () => js('plain.js') };

(async () => {
  const [rounds = '3', kinds = '', libs = ''] = process.argv.slice(2), K = kinds ? kinds.split(',') : Object.keys(KINDS), L = libs ? libs.split(',') : Object.keys(NAMES), T = {}, size = {}, pages = {}, says = {};
  const b = await chromium.launch(), html = {};
  for (const l of L) { html[l] = await MAKE[l](); const script = html[l].slice(html[l].lastIndexOf('</button>')); size[l] = [Buffer.byteLength(script), zlib.gzipSync(script, { level: 9 }).length]; }
  const open = async (l) => {
    const c = await b.newContext({ viewport: { width: 1000, height: 800 } }), p = await c.newPage(); p.on('pageerror', (e) => console.log(l, 'ERROR', e.message)); p.on('console', (m) => console.log(l, 'says', m.text()));
    await p.setContent(html[l]); if (l === 'sprout') await p.waitForFunction(() => window.gsapSprout, null, { polling: 20 }); await p.waitForTimeout(150);
    const cdp = await c.newCDPSession(p); await cdp.send('Performance.enable');
    const sum = async () => { const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return [m.ScriptDuration, m.ScriptDuration + m.RecalcStyleDuration + m.LayoutDuration].map((x) => x * 1000); };
    const frames = (n) => p.evaluate((n) => new Promise((r) => { const f = () => { if (n-- > 0) requestAnimationFrame(f); else r(); }; f(); }), n), press = (id) => p.evaluate((id) => { document.getElementById(id).click(); }, id);
    const during = async (f, n = 1) => { const a = await sum(); await f(); const z = await sum(); return z.map((x, i) => (x - a[i]) / n); };
    return { p, frames, press, during, close: () => c.close() };
  };
  const keep = (k, l, t) => (T[k + ' ' + l] ||= []).push(t);
  const same = async (k, l, p) => { const s = await p.evaluate(() => [...document.querySelectorAll('.dot')].filter((_, i) => i % 97 === 0).map((x) => { const c = getComputedStyle(x), m = new DOMMatrix(c.transform); return [m.a, m.b, m.e, m.f, +c.opacity, parseFloat(c.width), parseFloat(c.borderTopLeftRadius), ...c.backgroundColor.match(/[\d.]+/g).map(Number)].map((v) => Math.round(v * 10) / 10); }));
    if (!says[k]) says[k] = [l, s]; else s.forEach((row, i) => row.forEach((v, j) => { if (Math.abs(v - says[k][1][i][j]) > (j > 6 ? 1.1 : 0.21) && !says[k + l]) { says[k + l] = 1; console.log(`${k}: ${l} shows ${v} where ${says[k][0]} shows ${says[k][1][i][j]} (thing ${i * 97}, number ${j})`); } })); };
  for (let r = 0; r < +rounds; r++) for (const l of r % 2 ? [...L].reverse() : L) {
    if (K.includes('make') || K.includes('each')) { const o = await open(l); keep('make', l, await o.during(async () => { await o.press('each'); await o.frames(2); })); await o.frames(12); keep('each', l, await o.during(() => o.frames(24), 24)); await o.close(); }
    for (const k of ['one', 'paint']) if (K.includes(k)) { const o = await open(l); await o.press(k); await o.frames(14); keep(k, l, await o.during(() => o.frames(24), 24)); await o.close(); }
    if (K.includes('line') || K.includes('seek')) { const o = await open(l); keep('line', l, await o.during(async () => { await o.press('line'); await o.frames(2); })); for (let i = 0; i < 20; i++) { await o.press('seek'); await o.frames(1); }
      keep('seek', l, await o.during(async () => { for (let i = 0; i < 40; i++) { await o.press('seek'); await o.frames(1); } }, 40)); await same('seek', l, o.p); await o.close(); }
  }
  await b.close();
  const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1], f2 = (x) => (x < 9.95 ? x.toFixed(2) : x.toFixed(1));
  for (const [i, title] of [[0, 'scripts'], [1, 'with styles and layout']]) {
    console.log(`\nMilliseconds, middle of ${rounds}: ${title}\n\n| | ${L.map((l) => NAMES[l]).join(' | ')} |\n|---|${L.map(() => '---:|').join('')}`); const mean = L.map(() => 0);
    for (const k of K) { const xs = L.map((l) => mid(T[k + ' ' + l].map((t) => t[i]))), low = Math.min(...xs.filter((x, j) => L[j] !== 'plain')); xs.forEach((x, j) => { mean[j] += Math.log(x) / K.length; }); console.log(`| ${KINDS[k]} | ${xs.map((x, j) => (x === low && L[j] !== 'plain' ? `**${f2(x)}**` : f2(x))).join(' | ')} |`); }
    console.log(`| all of them (geometric mean) | ${mean.map((m) => f2(Math.exp(m))).join(' | ')} |`);
  }
  console.log(`\nThe script, KB / zipped: ${L.map((l) => `${NAMES[l]} ${(size[l][0] / 1000).toFixed(0)} / ${(size[l][1] / 1000).toFixed(0)}`).join(', ')}`);
})();
