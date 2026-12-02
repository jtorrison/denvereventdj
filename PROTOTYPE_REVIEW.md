# Homepage prototype: how to review it

> **Status, 2 Dec 2026: approved by Josh and launched.** Final changes before launch:
> cinematic hero shipped (with a Pause/Play control for the rotating word); the review
> panel and its URL switches were removed; the story section is now permanent and sits
> right after the services cards; a custom audio player (lazy-loaded, seekable, chapter
> jump to the drop at 1:39); a compact four-column footer on every page. Sections 1–2 below
> describe the review stage and no longer apply.

Branch: `motion-redesign` (local only, not pushed, not deployed). Backup of the live
site: tag `backup/pre-motion-2026-12-01` (= `origin/main`, what's live today).

## 1. Start the preview

In Terminal:

```
cd ~/Desktop/denvereventdj-site
git checkout motion-redesign
python3 -m http.server 8743
```

Open **http://localhost:8743/** in Chrome or Safari. (Serve from inside the repo folder.
CLAUDE.md explains why other ways break the styling.)

When you're done: `Ctrl+C` in Terminal, and `git checkout main` to go back.

## 2. The review panel

A small **Review** box in the bottom-right corner appears **only on localhost**. It
reloads the page with a different option:

| Switch | Options | What to compare |
|---|---|---|
| Hero | **Cinematic** / Classic (live) | Classic is exactly today's hero: fade-up, slow hover zoom, word fade. Cinematic: photo settles, headline lines rise from a mask, the rotating word rolls, and the photo drifts and darkens as you scroll |
| Story section | **Show** / Hide | The optional "Wedding music, moment by moment" sequence (four moments of Jono and Sloane's Boulder Flower Farm wedding) |
| Smooth scroll | **On** / Native | Weighted desktop scrolling (Lenis) vs your browser's own scrolling |
| Motion | **Full** / Reduced | What visitors who turn on "Reduce motion" will see |

Bold = default. The same options work as URL parameters, e.g.
`http://localhost:8743/?hero=classic&story=off`.

## 3. What to look at

- **Desktop (laptop trackpad or mouse wheel):** scroll speed and weight, the nav
  condensing and hiding on scroll-down and returning on scroll-up, button fills and arrow swaps,
  service-card hovers, image curtain reveals, the page tone moving day → golden →
  candlelight → night, the pinned story.
- **Phone:** open the same URL on your phone using your Mac's local IP address (System Settings →
  Wi-Fi → Details; e.g. `http://192.168.1.23:8743/`). Scrolling is your phone's own
  native scrolling, with no pin and no scroll-linked effects; content reveals, the story
  stacks, and the sticky call bar slides in after the hero.
- **Booking form:** it works exactly as before. If you test it, the lead goes to your real
  Formspree inbox, so mark it TEST.

## 4. What changed and what didn't

**Unchanged:** every word of copy, all URLs and links, title/meta/OG/JSON-LD, the header,
footer and form partials (restyled through CSS only), Formspree and GA4 behaviour,
`/#booking` redirect, `?event_type=` preselect, sticky mobile call bar logic.
Automated check: homepage text, links and SEO head are identical to the live site
except for the optional story section.

**New on the homepage:** `<main>` landmark; the design system; the optional story section
(copy quoted from your Wedding Music Timeline guide); "→" added to two buttons that didn't
have one ("Check My Date" mid-page, "More About Me").

**Fixed site-wide (all pages):**
- Performance: mobile homepage 86 → 98 (Phase 0, commit `bed47ea`).
- "Back to top ↑" in the footer did nothing on any page (the link targets the sticky
  nav, which browsers treat as already in view). It now scrolls to the top.

## 5. Results

| Build | Mobile Lighthouse | Desktop | Mobile LCP |
|---|---|---|---|
| Live site | 86 | 99 | 3.93 s |
| Phase 0 only | 98 | 100 | 2.48 s |
| This prototype | 96 | 100 | 2.73 s |

Accessibility 100, Best Practices 100, SEO 100, layout shift 0 in all three.
(Local Lighthouse, simulated slow 4G, median of 5, Google Analytics blocked in every run so
the comparison is fair. PageSpeed Insights on the live site will read a little lower.)

Tested: 1440 / 1024 / 900 / 768 / 390 px, reduced motion, JavaScript off, all 19 homepage
links, every Check My Date / phone / email link, the form (intercepted; all 11 fields
including the honeypot, success message, `generate_lead`), mobile menu, `/#booking`.

## 6. Decisions for you

1. **Hero:** Cinematic or Classic?
2. **Story section:** keep, change, or drop? (If kept: should the dance-floor moment
   be a muted looping clip instead of a still? CLAUDE.md says autoplay clips need your OK.)
3. **Rotating word:** keep looping forever (today), or stop after one cycle? Accessibility
   guidance asks for a pause option on motion that runs longer than 5 seconds.
4. **Feel:** scroll weight, amount of whitespace, the dark candlelight/night sections:
   too much, too little, about right?
5. When you're happy: apply the system to the rest of the site (template by template), then
   merge to `main` with your OK.

## 7. Known limits / next steps

- `system.css` is a second stylesheet for now (costs ~0.3 s first paint on slow 4G);
  fold it into `styles.css` when the system goes site-wide.
- The story's dance-floor image is the video's poster frame (1280 px). A higher-resolution
  still from that wedding would look sharper on large screens.
- Recordings in this review are headless Chrome at 25 fps, so they look less smooth than the
  real thing. Judge scroll feel in your own browser.
