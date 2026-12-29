import { animate, createTimeline, stagger } from 'animejs';
import { goal, dots, press, places, LINE } from './dots.js';
const ease = 'outQuad';
press('each', () => { dots().forEach((d, i) => { const g = goal(i); animate(d, { x: g.x, y: g.y, rotate: g.turn, scale: g.size, opacity: g.clear, duration: 1500, loop: true, alternate: true, ease }); }); });
press('one', () => { animate('.dot', { x: 400, y: 250, rotate: 360, scale: 0.5, opacity: 0.5, duration: 1500, loop: true, alternate: true, delay: stagger(0.5), ease }); });
press('paint', () => { animate('.dot:nth-child(2n)', { backgroundColor: '#d9622b', width: 30, borderRadius: 8, duration: 1500, loop: true, alternate: true, ease }); });
let line; press('line', () => { line = createTimeline({ autoplay: false, defaults: { duration: 500, ease } }); dots().slice(0, LINE).forEach((d, i) => { const g = goal(i); line.add(d, { x: g.x, y: g.y, rotate: g.turn }, i * 50); }); });
const next = places(); press('seek', () => { line.seek(next() * line.duration); });
