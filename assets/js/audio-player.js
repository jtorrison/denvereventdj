/* ==========================================================================
   Audio player component (design system)
   --------------------------------------------------------------------------
   Enhances <audio data-player preload="none"> inside a .media-player box.
   Without JS the native <audio controls> stays, so it always works.

   - Lazy: no audio bytes are requested until the visitor presses Play or
     touches the timeline (preload stays "none"; the first interaction calls
     load()). Seeking relies on HTTP Range requests (GitHub Pages: 206).
   - Timeline: a native <input type="range"> laid over a waveform, so drag,
     click, touch and keyboard (arrows ±5s, PageUp/PageDown ±30s, Home/End)
     all work and screen readers announce "1:39 of 4:50".
   - Optional data attributes on the <audio>:
       data-duration="290.9"   total length shown before anything loads
       data-peaks="0.2,0.4,…"  waveform bar heights (0–1), drawn as SVG
       data-mark="98"          jump marker; the box's second .media-labels
                               label becomes a button that seeks there
   ========================================================================== */
(() => {
  'use strict';
  const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const svgNS = 'http://www.w3.org/2000/svg';
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" fill="currentColor"/></svg>',
    fwd: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z" fill="currentColor"/></svg>',
  };

  document.querySelectorAll('audio[data-player]').forEach((audio) => {
    const box = audio.closest('.media-player') || audio.parentElement;
    const knownDur = parseFloat(audio.dataset.duration) || 0;
    const peaks = (audio.dataset.peaks || '').split(',').map(Number).filter((n) => !isNaN(n));
    const mark = parseFloat(audio.dataset.mark);
    const title = audio.getAttribute('aria-label') || 'Audio';
    let pending = null; let raf = 0;

    const ui = document.createElement('div');
    ui.className = 'ap';
    ui.setAttribute('role', 'group');
    ui.setAttribute('aria-label', `${title} player`);
    ui.innerHTML = `
      <button type="button" class="ap-play" aria-label="Play">${ICON.play}</button>
      <div class="ap-body">
        <div class="ap-track">
          <div class="ap-wave" aria-hidden="true"></div>
          <div class="ap-wave ap-wave--done" aria-hidden="true"></div>
          <input class="ap-seek" type="range" min="0" step="1" value="0" aria-label="Seek: ${title.replace(/"/g, '&quot;')}">
        </div>
        <div class="ap-row">
          <span class="ap-time"><span class="ap-cur">0:00</span><span aria-hidden="true"> / </span><span class="ap-dur">${knownDur ? fmt(knownDur) : '–:––'}</span></span>
          <span class="ap-skips">
            <button type="button" class="ap-skip" data-skip="-10" aria-label="Back 10 seconds">${ICON.back}<span aria-hidden="true">10</span></button>
            <button type="button" class="ap-skip" data-skip="10" aria-label="Forward 10 seconds">${ICON.fwd}<span aria-hidden="true">10</span></button>
          </span>
        </div>
      </div>`;
    audio.removeAttribute('controls');
    audio.preload = 'none';
    audio.after(ui);

    const playBtn = ui.querySelector('.ap-play');
    const seek = ui.querySelector('.ap-seek');
    const cur = ui.querySelector('.ap-cur');
    const durEl = ui.querySelector('.ap-dur');
    const track = ui.querySelector('.ap-track');
    const dur = () => (isFinite(audio.duration) && audio.duration > 0 ? audio.duration : knownDur);
    seek.max = String(dur() || 100);

    // Waveform (two identical layers; the "done" layer is clipped to progress)
    if (peaks.length) {
      ui.querySelectorAll('.ap-wave').forEach((w) => {
        const svg = document.createElementNS(svgNS, 'svg');
        const n = peaks.length; svg.setAttribute('viewBox', `0 0 ${n * 3} 40`); svg.setAttribute('preserveAspectRatio', 'none');
        peaks.forEach((p, i) => {
          const h = Math.max(2, p * 38); const r = document.createElementNS(svgNS, 'rect');
          r.setAttribute('x', i * 3); r.setAttribute('y', (40 - h) / 2); r.setAttribute('width', 1.8); r.setAttribute('height', h); r.setAttribute('rx', 0.9);
          svg.appendChild(r);
        });
        w.appendChild(svg);
      });
    } else ui.classList.add('ap--nowave');

    // Optional chapters: the box's two .media-labels become buttons laid
    // over the timeline (0 → mark, mark → end), each seeking to its start.
    const labelRow = box.querySelector('.media-labels');
    const labels = labelRow ? labelRow.querySelectorAll(':scope > span') : [];
    if (!isNaN(mark) && knownDur && labels.length === 2) {
      const pct = (mark / knownDur) * 100;
      const tick = document.createElement('span'); tick.className = 'ap-mark'; tick.style.left = `${pct}%`; tick.setAttribute('aria-hidden', 'true');
      track.appendChild(tick);
      const chapters = document.createElement('div'); chapters.className = 'ap-chapters';
      chapters.style.gridTemplateColumns = `${pct}% 1fr`;
      [[labels[0].textContent, 0], [labels[1].textContent, mark]].forEach(([text, at], i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ap-chapter'; b.dataset.at = String(at);
        b.textContent = text; b.setAttribute('aria-label', `${text}: play from ${fmt(at)}`);
        b.addEventListener('click', () => { goTo(at); if (audio.paused) play(); });
        chapters.appendChild(b);
      });
      ui.querySelector('.ap-body').insertBefore(chapters, track);
      labelRow.hidden = true; labelRow.style.display = 'none';
      ui._chapters = chapters;
    }

    const paint = () => {
      const d = dur(); const t = pending != null ? pending : audio.currentTime;
      const p = d ? Math.min(1, t / d) : 0;
      ui.style.setProperty('--p', `${(p * 100).toFixed(3)}%`);
      if (document.activeElement !== seek || !seek.dataset.dragging) seek.value = String(Math.round(t));
      cur.textContent = fmt(t);
      seek.setAttribute('aria-valuetext', `${fmt(t)} of ${fmt(d)}`);
      if (ui._chapters) ui._chapters.querySelectorAll('.ap-chapter').forEach((b, i, all) => {
        const next = all[i + 1] ? Number(all[i + 1].dataset.at) : Infinity;
        b.classList.toggle('is-current', t >= Number(b.dataset.at) && t < next && (t > 0 || !audio.paused));
      });
    };
    const loop = () => { paint(); raf = audio.paused ? 0 : requestAnimationFrame(loop); };

    // Lazy load: first interaction requests the file; seeks wait for metadata.
    const ensureLoaded = () => { if (audio.readyState === 0 && audio.networkState !== 2) { audio.preload = 'metadata'; audio.load(); } };
    const goTo = (t) => {
      const d = dur(); t = Math.max(0, Math.min(d ? d - 0.25 : t, t));
      if (audio.readyState >= 1) { audio.currentTime = t; pending = null; }
      else { pending = t; ensureLoaded(); }
      paint();
    };
    const play = () => { ensureLoaded(); const pr = audio.play(); if (pr && pr.catch) pr.catch(() => {}); };

    audio.addEventListener('loadedmetadata', () => {
      seek.max = String(dur()); durEl.textContent = fmt(dur());
      if (pending != null) { audio.currentTime = pending; pending = null; }
      paint();
    });
    audio.addEventListener('play', () => { playBtn.innerHTML = ICON.pause; playBtn.setAttribute('aria-label', 'Pause'); ui.classList.add('is-playing'); if (!raf) raf = requestAnimationFrame(loop); });
    audio.addEventListener('pause', () => { playBtn.innerHTML = ICON.play; playBtn.setAttribute('aria-label', 'Play'); ui.classList.remove('is-playing'); paint(); });
    audio.addEventListener('ended', () => { paint(); });
    audio.addEventListener('timeupdate', () => { if (!raf) paint(); });
    audio.addEventListener('waiting', () => ui.classList.add('is-buffering'));
    ['playing', 'canplay', 'pause'].forEach((e) => audio.addEventListener(e, () => ui.classList.remove('is-buffering')));
    audio.addEventListener('error', () => { ui.classList.add('is-error'); audio.setAttribute('controls', ''); });

    playBtn.addEventListener('click', () => (audio.paused ? play() : audio.pause()));
    ui.querySelectorAll('[data-skip]').forEach((b) => b.addEventListener('click', () => goTo((pending != null ? pending : audio.currentTime) + Number(b.dataset.skip))));

    // Timeline: pointer drag/click and keyboard go through the native range input
    seek.addEventListener('pointerdown', () => { seek.dataset.dragging = '1'; ensureLoaded(); });
    seek.addEventListener('input', () => { const t = Number(seek.value); pending = t; ui.style.setProperty('--p', `${(t / (dur() || 1)) * 100}%`); cur.textContent = fmt(t); });
    seek.addEventListener('change', () => { delete seek.dataset.dragging; goTo(Number(seek.value)); });
    seek.addEventListener('keydown', (e) => {
      const now = pending != null ? pending : audio.currentTime;
      const map = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 30, PageDown: -30 };
      if (e.key in map) { e.preventDefault(); goTo(now + map[e.key]); }
      if (e.key === ' ' || e.key === 'k') { e.preventDefault(); audio.paused ? play() : audio.pause(); }
    });
    paint();
  });
})();
