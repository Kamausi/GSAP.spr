// The page that all of them work with: 2,000 small things, and the buttons that `run.js` presses
export const MANY = 2000, LINE = 500;
export const goal = (i) => ({ x: i * 37 % 500, y: i * 17 % 300, turn: i * 29 % 360, size: 0.5 + i % 10 / 10, clear: 0.3 + i % 7 / 10 });
export const dots = () => [...document.querySelectorAll('.dot')];
export const press = (id, f) => document.getElementById(id).addEventListener('click', f);
export const places = () => { let a = 7; return () => { a = a * 48271 % 2147483647; return a / 2147483647; }; };
