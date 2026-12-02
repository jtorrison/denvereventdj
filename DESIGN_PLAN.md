# Denver Event DJ — Design & Implementation Plan

Version 0.2 · 2 Dec 2026 · branch `motion-redesign` (not pushed, not deployed)
Companion to `MOTION_SYSTEM.md` and `PROTOTYPE_REVIEW.md`.

> **Status, 2 Dec 2026.** Phase 0 (performance) is done and committed. The design
> and motion system and the homepage prototype are built and ready for local review
> (`PROTOTYPE_REVIEW.md`). Decisions from Josh on 1 Dec: keep GA4 loading as it is;
> keep the existing hero animations available for side-by-side comparison; the
> "four moments" story section is an option, not a requirement; local preview only,
> no new hosting; no community skills or extra libraries.

**Goal:** elevate denvereventdj.com into an art-directed, agency-grade experience with
SoundHound-level interaction quality, while keeping every word of copy, every URL, all SEO
metadata, the booking flow and the brand. And get mobile performance **up** from today's
baseline to **≥ 90**, not just hold it.

---

## 1. Audit — what exists today

> **Limit of this audit:** I could not open the source repository. Folder access on your Mac
> was declined and no GitHub account is linked to this session. Everything below comes from the
> **production build** as served, read in the browser (HTML, `styles.css`, `script.js`, headers,
> sitemap). For a hand-written static site that's nearly the same thing, but anything in the
> repo that isn't published is unverified (CI workflows, scripts, source images, branches).

### 1.1 Framework and dependencies

| Item | Finding |
|---|---|
| Framework | **None.** Hand-authored static HTML, one shared `styles.css` (~40 KB, 3 breakpoints: 900 px, 700 px, reduced motion) and one `script.js` (~7 KB, vanilla) |
| Build step | None evident. Cache-busting by hand-edited query strings (`styles.css?v=20261102`, `script.js?v=20261030`) |
| JS libraries | None. Only GA4 (`gtag.js`, `G-QXX13HK13B`) |
| Fonts | Self-hosted WOFF2, latin subset, `font-display: swap`: Inter 300/400/500, Cormorant Garamond 300/400/600 + italics. Inter 400 and Cormorant 400 preloaded |
| Pages | 34 URLs in `sitemap.xml` (home, weddings, corporate-events, parties, pricing, about, contact, reviews, faq, privacy, 2 stories, 12 guides, 4 tools, 3 venues pages + indexes) and a custom `404.html` |

### 1.2 Deployment

| Item | Finding |
|---|---|
| Host | **GitHub Pages** (`server: GitHub.com`, `x-github-request-id`), custom domain via `/CNAME` (`denvereventdj.com`) |
| CDN | Fastly (GitHub's), Denver edge (`cache-den-…`) |
| Cache | `cache-control: max-age=600` on everything. GitHub Pages doesn't allow custom headers, so this can't be changed on the current host |
| Config files | No `netlify.toml`, `vercel.json`, `_headers`, `_redirects`, `package.json` published |
| Redirects | One JS redirect: `/#booking` → `/contact/` (legacy one-page anchor) |

### 1.3 SEO implementation (all must be preserved byte-for-byte)

- Per-page `<title>`, meta description, `robots: index, follow`, canonical.
- Open Graph + Twitter card (`/assets/og-image.jpg`).
- JSON-LD `EntertainmentBusiness` (name, phone, email, founding 2011, geo, areaServed,
  OfferCatalog…).
- `robots.txt` (explicitly allows GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot), `sitemap.xml`,
  `llms.txt`.
- One H1 per page. The home H1 includes a rotating term (`Wedding DJ / Event DJ / Corporate DJ /
  Party DJ`).
- Descriptive, date-and-venue-prefixed image filenames and good alt text throughout.

### 1.4 Booking functionality (all must keep working)

| Element | Behaviour |
|---|---|
| Booking form | `POST https://formspree.io/f/xjgprbne`, class `booking-form`, inside `.booking-form-wrap` with `.form-success` / `.form-error` siblings |
| Fields | `name*`, `email*`, `phone`, `event_type*` (select), `event_date*` (date), `venue`, `guests`, `hours` (select), `referral_source` (select), `message`, honeypot `_gotcha` |
| Submit logic | AJAX `fetch` with `Accept: application/json`. On success: reset, hide form, show success, fire GA `generate_lead`. On failure: fire `form_error`, then **fall back once to a native submit** so a lead is never lost |
| Deep link | `/contact/?event_type=corporate` preselects Event Type |
| CTAs | "Check My Date" → `/contact/` (nav, mobile nav, hero, section CTA, sticky mobile bar); `tel:7204455369` (phone bar, hero ghost button, contact block, footer, sticky bar); `mailto:josh@denvereventdj.com`; copy-email button |
| Analytics | Auto-tags `tel:` → `call_tap`, `mailto:` → `email_click`, calendly/cal.com → `book_a_call_click`; any `[data-ga-event]` fires on click |
| Sticky mobile CTA | Hidden until past the tall hero on home; visible immediately on other pages |

### 1.5 Assets

- **Photos:** 23 originals in `/assets/photos/` (WebP, up to 2000 w) with generated sizes in
  `/assets/photos/sizes/` (`-480w`, `-800w`, `-1200w`) and a portrait crop for the mobile hero.
  All have `srcset` + `sizes` + `loading="lazy"`. **No AVIF.** Largest originals are 2000 px wide,
  which is slightly soft for a full-bleed hero on 1440 px+ retina screens.
- **Video:** 10 MP4s with WebP posters (`preload="none"`): Krawczyk packed dance floor (2.9 MB),
  couple-lifted hora, CU Boulder 360° loop (1.9 MB) and DJ view, Italy father–daughter dance,
  sparkler exit, four Nosirrot reels.
- **Audio:** first-dance custom edit MP3 (~11 MB, `preload="none"`, fine).
- **Logo:** `logo-black-nav.png` (145×108 natural). No SVG version is published.

### 1.6 Current motion

`fadeUp` (0.5 s) on hero content; 8 s hover-zoom on the hero image (desktop only, hover-dependent);
service-card lift + shadow; 0.2 s colour hovers; rotating hero term (opacity fade every 2.8 s,
skipped under reduced motion); in-view autoplay for muted card videos. Reduced-motion handling
already exists and is good. We keep that standard and extend it.

### 1.7 Brand as it stands (kept)

- Palette: ivory `#faf8f4`, sand `#f1ece3` / `#e8e0d2`, ink `#1a1512`, muted `#473f35`, gold
  family `#846528` (text-safe) / `#c89b4a` (buttons) / `#d6ae66` (hover) / `#7d5f28`. The
  existing contrast annotations in CSS are good practice and stay.
- Type: Cormorant Garamond (display, light weights, italic accents) + Inter (UI/body).
- Voice: first-person Josh, warm and direct ("You always get Josh.").

---

## 2. Performance baseline (before any change)

PageSpeed Insights, Lighthouse 13.6.0, 1 Dec 2026 6:49 PM MST, homepage.

| Metric | **Mobile** (Moto G Power, slow 4G) | **Desktop** |
|---|---|---|
| Performance | **83** | 98 |
| Accessibility | 100 | 98 |
| Best Practices | 100 | 100 |
| SEO | 100 | 100 |
| FCP | 0.9 s | 0.3 s |
| **LCP** | **4.3 s** | 0.9 s |
| TBT | 40 ms | 110 ms |
| CLS | 0 | 0 |
| Speed Index | 4.4 s | 0.6 s |
| Field data (CrUX) | No data (not enough traffic) | — |

**Diagnosis of the mobile gap: verified 2 Dec 2026, which corrects the 1 Dec guess.**
PSI reported 1,920 ms of "element render delay" on the hero. I first guessed the CSS-background
hero was the cause. One-change-at-a-time experiments (local Lighthouse 12, simulated slow 4G,
median of 3–5 runs, GA blocked in every run) showed three compounding causes, none sufficient alone:

| Experiment (one change) | Score | LCP |
|---|---|---|
| Baseline | 86 | 3.93 s |
| Hero as `<img>` instead of CSS background | 86 | 3.91 s |
| All CSS inlined | 86 | 3.98 s |
| Correct font preloads (Cormorant 300 + 300i, not 400) | 87 | 3.83 s |
| Below-fold video posters deferred | 89 | 3.53 s |
| Four non-hero font files removed (upper bound) on top of posters + `<img>` | 98 | 2.33 s |
| **Shipped: posters deferred + 4 fonts loaded after `load` + hero `<img>` (AVIF)** | **98** | **2.41 s** |

1. **Seven font files** loaded at top priority, but the first screen uses only three (Inter 400,
   Cormorant 300, 300 italic). On slow 4G the other four (Inter 500, Cormorant 400/400i/600)
   competed with the hero photo for bandwidth.
2. **Two video posters (101 KB)** far below the fold downloaded immediately. A `poster`
   attribute is fetched even with `preload="none"`.
3. Once those were fixed, the **CSS-background hero** mattered: as an `<img>` the photo is
   discovered and painted without waiting for the stylesheet and layout.

A full 34-page Lighthouse sweep (mobile + desktop, median of 5 runs each) will be run with
Playwright + Lighthouse once a local or preview environment exists. The single PSI run above is
the homepage baseline of record.

---

## 3. Research summary

### 3.1 SoundHound (motion reference)

Confirmed stack: **Webflow + GSAP 3.15.0 + ScrollTrigger + Lenis 1.3.23**, plus Swiper and
Tippy. Lenis runs at near-default settings (lerp 0.1, native touch), driven from GSAP's ticker.
The sophistication comes from restraint and consistency: a small easing vocabulary
(`power1/2` family, Material-style CSS curves), play-once reveals, modest scrubbed transforms,
linear clip-path wipes, and direction-aware nav. Full confirmed-vs-inferred table and every
measured value are in `MOTION_SYSTEM.md` §2. Notably, I found **no reduced-motion handling** in
their bundles. We will exceed the reference there.

*Note:* the SoundHound HTML file and Motion Design Brief you attached did not reach this
session (checked twice). The SoundHound analysis was done on the live site and its bundles,
which is more complete than saved HTML. **The brief has not been read**, so §8 lists what I
need to reconcile once it's available.

### 3.2 Official documentation (applied in the motion system)

- GSAP, including every former Club plugin such as SplitText, has been free for commercial use
  since 3.13, so no licensing constraint.
- Lenis's documented GSAP wiring (ticker-driven `raf`, `lagSmoothing(0)`, `ScrollTrigger.update`
  on scroll), option defaults, `data-lenis-prevent`, and limitations (no CSS scroll-snap,
  iframes swallow wheel events, `syncTouch` unreliable below iOS 16) shaped §5 of the motion
  system.
- ScrollTrigger: `once` for one-shot reveals, top-to-bottom creation order, no transforms on
  pin ancestors, avoid `content-visibility` on triggered sections, `gsap.matchMedia()` over the
  deprecated `ScrollTrigger.matchMedia()`.
- `gsap.matchMedia()` with a `reduceMotion` condition is the reduced-motion mechanism. It
  auto-reverts when the setting changes.

### 3.3 Community tools — reviewed, **not installed**

| Repo | What it is | Review | Recommendation |
|---|---|---|---|
| `microsoft/playwright-mcp` | Official Microsoft MCP server for browser automation via accessibility snapshots; Apache-2.0; device emulation, screenshots, JS evaluate, network inspection; tracing/video via `--caps devtools` | Reputable, actively maintained. Its README warns it is **not a security boundary**, and `browser_run_code_unsafe` is RCE-equivalent | **Use** for verification, project-scoped, with `--isolated`. Install: `claude mcp add playwright npx @playwright/mcp@latest`. For scripted screenshot/video matrices I'll also use plain Playwright test scripts (more repeatable than an agent driving a browser) |
| `iart-ai/web-animation-skills` | MIT "skills" pack for agents (GSAP+Lenis, 60 fps, reduced motion, Framer Motion, Lottie…); 27 stars; promotes the commercial iart.ai | `gsap-web` SKILL.md is sound and matches the official Lenis wiring. It references helper shell scripts I couldn't review (the `scripts/` folder wasn't retrievable), and the install runs third-party code | **Don't install.** No capability beyond the official docs already applied. If wanted later, read the `gsap-web` and `accessible-animation` SKILL.md files as references only |
| `Shawnchee/design-scan` | Node + Playwright scanner that crawls a site and writes a "replication-grade" `design.md`; 0 stars, no visible license | `scan.mjs` read in full: no `child_process`, no telemetry or uploads; fixed desktop-Chrome user agent; doesn't check `robots.txt`; ~300 MB Chromium download | **Don't install.** Its purpose is to replicate a site's look, which conflicts with "sophistication, not SoundHound's branding". The motion parameters we need have already been extracted directly. No license means no reuse rights |

---

## 4. Design direction

### 4.1 Concept: "From First Song to Last"

The homepage is structured like the night itself. As you scroll, the page moves through four
tonal chapters: **day** (ivory) → **golden hour** (sand) → **candlelight** (deep umber) →
**night** (near-black with gold). Hero, proof and services sit in daylight. Process and story
move through golden hour into candlelight. Reviews and the first-dance feature glow in the
candlelit band. The booking form returns to warm ivory: "the morning after, let's plan
yours". The colour shift is the section transition (`MOTION_SYSTEM.md` §6.10).

This uses only existing brand colours plus two darker tones derived from the ink colour, so it
reads as an evolution of the brand, not a reskin.

### 4.2 Typography upgrades (same typefaces, more authority)

| Role | Today | Proposed |
|---|---|---|
| Display (H1) | Cormorant 300, 82 px at 1024 w, leading 0.98 | Cormorant 300, `clamp(3rem, 1.4rem + 5.8vw, 7rem)`, leading 0.95, tracking −0.015em; italic accent word in gold |
| H2 | Cormorant 400, 46 px | Cormorant 300, `clamp(2.25rem, 1.4rem + 3.2vw, 4.25rem)`, leading 1.02, max 18ch |
| H3 | Cormorant 600, 28 px | Cormorant 500, 1.75–2 rem |
| Eyebrow (new) | — | Inter 500, 0.72 rem, tracking 0.18em, uppercase, text-safe gold, preceded by a 24 px gold hairline |
| Body | Inter 16/27 | Inter 17/29 desktop (16/27 mobile), max 62ch, muted ink |
| Stats | Inter | Cormorant 300 lining, tabular figures, 4–5 rem; Inter eyebrow labels |
| Buttons | Inter 600 0.9 rem uppercase 0.06em | Keep, tracking to 0.1em, height 52 px, arrow-swap glyph |

No new font files except possibly **Cormorant 500** (one ~22 KB WOFF2) if H3s need it; it
would not be preloaded.

### 4.3 Layout and photography

- 12-column grid; max width 1100 → **1280 px** for imagery, text measure stays ~640 px.
  Section padding `clamp(5rem, 10vw, 9rem)`: more air, which reads as more premium.
- Editorial, asymmetric photo placements (a large image off-grid with a smaller offset
  companion) instead of equal-width pairs.
- Consistent frame language: square corners (drop the 4 px radius), thin 1 px sand borders on
  light sections, none on dark.
- Real photography only: no stock, no illustrations, no gradients beyond photographic scrims.
- Generate **AVIF + WebP** at 480 / 800 / 1200 / 1600 / 2400 w from your **original exports**
  (see §8). Re-encoding the current WebPs works but compounds compression.

---

## 5. Section-by-section plan — Homepage

Order is unchanged except one inserted section (§5.6). All copy stays verbatim.
Pattern names refer to `MOTION_SYSTEM.md` §6.

### 5.1 Phone bar + navigation
- **Content:** unchanged (booking banner, call/text link, logo, 6 links, Check My Date).
- **Design:** larger tap targets; nav links Inter 500 0.85 rem tracked; gold CTA uses the new
  button. Mobile menu becomes a full-height ivory sheet with large Cormorant links, staggered
  in (`--dur-base`, amount 0.3), with focus trapped and Escape to close.
- **Motion:** scroll-responsive nav (§6.9): phone bar tucks away, nav condenses, hides on
  scroll-down, returns on scroll-up.
- **Preserve:** every href, `tel:` link, `#top` id, mobile toggle function names used by
  `script.js`.

### 5.2 Hero — "Denver's Favorite *Wedding DJ*"
- **Design:** keep the full-bleed dance-floor photo and dark scrim, but refine the scrim to a
  bottom-left weighted gradient so the photo breathes on the right. H1 at the new display
  size; rotating term in gold italic. Sub copy, Josh intro, both CTAs unchanged.
- **Performance fix (Phase 0):** replace `div.hero-bg` (CSS background) with
  `<picture><source type="image/avif"> <img fetchpriority="high" decoding="async" …></picture>`
  with responsive `srcset`, keeping the existing portrait crop for ≤ 700 px via `media`. Inline
  ~6–8 KB of critical CSS (nav + hero) and load the rest of `styles.css` non-blocking. This
  targets the 1.92 s render delay directly.
- **Motion:** image visible from the first frame (LCP-safe) and settles `scale 1.08 → 1` over
  1.6 s. H1 lines rise from masked line boxes (0.9 s, 0.1 s apart, HTML spans, no SplitText).
  Sub copy and CTAs fade up after. On scroll: image drifts `yPercent 0 → 10` and the scrim
  deepens slightly (desktop scrub). Rotating term → mask roll, one cycle (§6.11).
  Remove the 8 s hover-zoom.

### 5.3 Proof strip — stats + McKensey Ryan review
- **Design:** stats become a typographic band: three large Cormorant numerals divided by gold
  hairlines (15+ Years DJing · ★ 5.0 Google · 100+ events), labels as eyebrows. The pull quote
  is set large in Cormorant italic with a hanging opening quotation mark. The dance-floor photo
  below becomes an editorial wide frame.
- **Motion:** counters (§6.6); quote reveal; photo `data-mask="up"` + `data-scrub="zoom"`.
- **Preserve:** Google-rating `aria-label`, Google G SVG, review text and citation.

### 5.4 Services — "From the first song to the last…"
- **Design:** three cards (Weddings / Corporate Events / Parties and Campus Events) become tall
  4:5 image cards with text over a bottom scrim, title in Cormorant, one-line description, and a
  gold arrow. On desktop the middle card sits 48 px lower, a subtle editorial stagger.
- **Motion:** staggered entrance (§6.2), interactive card hover (§6.7), arrow swap (§6.8). The
  Parties card keeps its in-view muted video.
- **Preserve:** links `/weddings/`, `/corporate-events/`, `/parties/`.

### 5.5 "Tell me what you're imagining…" + video + ceremony photo + Jono Krawczyk review
- **Design:** two-column: headline and copy left, CTA beneath; right, the packed-dance-floor
  video in a cinematic 16:9 frame with a custom play button (gold ring, Cormorant "Play"). The
  ceremony photo and review sit below as an offset pair.
- **Motion:** video frame uses the `tilt` scrub (SoundHound's "unfold", toned down to 8°);
  ceremony photo mask reveal; review reveal.
- **Theme:** day → golden.

### 5.6 NEW — Signature section: "The Night, in Four Movements"
Inserted between §5.5 and the photo-pair section. Full spec in §6 below.

### 5.7 Photo pair (ceremony / B&W couple) — existing 725 px section
- **Design:** recompose as one large B&W photo with an offset smaller colour photo overlapping
  its corner (asymmetric). Same two images.
- **Motion:** layered parallax (§6.5) on the smaller photo (0.08), mask on the large one.
- **Option for you:** if the signature section uses the ceremony image, this section could swap
  to two other existing photos to avoid repeating it. Your call.

### 5.8 First-dance edit — "A first dance that becomes a party."
- **Design:** candlelight theme (dark umber). A custom audio player replaces the default
  `<audio>` chrome: play/pause, scrubber, elapsed time, and a static waveform drawn as an
  inline SVG generated once from the MP3 (no runtime audio analysis), styled in gold. Native
  `<audio>` stays underneath for accessibility and fallback. Photos and the service-area list
  as an elegant two-column list with gold hairlines. Venue links preserved.
- **Motion:** heading reveal; waveform bars fill with playback progress (transform `scaleY`).
  No motion before the user presses play.
- **Preserve:** `#first-dance-edit` id, MP3 `preload="none"`, mountain/outdoor venue links.

### 5.9 Reviews — "What couples and guests are saying"
- **Design:** night/candle theme. Three reviews as large Cormorant quotes with names in tracked
  Inter, on dark with gold star rows. Desktop: one feature quote plus two supporting.
  Mobile: a native horizontal scroll-snap rail (CSS only; Lenis isn't active on touch, so no
  conflict).
- **Motion:** staggered reveal; no carousel autoplay.
- **Preserve:** Google reviews link and `/reviews/` link.

### 5.10 Stories and guides — "Real stories and planning guides"
- **Design:** back toward golden. A magazine-style index: the Boulder Flower Farm story as a
  large feature card, two guides as smaller cards, then the link row (All Guides · All Stories ·
  Free Planning Tools · FAQ · Venues) as a typographic list with arrow swaps.
- **Motion:** card stagger, mask reveals on card images, hover per §6.7.

### 5.11 About — "You always get Josh."
- **Design:** day/ivory. Large portrait (NYC photo) with a Cormorant pull line, bio in two
  short columns on desktop, signature-style "— Josh" in Cormorant italic, "More About Me" CTA.
- **Motion:** portrait `drift` scrub, text reveal.

### 5.12 Booking — "Let's talk about your event." + contact block
- **Design:** ivory "morning after". The form sits in a quiet card: floating labels, 1 px
  borders that turn gold on focus, larger inputs (52 px), clear required markers, native date
  picker kept. Submit uses the primary button with arrow swap. Success and error states get the
  same typographic treatment.
- **Motion:** minimal: one reveal for the card. **No animation on fields while typing.**
- **Preserve exactly:** `action`, `method`, every `name`, `required`, `#event-type` id, the
  `.booking-form-wrap` / `.form-success` / `.form-error` structure, `data-ga-*` attributes, the
  honeypot, and the native-submit fallback in `script.js`.

### 5.13 Footer + sticky mobile CTA
- **Design:** night theme footer, large Cormorant sign-off line (an existing tagline from
  the site, to be confirmed), link columns, socials, service areas.
- **Motion:** none beyond link hovers. Sticky CTA slides rather than snaps (§6.9).

---

## 6. Signature section — "The Night, in Four Movements"

**Purpose:** let a couple *feel* how Josh carries an event from the first processional note to
the last song, which is the brand's core promise ("From the first song to the last…").

**Story and assets (all from one real wedding, Krawczyk at Boulder Flower Farm, 29 Aug 2026):**

| # | Movement | Media | Theme |
|---|---|---|---|
| 01 | Ceremony | `krawczyk_ceremony-aisle.webp` | day |
| 02 | Cocktail hour | `krawczyk_sunset-over-tent.webp` (golden hour; see note) | golden |
| 03 | Reception | `krawczyk_candlelit-dinner-tent.webp` | candle |
| 04 | Dance floor | `krawczyk_packed-dance-floor.mp4` (muted loop cut) / poster | night |
| Coda | (optional) | `sparkler-exit_wedding_couple-send-off.mp4` | night |

Using a single real wedding makes it a true story, not a montage, and it links naturally to
`/stories/boulder-flower-farm/` ("Read Jono & Sloane's story →").

**Copy:** each movement needs a 2–4 word title plus one or two sentences. Per your brief I will
**not invent new marketing copy**. The plan is to draw each caption from your existing text
(the Wedding Music Timeline guide, the Boulder Flower Farm story, and the weddings page) and
send the selections for your approval before building.

**Desktop:** pinned for ~3 viewport heights. Left: index "01 / 04", movement title, caption, and
a vertical gold progress rail. Right: the media stage, where each new moment opens like a curtain
over the last. The page tone shifts in step: day → golden → candle → night. The final state
holds on the dance floor with "Read the story →" and "Check My Date →". Spec in
`MOTION_SYSTEM.md` §7.

**Mobile:** no pin; four stacked chapters with mask reveals and native scroll.
**Reduced motion:** a static 2×2 grid. **Keyboard:** a skip link past the section.

**Notes / needs:**
- There's no dedicated cocktail-hour photo on the site; the golden-hour tent shot stands in.
  A real cocktail-hour image (drinks, lawn games, guests mingling) from that wedding would make
  this stronger. Do you have one?
- A muted, 6–10 s, ~1–1.5 MB loop cut of the packed-dance-floor video (the current file has
  audio and is 2.9 MB). I can cut it from the existing MP4 if you're OK with that.

---

## 7. Site-wide templates

| Template | Pages | Plan |
|---|---|---|
| Service pages (`hero-light`) | weddings, corporate-events, parties, pricing, about | Keep the text-first, mobile-first hero (its comment about H1 + CTAs before the photo is right). Add the new type scale, eyebrow, button and card styles; photo becomes a mask-reveal editorial frame; reveals and staggers throughout. No pins |
| Stories | 2 stories + index | Long-form editorial: wide images with `zoom` scrub, pull quotes, image pairs with parallax. The best place for full-bleed photography |
| Guides | 12 guides + index | Reading-first: 680 px measure, refined headings, reveals only (no scrub) to keep focus on the text. Table of contents gets `data-lenis-prevent` if it scrolls |
| Tools | 4 tools + index | **Minimal motion.** Interactive calculators/planners must not be disturbed. Typography and buttons only; verify every tool still works |
| Venues, FAQ, Reviews | 5 | Typography, reveals; FAQ accordions get a `grid-template-rows` 0fr→1fr transition and an arrow rotate (`--ease-standard`, 0.5 s) |
| Contact | 1 | Same treatment as §5.12. Form first on mobile, no decorative motion above it |
| Privacy, 404 | 2 | Typography only |

---

## 8. What I need from you (blocking or important)

1. **Source access.** Either connect the folder that holds the repo, link your GitHub account
   at claude.ai (Settings → Connectors) so I can read the repository, or tell me the repo
   name if it's public. I'll then confirm the audit against the source, check for CI workflows
   and image-processing scripts, and work on a branch.
2. **The Motion Design Brief** (and the SoundHound HTML, though it's no longer essential). Both
   failed to attach twice. Try attaching again, or put them in the project folder. I'll reconcile
   this plan with the brief before any build.
3. **Original photo/video exports** for AVIF/2400 w hero sizes, plus a cocktail-hour photo from
   the Krawczyk wedding if one exists.
4. **Approvals on behaviour changes:** (a) rotating H1 stops after one cycle (still open; the
   prototype keeps it looping as today); (b) which hero to ship, Classic or Cinematic (both
   are in the prototype); (c) whether to keep the optional story section. GA4 deferral was
   dropped per Josh, 1 Dec.
5. **Preview hosting:** decided 1 Dec: local preview only for now
   (`python3 -m http.server 8743` from the repo folder). No new hosting platform.

---

## 9. Phased implementation (after approval)

| Phase | Work | Exit criteria |
|---|---|---|
| **0 · Performance foundation** ✅ done (commit `bed47ea`) | Hero `<picture>` (AVIF/WebP), non-hero fonts after `load`, posters deferred, correct font preloads. No visual change. GA4 unchanged. Critical-CSS inlining was tested and **rejected** (no LCP gain, larger HTML) | Mobile Lighthouse ≥ 90 (median of 5), LCP ≤ 2.5 s, all SEO tags identical, form verified |
| **1 · Design tokens and components** ✅ prototype on the homepage (`assets/css/system.css`) | Type scale, colour themes, grid, buttons + arrow swap, cards, nav states, eyebrow, form styles | Visual review approved on preview; a11y 100 |
| **2 · Motion core** ✅ prototype (`assets/js/motion.js`, GSAP 3.15.1 / ScrollTrigger / Lenis 1.3.30 self-hosted) | Vendor GSAP/ScrollTrigger/Lenis, `motion.js` with reveal, stagger, mask, counters, parallax, scrub, themes; failsafe; reduced-motion tiers | Mobile ≥ 90, added JS ≤ 60 KB gz, QA checklist (`MOTION_SYSTEM.md` §11) passes |
| **3 · Homepage** 🟡 prototype ready for Josh's local review | §5.1–5.13 | Section-by-section review on preview |
| **4 · Signature section** | §6, after caption approval | 60 fps desktop trace; mobile and reduced variants reviewed |
| **5 · Templates** | §7 across the other 33 pages | Every page passes the regression suite |
| **6 · Verification and handoff** | Full matrix below; fixes; your sign-off | You approve the preview, then I prepare the production merge for you to trigger |

---

## 10. Verification plan

- **Viewports:** 1440×900, 1280×800, 1024×768, 768×1024, 390×844 (iPhone), 360×800 (Android).
- **Screenshots:** every section of every template at each viewport, before and after, as
  side-by-side contact sheets.
- **Scroll recordings:** Playwright `recordVideo` of a scripted scroll through the homepage,
  signature section and one page per template, desktop and mobile, plus reduced-motion runs.
- **Links:** crawl all 34 sitemap URLs and assert every internal link returns 200; every
  "Check My Date" lands on `/contact/`; every `tel:` and `mailto:` is exact; `/#booking`
  still redirects; `/contact/?event_type=corporate` preselects.
- **Form:** Playwright intercepts the Formspree request to assert the payload (all field
  names, honeypot present) and the success/error UI without sending a real lead. One real
  end-to-end submission only with your OK, clearly marked "TEST".
- **SEO regression:** script extracts title, meta description, robots, canonical, OG/Twitter,
  JSON-LD and H1 from all 34 pages before and after. **The diff must be empty.**
  `sitemap.xml`, `robots.txt`, `llms.txt`, `CNAME`, `404.html` byte-identical.
- **Performance:** Lighthouse mobile + desktop, 5 runs each, median, on homepage, weddings,
  contact, one story, one guide, one tool. Compared against §2.
- **Accessibility:** axe-core on every page; keyboard pass; reduced-motion pass; contrast in
  all four themes.
- **Critical self-review** after each phase: a written list of what feels generic, heavy or
  off-brand, fixed before showing you.

**Not deploying:** nothing reaches production until you approve the preview.
