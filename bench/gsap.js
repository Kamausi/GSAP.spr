import { gsap } from 'gsap';
import { goal, dots, press, places, LINE } from './dots.js';
press('each', () => { dots().forEach((d, i) => { const g = goal(i); gsap.to(d, { x: g.x, y: g.y, rotation: g.turn, scale: g.size, opacity: g.clear, duration: 1.5, repeat: -1, yoyo: true }); }); });
press('one', () => { gsap.to('.dot', { x: 400, y: 250, rotation: 360, scale: 0.5, opacity: 0.5, duration: 1.5, repeat: -1, yoyo: true, stagger: 0.0005 }); });
press('paint', () => { gsap.to('.dot:nth-child(2n)', { backgroundColor: '#d9622b', width: 30, borderRadius: 8, duration: 1.5, repeat: -1, yoyo: true }); });
let line; press('line', () => { line = gsap.timeline({ paused: true, defaults: { duration: 0.5 } }); dots().slice(0, LINE).forEach((d, i) => { const g = goal(i); line.to(d, { x: g.x, y: g.y, rotation: g.turn }, i * 0.05); }); });
const next = places(); press('seek', () => { line.time(next() * line.duration()); });
