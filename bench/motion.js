import { animate, stagger } from 'motion';
import { goal, dots, press, places, LINE } from './dots.js';
const ease = (t) => 1 - (1 - t) ** 2;
press('each', () => { dots().forEach((d, i) => { const g = goal(i); animate(d, { x: g.x, y: g.y, rotate: g.turn, scale: g.size, opacity: g.clear }, { duration: 1.5, repeat: Infinity, repeatType: 'reverse', ease }); }); });
press('one', () => { animate('.dot', { x: 400, y: 250, rotate: 360, scale: 0.5, opacity: 0.5 }, { duration: 1.5, repeat: Infinity, repeatType: 'reverse', delay: stagger(0.0005), ease }); });
press('paint', () => { animate('.dot:nth-child(2n)', { backgroundColor: '#d9622b', width: 30, borderRadius: 8 }, { duration: 1.5, repeat: Infinity, repeatType: 'reverse', ease }); });
let line; press('line', () => { line = animate(dots().slice(0, LINE).map((d, i) => { const g = goal(i); return [d, { x: g.x, y: g.y, rotate: g.turn }, { at: i * 0.05, duration: 0.5, ease }]; })); line.pause(); });
const next = places(); press('seek', () => { line.time = next() * line.duration; });
