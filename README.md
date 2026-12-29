# GSAP.spr

Movement for web pages, after the example of [GSAP](https://gsap.com), written in
[Sprout](https://github.com/Kamausi/Sprout). Things slide in, cards follow each other, numbers count up, and all of it can be
stopped, turned round or played again. What you write becomes one script that needs nothing else; the program in it runs as WebAssembly.

It isn't GSAP, has nothing to do with GreenSock or Webflow, and holds none of their code.

**This is an early version.** What's there is compared with GSAP itself, number by number and in a real browser
([how it's tested](#tests)). What's still missing is [listed below](#whats-still-missing).

```html
<h1>Hello</h1>
<div class="card">one</div> <div class="card">two</div> <div class="card">three</div>
<script src="intro.spr"></script>
```

```nim
import gsap

fn start(g: gsap.Line) {
  let t = gsap.timeline(g, "duration: 0.6, ease: power3.out")
  gsap.from(t, "h1", "y: 40, opacity: 0")
  gsap.from(t, ".card", "y: 60, opacity: 0, stagger: 0.1, at: <0.2")
}

fn turn(g: gsap.Line) {
  if gsap.hovered(g, ".card") { gsap.to(g, gsap.which(g), "y: -8, duration: 0.25") }
  if gsap.left(g, ".card") { gsap.to(g, gsap.which(g), "y: 0, duration: 0.4") }
}
```

`start` says what moves. `turn` runs whenever something has happened, and answers it: no callbacks, no listeners.

## Try it

You need [Node](https://nodejs.org), and Sprout itself:

```
git clone https://github.com/Kamausi/Sprout
export PATH="$PATH:$PWD/Sprout/bin"
```

Then a page that moves takes four lines:

```
sprout new site gsap       # a folder with a page and its movements in it
cd site
sprout dev                 # shows the page, and anew whenever you save
sprout build               # makes one file: no server, nothing from the net
```

The cards above are in [examples/cards.html](examples/cards.html): in a copy of this repository, `sprout dev examples/cards.html`
shows them. For a page that's made in another way, `node build.js intro.spr intro.js` gives just the script.

## What there is

| | |
|---|---|
| `gsap.to(g, ".card", "x: 100, duration: 0.5")` | moves things from where they are to what's said. A selector says which ones, as in a style sheet |
| `gsap.from(g, "h1", "y: 60, opacity: 0")` | from what's said to where they are now. Good for entrances |
| `gsap.set(g, "#go", "text: again")` | at once |
| `gsap.timeline(g, "duration: 0.8, ease: power2")` | a line of time of its own. Movements on it come one after the other; what it says about duration, ease and stagger is meant for all of them |
| `gsap.label(t, "middle")` | a name for a time |
| `gsap.play(t)`, `pause`, `reverse`, `restart`, `seek(t, 1.5)`, `speed(t, 2.0)`, `kill` | for movements and timelines alike |
| `gsap.length(t)`, `now`, `progress`, `running`, `over` | how long it takes, where it is, how far; `over` says yes in the turn after it has ended |
| `gsap.clicked(g, "#go")`, `hovered`, `left`, `pressed`, `released`, `key(g, "Escape")`, `moved(g)`, `resized(g)` | in `turn`: what has just happened |
| `gsap.which(g)`, `gsap.all(g, ".card")` | which one it happened to; all of them, one by one. Both can stand wherever a selector can: `gsap.which(g) + " .title"` |
| `gsap.pointer_x(g)`, `pointer_y`, `width`, `height`, `scrolled` | where the pointer is, how large the window is, how far the page is scrolled |
| `gsap.calm(g)` | somebody has asked their device for less movement |

What the words can say, with commas in between (or semicolons, if there are commas in the values):

| | |
|---|---|
| `x`, `y`, `z`, `rotation`, `rotationX`, `rotationY`, `scale`, `scaleX`, `scaleY`, `skewX`, `skewY`, `opacity` | quick ones: the page needn't be laid out anew for them. `x: 50%` is half of the thing's own width |
| `autoAlpha: 0` | as `opacity`, and at 0 it can't be clicked any more |
| `width: 50%`, `background-color: teal`, `box-shadow: 0px 4px 12px rgba(0, 0, 0, 0.3)`, `--size: 4`, ... | anything that a style sheet knows |
| `[cx]: 40` | an attribute, for drawings |
| `text: 0 -> 48,210` | a number that counts up |
| `x: 0 -> 100` | from here to there |
| `x: +=50`, `-=50`, `*=2`, `random(0, 100)`, `random([10, 20, 30])` | from where it is; anything in between; one of those |
| `duration`, `delay`, `ease`, `repeat: 2` (-1: for ever), `rest` (the break between two rounds), `yoyo: true`, `paused: true`, `speed` | when and how. 0.5 seconds and `power1.out`, if nobody says anything |
| `stagger: 0.1`, `0.1 from center`, `total 1.5 from edges`, `0.05 random` | one after the other |
| `at: 2`, `+=0.5`, `-=0.5`, `<`, `<0.2`, `>`, `middle`, `middle+=1` | where on the timeline: a time; after or before its end; together with the one before it; at a label |

The curves are `none`, `power1` to `power4`, `sine`, `expo`, `circ`, `back`, `elastic`, `bounce` (each with `.in`, `.out` or `.inOut`),
`steps(5)` and `cubic-bezier(0.2, 0.8, 0.2, 1)`.

If you know GSAP: [what's called what, and what's different](docs/from-gsap.md).

## How fast it is

Milliseconds on the page's main thread (scripts, styles and layout), the middle of five rounds. The best library in each row is bold:

| | GSAP.spr | GSAP | anime.js | Motion | by hand |
|---|---:|---:|---:|---:|---:|
| 2,000 movements made | **72.3** | 95.5 | 103 | 224 | 53.4 |
| 2,000 movements, a frame | **5.35** | 11.6 | 5.97 | 9.07 | 5.32 |
| one movement of 2,000 things, a frame | 4.44 | 12.6 | **3.08** | 9.59 | 3.95 |
| colour, width and corners of 1,000, a frame | 4.45 | **3.31** | 4.85 | 4.59 | 4.36 |
| a timeline with 500 movements made | 5.55 | **2.73** | 13.1 | 28.0 | 0.60 |
| jump to another time in it | 1.01 | 1.22 | **0.73** | 1.27 | 0.78 |
| all of them (geometric mean) | **5.92** | 7.33 | 6.67 | 12.1 | 3.63 |

- **Where it's behind:** GSAP makes a long timeline twice as fast. It's also quicker with colours and widths, because it rounds them to whole numbers, so there's less to
  draw anew; GSAP.spr doesn't round. anime.js is ahead when one movement has very many things, and at jumping about.
- **Motion hands its movements to the browser**, so its scripts take next to nothing while things move (0.02 ms a frame). What it costs is in the styles. If the page is busy with
  something else, its movements go on smoothly and those of all the others here don't.
- **The script is larger:** 217 KB, 70 zipped. GSAP is 72 and 28, anime.js 51 and 20, Motion 83 and 32.
- **Not measured:** painting. The machine has no graphics card, so that would say nothing about yours.

GSAP 3.15.1, anime.js 5.1.0, Motion 15.0.3 and Sprout 0.6.2 in Chromium on a Xeon at 2.1 GHz. To run it yourself:

```
npm install --prefix ../libs gsap animejs motion esbuild
LIBS=../libs node bench/run.js 5     # needs Playwright
```

## Tests

```
npm install --prefix ../gsap gsap
GSAP=../gsap node tests/values.mjs     # random timelines, against GSAP itself: every number, at any time, also when they're stopped, turned round, made faster
GSAP=../gsap node tests/page.mjs       # random movements of a page in Chromium, against GSAP itself: what the browser shows in the end (needs Playwright)
```

GSAP is only run there, as it's published, to compare what comes out. It isn't open source, and nothing of it is in here.

## What's still missing

Movement that follows scrolling, text that comes in letter by letter, several steps in one movement (`0 -> 100 -> 50`), paths, dragging,
and things that move from one place in the page to another.

## Licence

MIT. GSAP is a trademark of Webflow, Inc.; this project has nothing to do with them.
