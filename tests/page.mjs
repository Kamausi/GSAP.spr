#!/usr/bin/env node
// The same random movements on the same page, once with GSAP.spr and once with GSAP itself: what the browser shows has to be the same.
//   GSAP=folder SPROUT=folder node tests/page.mjs [rounds] [seed]      (needs Playwright with Chromium; ONE=7: only that round)
//   GSAP: where `npm install gsap` was run. GSAP is only run, as it's published; nothing of it is in here.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url), { chromium } = require('playwright'), { build } = require('../build.js');
const GSAP = path.resolve(process.env.GSAP || path.join(here, '..')), theirs = fs.readFileSync(path.join(path.dirname(createRequire(GSAP + '/x.js').resolve('gsap')), '..', 'dist', 'gsap.min.js'), 'utf8');
const [count = '80', seed = '1'] = process.argv.slice(2);

const PROGRAM = `import gsap
struct App { g: gsap.Line, all: [gsap.Line] }
fn start(g: gsap.Line) -> App { App { g: g, all: [] } }
fn line_(a: App, how: str) { push(a.all, gsap.timeline(a.g, how)) }
fn do_(a: App, kind: int, what: str, how: str) -> int {
  if let l = a.all[len(a.all) - 1] { let n = gsap.length(if kind == 0 { gsap.to(l, what, how) } else if kind == 1 { gsap.from(l, what, how) } else { gsap.set(l, what, how) }) }
  len(gsap.all(a.g, what))
}
fn seek_(a: App, t: float) { if let l = a.all[len(a.all) - 1] { gsap.seek(l, t) } }
fn length_(a: App) -> float { if let l = a.all[len(a.all) - 1] { gsap.length(l) } else { 0.0 } }
`;
const page = (script) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
* { box-sizing: border-box; background-color: rgb(250, 251, 252); position: relative; left: 0; letter-spacing: 1px }      /* (from or to something that can't be seen, GSAP goes by way of black. Here, as in a style sheet, it keeps its colour) */
body { margin: 0; font: 16px/1.5 sans-serif; color: rgb(20, 30, 40); width: 700px } .row { display: flex; gap: 10px; width: 600px } ul { padding: 0 }      /* (in a box with padding, GSAP is a little off with percentages) */ .card { flex: none; width: 80px; height: 50px; background-color: rgb(200, 210, 220); position: relative; border-radius: 4px }
.turned { transform: translate(12px, -7px) rotate(25deg) scale(1.5, 0.8) } .slanted { transform: skewX(20deg) } .faint { opacity: 0.4 } #wide { width: 50%; height: 40px; position: relative; left: 5px; background: #123456; color: white } span { display: inline-block }
.deep { transform: perspective(500px) rotateX(30deg) rotateY(20deg) translateZ(10px) }
</style></head><body><h1 id="top" class="title big" data-kind="head">Hello <b>there</b></h1><div class="row" id="first"><div class="card">1</div><div class="card turned">2</div><div class="card faint">3</div><div class="card slanted">4</div></div>
<div id="wide">wide</div><ul class="list"><li>one</li><li class="on">two</li><li>three</li><li>four</li><li data-kind="last">five</li></ul><div class="row" id="second"><div class="card on"><span>a</span></div><div class="card"><span class="on">b</span></div></div>
${script}</body></html>`;

let state = 1; const rnd = (n) => { state = state * 48271 % 2147483647; return state % n; }, often = (p) => rnd(100) < p, one = (l) => l[rnd(l.length)];
const WHO = ['h1', '.card', '#wide', 'li', '.card.on', '#first .card', '#second > .card span', 'li:nth-child(odd)', 'li:nth-child(2n)', 'li:not(.on)', 'li:first-child', 'li:last-child', '[data-kind=last]', '[data-kind]', '.on', 'ul li + li', 'li.on ~ li', 'h1, #wide', '.row .card:nth-child(2)', '#top b', '.card:nth-child(3n+1)', '.turned, .slanted', '.faint', '.deep, #wide', 'body .row', 'div > div > span', '*[class^=turn]', '[class*=lant]', '[class$=list]'];
const hexes = ['#ff0000', '#0f0', '#1234ab', 'rgb(10, 200, 30)', 'rgba(1, 2, 3, 0.5)', 'red', 'navy', 'teal', '#11223380'];
// property -> values for it; what stands before it: how it's called on the page
const WHAT = {
  x: () => one([rnd(300) - 100, '50%', '+=30', rnd(1000) / 10]), y: () => one([rnd(300) - 100, '-=20', '-50%']), rotation: () => rnd(500) - 200, scale: () => rnd(30) / 10, scaleX: () => rnd(30) / 10, scaleY: () => rnd(30) / 10 - 1, skewX: () => rnd(80) - 40, skewY: () => rnd(60) - 30, opacity: () => rnd(11) / 10,
  autoAlpha: () => one([0, 1, 0.5]), width: () => one([rnd(300), rnd(100) + '%', '10vw']), height: () => one([rnd(100), '3em']), left: () => one([rnd(100), rnd(50) + '%', '-10px']), backgroundColor: () => one(hexes), color: () => one(hexes), borderRadius: () => one([rnd(30), '50%', '1em']), fontSize: () => one([10 + rnd(30), '30px']),
  letterSpacing: () => one([rnd(10), '0.5em']), marginLeft: () => one([rnd(50), '2em', '10%']), padding: () => one([rnd(20), '1em']), boxShadow: () => one(['0px 5px 10px rgba(0,0,0,0.5)', '2px 2px 4px 1px red']), rotationX: () => rnd(180) - 90, rotationY: () => rnd(180) - 90, z: () => rnd(100) - 50,
};
const EASES = ['none', 'power2', 'sine.inOut', 'back.out(1.7)', 'circ.in'];
const movement = () => {
  const names = Object.keys(WHAT), end = {}, vars = { duration: (1 + rnd(20)) / 10, ease: one(EASES) }; for (let n = 1 + rnd(3); n > 0; n--) { const p = one(names); if (!((p === 'autoAlpha' && 'opacity' in end) || (p === 'opacity' && 'autoAlpha' in end) || (p.startsWith('scale') && Object.keys(end).some((q) => q.startsWith('scale'))))) end[p] = WHAT[p](); }
  // (what depends on each other within one movement, GSAP reads while it's writing: one of those at a time)
  const each = Object.keys(end).filter((p) => ['width', 'height', 'marginLeft', 'padding', 'fontSize', 'letterSpacing', 'borderRadius'].includes(p)); for (const p of each.slice(1)) delete end[p];
  if ((each.length || 'boxShadow' in end) && vars.ease.startsWith('back')) vars.ease = 'none';      // (what can't be below 0 stops there; there, it stays as it was)
  if (often(25)) vars.repeat = 1 + rnd(2); if (vars.repeat && often(50)) vars.yoyo = true; if (often(40)) vars.stagger = (1 + rnd(4)) / 10; const kind = often(65) ? 'to' : often(80) ? 'from' : 'set'; if (kind === 'set') { delete vars.duration; delete vars.ease; delete vars.repeat; delete vars.yoyo; delete vars.stagger; }
  if (end.padding && String(end.y).endsWith('%')) delete end.y;      // (GSAP rounds the padding)
  return { kind, who: one(WHO), end, vars };
};
const words = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('; ');
const look = () => [...document.querySelectorAll('body, body *:not(script)')].map((x) => { const c = getComputedStyle(x); return { who: x.localName + (x.id ? '#' + x.id : '') + (x.className ? '.' + x.className : ''), ...Object.fromEntries(['transform', 'opacity', 'visibility', 'width', 'height', 'left', 'backgroundColor', 'color', 'borderTopLeftRadius', 'fontSize', 'letterSpacing', 'marginLeft', 'paddingTop', 'boxShadow'].map((p) => [p, c[p]])) }; });
const numbers = (s) => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number), shape = (s) => s.replace(/rgba?\(/g, 'rgb(').replace(/-?\d*\.?\d+(?:e-?\d+)?/g, '#').replace('matrix3d', 'matrix');
// (a corner that's a part of 4px and a part of 50%: there, both are percent of the width)
const corner = (s, w) => { const n = numbers(s); return s.startsWith('calc(') ? n[0] * w / 100 + n[1] : s.endsWith('%') ? n[0] * w / 100 : n[0]; };
const full = (s) => { const n = numbers(s); if (s.startsWith('matrix3d')) return n.slice(1); if (s.startsWith('matrix(')) return [n[0], n[1], 0, 0, n[2], n[3], 0, 0, 0, 0, 1, 0, n[4], n[5], 0, 1]; return s === 'none' ? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : n; };
// How far may they be apart? Here, lengths and angles are written with two digits after the point, and scales with four.
const none = (s) => (/^rgba\(\d+, \d+, \d+, 0(?:\.0[01]\d*)?\) /.test(s) ? 'none' : s);      // (a shadow that can't be seen)
const same = (p, a, b) => { if (a === b || (p === 'boxShadow' && none(a) === none(b))) return true; const x = p === 'transform' ? full(a) : numbers(a.replace(/^rgb\((.*)\)$/, 'rgba($1, 1)')), y = p === 'transform' ? full(b) : numbers(b.replace(/^rgb\((.*)\)$/, 'rgba($1, 1)')); if (x.length !== y.length) return false; const near = /olor|hadow/.test(p) ? 1.5 : /Radius/.test(p) ? 0.55 : p === 'transform' ? 0.02 : /height/.test(p) ? 5 : /padding|width|height/.test(p) ? 1.2 : 0.05; return x.every((v, i) => Math.abs(v - y[i]) <= (p === 'transform' && i < 12 ? 0.002 * Math.max(1, Math.abs(v)) : near)); };      // (GSAP rounds colours, and corners)

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gsap-page-')), browser = await chromium.launch(), errors = [];
const open = async (html, name) => { const f = path.join(dir, name); fs.writeFileSync(f, html); const p = await browser.newPage({ viewport: { width: 800, height: 600 } }); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (process.env.ONE || m.type() === 'error') console.log(name, m.text()); }); p.url_ = 'file://' + f; return p; };
const A = await open(build(page('<script src="p.spr"></script>'), () => PROGRAM), 'ours.html'), B = await open(page(`<script>${theirs.replace(/<\/script/g, '<\\/script')}</script>`), 'theirs.html');
let wrong = 0, checks = 0;
for (let k = 0; k < +count; k++) {
  if (process.env.ONE !== undefined && +process.env.ONE !== k) continue; state = 1 + (+seed * 7919 + k * 104729) % 2147483646; for (let i = 0; i < 5; i++) rnd(2);
  await Promise.all([A.goto(A.url_), B.goto(B.url_)]); await A.waitForFunction(() => window.gsapSprout, null, { polling: 20 });
  const all = Array.from({ length: 1 + rnd(3) }, movement), bad = [];
  // (at the end of a "from" that turns or moves something, GSAP puts all of its transform back to how it was when the "from" was made, also what others have moved since)
  const turns = (m) => Object.keys(m.end).filter((p) => /^(?:x|y|z|rot|sc|sk)/.test(p)); if (all.filter((m) => turns(m).length).length > 1) for (const m of all) if (m.kind === 'from') { for (const p of turns(m)) delete m.end[p]; if (!Object.keys(m.end).length) m.end.opacity = 0.3; }
  // (gone back to before a movement began, GSAP leaves the letters as they were at its beginning. Here, they follow what's around them again: so only one movement a round is about
  // their size, and if two are about their colour, that's only compared as long as the time goes on)
  for (const p of ['fontSize', 'letterSpacing']) for (const m of all.filter((m) => p in m.end).slice(1)) { delete m.end[p]; if (!Object.keys(m.end).length) m.end.opacity = 0.3; }
  const colours = all.filter((m) => 'color' in m.end).length > 1; let latest = 0;
  // (it's the same with sizes that depend on something else: how tall a list is, when what's in it changes)
  const sizes = all.filter((m) => ['width', 'height', 'padding', 'fontSize', 'letterSpacing', 'marginLeft'].some((p) => p in m.end)).length, depends = (p) => /^(?:width|height|transform|left|marginLeft)$|Radius/.test(p);
  // (from pixels to percent of its own size: GSAP turns the pixels into percent first. Here, as in a style sheet, the ones go while the others come. That's the same unless its size changes meanwhile)
  const parts = sizes && all.some((m) => /%$/.test(m.end.x) || /%$/.test(m.end.y)), moves = all.filter((m) => 'x' in m.end || 'y' in m.end).length > 1;
  const mine = await A.evaluate((all) => { const s = gsapSprout, { fns } = s.program; fns.line_(s.app, 'paused: true'); const many = all.map((m) => fns.do_(s.app, m.kind === 'to' ? 0 : m.kind === 'from' ? 1 : 2, m.who, m.how)); s.go(0); return { many, length: fns.length_(s.app) }; }, all.map((m) => ({ ...m, how: words({ ...m.end, ...m.vars }) })));
  const other = await B.evaluate((all) => { window.tl = gsap.timeline({ paused: true }); for (const m of all) tl[m.kind](m.who, { ...m.end, ...m.vars, autoRound: false }); return { many: all.map((m) => document.querySelectorAll(m.who).length), length: tl.duration() }; }, all);
  checks++; if (JSON.stringify(mine.many) !== JSON.stringify(other.many)) bad.push(`it finds ${mine.many}, and should find ${other.many}`); if (Math.abs(mine.length - other.length) > 1e-6) bad.push(`it takes ${mine.length}, and should take ${other.length}`);
  for (let i = 0; i < 7 && !bad.length; i++) {
    const t = i ? (often(20) ? other.length : rnd(1001) / 1000 * other.length) : 0.001;
    const [a, b] = await Promise.all([A.evaluate(([t]) => { const s = gsapSprout; s.program.fns.seek_(s.app, t); s.go(0); }, [t]).then(() => A.evaluate(look)), B.evaluate((t) => { tl.time(t); }, t).then(() => B.evaluate(look))]);
    const before = t < latest; latest = Math.max(t, latest);
    a.forEach((x, n) => { for (const p in x) { if (before && ((p === 'color' && colours) || (sizes > 1 && depends(p)))) continue; if (p === 'transform' && parts && (moves || /turned/.test(x.who))) continue; checks++; const near = /Radius/.test(p) && (parseFloat(b[n][p]) > 1000 || Math.abs(corner(x[p], parseFloat(x.width)) - corner(b[n][p], parseFloat(x.width))) < 1);      // (from percent to em, GSAP comes to 60,000 pixels)
 if (!near && !same(p, x[p], b[n][p]) && bad.length < 5) bad.push(`at ${t.toFixed(3)} (step ${i}): ${x.who} has ${p} ${x[p]}, and should have ${b[n][p]}`); } });
  }
  if (bad.length) { wrong++; if (wrong < +(process.env.SHOW || 6)) console.log(`WRONG (ONE=${k}): ${bad.join('\n   ')}\n  ${all.map((m) => `${m.kind} "${m.who}" { ${words({ ...m.end, ...m.vars })} }`).join('\n  ')}`); }
}
await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); for (const e of errors.slice(0, 5)) console.log('ERROR', e);
console.log(`page: ${count} rounds, ${checks} checks, ${wrong} wrong, ${errors.length} errors`); process.exit(wrong || errors.length ? 1 : 0);
