#!/usr/bin/env node
// Puts movement into a page:
//   node build.js page.html [built.html]     every <script src="intro.spr"></script> in it becomes a script that needs nothing else
//   node build.js intro.spr [intro.js]       just that script, for a page of any kind: <script src="intro.js"></script>
// The program has `fn start(g: gsap.Line)`; if it's to answer clicks and the like, also `fn turn(g: gsap.Line)`. What it wants to remember
// between those is a struct of its own: `fn start(g: gsap.Line) -> App` and `fn turn(g: gsap.Line, a: inout App)`.
// Needs Sprout's compiler: in a folder next to this one, or wherever SPROUT says.
'use strict';
const fs = require('fs'), path = require('path');
function compiler() {
  const tried = [process.env.SPROUT, path.join(__dirname, '..', 'Sprout'), path.join(__dirname, '..', 'sprout'), path.join(__dirname, 'node_modules', 'sprout')].filter(Boolean);
  for (const d of tried) if (fs.existsSync(path.join(d, 'src', 'load.js'))) return require(path.join(path.resolve(d), 'src', 'load.js'));
  throw new Error(`Sprout isn't here. Get it next to this folder:\n  git clone https://github.com/Kamausi/Sprout ${path.join(__dirname, '..', 'Sprout')}\nor say where it is: SPROUT=/some/folder node build.js ...`);
}
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');

// The program with the few functions that the page calls written under it, so that line numbers stay right.
function whole(src, name = 'intro.spr') {
  const start = /^fn start\(\s*\w+\s*:\s*gsap\.Line\s*\)\s*(?:->\s*([\w.]+))?/m.exec(src); if (!start) throw new Error(`${name} needs a function that says what moves: \`fn start(g: gsap.Line) { ... }\``);
  const turn = /^fn turn\(\s*\w+\s*:\s*gsap\.Line\s*(?:,\s*\w+\s*:\s*(inout\s+)?([\w.]+)\s*)?\)/m.exec(src), app = start[1], any = /^fn turn\b/m.exec(src);
  if (any && (!turn || turn[2] !== app)) throw new Error(`${name}: what happens is answered by \`fn turn(g: gsap.Line${app ? `, a: inout ${app}` : ''})\``);
  return `${src}
fn gsap_stage_() -> gsap.Line { gsap.stage() }
fn gsap_page_(g: gsap.Line, words: [str], flat: [int]) { gsap.page(g, words, flat) }
fn gsap_know_(g: gsap.Line, facts: [float]) { gsap.know(g, facts) }
fn gsap_start_(g: gsap.Line) -> ${app ? `${app} { start(g) }` : 'int { start(g); 0 }'}
fn gsap_step_(g: gsap.Line, dt: float) -> int { if dt < 0.0 { gsap.step_on(g) } else { gsap.step(g, dt) }; gsap.after_step(g) }
fn gsap_told_(g: gsap.Line, numbers: [float], said: [str]) { gsap.told(g, numbers, said) }
fn gsap_rests_(g: gsap.Line, those: [int]) -> [int] { gsap.at_rest(g, those) }
fn gsap_said_(g: gsap.Line) -> [str] { gsap.warnings(g) }
${turn ? `fn gsap_turn_() -> int { 1 }
fn gsap_event_(g: gsap.Line, ${app ? `a: ${turn[1] ? 'inout ' : ''}${app}` : 'a: int'}, kind: int, to: int, from: int, key: str) { gsap.happened(g, kind, to, from, key); turn(g${app ? `, ${turn[1] ? '&' : ''}a` : ''}); gsap.quiet(g) }
` : ''}`;
}
// The page's own code without its notes and indentation.
const hostText = () => read('host.js').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//')).map((l) => l.replace(/ {2,}\/\/ .*$/, '')).join('\n');
// One script that does it all. The page stays hidden until everything is where it begins (at most for two seconds).
function script(src, { name = 'intro.spr', S = compiler(), modules = {}, readFile } = {}) {
  const all = { gsap: read('gsap.spr'), ...modules }, code = whole(src, name), w = S.webModule(code, { modules: all, name, readFile });
  if (w.errors && w.errors.length) throw new Error(w.errors.map((e) => S.report(code, e, name, all)).join('\n\n'));
  const lost = (w.skipped || []).filter((s) => /^(?:start|turn|gsap_\w+_)$/.test(s.name)); if (lost.length) throw new Error(lost.map((s) => `${name}: ${s.name} (line ${s.line}) can't be made into WebAssembly: ${s.reason}`).join('\n'));
  const program = w.text.replace('export default function open(', 'function openApp(');
  return `(async () => {
const page = document.documentElement, was = page.style.visibility, shown = () => { page.style.visibility = was; }; page.style.visibility = 'hidden'; const late = setTimeout(shown, 2000);
try {
${program}
${hostText()}
const opened = await openApp(); if (document.readyState === 'loading') await new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }));
window.gsapSprout = gsapHost(opened, document, (e) => console.error('GSAP.spr: ' + e));
} finally { clearTimeout(late); shown(); }
})();
`;
}
const inside = (s) => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
// A whole page: `find(name)` gives the text of a program that it names
function build(html, find, o = {}) { return html.replace(/<script\b[^>]*\bsrc=(["']?)([^"'\s>]+\.spr?)\1[^>]*>\s*<\/script>/gi, (m, q, name) => { const js = inside(script(find(name), { ...o, name })); return `<script>\n${js}</script>`; }); }
module.exports = { build, script, whole, compiler, hostText };

if (require.main === module) {
  const [file, out] = process.argv.slice(2); if (!file) { console.error('node build.js page.html [built.html]\nnode build.js intro.spr [intro.js]'); process.exit(1); }
  try {
    const dir = path.dirname(path.resolve(file)), modules = {}, readFile = (f) => { try { return new Uint8Array(fs.readFileSync(path.resolve(dir, f))); } catch { return null; } };
    for (const f of fs.readdirSync(dir)) if (f.endsWith('.spr') && f !== path.basename(file) && f !== 'gsap.spr') modules[f.slice(0, -4)] = fs.readFileSync(path.join(dir, f), 'utf8');
    const page = /\.html?$/i.test(file), to = out || (page ? file.replace(/\.html?$/i, '.built.html') : file.replace(/\.spr?$/, '') + '.js'), text = fs.readFileSync(file, 'utf8');
    const made = page ? build(text, (n) => fs.readFileSync(path.resolve(dir, n), 'utf8'), { modules, readFile }) : script(text, { name: path.basename(file), modules, readFile });
    if (page && made === text) throw new Error(`${file} names no program: put <script src="intro.spr"></script> into it`);
    fs.writeFileSync(to, made); console.log(`built ${to} (${Math.round(Buffer.byteLength(made) / 1000)} KB)`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
