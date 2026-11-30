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
    return;   // owner: no 3D tilt on plain photos; only real 360° sets turn (mountSpin below)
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

  /* ---------- 5. 360° turntable (StockX's 36 frames, listed in assets/spin.json by tools/stockx-360.mjs) ---------- */
  let SPIN = null;
  const N = 36, url = (b, n) => `https://images.stockx.com/360/${b}/Images/${b}/Lv2/img${String(n + 1).padStart(2, '0')}.jpg?fm=webp&w=1000&q=72`;
  const tx = k => { const t = window.LV && LV.T ? LV.T() : {}; return t[k] || ({ sp_360: '360°', sp_photos: 'Зураг', sp_hint: 'Чирж эргүүлэх', sp_turn: 'Эргүүлэх' })[k]; };
  fetch('assets/spin.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).then(j => { SPIN = j; mountSpin(); }).catch(() => { SPIN = {}; mountSpin(); });
  new MutationObserver(() => mountSpin()).observe(document.body, { childList: true, subtree: true });
  // two kinds: a real 360° (StockX's 36 frames) or, for everything else that has several photos, the same controls
  // turning through the piece's own photos with a cross-fade. Fragrances keep their plain gallery.
  function mountSpin() {
    const f = frame(); if (!f || !SPIN || f.dataset.spin || !(window.LV && LV.byId && LV.byId.get(id))) return;
    const b = SPIN[id], photos = [...f.querySelectorAll(':scope > img')].map(x => x.currentSrc || x.src);
    if (!b) return;                                    // only a real 360° set; other pieces keep the photo gallery with the 3D tilt
    f.dataset.spin = '1';
    const real = !!b, N = real ? 36 : photos.length, PX = real ? 9 : Math.max(40, Math.round(f.clientWidth / N / 1.2));
    const src = n => (real ? url(b, n) : photos[n]);
    f.classList.remove('v3d'); f.querySelectorAll('.v3d-tag, .v3d-floor').forEach(x => x.remove());          // the turntable replaces the tilt view
    f.insertAdjacentHTML('beforeend', '<div class="spin' + (real ? '' : ' soft') + '" aria-label="' + (real ? '360°' : tx('sp_turn')) + '">' +
      (real ? '<img class="spin-img" alt="" src="' + src(0) + '" draggable="false">' : photos.map((u, n) => '<img class="spin-img' + (n ? '' : ' on') + '" alt="" src="' + u + '" draggable="false">').join('')) +
      '<div class="spin-load"><i></i></div>' +
      '<span class="spin-hint" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 12a9 4 0 0 0 18 0"/><path d="M17 15l4-3-4-3"/></svg>' + tx('sp_hint') + '</span></div>' +
      '<div class="spin-tog" role="group"><button type="button" data-spin="on" aria-pressed="true">' + (real ? tx('sp_360') : tx('sp_turn')) + '</button><button type="button" data-spin="off" aria-pressed="false">' + tx('sp_photos') + '</button></div>');
    f.insertAdjacentHTML('afterend', '<div class="spin-bar"><input type="range" min="0" max="' + (N - 1) + '" value="0" step="1" aria-label="360°"></div>');
    const box = f.querySelector('.spin'), layers = [...box.querySelectorAll('.spin-img')], img = layers[0], bar = f.parentElement.querySelector('.spin-bar input'), load = box.querySelector('.spin-load i');
    const frames = [], ok = []; let i = 0, touched = false, done = 0;
    const show = n => {
      i = ((n % N) + N) % N; bar.value = i;
      if (real) { if (ok[i]) img.src = frames[i].src; } else layers.forEach((l, k) => l.classList.toggle('on', k === i));
    };
    for (let n = 0; n < N; n++) {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => { ok[n] = true; done++; load.style.width = (done / N * 100) + '%'; if (done === N) ready(); };
      im.onerror = () => { done++; if (done === N) ready(); };
      im.src = src(n); frames[n] = im;
    }
    // once every frame is in: one slow full turn so people see it moves, unless they already grabbed it
    function ready() {
      box.classList.add('ready');
      if (still || touched) return;
      const t0 = performance.now(), dur = real ? 2600 : 900 * N;
      const tick = t => { if (touched) return; const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; show(Math.round(e * N) % N); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    let d = null;
    box.addEventListener('pointerdown', e => { touched = true; d = { x: e.clientX, i, moved: false }; box.setPointerCapture(e.pointerId); box.classList.add('grab'); box.querySelector('.spin-hint')?.remove(); });
    box.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x; if (Math.abs(dx) > 3) d.moved = true; show(d.i - Math.round(dx / PX)); });
    const end = () => { box.classList.remove('grab'); setTimeout(() => { d = null; }, 0); };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); }, true);                  // a drag is not a click (no lightbox)
    bar.addEventListener('input', () => { touched = true; show(+bar.value); });
    f.querySelector('.spin-tog').addEventListener('click', e => {
      const t = e.target.closest('[data-spin]'); if (!t) return; e.stopPropagation();
      const on = t.dataset.spin === 'on';
      f.classList.toggle('spin-off', !on); bar.parentElement.hidden = !on;
      f.querySelectorAll('[data-spin]').forEach(x => x.setAttribute('aria-pressed', String(x === t)));
    });
  }
})();
