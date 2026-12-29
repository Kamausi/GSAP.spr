#!/usr/bin/env node
// Random timelines, built the same way here and with GSAP itself, must show the same numbers at any time, in any order of times:
//   GSAP=folder SPROUT=folder node tests/values.mjs [timelines] [seed]
//   GSAP: where `npm install gsap` was run. GSAP is only run, as it's published; nothing of it is in here.   ONE=7: only that one, step by step
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; import { pathToFileURL, fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url), SPROUT = process.env.SPROUT || path.join(here, '../../Sprout'), S = require(path.join(SPROUT, 'src/load.js'));
const GSAP = path.resolve(process.env.GSAP || path.join(here, '..')), { gsap } = await import(pathToFileURL(createRequire(GSAP + '/x.js').resolve('gsap')).href.replace(/dist\/gsap\.js$/, 'index.js'));
const [count = '300', seed0 = '1'] = process.argv.slice(2);

export const GLUE = `import gsap
fn start_() -> gsap.Line { gsap.stage() }
fn thing_(g: gsap.Line, n: str) -> str { gsap.thing(g, n) }
fn to_(g: gsap.Line, w: str, h: str) -> gsap.Line { gsap.to(g, w, h) }
fn from_(g: gsap.Line, w: str, h: str) -> gsap.Line { gsap.from(g, w, h) }
fn set_(g: gsap.Line, w: str, h: str) -> gsap.Line { gsap.set(g, w, h) }
fn line_(g: gsap.Line, h: str) -> gsap.Line { gsap.timeline(g, h) }
fn label_(g: gsap.Line, n: str) { gsap.label(g, n) }
fn step_(g: gsap.Line, dt: float) { gsap.step(g, dt) }
fn get_(g: gsap.Line, w: str, n: str) -> float { gsap.get(g, w, n) }
fn length_(g: gsap.Line) -> float { gsap.length(g) }
fn now_(g: gsap.Line) -> float { gsap.now(g) }
fn seek_(g: gsap.Line, t: float) { gsap.seek(g, t) }
fn play_(g: gsap.Line) { gsap.play(g) }
fn pause_(g: gsap.Line) { gsap.pause(g) }
fn reverse_(g: gsap.Line) { gsap.reverse(g) }
fn restart_(g: gsap.Line) { gsap.restart(g) }
fn speed_(g: gsap.Line, x: float) { gsap.speed(g, x) }
fn over_(g: gsap.Line) -> bool { gsap.over(g) }
`;
const lib = fs.readFileSync(process.env.LIB || path.join(here, '../gsap.spr'), 'utf8'), made = await S.open(GLUE, { modules: { gsap: lib } }); if (made.errors && made.errors.length) { console.log(made.errors); process.exit(1); }
const F = made.fns;

let state = 1; const rnd = (n) => { state = state * 48271 % 2147483647; return state % n; }, often = (p) => rnd(100) < p, one = (l) => l[rnd(l.length)], tenth = (a, b) => (a + rnd(b - a + 1)) / 10;
const EASES = ['none', 'power1', 'power1.in', 'power1.inOut', 'power2', 'power2.in', 'power2.inOut', 'power3.out', 'power4.inOut', 'sine.in', 'sine.out', 'sine.inOut', 'circ.in', 'circ.out', 'circ.inOut', 'back.out(1.7)', 'back.in(3)', 'back.inOut(2)', 'elastic.out(1,0.3)', 'elastic.in(1.2,0.5)', 'elastic.inOut(1,0.4)', 'bounce.out', 'bounce.in', 'bounce.inOut'];
const PROPS = ['x', 'y', 'rotation', 'opacity', 'skewX'], NAMES = ['a', 'b', 'c', 'd', 'e'];

// Which number of which thing has been used by what: when GSAP goes backwards, a "from" that hasn't begun shows its beginning once more, over
// whatever else has moved the thing since. Here it doesn't, so nothing else may move what a "from" moves, unless it comes after it on its line.
// And two lines on a line don't move the same: when it jumps back over the end of a round of theirs, GSAP doesn't come to what it would show if it had
// been played back.
let used = new Map();
const free = (who, end, from, line, last) => { for (const p in end) { const ok = who.every((n) => { const u = used.get(n + p); return !u || (!from && u.line === line && (!u.from || last)); }); if (!ok) delete end[p]; else for (const n of who) used.set(n + p, { from: from || (used.get(n + p) || {}).from, line }); } return Object.keys(end).length > 0; };

// What a random timeline is made of: a list of things to do, in words that both can be told
const what = () => { const v = {}; for (let n = 1 + rnd(2); n > 0; n--) v[one(PROPS)] = often(70) ? rnd(400) - 200 : one(['+=', '-=']) + (1 + rnd(90)); return v; };
const place = (labels, plain) => { if (often(45)) return ''; return one([() => String(tenth(0, 40)), () => '+=' + tenth(1, 10), () => '-=' + tenth(1, 10), () => '<', () => '>', () => '<' + tenth(1, 10), () => '>-' + tenth(1, 5), () => (plain ? '<' : '-=' + 10 * (1 + rnd(9)) + '%'), () => '<' + 10 * (1 + rnd(9)) + '%', () => (plain ? '>' : '<+=' + 10 * (1 + rnd(9)) + '%'), () => (labels.length ? one(labels) : 'here'), () => (labels.length ? one(labels) : 'here') + '+=' + tenth(1, 9)])(); };
const repeats = (o, p) => { if (often(p)) { o.repeat = 1 + rnd(3); if (often(50)) o.yoyo = true; if (often(40)) o.repeatDelay = tenth(1, 8); } return o; };
// Nothing on it takes any time: when somebody goes back to before such a line, GSAP doesn't show again how things were. Here it does.
const still = (does) => does.every((d) => d.do === 'label' || d.do === 'set' || (d.do === 'line' && still(d.of)));
const line = (deep) => {
  const does = [], labels = []; let from = 0;
  for (let n = 1 + rnd(deep ? 4 : 7); n > 0; n--) {
    if (!deep && often(15)) {      // (here, a line is put in its place before there's anything on it, so nobody knows how long it is)
      const at = place(labels, true), vars = often(30) ? { delay: tenth(1, 5) } : {}, of = line(1); if (!still(of)) does.push({ do: 'line', at, vars: repeats(vars, 40), of }); continue;
    }
    if (often(12)) { const name = 'l' + labels.length; labels.push(name); does.push({ do: 'label', name, at: often(50) ? '' : String(tenth(0, 30)) }); continue; }
    const vars = {}, who = often(70) ? [one(NAMES)] : NAMES.slice(0, 2 + rnd(4)), kind = often(70) ? 'to' : often(50) ? 'from' : often(60) ? 'fromTo' : 'set';
    if (kind !== 'set') { if (often(80)) vars.duration = tenth(1, 20); if (often(60)) vars.ease = one(EASES); repeats(vars, 25); if (who.length > 1 && often(80)) vars.stagger = one([{ each: tenth(1, 5) }, { amount: tenth(3, 15) }]), vars.stagger.from = one(['start', 'end', 'center', who.length > 2 ? 'edges' : 'end', 1]); }      // (with two things, both are at an edge. GSAP lets both wait all the same)
   
    if (often(15)) vars.delay = tenth(1, 6);
    const end = what(), begin = {}; if (kind === 'fromTo') for (const k in end) { begin[k] = rnd(200) - 100; if (typeof end[k] === 'string') end[k] = rnd(300); }
    if (kind === 'from') for (const k in end) if (typeof end[k] === 'string') end[k] = rnd(300);
    const at = place(labels, kind === 'set'); if (free(who, end, kind.startsWith('from'), does, !at && !vars.delay)) { for (const p in begin) if (!(p in end)) delete begin[p]; does.push({ do: kind, who, vars, end, begin, at }); }
  }
  return does;
};
// ... said to GSAP
// Where two movements of the same number are under way at once, it depends on the way there who has it, there as well as here: those aren't compared.
let early = false, both = new Set();
const them = (does, tl, T) => { const spans = []; for (const d of does) {
  const at = d.at === '' ? undefined : /^[\d.]+$/.test(d.at) ? +d.at : d.at;
  if (d.do === 'label') tl.addLabel(d.name, at); else if (d.do === 'line') { const c = gsap.timeline({ ...d.vars }); them(d.of, c, T); tl.add(c, at); }
  else { const w = d.who.map((n) => T[n]); if (d.do === 'to') tl.to(w, { ...d.end, ...d.vars }, at); else if (d.do === 'from') tl.from(w, { ...d.end, ...d.vars }, at); else if (d.do === 'fromTo') tl.fromTo(w, { ...d.begin }, { ...d.end, ...d.vars }, at); else tl.set(w, { ...d.end, ...d.vars }, at); }
  if (d.do === 'label') continue; const r = tl.recent(), from = r.startTime(), to = from + r.totalDuration(); if (from < 0) early = true;      // (what's put before the beginning of a line is another matter)
  if (d.who) for (const n of d.who) for (const p in d.end) { for (const x of spans) if (x.p === n + p && from < x.to - 1e-6 && x.from < to + (to > from ? -1e-6 : 1e-6)) both.add(n + p); spans.push({ p: n + p, from, to }); }
} };
// ... and here
const words = (d) => [...Object.entries(d.end || {}).map(([k, v]) => `${k}: ${k in (d.begin || {}) ? d.begin[k] + ' -> ' : ''}${v}`), ...Object.entries(d.vars || {}).map(([k, v]) => (k === 'stagger' ? `stagger: ${v.amount !== undefined ? 'total ' + v.amount : v.each} from ${v.from}` : `${k === 'repeatDelay' ? 'rest' : k}: ${v}`)), ...(d.at ? [`at: ${d.at}`] : [])].join(', ');
const ours = (does, l) => { for (const d of does) {
  if (d.do === 'label') F.label_(l, d.at ? `${d.name}, at: ${d.at}` : d.name); else if (d.do === 'line') { const c = F.line_(l, words(d)); ours(d.of, c); }
  else { const w = d.who.map((n) => '$' + n).join(', '), h = words(d); if (d.do === 'to' || d.do === 'fromTo') F.to_(l, w, h); else if (d.do === 'from') F.from_(l, w, h); else F.set_(l, w, h); }
} };

let wrong = 0, checks = 0, left = 0;
// First every curve by itself. "expo" is another formula here, one that begins at 0 and ends at 1 by itself: it may be away by a hundredth
for (const e of [...EASES, 'steps(4)', 'power0', 'power4', 'back', 'elastic', 'elastic.out(2.5,0.8)', 'elastic.in(0.6,0.5)', 'elastic.inOut', 'bounce', 'circ', 'sine', 'steps(1)', 'steps(7)', 'expo.in', 'expo.out', 'expo.inOut']) {
  const g = F.start_(); F.thing_(g, 'a'); const l = F.line_(g, 'paused: true'); F.to_(l, '$a', `x: 1, duration: 1, ease: ${e}`); const f = gsap.parseEase(e); let most = 0, at = 0;
  for (let i = 0; i <= 1000; i++) { F.seek_(l, i / 1000); F.step_(g, 0); const d = Math.abs(F.get_(g, '$a', 'x') - f(i / 1000)); if (d > most) { most = d; at = i / 1000; } } checks += 1001;
  if (most > (e.startsWith('expo') ? 0.01 : 1e-9)) { wrong++; console.log(`WRONG: ${e} is ${most} away at ${at}`); }
}
// The same one is played, stopped, turned round, started anew, and made faster and slower, in steps of any length. Is it over at the same moment?
gsap.ticker.remove(gsap.updateRoot); let clock = 1; gsap.updateRoot(clock);      // (its time is told to it)
const play = (k, does, vars, all) => {
  if (!all) return;      // (where nothing takes any time, GSAP doesn't always undo what's set)
  clock += 1; gsap.updateRoot(clock);
  const T = Object.fromEntries(NAMES.map((n) => [n, { x: 0, y: 0, rotation: 0, opacity: 1, skewX: 0 }]));
  let ended = 0, backed = 0; const tl = gsap.timeline({ ...vars, onComplete: () => { ended++; }, onReverseComplete: () => { backed++; } }); them(does, tl, T);
  const g = F.start_(); for (const n of NAMES) F.thing_(g, n); const l = F.line_(g, words({ vars })); ours(does, l); F.step_(g, 0); gsap.updateRoot(clock);
  let told = ''; const bad = [], did = [], close = (a, b) => Math.abs(a - b) <= 0.005;      // (GSAP rounds its times, and so what moves quickly is somewhere else by a hundredth)
  ended = backed = 0;
  for (let i = 0; i < 40 && !bad.length; i++) {
    const at_end = close(F.now_(l), all), how = !i || often(70) ? '' : one(at_end ? ['play', 'pause', 'reverse', 'restart'] : F.now_(l) > 0 ? ['play', 'pause', 'reverse', 'restart', 'speed'] : ['play', 'pause', 'restart']);      // (at its very beginning, GSAP turns round to its end; and one that's over goes on in the middle if its speed changes)
    if (how === 'speed') { const x = one([0.5, 1, 2, 3]); tl.timeScale(tl.reversed() ? -x : x); F.speed_(l, x); told = `speed ${x}`; } else if (how) { tl[how](); F[how + '_'](l); told = how; } else told = '';
    const dt = i && !told && often(10) ? 0 : (1 + rnd(often(50) ? 40 : 450)) / 1000 + (1 + rnd(1000)) / 3e7;      // (never right where something ends: a rounding would decide)
    clock += dt; gsap.updateRoot(clock); F.step_(g, dt); did.push(`${told}${told ? ' ' : ''}${+dt.toFixed(3)}`);
    // (going back in the break between two rounds, GSAP undoes what's set at the end of the round before it gets there)
    const breaks = tl.reversed() && vars.repeatDelay && tl.totalTime() % (tl.duration() + vars.repeatDelay) > tl.duration();
    if (!breaks) for (const n of NAMES) for (const p of PROPS) if (!both.has(n + p)) { checks++; const a = F.get_(g, '$' + n, p), b = T[n][p]; if (Math.abs(a - b) > 0.02 && bad.length < 4) bad.push(`${n}.${p} is ${a}, and should be ${b}`); }
    const now = F.now_(l); if (!close(now, tl.totalTime())) bad.push(`its time is ${now}, and should be ${tl.totalTime()}`); // (it doesn't always say so when a line that's repeated does more than one round in a step)
    if (all && !(told && at_end) && F.over_(l) !== (ended + backed > 0) && !(vars.repeat && F.over_(l))) bad.push(`it's ${F.over_(l) ? '' : 'not '}over (${ended} ${backed})`); ended = backed = 0;
  }
  if (bad.length) { wrong++; if (wrong < +(process.env.SHOW || 4)) console.log(`WRONG (ONE=${k}), played ${did.join(', ')}: ${bad.join('\n   ')}${process.env.ONE ? '\n  ' + told_as(does, vars) : ''}`); } tl.kill();
};
const told_as = (does, vars) => JSON.stringify(vars) + '\n  ' + does.map((d) => (d.do === 'line' ? `line ${words(d)} [\n    ${d.of.map((e) => `${e.do} ${e.name || e.who} { ${words(e)} }`).join('\n    ')} ]` : `${d.do} ${d.name || d.who} { ${words(d)} }`)).join('\n  ');
for (let k = 0; k < +count; k++) {
  if (process.env.ONE !== undefined && +process.env.ONE !== k) continue; state = 1 + (+seed0 * 7919 + k * 104729) % 2147483646; for (let i = 0; i < 5; i++) rnd(2); used = new Map();
  const does = line(0), vars = still(does) ? {} : repeats({}, 35), T = Object.fromEntries(NAMES.map((n) => [n, { x: 0, y: 0, rotation: 0, opacity: 1, skewX: 0 }]));
  const tl = gsap.timeline({ ...vars, paused: true }); early = false; both = new Set(); them(does, tl, T); if (early) { left++; tl.kill(); continue; }
  const g = F.start_(); for (const n of NAMES) F.thing_(g, n); const l = F.line_(g, words({ vars }) + (Object.keys(vars).length ? ', ' : '') + 'paused: true'); ours(does, l); F.step_(g, 0);
  const all = tl.totalDuration(), bad = [], same = (a, b) => Math.abs(a - b) <= 1e-5 * Math.max(1, Math.abs(a), Math.abs(b)); checks++;
  if (!same(all, F.length_(l))) bad.push(`it takes ${F.length_(l)}, and should take ${all}`);
  let t = 0; const look = (how) => { for (const n of NAMES) for (const p of PROPS) if (!both.has(n + p)) { checks++; const a = F.get_(g, '$' + n, p), b = T[n][p]; if (!same(a, b) && bad.length < 4) bad.push(`${how}: ${n}.${p} is ${a}, and should be ${b}`); } };
  gsap.updateRoot(clock); look('before it began'); const end = vars.yoyo && vars.repeat % 2 ? all - 0.001 : all;      // (coming back to 0, GSAP undoes what's set right there, and does it again when it goes on)
  for (let i = 0; i < 24 && !bad.length; i++) { t = often(12) ? end : i && often(8) ? 0 : often(35) ? Math.min(all, t + rnd(300) / 1000) : often(20) ? Math.round(rnd(Math.round(all * 10) + 1)) / 10 : rnd(Math.round(all * 1000) + 1) / 1000; if (!i && !t) t = 0.001; tl.totalTime(t); F.seek_(l, t); F.step_(g, 0); if (process.env.TRACE) { const [n, p] = process.env.TRACE.split('.'); console.log(`  at ${t}: ${process.env.TRACE} is ${F.get_(g, '$' + n, p)}, there ${T[n][p]}`); } look(`at ${t} (step ${i})`); }
  if (bad.length) { wrong++; if (wrong < +(process.env.SHOW || 4)) { console.log(`WRONG (ONE=${k}): ${bad.join('\n   ')}`); console.log('  ' + told_as(does, vars)); } }
  tl.kill(); play(k, does, vars, all);
}
console.log(`values: ${count - left} timelines, ${checks} checks, ${wrong} wrong`); process.exit(wrong ? 1 : 0);
