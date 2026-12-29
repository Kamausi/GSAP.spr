# GSAP.spr

Movement for web pages, after the example of [GSAP](https://gsap.com), written in [Sprout](https://github.com/Kamausi/Sprout). It isn't GSAP, has nothing to do with GreenSock or Webflow, and holds none of their code.

It's being built. What's there so far is the part that works out every number (`gsap.spr`): movements, timelines, labels, repeats, staggers and 30 curves. The part that moves things on a page comes next.

`tests/values.mjs` builds the same random timelines here and with GSAP itself, and compares all the numbers: when somebody jumps to any time, and when it's played, stopped, turned round, started again, and made faster and slower.
