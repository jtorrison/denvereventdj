# Denver Event DJ — Motion Design System

Version 0.2 (implemented on the homepage prototype) · 2 Dec 2026
Scope: denvereventdj.com (static HTML/CSS/JS on GitHub Pages). No framework, no build step.
Stack: **GSAP 3.15.x + ScrollTrigger**, **Lenis 1.3.x**, plain CSS. All self-hosted.

> This is a system, not a list of effects. Every animation on the site should be expressible
> with the tokens and patterns below. If something can't be, it probably shouldn't ship.

---

## 0. As built (2 Dec 2026): read this first

The homepage prototype implements this system. Where the build differs from the
original v0.1 proposal below, **the build wins**, and these notes say why.

**Files**

| File | Role |
|---|---|
| `assets/css/system.css` | Tokens, type scale, themes, components, pre-reveal states, reduced-motion tier. Everything scoped under `body.ds` |
| `assets/js/motion.js` | The engine. Declarative `data-*` API (list at the top of the file) |
| `assets/js/vendor/gsap.min.js`, `ScrollTrigger.min.js` | GSAP **3.15.1** (npm, unmodified) |
| `assets/js/vendor/lenis.min.js` | Lenis **1.3.30** (npm, unmodified) |
| `assets/js/review-panel.js` | Local-only review switcher (loads only on localhost) |
| Inline `<head>` boot script (index.html) | Sets `js`, `motion`, `hero-classic` / `hero-cinematic`, `story-off`, `force-reduce` before first paint |

**Adopting the system on another page:** add `class="ds"` to `<body>`, the boot script,
`system.css`, `motion.js`, then the `data-*` attributes. No per-page JavaScript.

**Changes from the v0.1 proposal, and why**

1. **GSAP, ScrollTrigger and Lenis load after the `load` event** (+ idle callback), not
   with `defer`. Measured: anything competing with the hero photo on slow 4G costs LCP
   (see DESIGN_PLAN §2). Consequence: nothing above the fold may depend on GSAP.
2. **The hero intro is pure CSS** (`dsSettle`, `dsLineUp`, `dsFadeUp` keyframes under
   `html.motion.hero-cinematic`), so it runs on first paint with no JS dependency. The rotating
   word's mask roll uses the Web Animations API. GSAP only adds the scroll drift later.
3. **No failsafe timer.** Pre-reveal states apply only under `html.motion-ready`, which
   motion.js sets *after* GSAP is running, and anything already on screen at that moment is
   marked `.is-in` and never hidden. So a failed script download can't hide content, and
   nothing flashes.
4. **Reveal start `top 88%`** (proposal: 85%; SoundHound: 60%).
5. **Lenis `lerp: 0.09`**, desktop fine pointers only; `syncTouch: false`. Matches the
   reference wiring exactly (ticker-driven `raf`, `lagSmoothing(0)`,
   `on('scroll', ScrollTrigger.update)`).
6. **Pinned story is created first**, before every other trigger. Found in testing: created
   last, its pin spacing pushed every trigger below it ~3 screens late, and the candlelight
   and night sections rendered cream-on-ivory. Then `ScrollTrigger.sort()` + `refresh()`.
7. **"#top" links:** Lenis can't scroll to the sticky nav (its position is always "here"),
   and neither could the browser. That was a pre-existing bug on every page. motion.js
   handles it under Lenis; `script.js` now fixes it everywhere else.
8. **Arrow swap is applied by JS** to any link or button ending in "→", except
   `[data-ga-event]` elements without a `data-ga-label` (their GA label is their text, which
   must not change). Verified: `call_tap` still reports "☎ Call or Text Josh".
9. **No `backdrop-filter` on the nav** in the system (solid ivory). It read as muddy grey
   over the dark hero and is costly on mid-range phones.

**Measured (local Lighthouse 12, mobile = Moto G Power / slow 4G simulated, GA blocked)**

| Build | Mobile (median of 5) | Desktop | LCP (mobile) | CLS |
|---|---|---|---|---|
| Live site (baseline) | 86 | 99 | 3.93 s | 0 |
| Phase 0 (performance only) | 98 | 100 | 2.48 s | 0 |
| Full prototype (system + motion + story) | 96 | 100 | 2.73 s | 0 |

The prototype's 2-point cost is mostly `system.css` as a second render-blocking request
(FCP 1.06 → 1.35 s). Merging it into `styles.css` at site-wide rollout recovers most of it.

---

## 1. Principles

1. **Motion follows the night.** The site tells the story of an event: calm and composed at the
   start, warmer and more energetic toward the dance floor. Motion intensity rises with it.
   Ceremony sections use slow fades. Dance-floor sections earn the bigger moves.
2. **Confident, not busy.** One primary movement per element. No bouncing, spinning, elastic
   or back eases on content. No cursor followers, magnetic buttons, or text scrambles.
3. **Scroll is the user's.** Lenis adds weight to wheel scrolling only. We never snap, never
   hijack direction, and never block scrolling. Pinned sections always progress 1:1 with input.
4. **Content first.** Text and CTAs are visible without JavaScript. Motion is an enhancement
   layered on top, never a gate. The LCP image and hero headline are painted on first frame.
5. **Transform and opacity only** (plus `clip-path` for masks). Never animate layout
   properties (width, height, top, margin, padding, font-size).
6. **Reduced motion is a first-class design, not an off switch.** (See §8.)
7. **Touch devices get native scrolling** and a simpler choreography (§9).

---

## 2. Reference findings this system is calibrated against

Inspected live on soundhound.com, 1 Dec 2026, in the browser pane (JS globals, script bundles,
CSS bundles, live ScrollTrigger instances). **Confirmed** means read directly from the running
page or its bundles. **Inferred** means a reasonable reading that isn't directly proven.

| Finding | Status |
|---|---|
| Webflow site (`data-wf-site`, `w-mod-js`), jQuery 3.5.1 (Webflow default) | Confirmed |
| GSAP **3.15.0**, ScrollTrigger 3.15.0, ScrollToPlugin | Confirmed (`gsap.version`) |
| Lenis **1.3.23** | Confirmed (`window.lenisVersion`) |
| Swiper (carousels), Tippy + Popper (tooltips) | Confirmed (script URLs) |
| Custom motion code in a `baunfire` namespace, served from `webflow-soundhoundai.pages.dev` | Confirmed. That the agency Baunfire built it is inferred from the namespace |
| Lenis init: `new Lenis({ anchors: true })`, otherwise all defaults: `lerp 0.1`, `smoothWheel true`, `syncTouch false`, `wheelMultiplier 1` | Confirmed (bundle source + live `__lenis.options`) |
| Lenis driven by GSAP ticker: `gsap.ticker.add(t => lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)`, `lenis.on('scroll', ScrollTrigger.update)` | Confirmed (bundle source) |
| `history.scrollRestoration = 'manual'` | Confirmed (inline script) |
| Reveal trigger default `start: "top 60%"`, play-once | Confirmed (`baunfire.anim.start`, live triggers) |
| JS eases: `power1.out`, `power1.inOut`, `power2.out`, `power2.inOut`, `back.out(2)` (CTA pop only), `none` (scrubs, progress wipes) | Confirmed |
| JS durations cluster at .3 / .45 / .6 / .7 / .8 / 1 / 1.2 / 1.4 / 1.6 / 2 s | Confirmed |
| CSS easing: `cubic-bezier(.4,0,.2,1)` ×87, `cubic-bezier(0,0,.2,1)` ×51; durations `.3s` ×51, `.5s` ×49 | Confirmed (counted in CSS bundles) |
| Scroll-scrubbed media: video frame tweens from a tilted, offset state to `translate(0,0) rotateX(0) scale(1)`, `scrub: 1`, `start "top 50%"`, `end "bottom 90%"`, `ease power1.out`; video plays only while its section is active | Confirmed |
| Clip-path wipes `inset(0 100% 0 0) → inset(0 0% 0 0)`, `ease: none`, as tab progress | Confirmed |
| Stat counters: tween 0 → `data-amount`, `0.8s power1.inOut`, once, at `top 60%`, locale-formatted | Confirmed |
| Staggers expressed as total `amount: .8` rather than per-item | Confirmed |
| Ambient loops paused when off-screen via ScrollTrigger | Confirmed |
| Nav: `nav-scrolled` past 20 px; `nav-scrolling-down` / `nav-scrolling-up` direction classes; desktop mega-menu only under `gsap.matchMedia("(min-width: 992px)")` with a 200 ms hover-intent close delay | Confirmed |
| Mobile: touch devices keep native scroll (`syncTouch: false`); 6 ScrollTriggers on desktop vs 4 at 375 px (breakpoints 768/992/1200 and `(hover: none)`) | Confirmed |
| No `prefers-reduced-motion` handling found in the CSS or JS bundles inspected | Confirmed absence in those bundles. **We will do better here.** |
| Exact on-screen frame timing / scroll recordings | Not captured yet. Planned for the Playwright verification pass |

**Takeaways we adopt:** the Lenis + GSAP ticker wiring, light default inertia, native touch,
`once` reveals, stagger-by-amount, scrubbed media with modest transforms, linear wipes for
progress, pausing off-screen loops, direction-aware nav, breakpoint-scoped choreography.

**What we deliberately do differently:** earlier reveal trigger (`top 85%`, not `top 60%`, so
pages never look empty mid-scroll), no `back.out` overshoot anywhere, a full reduced-motion
tier, and a stricter JS budget, since our site has no framework overhead to hide behind.

---

## 3. Tokens

### 3.1 Duration

| Token | Seconds | Use |
|---|---|---|
| `--dur-instant` / `dur.instant` | 0.15 | Focus rings, pressed states |
| `--dur-fast` / `dur.fast` | 0.3 | Colour/border hovers, nav state |
| `--dur-base` / `dur.base` | 0.6 | Button fills, arrow swaps, small reveals |
| `--dur-slow` / `dur.slow` | 0.9 | Default content reveal |
| `--dur-slower` / `dur.slower` | 1.2 | Image mask reveals, hero headline |
| `--dur-cinematic` / `dur.cinematic` | 1.6 | Hero image settle, signature transitions (non-scrubbed parts) |

### 3.2 Easing

| Token | CSS | GSAP equivalent | Use |
|---|---|---|---|
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` | `power3.out` | Default for entrances and reveals |
| `--ease-out-expo` | `cubic-bezier(.16,1,.3,1)` | `expo.out` | Masks and image reveals. The "expensive" feel |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` | `power2.inOut` | State changes, rotating text, crossfades |
| `--ease-standard` | `cubic-bezier(.4,0,.2,1)` | `power1.inOut` | UI hovers (the SoundHound CSS default) |
| — | `linear` | `none` | Anything scrubbed by scroll; progress bars |

No `back`, `elastic` or `bounce` eases anywhere.

### 3.3 Distance and scale

| Token | Value | Use |
|---|---|---|
| `--rise-sm` | 12px | Small UI, list items |
| `--rise` | 28px | Default content reveal |
| `--rise-lg` | 48px | Section headings (desktop only) |
| `--zoom-settle` | 1.08 → 1 | Hero image settle |
| `--zoom-reveal` | 1.18 → 1 | Image inside a mask reveal |
| `--zoom-hover` | 1 → 1.04 | Card image hover |
| Parallax | `yPercent` ±6 to ±12 | Never more than 12 % of element height |

### 3.4 Stagger

Express as **total amount**, not per-item, so long lists don't drag:
`stagger: { amount: 0.3 }` for 3–4 items, `{ amount: 0.45 }` for 5+. Cap at 0.6.

### 3.5 Scroll

| Setting | Value | Why |
|---|---|---|
| Lenis `lerp` | **0.09** | A hair heavier than SoundHound's default 0.1, for the "weighted" feel without lag. Tune between 0.08 and 0.1 in review, never below 0.07 |
| `smoothWheel` | `true` | Desktop wheel/trackpad only |
| `syncTouch` | `false` | Native momentum on phones and tablets |
| `wheelMultiplier` | `1` | Never amplify input |
| `anchors` | `{ offset: -96 }` | Smooth in-page anchors that clear the sticky nav |
| Reveal `start` | `"top 85%"` | Content appears as it enters, not after |
| Scrub | `true` for parallax; `0.6` for image transforms; `0.8` for the pinned signature | Higher values feel floaty |

### 3.6 CSS custom properties (drop into `:root`)

```css
:root {
  --dur-instant: .15s; --dur-fast: .3s; --dur-base: .6s;
  --dur-slow: .9s; --dur-slower: 1.2s; --dur-cinematic: 1.6s;
  --ease-out: cubic-bezier(.22,1,.36,1);
  --ease-out-expo: cubic-bezier(.16,1,.3,1);
  --ease-in-out: cubic-bezier(.65,0,.35,1);
  --ease-standard: cubic-bezier(.4,0,.2,1);
  --rise-sm: 12px; --rise: 28px; --rise-lg: 48px;
}
```

---

## 4. Architecture

```
/assets/js/vendor/gsap.min.js            (3.15.x, pinned, self-hosted)
/assets/js/vendor/ScrollTrigger.min.js   (3.15.x)
/assets/js/vendor/lenis.min.js           (1.3.x, pinned)
/assets/js/motion.js                     (our system, ~4–6 KB gz target)
/assets/css/lenis.css                    (Lenis's recommended rules, or inlined into styles.css)
```

- All four scripts load with `defer` at the end of `<head>` (after `styles.css`) on pages that
  use motion. The existing `script.js` (form, GA events, nav toggle, sticky CTA) stays and keeps
  working whether or not motion loads.
- Same `?v=YYYYMMDD` cache-busting convention the site already uses.
- No CDN for libraries. Self-hosting avoids an extra connection and a third-party dependency.
- **Declarative API.** Pages opt in with `data-*` attributes. `motion.js` scans once and wires
  everything up. No per-page JS.
- Everything is created inside `gsap.matchMedia()` so it reverts cleanly on breakpoint change
  and on reduced-motion change.

### 4.1 Approximate JS budget

| File | Gzipped (approx., to be measured) |
|---|---|
| gsap core | ~28 KB |
| ScrollTrigger | ~18 KB |
| Lenis | ~5 KB |
| motion.js | ≤ 6 KB |
| **Total added** | **≤ 57 KB** |

Initialisation must add **< 30 ms** of main-thread work on a mid-range phone (measured with a
Lighthouse mobile trace). ScrollTriggers below the fold are created in `requestIdleCallback`.

### 4.2 Progressive-enhancement contract

1. A tiny inline `<head>` script adds `html.js`, and `html.motion` when
   `prefers-reduced-motion: no-preference`.
2. CSS sets pre-reveal states **only** under `html.motion` and **never** on the hero H1, hero
   image or anything above the fold on load.
3. A failsafe: if `motion.js` hasn't set `html.motion-ready` within 2.5 s, an inline timeout
   removes `html.motion` so nothing stays hidden.
4. With JS off, the page renders exactly as content.

```html
<script>
  (function(d){var h=d.documentElement;h.classList.add('js');
  if(matchMedia('(prefers-reduced-motion: no-preference)').matches){h.classList.add('motion');
  setTimeout(function(){if(!h.classList.contains('motion-ready'))h.classList.remove('motion')},2500)}})(document);
</script>
```

---

## 5. Core setup (`motion.js` skeleton)

```js
// motion.js — Denver Event DJ motion system
(() => {
  const html = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger) return;          // libraries failed → content stays static
  gsap.registerPlugin(ScrollTrigger);

  const DUR  = { instant:.15, fast:.3, base:.6, slow:.9, slower:1.2, cinematic:1.6 };
  const EASE = { out:'power3.out', expo:'expo.out', inOut:'power2.inOut', std:'power1.inOut' };
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  history.scrollRestoration = 'manual';

  // ── Smooth scroll: desktop pointer devices only, never under reduced motion ──
  let lenis = null;
  const mm = gsap.matchMedia();
  mm.add({
    desktop: '(min-width: 900px) and (hover: hover) and (pointer: fine)',
    reduce:  '(prefers-reduced-motion: reduce)',
  }, (ctx) => {
    const { desktop, reduce } = ctx.conditions;
    if (desktop && !reduce && window.Lenis) {
      lenis = new Lenis({ lerp: .09, smoothWheel: true, syncTouch: false,
                          wheelMultiplier: 1, anchors: { offset: -96 } });
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      return () => { gsap.ticker.remove(tick); lenis.destroy(); lenis = null; };
    }
  });

  // ── Pattern registry (each returns nothing; created inside matchMedia) ──
  mm.add({ motion: '(prefers-reduced-motion: no-preference)',
           desktop: '(min-width: 900px)' }, (ctx) => {
    if (!ctx.conditions.motion) return;
    reveals(); staggers(); masks(); counters();
    if (ctx.conditions.desktop) { parallax(); scrubImages(); signature(); themeShift(); }
    else { signatureMobile(); }
    requestAnimationFrame(() => html.classList.add('motion-ready'));
  });

  // Recalculate once fonts and late images settle (prevents trigger drift)
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  // Expose for modal / menu code that needs to pause scrolling
  window.DEDJMotion = { stop: () => lenis?.stop(), start: () => lenis?.start() };

  /* pattern functions defined in §6 */
})();
```

Rules:
- Mobile menu open → `DEDJMotion.stop()`; close → `start()`. Any scrollable overlay gets
  `data-lenis-prevent`.
- No `ScrollTrigger.normalizeScroll()`; it fights native touch scrolling.
- Create triggers in document order (top to bottom), which ScrollTrigger needs for correct pin
  spacing.

---

## 6. Pattern library

Each pattern lists: **attribute API → behaviour → spec → mobile → reduced motion**.

### 6.1 Reveal — `data-reveal`

Default entrance for headings, paragraphs, quotes, CTAs.

```html
<h2 data-reveal>…</h2>
<p data-reveal data-reveal-delay=".1">…</p>
```
```css
html.motion [data-reveal]:not(.is-in) { opacity: 0; transform: translateY(var(--rise)); }
```
```js
function reveals() {
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 85%', once: true,
    onEnter: (els) => gsap.to(els, {
      opacity: 1, y: 0, duration: DUR.slow, ease: EASE.out,
      stagger: { amount: Math.min(.3, els.length * .08) },
      delay: (i, el) => +el.dataset.revealDelay || 0,
      onComplete() { els.forEach(e => e.classList.add('is-in')); gsap.set(els, { clearProps: 'transform' }); }
    })
  });
}
```
Mobile: same, `--rise` reduced to 16 px. Reduced motion: no pre-state; content is simply there.

### 6.2 Staggered group — `data-stagger`

Children enter in sequence (service cards, review cards, stats, guide cards).

```html
<div class="cards" data-stagger> <a class="card">…</a> … </div>
```
Spec: children `y: var(--rise) → 0`, `opacity 0 → 1`, `DUR.slow`, `EASE.out`,
`stagger: { amount: .3 }` (≤4 items) / `.45` (5+), trigger the parent at `top 80%`, once.
Mobile: amount halved. Reduced: static.

### 6.3 Image mask reveal — `data-mask`

The signature "art-directed" image entrance: the frame opens like a curtain while the
photo inside settles from a slight zoom.

```html
<figure class="frame" data-mask="up"> <img …> </figure>   <!-- up | left | center -->
```
```js
// frame: clip-path inset(100% 0 0 0) → inset(0 0 0 0)   (up)
// img:   scale 1.18 → 1
gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
  .fromTo(el,  { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: DUR.slower, ease: EASE.expo })
  .fromTo(img, { scale: 1.18 }, { scale: 1, duration: DUR.cinematic, ease: EASE.expo }, 0);
```
`center` variant: `inset(12% 12% 12% 12%) → inset(0)`. Mobile: `up` only, `DUR.slow`.
Reduced: image shown, no mask.
Never on the LCP image. Images below the fold keep `loading="lazy"`. The reveal waits for
`img.decode()` so we never wipe open on an empty frame.

### 6.4 Scroll-scrubbed image — `data-scrub="zoom|drift|tilt"`

Image transforms tied directly to scroll position while the frame crosses the viewport.

| Variant | Inner image | Use |
|---|---|---|
| `zoom` | `scale 1.12 → 1` | Wide venue/landscape shots |
| `drift` | `yPercent -8 → 8` (image is 116 % tall) | Portrait photos in tall frames |
| `tilt` | frame `rotateX(8deg) scale(.94) → rotateX(0) scale(1)` with `perspective: 1200px` | Video players. The SoundHound "unfold" adapted |

Spec: `scrub: 0.6`, `start 'top bottom'`, `end 'bottom top'` (`tilt`: `'top 85%' → 'top 35%'`),
`ease: 'none'`. Desktop only. Mobile and reduced: static image, no transform.

### 6.5 Layered parallax — `data-parallax="0.1"`

Value = fraction of viewport height to travel (−0.12 to 0.12). Use for one or two decorative
layers per section (a secondary photo, a gold hairline, a large faint numeral), never for body
text.
```js
gsap.to(el, { yPercent: -100 * speed, ease: 'none',
  scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
```
Desktop only. Max three parallax elements visible at once.

### 6.6 Animated statistic — `data-count`

```html
<span class="stat-num" data-count="15" data-suffix="+">15+</span>
<span class="stat-num" data-count="5.0" data-decimals="1">5.0</span>
```
Spec: the HTML always contains the final value (SEO, no-JS, screen readers). JS sets the
visible text to 0 only if the element is below the fold at init, then tweens to the target
on entry: `duration 1.2`, `ease: power2.out` (decelerates into the number), once,
`start 'top 90%'`, tabular numerals (`font-variant-numeric: tabular-nums`) to prevent jitter.
`aria-label` holds the final value; the ticking text is `aria-hidden`.
If the strip is already in view on load (likely on desktop), the count starts 0.4 s after the
hero headline finishes. Reduced motion: final number, no count.

### 6.7 Interactive service card — `.service-card`

Hover and focus share one state (`:hover, :focus-visible`), CSS only:

| Layer | Rest | Active | Timing |
|---|---|---|---|
| Image / video | `scale(1)` | `scale(1.04)` | `--dur-slower` `--ease-out` |
| Scrim gradient | 55 % | 70 % at base, for legibility | `--dur-base` |
| Title | `translateY(0)` | `translateY(-4px)` | `--dur-base` `--ease-out` |
| Supporting line | `opacity .8` | `1` | `--dur-fast` |
| Arrow | see 6.8 | swap | `--dur-base` |
| Hairline (gold, bottom) | `scaleX(0)` origin left | `scaleX(1)` | `--dur-slow` `--ease-out-expo` |

Replaces the current `translateY(-4px)` lift + heavy shadow. Whole card stays one `<a>`.
Touch devices: no hover state; `:active` dims the scrim 5 % for tap feedback. The existing
in-view autoplay for the card video stays (it's already correct and reduced-motion aware).

### 6.8 Buttons and arrows

**Primary (`.btn-primary`, gold):** a darker gold fill wipes in from the left on hover via a
`::before` with `transform: scaleX(0 → 1)`, `transform-origin: left` (and `right` on leave, so
it exits forward). `--dur-base` `--ease-out-expo`. Text colour unchanged (contrast stays
≥ 4.5:1 in both states; verify with the existing `--text` on `--gold-btn` / `--gold-lt`).

**Ghost (`.btn-ghost`):** 1 px border; on hover the border colour moves to gold and the
background fills to 6 % ivory. `--dur-fast`.

**Arrow swap (`.arrow`)** on every "→" CTA and card: the arrow is wrapped in a 1 em
`overflow: hidden` box containing two arrows. On hover, arrow A slides out to `translateX(100%)`
while arrow B slides in from `-100%`. `--dur-base` `--ease-out-expo`, 40 ms offset. The glyph
stays real text (or an inline SVG with `aria-hidden`), so the accessible name doesn't change.

**Pressed:** `scale(.98)`, `--dur-instant`. **Focus:** 2 px gold outline, 3 px offset, never
removed.

No magnetic pull, no ripple, no glow.

### 6.9 Scroll-responsive navigation — `nav`

| State | Trigger | Visual |
|---|---|---|
| `at-top` | `scrollY ≤ 40` | Current look (ivory nav under the gold phone bar) |
| `is-scrolled` | `scrollY > 40` | Phone bar collapses (`translateY(-100%)`); nav gains 1 px bottom hairline and 96 % ivory background; logo scales to 0.88 |
| `is-hidden` | Scrolling down and `scrollY > 1.2 × viewport` | `translateY(-100%)`, `--dur-base` `--ease-in-out` |
| visible again | Any upward scroll ≥ 8 px, focus inside nav, or mobile menu open | `translateY(0)` |

Direction comes from Lenis's `direction` on desktop and `scrollY` deltas on touch (passive
listener, rAF-throttled). It replaces the current unthrottled `scroll` listener in `script.js`.
`backdrop-filter` is deliberately avoided (costly on mid-range Android).
Mobile sticky CTA bar keeps its current logic (hidden until past the hero) and gains a
`--dur-base` slide-up instead of an instant toggle.

### 6.10 Coordinated section transitions — `data-theme`

The page's background moves through four tones as you scroll, so the homepage reads as
daylight → golden hour → candlelight → night.

| Theme | `--page-bg` | `--page-ink` |
|---|---|---|
| `day` | `#faf8f4` (existing `--bg`) | `#1a1512` |
| `golden` | `#f1ece3` (existing `--surface`) | `#1a1512` |
| `candle` | `#2a2119` | `#f5efe4` |
| `night` | `#0f0d0b` | `#f5efe4` |

Each `section[data-theme]` gets a ScrollTrigger (`start 'top 55%'`, `end 'bottom 55%'`) that
tweens `body`'s two custom properties over `--dur-slow` with `--ease-in-out` (`onEnter` /
`onEnterBack`). Colour is the one non-transform property we animate. It's a single
paint-only change on `body` and is cheap. All text/background pairs must pass WCAG AA in every
theme; gold text on dark themes uses `--gold-lt` (`#d6ae66`).

Alongside the tone shift, the outgoing section's content fades to 0.5 opacity over its last
15 % (scrubbed), and the incoming heading uses `--rise-lg`. That's the whole "transition". No
wipes between ordinary sections.

Without JS or under reduced motion, each section simply carries its own background colour.

### 6.11 Rotating hero term — `.rotating-text`

Upgrade the current 500 ms opacity fade to a vertical mask roll: outgoing word
`yPercent 0 → -100`, incoming `100 → 0`, `--dur-base` `--ease-in-out`, inside an
`overflow: hidden` line box sized to the longest term (no layout shift). Same 2.8 s cadence.
**Recommendation:** stop after one full cycle, landing on "Wedding DJ". Moving content
that runs longer than 5 seconds needs a pause control under WCAG 2.2.2, and a single cycle
avoids that. (Needs your approval; it changes existing behaviour.)

### 6.12 Video behaviour

- Muted loops: play only while ≥ 25 % visible (existing logic); pause off-screen.
- Videos inside scrubbed/pinned stages: play `onToggle` active, pause otherwise.
- Never autoplay sound. Unmuted videos keep native controls and `preload="none"`.
- Every video has a poster. Under reduced motion, poster only, no autoplay (existing rule kept).

---

## 7. Signature pattern — "The Night, in Four Movements" (`data-signature`)

The one cinematic, scroll-driven sequence. Full design in `DESIGN_PLAN.md` §5.3. Technical spec:

**Desktop (≥ 900 px, fine pointer, motion allowed)**
- Section pinned with `pin: true`, `end: '+=300%'` (three viewport-heights of travel for four
  moments), `scrub: 0.8`, `anticipatePin: 1`. `pinSpacing` on.
- Left: sticky caption column. Right: a 4:5 (portrait) or 16:10 (landscape) media stage.
- Timeline with labels `ceremony`, `cocktail`, `reception`, `dancefloor`; each transition takes
  0.25 of the timeline:
  - Incoming media layer: `clipPath inset(100% 0 0 0) → inset(0)`, inner `scale 1.15 → 1`.
  - Outgoing layer: `scale 1 → 1.05`, `opacity 1 → .6` (it stays underneath; no white flash).
  - Captions: outgoing `y 0 → -24, opacity → 0`; incoming `y 24 → 0, opacity → 1`.
  - Progress rail: gold line `scaleY` 0 → 1 across the whole pin, `ease: none`, with four
    ticks that fill as each label passes.
  - Background theme moves day → golden → candle → night in step (§6.10).
- The dance-floor moment is a muted video loop that plays only while that label is active.
- **No snapping.** Scroll stays continuous and fully under the user's control.
- Keyboard: every moment's text is in the DOM in order. Tab/arrow scrolling progresses
  normally. A visually hidden "Skip the story" link jumps past the pin.

**Mobile / tablet touch (< 900 px or coarse pointer)**
- No pin. Four stacked full-width chapters, each with a `data-mask="up"` image reveal, caption
  reveal and a small "01 / 04" index. Native scroll. Video only on the dance-floor chapter,
  in-view autoplay as elsewhere.

**Reduced motion**
- Four-up static grid (2×2 on tablet, stacked on phone). Posters instead of video.

**Budget:** one pinned section per page, maximum. All four stage images lazy-load with
`fetchpriority="low"`, except the first, which loads when the section is within 1.5 viewports
(IntersectionObserver `rootMargin`).

---

## 8. Reduced motion (three tiers)

| Tier | Condition | Behaviour |
|---|---|---|
| Full | `no-preference`, desktop fine pointer | Everything in this document |
| Touch | `no-preference`, touch or < 900 px | Native scroll, reveals, staggers, masks, counters, simplified signature. No parallax, scrub, pin, theme tweening (themes become static section colours) |
| Reduced | `prefers-reduced-motion: reduce` | No Lenis, no transforms, no counters, no rotating text, no autoplay. Hover states keep colour changes only. Instant opacity crossfades (≤ `--dur-fast`) are allowed for state feedback |

Implemented through `gsap.matchMedia()` conditions so a live OS setting change reverts and
rebuilds without reload, plus a CSS `@media (prefers-reduced-motion: reduce)` block that zeroes
transitions on `transform`.

---

## 9. Mobile rules

- **Native touch scroll always.** Lenis is never instantiated on touch.
- No pinning, no scrub, no parallax below 900 px.
- Reveal distance 16 px; durations × 0.85.
- Respect the dynamic toolbar: use `svh`/`dvh` units for full-height sections and avoid
  triggers keyed to `100vh`.
- Thumb zone: the sticky bottom CTA bar stays and must never be covered by an animation.
- Test on a real mid-range Android (or Lighthouse's Moto G Power profile) as well as iPhone.

---

## 10. Performance rules

1. Animate `transform`, `opacity`, `clip-path`; tween colour only on the single `body` theme
   property.
2. `will-change` only during an active tween (set by GSAP automatically with `force3D`, or
   toggled in `onStart`/`onComplete`). Never globally in CSS.
3. No `transform`/`will-change` on ancestors of pinned elements (it breaks `position: fixed`).
4. No `content-visibility: auto` on sections that contain triggers (it breaks position maths).
5. `once: true` on every one-shot reveal so triggers are garbage-collected.
6. Off-screen loops paused (videos, ambient tweens).
7. Images: explicit `width`/`height` or `aspect-ratio` on every frame, so CLS stays 0 while masks
   run.
8. The LCP element is never hidden, masked, or opacity-animated.
9. Budget gates (CI-style, checked every build): mobile Lighthouse performance ≥ 90 (median of
   5), LCP ≤ 2.5 s, CLS ≤ 0.02, TBT ≤ 150 ms, added JS ≤ 60 KB gz.

---

## 11. QA checklist (per pattern, per page)

- [ ] Content readable with JS disabled
- [ ] Content readable with `motion.js` blocked (failsafe un-hides within 2.5 s)
- [ ] Reduced-motion emulation: no transforms, no autoplay, no counters
- [ ] Keyboard: focus visible, nav reappears on focus, skip link past the pinned section
- [ ] Resize desktop ↔ tablet ↔ mobile without reload: no stuck states (matchMedia revert)
- [ ] Fast scroll (fling) through every section: no half-finished reveals (`fastScrollEnd`
      only if needed)
- [ ] Back/forward navigation restores position correctly (`scrollRestoration` manual + Lenis)
- [ ] Anchor links and `/contact/?event_type=…` deep links land correctly under the nav
- [ ] 60 fps in a Chrome Performance trace on a 4× CPU throttle during the signature section
- [ ] Lighthouse budgets in §10 met

---

## 12. Sources

- GSAP 3.13 release (all plugins free, including commercial use): https://gsap.com/blog/3-13/
- ScrollTrigger docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- gsap.matchMedia docs: https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/
- Lenis (options, GSAP integration, limitations, reduced motion): https://github.com/darkroomengineering/lenis
- soundhound.com live bundles inspected 1 Dec 2026: `webflow-soundhoundai.pages.dev/assets/js/bundles/core.min.js?v=8`,
  `custom.min.js?v=8`, `assets/css/bundles/styles.css?v=8`, plus the Webflow shared CSS
