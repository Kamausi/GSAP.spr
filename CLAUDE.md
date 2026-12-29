# GSAP.spr

Movement for web pages, written in Sprout. Kamausi owns it. It should do what GSAP and its kin do, and be quicker.

**No code from GSAP.** It isn't open source, and its licence forbids taking it apart for some kinds of products. Work from its public documentation;
run it only to compare what comes out and how long it takes. Don't open its source files, also not to find out why a number differs.

## How it fits together

| File | What it does |
|---|---|
| `gsap.spr` | Everything that's worked out: lines of time, movements, curves, selectors, colours, units. Knows nothing of a browser |
| `host.js` | The half in the page: says what elements there are and what they look like, writes what has changed, tells the program what happened |
| `build.js` | Puts a program into a page, or makes one script of it. Writes the few functions that `host.js` calls under the program (`gsap_step_` and so on) |
| `tests/values.mjs` | Random timelines against GSAP in Node: every number |
| `tests/page.mjs` | Random movements of a page against GSAP in Chromium: what the browser says things look like |

One step: `gsap_step_` goes through all lines in the order in which they begin, and works out the numbers. If a movement begins and needs
something that only the page knows (where the thing is, how wide it is, what `50%` or `teal` comes to), it's in `asks`; the movement
waits, and so does whatever comes after it for the same thing. The page writes what's known so far, answers (`gsap_told_`), and the step goes on (`gsap_step_`
with a time below 0). Then `host.js` writes what has changed: numbers that every thing has (`changed`), and properties (`stirred`).

What the page has said is true for one round only: it may be something else in the next.

## Rules

- Compare before you believe it: after each change, both testers with several seeds, four at once. When they find something, `ONE=7` with the
  same count and seed runs that one alone.
- Before you allow a difference in a tester, find out what GSAP really does (run it), and write down why ours is better in `docs/from-gsap.md`.
- Everything has to become WebAssembly: `build.js` complains about the functions that the page calls, but a slow one inside isn't noticed.
- `sprout fmt` for `.spr` files. No dependencies.
- Say in the README what's measured and what isn't.
