# If you know GSAP

| GSAP | GSAP.spr |
|---|---|
| `gsap.to(".card", { x: 100, duration: 1 })` | `gsap.to(g, ".card", "x: 100, duration: 1")` |
| `gsap.fromTo("h1", { x: 0 }, { x: 100 })` | `gsap.to(g, "h1", "x: 0 -> 100")` |
| `gsap.timeline({ defaults: { duration: 1 } })` | `gsap.timeline(g, "duration: 1")` |
| `tl.to("h1", { x: 100 }, "-=0.5")` | `gsap.to(t, "h1", "x: 100, at: -=0.5")` |
| `tl.addLabel("middle")` | `gsap.label(t, "middle")` |
| `stagger: { each: 0.1, from: "center" }` | `stagger: 0.1 from center` |
| `stagger: { amount: 1.5, from: "edges" }` | `stagger: total 1.5 from edges` |
| `ease: "elastic.out(1, 0.3)"` | `ease: elastic.out(1, 0.3)` |
| `repeatDelay: 1` | `rest: 1` (the long name works too) |
| `tl.timeScale(2)` | `gsap.speed(t, 2.0)` |
| `tl.time(1.5)` | `gsap.seek(t, 1.5)` |
| `onComplete: () => { ... }` | in `turn`: `if gsap.over(t) { ... }` |
| `button.addEventListener("click", ...)` | in `turn`: `if gsap.clicked(g, "#button") { ... }` |
| `gsap.utils.toArray(".card")` | `gsap.all(g, ".card")` |
| `gsap.to(counter, { value: 100, onUpdate: ... })` | `gsap.to(g, "#counter", "text: 0 -> 100")` |

## What's different on purpose

The numbers are the same ones (the tests compare them), but for these:

- **Afterwards, the page's own style holds again.** When a `from` has ended, or something is back where it was, GSAP.spr takes away what it has
  written, a fifth of a second later. So a card that has come in still follows `.card:hover` in your style sheet, and a width of 50% is still 50% when the
  window changes. In GSAP that takes `clearProps`.
- **Before a movement begins, too.** If you go back to a time before it, a list is as tall as what's in it, and letters have the colour of what's
  around them. In GSAP they keep the numbers that were measured when the movement began.
- **Percent stay percent.** From `200px` to `50%`, the browser is told both parts (`calc(...)`), so it's also right when the window changes
  halfway. It's the same with `x: 50%`: GSAP turns the pixels where it begins into percent first.
- **Lengths aren't rounded.** GSAP rounds widths, heights and so on to whole pixels while they move (`autoRound`).
- **Colours keep their hue.** From or to `transparent`, GSAP goes by way of black.
- **What can't be below 0 stops there.** `width: 0, ease: back.in` goes below 0 for a moment. Browsers ignore a width like that, and in GSAP
  the last one before it stays.
- **Speed and direction are two things.** `speed(t, 2.0)` on a line that goes backwards goes backwards twice as fast. `timeScale(2)` turns it forward.
- **`reverse` at the very beginning does nothing.** In GSAP the line jumps to its end and comes back from there.
- **`expo` begins and ends exactly.** Its curve is up to 0.7% away from GSAP's.
- **When two lines move the same thing at the same time**, the one that began last does. In GSAP it depends on which one is drawn last.
