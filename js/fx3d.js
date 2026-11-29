/* LEVERA — depth and motion.
   1. Product page "3D view": drag across the photo and the piece turns through its angles while the frame
      tilts in perspective (built from the product's own photos; fragrances keep the flat gallery).
   2. Product cards: 3D tilt with a moving light glare under the pointer.
   3. Brand band: the logo floats against the cover photo (parallax).
   4. Buttons: a soft glow follows the pointer.
   Everything is pointer-only and switches off for people who ask for reduced motion. */
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- 2. card tilt ---------- */
  if (!still && fine) {
    let card = null, raf = 0, ev = null;
    const paint = () => {
      raf = 0; if (!card || !ev) return;
      const r = card.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
      card.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((x - 0.5) * 11).toFixed(2) + 'deg');
      card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
    };
    document.addEventListener('pointermove', e => {
      const c = e.target.closest && e.target.closest('.card');
      if (c !== card) { if (card) card.classList.remove('tilt'); card = c; if (card) card.classList.add('tilt'); }
      ev = e; if (card && !raf) raf = requestAnimationFrame(paint);
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (card) card.classList.remove('tilt'); card = null; });
  }

  /* ---------- 4. button glow ---------- */
  if (fine) document.addEventListener('pointermove', e => {
    const b = e.target.closest && e.target.closest('.btn, .bc-pill, .d-pay');
    if (!b) return; const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- 3. brand band parallax ---------- */
  if (!still && fine) document.addEventListener('pointermove', e => {
    const band = e.target.closest && e.target.closest('.bc-band'); if (!band) return;
    const r = band.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    band.style.setProperty('--px', (x * 18).toFixed(1) + 'px'); band.style.setProperty('--py', (y * 12).toFixed(1) + 'px');
  }, { passive: true });

  /* ---------- 1. product 3D view ---------- */
  if (!/product\.html/.test(location.pathname)) return;
  const id = new URLSearchParams(location.search).get('id');
  const isFrag = () => { const p = window.LV && LV.byId && LV.byId.get(id); return !p || p.cat === 'fragrance'; };
  let drag = null;
  const frame = () => document.getElementById('gFrame');
  const visible = f => [...f.querySelectorAll(':scope > img')].find(i => !i.hidden);
  const step = dir => { const b = document.querySelector(dir > 0 ? '.g-next' : '.g-prev'); if (b) b.click(); };
  // mark the frame once the gallery renders (it re-renders on language change)
  new MutationObserver(() => {
    const f = frame(); if (!f || f.dataset.v3d || isFrag()) return;
    f.dataset.v3d = '1'; f.classList.add('v3d');
    if (f.querySelectorAll(':scope > img').length > 1) f.insertAdjacentHTML('beforeend', '<span class="v3d-tag" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>3D · ' + ((window.LV && LV.lang === 'en') ? 'drag to turn' : 'чирж эргүүлэх') + '</span><i class="v3d-floor" aria-hidden="true"></i>');
  }).observe(document.body, { childList: true, subtree: true });
  // tilt with the pointer, turn through the photos when dragged
  document.addEventListener('pointermove', e => {
    const f = e.target.closest && e.target.closest('#gFrame.v3d'); if (!f || still) return;
    const r = f.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    f.style.setProperty('--ry', (x * 36).toFixed(2) + 'deg'); f.style.setProperty('--rx', (-y * 18).toFixed(2) + 'deg');
    if (drag) { const dx = e.clientX - drag.x; if (Math.abs(dx) > 46) { step(dx < 0 ? 1 : -1); drag.x = e.clientX; drag.moved = true; } }
  }, { passive: true });
  document.addEventListener('pointerdown', e => {
    // touch keeps the existing swipe (one photo per swipe); mouse and pen drag to turn
    const f = e.target.closest && e.target.closest('#gFrame.v3d'); if (!f || e.target.closest('button') || e.pointerType === 'touch') return;
    drag = { x: e.clientX, moved: false }; f.classList.add('grab');
  });
  document.addEventListener('pointerup', () => { const f = frame(); if (f) f.classList.remove('grab'); if (drag && drag.moved) { const block = ev => { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', block, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', block, true), 0); } drag = null; });
  document.addEventListener('pointerleave', e => { const f = e.target.closest && e.target.closest('#gFrame.v3d'); if (f) { f.style.setProperty('--ry', '0deg'); f.style.setProperty('--rx', '0deg'); } }, true);
})();
