/* ==========================================================================
   Denver Event DJ — motion.js (design & motion system, v0.2)
   --------------------------------------------------------------------------
   Declarative: pages opt in with <body class="ds"> and data-* attributes.

     data-reveal            fade + rise once on entry
     data-stagger           children enter in sequence (by total amount)
     data-split             (on h2) words rise from a mask, hairline draws
     data-mask              frame opens like a curtain (clip-path), photo settles
     data-scrub="zoom|drift|tilt"   scroll-linked image/video transform (desktop)
     data-parallax="0.08"   layered parallax, fraction of viewport (desktop)
     data-count             number counts up once (final value stays in HTML)
     data-theme="day|golden|candle|night"   section tone; desktop cross-fade
     data-story             optional pinned four-chapter sequence (desktop)

   Layers
     1. Immediate, no library: nav states, arrow swaps, rotating word roll,
        rotating-headline pause control.
     2. After window load (+ idle): GSAP 3.15 + ScrollTrigger + Lenis are
        injected, then every scroll pattern is created inside
        gsap.matchMedia() so it reverts cleanly on breakpoint / preference
        changes.
     3. Reduced motion: none of layer 2 is created; CSS removes transforms.

   Calibrated against soundhound.com (GSAP 3.15 + ScrollTrigger + Lenis
   1.3.23, lerp 0.1, native touch). See MOTION_SYSTEM.md §2.
   ========================================================================== */
(() => {
  'use strict';
  const html = document.documentElement;
  const body = document.body;
  if (!body || !body.classList.contains('ds')) return;

  const VER = '20261201';
  const reduce = () => html.classList.contains('force-reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = () => matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)').matches;

  const DUR = { instant: .15, fast: .3, base: .6, slow: .9, slower: 1.2, cinematic: 1.6 };
  const EASE = { out: 'power3.out', expo: 'expo.out', inOut: 'power2.inOut', std: 'power1.inOut' };
  const THEME_BG = {}; // filled from CSS custom properties
  let lenis = null;

  /* ── Layer 1a: arrow swap ─────────────────────────────────────────────
     Wrap a trailing "→" in links/buttons as two glyphs that trade places on
     hover. Skips anything whose GA label falls back to its text, so
     analytics labels never change. */
  const ARROW = '→';
  document.querySelectorAll('.ds a, .ds button').forEach((el) => {
    if (el.querySelector('.arw')) return;
    if (el.hasAttribute('data-ga-event') && !el.hasAttribute('data-ga-label')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let last = null; while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) last = walker.currentNode;
    if (!last) return;
    const m = last.nodeValue.match(/\s*→\s*$/);
    if (!m) return;
    last.nodeValue = last.nodeValue.slice(0, m.index);
    const arw = document.createElement('span');
    arw.className = 'arw'; arw.setAttribute('aria-hidden', 'true');
    arw.innerHTML = `<span>${ARROW}</span><span>${ARROW}</span>`;
    last.parentNode.insertBefore(arw, last.nextSibling);
  });

  /* ── Layer 1b: scroll-responsive navigation ─────────────────────────── */
  const nav = document.querySelector('nav');
  const navMobile = document.getElementById('navMobile');
  if (nav) {
    let lastY = scrollY, ticking = false, hidden = false;
    const update = () => {
      ticking = false;
      const y = lenis ? lenis.scroll : scrollY;
      const dy = y - lastY;
      nav.classList.toggle('is-scrolled', y > 40);
      const menuOpen = navMobile && navMobile.classList.contains('open');
      const focusIn = nav.contains(document.activeElement);
      if (reduce() || menuOpen || focusIn || y < innerHeight * 1.2) { if (hidden) { nav.classList.remove('is-hidden'); hidden = false; } }
      else if (dy > 4 && !hidden) { nav.classList.add('is-hidden'); hidden = true; }
      else if (dy < -8 && hidden) { nav.classList.remove('is-hidden'); hidden = false; }
      if (Math.abs(dy) > 4) lastY = y;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
    update();
  }

  /* ── Layer 1c: rotating hero word (cinematic = vertical mask roll) ─────
     WCAG 2.2.2: the rotation runs longer than 5 s, so it gets a visible
     Pause/Play control; it also holds while the headline is hovered or
     focused and while the tab is hidden. A pause is remembered for the visit. */
  const rot = document.querySelector('.ds .rotating-text');
  if (rot && html.classList.contains('hero-cinematic') && !reduce() && rot.animate) {
    const terms = window.DEDJ_ROTATING_TERMS || ['Wedding DJ', 'Event DJ', 'Corporate DJ', 'Party DJ'];
    const hero = rot.closest('.hero'); const h1 = rot.closest('h1');
    let i = 0, timer = 0, busy = false, hover = false;
    let userPaused = false; try { userPaused = sessionStorage.getItem('dsRotPaused') === '1'; } catch (e) {}
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'rot-toggle';
    const ICONS = { pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>', play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10l8-5z" fill="currentColor"/></svg>' };
    const render = () => { btn.innerHTML = (userPaused ? ICONS.play : ICONS.pause) + `<span class="rot-label">${userPaused ? 'Play' : 'Pause'}</span>`; btn.setAttribute('aria-label', userPaused ? 'Play rotating headline' : 'Pause rotating headline'); btn.setAttribute('aria-pressed', String(userPaused)); };
    const held = () => userPaused || hover || document.hidden;
    const schedule = () => { clearTimeout(timer); if (!held()) timer = setTimeout(tick, 2800); };
    function tick() {
      if (held() || busy) return; busy = true;
      rot.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' })
        .finished.then(() => {
          i = (i + 1) % terms.length; rot.textContent = terms[i];
          return rot.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).finished;
        }).catch(() => {}).then(() => { busy = false; schedule(); });
    }
    btn.addEventListener('click', () => { userPaused = !userPaused; try { sessionStorage.setItem('dsRotPaused', userPaused ? '1' : '0'); } catch (e) {} render(); schedule(); });
    if (h1) {
      ['mouseenter', 'focusin'].forEach((ev) => h1.addEventListener(ev, () => { hover = true; clearTimeout(timer); }));
      ['mouseleave', 'focusout'].forEach((ev) => h1.addEventListener(ev, () => { hover = false; schedule(); }));
    }
    document.addEventListener('visibilitychange', schedule);
    render(); (hero || document.body).appendChild(btn); schedule();
  }

  /* ── Layer 2: load GSAP stack after the page has loaded ───────────────── */
  if (reduce()) { html.classList.add('motion-reduced'); return; }
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const start = () => {
    loadScript(`/assets/js/vendor/gsap.min.js?v=${VER}`)
      .then(() => loadScript(`/assets/js/vendor/ScrollTrigger.min.js?v=${VER}`))
      .then(() => (finePointer() ? loadScript(`/assets/js/vendor/lenis.min.js?v=${VER}`) : null))
      .then(init)
      .catch(() => { /* libraries unavailable: page stays fully static and readable */ });
  };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
  if (document.readyState === 'complete') idle(start, { timeout: 1200 });
  else addEventListener('load', () => idle(start, { timeout: 1200 }), { once: true });

  /* ───────────────────────────────────────────────────────────────────── */
  function init() {
    const { gsap, ScrollTrigger } = window;
    if (!gsap || !ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({ ease: EASE.out, duration: DUR.slow });
    history.scrollRestoration = 'manual';

    const cs = getComputedStyle(html);
    ['bg', 'surface', 'umber', 'night'].forEach((k) => { THEME_BG[k] = cs.getPropertyValue(`--${k}`).trim(); });
    const themeBg = { day: THEME_BG.bg, golden: THEME_BG.surface, candle: THEME_BG.umber, night: THEME_BG.night };

    const inView = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight * 0.95 && r.bottom > 0; };
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    // Split h2 words once (text stays a single readable string for assistive tech).
    $$('.ds main h2[data-split]').forEach((h) => {
      if (h.dataset.splitDone) return;
      h.setAttribute('aria-label', h.textContent.trim());
      const walk = (node) => {
        Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.nodeValue.split(/(\s+)/).forEach((part) => {
              if (!part) return;
              if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
              const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
              const inner = document.createElement('span'); inner.textContent = part; w.appendChild(inner); frag.appendChild(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1) walk(n);
        });
      };
      walk(h); h.dataset.splitDone = '1';
    });

    // Anything already on screen is left exactly as it is (no flash, no re-animation).
    $$('[data-reveal],[data-stagger],[data-mask],h2[data-split]').forEach((el) => { if (inView(el)) el.classList.add('is-in'); });
    html.classList.add('motion-ready');

    const mm = gsap.matchMedia();
    // Page tone (desktop): one cross-fade on <body> shared by section themes and the story.
    let currentTone = null;
    const setPageTheme = (t) => { if (!t || t === currentTone) return; currentTone = t; gsap.to(body, { backgroundColor: themeBg[t], duration: 0.7, ease: EASE.inOut, overwrite: true }); };

    /* ── Smooth scroll: desktop fine pointer only (touch stays native) ── */
    mm.add('(min-width: 900px) and (hover: hover) and (pointer: fine)', () => {
      if (!window.Lenis) return;
      lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false, wheelMultiplier: 1, anchors: { offset: -96 } });
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
      if (navMobile) new MutationObserver(() => (navMobile.classList.contains('open') ? lenis.stop() : lenis.start())).observe(navMobile, { attributes: true, attributeFilter: ['class'] });
      window.DEDJMotion = { lenis, stop: () => lenis.stop(), start: () => lenis.start() };
      // "#top" targets the sticky nav, whose measured position is always the
      // current viewport, so Lenis would not move. Send it to the real top.
      const toTop = (e) => { const a = e.target.closest('a[href="#top"]'); if (!a || !lenis) return; e.preventDefault(); e.stopImmediatePropagation(); lenis.scrollTo(0); };
      document.addEventListener('click', toTop, true);
      return () => { document.removeEventListener('click', toTop, true); gsap.ticker.remove(tick); lenis.destroy(); lenis = null; };
    });

    /* ── Patterns for every motion-enabled device ─────────────────────── */
    mm.add({ desktop: '(min-width: 900px)', mobile: '(max-width: 899px)' }, (ctx) => {
      const { desktop } = ctx.conditions;
      // Pins change the page's scroll length, so the story pin must exist
      // before any trigger below it is measured (ScrollTrigger docs: create
      // triggers in page order).
      const story = document.querySelector('.ds [data-story]');
      if (desktop && story && !html.classList.contains('story-off')) buildStory(story, themeBg);
      const rise = desktop ? 28 : 16;
      const k = desktop ? 1 : 0.85;

      // Reveal
      ScrollTrigger.batch($$('[data-reveal]:not(.is-in)'), {
        start: 'top 88%', once: true,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: rise }, {
          opacity: 1, y: 0, duration: DUR.slow * k, stagger: { amount: Math.min(0.3, els.length * 0.08) },
          onComplete: () => els.forEach((e) => { e.classList.add('is-in'); gsap.set(e, { clearProps: 'opacity,transform' }); }),
        }),
      });

      // Staggered groups
      $$('[data-stagger]:not(.is-in)').forEach((g) => {
        const kids = Array.from(g.children);
        ScrollTrigger.create({ trigger: g, start: 'top 82%', once: true, onEnter: () => {
          gsap.fromTo(kids, { opacity: 0, y: rise }, { opacity: 1, y: 0, duration: DUR.slow * k, stagger: { amount: kids.length > 4 ? 0.45 : 0.3 },
            onComplete: () => { g.classList.add('is-in'); gsap.set(kids, { clearProps: 'opacity,transform' }); } });
        } });
      });

      // Split headings: hairline draws, words rise
      $$('h2[data-split]:not(.is-in)').forEach((h) => {
        const words = h.querySelectorAll('.w > span');
        ScrollTrigger.create({ trigger: h, start: 'top 86%', once: true, onEnter: () => {
          h.classList.add('is-in');
          gsap.fromTo(words, { yPercent: 105 }, { yPercent: 0, duration: DUR.slower * k, ease: EASE.expo, stagger: { amount: Math.min(0.35, words.length * 0.04) }, clearProps: 'transform' });
        } });
      });

      // Image masks (curtain up) — photo settles inside unless it is also scrubbed
      $$('[data-mask]:not(.is-in)').forEach((f) => {
        const img = f.querySelector('img, video');
        const scrubbed = f.hasAttribute('data-scrub');
        ScrollTrigger.create({ trigger: f, start: 'top 85%', once: true, onEnter: () => {
          const go = () => {
            f.classList.add('is-in');
            gsap.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: DUR.slower * k, ease: EASE.expo, clearProps: 'clipPath' });
            if (img && !scrubbed) gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: DUR.cinematic * k, ease: EASE.expo, clearProps: 'transform' });
          };
          const ready = img && img.decode && img.tagName === 'IMG' ? Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 600))]) : Promise.resolve();
          ready.then(go);
        } });
      });

      // Counters: final value stays in the HTML; count only if it starts off-screen
      $$('[data-count]').forEach((el) => {
        if (inView(el)) return;
        const raw = el.textContent.trim(); const m = raw.match(/^([\d.]+)(.*)$/); if (!m) return;
        const target = parseFloat(m[1]); const dec = (m[1].split('.')[1] || '').length; const suffix = m[2];
        const o = { v: 0 }; el.setAttribute('aria-label', raw); el.textContent = (0).toFixed(dec) + suffix;
        ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(o, { v: target, duration: DUR.slower, ease: 'power2.out',
          onUpdate: () => { el.textContent = o.v.toFixed(dec) + suffix; }, onComplete: () => { el.textContent = raw; } }) });
      });

      if (!desktop) {
        // Mobile/touch: story chapters are a stacked, natively scrolled sequence.
        return;
      }

      /* ── Desktop-only: scrub, parallax, hero drift, themes, story pin ── */
      $$('[data-scrub="zoom"]').forEach((f) => { const img = f.querySelector('img'); if (img) gsap.fromTo(img, { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }); });
      $$('[data-scrub="drift"]').forEach((f) => { const img = f.querySelector('img'); if (img) gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } }); });
      $$('[data-scrub="tilt"]').forEach((f) => gsap.fromTo(f, { rotateX: 9, scale: 0.93, y: 40, transformOrigin: '50% 100%' }, { rotateX: 0, scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: f, start: 'top 92%', end: 'top 38%', scrub: 0.6 } }));
      $$('[data-parallax]').forEach((el) => {
        const s = parseFloat(el.dataset.parallax) || 0.08;
        gsap.fromTo(el, { y: () => innerHeight * s * 0.5 }, { y: () => -innerHeight * s * 0.5, ease: 'none', scrollTrigger: { trigger: el.closest('section') || el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
      });

      // Hero (cinematic): photo drifts slower than the page, scrim deepens
      const hero = document.querySelector('.ds .hero');
      if (hero && html.classList.contains('hero-cinematic')) {
        const bg = hero.querySelector('.hero-bg'); const scrim = hero.querySelector('.hero-scrim-deep'); const content = hero.querySelector('.hero-content');
        gsap.set(bg, { transition: 'none' });
        const st = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
        gsap.fromTo(bg, { yPercent: 0 }, { yPercent: 14, ease: 'none', scrollTrigger: st });
        if (scrim) gsap.fromTo(scrim, { opacity: 0 }, { opacity: 0.55, ease: 'none', scrollTrigger: st });
        if (content) gsap.fromTo(content, { y: 0 }, { y: -60, ease: 'none', scrollTrigger: st });
      }

      // Section themes: the page background cross-fades between tones
      const themed = $$('main [data-theme]').filter((s) => !s.hasAttribute('data-story'));
      if (themed.length) {
        html.classList.add('theme-scroll');
        gsap.set(body, { backgroundColor: themeBg.day }); currentTone = 'day';
        themed.forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 60%', end: 'bottom 60%', onToggle: (self) => self.isActive && setPageTheme(s.dataset.theme) }));
        ScrollTrigger.create({ trigger: themed[0], start: 'top 60%', onLeaveBack: () => setPageTheme('day') });
      }


      return () => { html.classList.remove('story-pinned', 'theme-scroll'); gsap.set(body, { clearProps: 'backgroundColor' }); currentTone = null; };
    });

    function buildStory(story, themeBg) {
      const wrap = story.querySelector('.ds-story-stage-wrap');
      const chapters = Array.from(story.querySelectorAll('.ds-chapter'));
      const frames = Array.from(story.querySelectorAll('.ds-stage .frame'));
      const rail = story.querySelector('.ds-rail i');
      if (!wrap || chapters.length < 2 || frames.length !== chapters.length) return;
      html.classList.add('story-pinned');
      ScrollTrigger.refresh();
      const tones = chapters.map((c) => c.dataset.tone || 'day');
      const ink = { day: '#1a1512', golden: '#1a1512', candle: '#f3ece0', night: '#f3ece0' };
      const muted = { day: '#473f35', golden: '#473f35', candle: '#c9bfae', night: '#c9bfae' };
      const accent = { day: '#846528', golden: '#7d5f28', candle: '#d6ae66', night: '#d6ae66' };
      gsap.set(story, { backgroundColor: themeBg[tones[0]], '--t-ink': ink[tones[0]], '--t-muted': muted[tones[0]], '--t-accent': accent[tones[0]] });
      const tl = gsap.timeline({ defaults: { ease: EASE.inOut, duration: 1 },
        scrollTrigger: { trigger: wrap, start: 'top top', end: () => '+=' + innerHeight * (chapters.length - 1) * 1.1, pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true } });
      if (rail) tl.fromTo(rail, { scaleY: 1 / chapters.length }, { scaleY: 1, ease: 'none', duration: chapters.length - 1 }, 0);
      for (let i = 1; i < chapters.length; i++) {
        const at = i - 1;
        tl.to(chapters[i - 1], { opacity: 0, y: -24, duration: 0.45 }, at + 0.1)
          .fromTo(chapters[i], { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5 }, at + 0.45)
          .fromTo(frames[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power2.inOut' }, at + 0.2)
          .fromTo(frames[i].querySelector('img'), { scale: 1.15 }, { scale: 1, duration: 0.9, ease: 'power2.out' }, at + 0.2)
          .to(frames[i - 1].querySelector('img'), { scale: 1.05, duration: 0.8 }, at + 0.2)
          .to(story, { backgroundColor: themeBg[tones[i]], '--t-ink': ink[tones[i]], '--t-muted': muted[tones[i]], '--t-accent': accent[tones[i]], duration: 0.8 }, at + 0.15);
      }
      tl.to({}, { duration: 0.35 }); // short hold on the dance floor before release
      // Hand the page background to the story's current tone so nothing light
      // shows between the story and the next section.
      ScrollTrigger.create({ trigger: wrap, start: 'top 60%', end: () => '+=' + (innerHeight * (chapters.length - 1) * 1.1 + innerHeight * 0.4),
        onEnter: () => setPageTheme(tones[0]), onEnterBack: () => setPageTheme(tones[tones.length - 1]),
        onLeave: () => setPageTheme(tones[tones.length - 1]) });
    }

    ScrollTrigger.sort(); ScrollTrigger.refresh();
    // Recalculate once fonts and late images settle.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
    setTimeout(() => ScrollTrigger.refresh(), 1500);
  }
})();
