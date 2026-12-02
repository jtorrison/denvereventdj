/* Local review panel for the design-system prototype.
   Loaded by motion.js ONLY on localhost / 127.0.0.1 (or with ?review), so it
   never appears on the live site. Each switch reloads the page with a URL
   parameter that the inline <head> boot script reads. */
(() => {
  const p = new URLSearchParams(location.search);
  const opts = [
    { key: 'hero', label: 'Hero', values: [['cinematic', 'Cinematic'], ['classic', 'Classic (live)']], def: document.documentElement.dataset.heroDefault || 'cinematic' },
    { key: 'story', label: 'Story section', values: [['on', 'Show'], ['off', 'Hide']], def: 'on' },
    { key: 'smooth', label: 'Smooth scroll', values: [['on', 'On'], ['off', 'Native']], def: 'on' },
    { key: 'motion', label: 'Motion', values: [['full', 'Full'], ['reduced', 'Reduced']], def: 'full' },
  ];
  const box = document.createElement('aside');
  box.setAttribute('aria-label', 'Prototype review options');
  box.style.cssText = 'position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;font:500 12px/1.3 Inter,system-ui,sans-serif;color:#f3ece0;background:rgba(15,12,10,.92);border:1px solid rgba(214,174,102,.45);padding:10px 12px;max-width:260px;box-shadow:0 12px 30px rgba(0,0,0,.35)';
  if (matchMedia('(max-width: 900px)').matches) box.style.bottom = 'calc(64px + env(safe-area-inset-bottom))';
  let pref = null; try { pref = sessionStorage.getItem('dsPanel'); } catch (e) {}
  const collapsed = pref ? pref === 'min' : matchMedia('(max-width: 900px)').matches;
  const head = document.createElement('button');
  head.type = 'button';
  head.textContent = collapsed ? 'Review ▸' : 'Review options ▾';
  head.style.cssText = 'all:unset;cursor:pointer;color:#d6ae66;letter-spacing:.12em;text-transform:uppercase;font-size:10px;display:block;margin-bottom:' + (collapsed ? '0' : '8px');
  head.onclick = () => { try { sessionStorage.setItem('dsPanel', collapsed ? 'open' : 'min'); } catch (e) {} location.reload(); };
  box.appendChild(head);
  if (!collapsed) {
    opts.forEach((o) => {
      const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0';
      const l = document.createElement('span'); l.textContent = o.label; l.style.opacity = '.75'; row.appendChild(l);
      const grp = document.createElement('div'); grp.style.cssText = 'display:flex;gap:4px';
      const cur = p.get(o.key) || o.def;
      o.values.forEach(([v, text]) => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
        const on = v === cur;
        b.setAttribute('aria-pressed', on);
        b.style.cssText = `all:unset;cursor:pointer;padding:3px 7px;border:1px solid ${on ? '#d6ae66' : 'rgba(243,236,224,.25)'};background:${on ? '#d6ae66' : 'transparent'};color:${on ? '#1a1512' : '#f3ece0'}`;
        b.onclick = () => { const q = new URLSearchParams(location.search); if (v === o.def) q.delete(o.key); else q.set(o.key, v); location.search = q.toString(); };
        grp.appendChild(b);
      });
      row.appendChild(grp); box.appendChild(row);
    });
    const note = document.createElement('p'); note.style.cssText = 'margin:8px 0 0;opacity:.55;font-size:10.5px';
    note.textContent = 'Local preview only. Not shown on denvereventdj.com.';
    box.appendChild(note);
  }
  document.body.appendChild(box);
})();
