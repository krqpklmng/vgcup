# VG Cup hero, version 2: the figure made of pickleballs

Date: 2026-12-07 · Status: **dropped** 2026-12-07. It was built and compared, and the court-and-rally hero was kept.
The code was removed from `vgcup/index.html`. The traced outline is kept at the end of this doc in case it's wanted later.

## Intent

A second hero for the VG Cup page, to compare with the court-and-rally hero. Thousands of small pickleballs form
a **silhouette that resembles the Vice Governor** (from the photo given: standing at the net, cap on, paddle in his left
hand). It should be the "wow" of the first three seconds, then get out of the way of the schedule.

## Decided

- **Silhouette only:** the cap, head, shoulders, short sleeves, arms and paddle carry the resemblance. No face, no photo
  shading, no jersey letters.
- **Assemble and react:** on load the balls fall in from a scattered cloud and bounce into place. Then the figure drifts
  gently (breathing). Touch or hover pushes the nearby balls away and they spring back. Scrolling toward the schedule
  breaks the figure apart and the balls drift up out of view (reversible: scroll back and it re-forms).
- **Option 1:** one `<canvas>`, hand-built physics loop (fall, bounce, spring, push), scroll read straight from `scrollY`. No library
  needed for the figure, so it still works if the CDN fails; anime.js and GSAP keep running the title and the fold.

## Approaches considered

1. **Canvas + anime.js (picked):** light, no new dependency, motion fully our own.
2. three.js: real 3D lit balls, but about 150 KB more and GPU-heavy on cheap phones.
3. tsParticles polygon mask: quick, but about 100 KB more, stock look, and no fall-and-bounce assembly.

## Design

- **Where:** same file as the court hero, switched by `?hero=figure`, so the Schedule, Scoreboard and Playoffs code is
  not copied. Once one hero is picked, the other is deleted.
- **Shape:** an SVG path hand-traced from the photo, kept in the page (the photo itself is not shipped). The balls are spread
  inside the shape with even spacing (Poisson-style), plus a thin net line in front at hip height, like the photo.
- **Balls:** a pre-drawn pickleball sprite (yellow-green with holes) in 3 sizes for depth, slight random tint. About
  1,400 on desktop, 800 on phones (scaled to the hero's area). The screen's pixel density is capped at 2.
- **Layout:** desktop puts the figure on the right half and the "VG CUP" title on the left, as now. Phones put the figure
  behind the title, a little right of center (head beside the kicker), at 72 % opacity, so the text stays readable.
- **Motion:** spring to target + damping; pointer repel radius ~70 px; breathing = slow noise offset. Assembly is
  staggered from the feet up (delay by height), with one small bounce on landing.
- **Cost:** the loop stops when the hero is off screen or the tab is hidden. `prefers-reduced-motion`: the figure is
  drawn once, already assembled, with no physics.
- **Everything else** on the page (live ticker, tabs, data from ATMOS) stays as it is.

## Left to the builder

Exact tracing detail, ball sizes and spring constants, assembly timing.

## Heads-up

The figure is meant to resemble a real public official. Confirm his office is fine with it before it goes public.

## The traced outline (kept for the record)

Photo px, 610 wide; net line at y 615. Paddle in his left hand (viewer's right).

```
M305 22C335 22 358 38 365 66L372 92L368 102C378 112 378 132 370 142C364 168 350 186 328 196L340 208C358 213 372 211 386 212C428 220 462 234 480 256C500 292 508 342 513 410C527 470 544 540 552 598C566 628 573 662 562 686L544 700L540 736C574 742 588 772 585 810C582 850 561 868 531 866C501 864 485 846 486 810C487 776 500 748 522 737L524 702C508 690 500 662 508 636L468 646L462 790L190 790L186 600L183 436C160 490 128 560 96 620C92 650 82 680 66 698C52 710 30 706 22 690C14 672 20 652 38 632C60 590 86 520 112 450L122 404C128 340 136 300 152 266C172 242 212 226 262 214L276 206C262 194 254 176 250 150C242 140 240 122 246 108L236 94L240 86C246 50 270 22 305 22Z
```
