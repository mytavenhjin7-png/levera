/* LEVERA — boost: winter campaign bar, 360° Inspect (fullscreen, zoom, auto-turn), 360° previews on cards,
   the 360° Studio on the home page, the −40°C warmth guide, "complete the winter look" bundles and a one-time
   welcome sign-up. Everything here is additive: it reads LV (store.js) and assets/spin.json and never changes
   prices or orders. Texts live here in MN/EN so the big i18n files stay untouched. */
(function () {
  const LV = window.LV; if (!LV) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mn = () => LV.lang !== 'en';
  const money = n => (LV.money ? LV.money(n) : '₮' + Math.round(n || 0).toLocaleString('en-US'));
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- campaign (edit here) ---------- */
  // The bar rotates these lines. `ends` drives the countdown; after it passes the countdown line hides itself.
  const CAMPAIGN = {
    // a real deadline: delivery takes 7–14 days, so orders by 17 Dec arrive before New Year (the line hides itself after)
    ends: '2026-12-17T23:59:59+08:00',
    lines: [
      { mn: '−40°C-д бэлэн: <b>Өвлийн цуглуулга</b> нээгдлээ', en: 'Ready for −40°C: the <b>Winter Edit</b> is live', href: 'winter.html' },
      { mn: 'Үнэд карго, хүргэлт <b>бүгд багтсан</b> · QPay', en: 'Cargo and delivery <b>included</b> in every price · QPay', href: 'index.html#how' },
      { mn: '<b>360°</b>-аар пүүзээ бүх талаас нь шалгаарай', en: 'Inspect sneakers from every side in <b>360°</b>', href: 'index.html#studio360' },
      { countdown: true, mn: 'Шинэ жилээс өмнө гардаж авах захиалгын хугацаа: <b data-cd></b>', en: 'Order in time for New Year: <b data-cd></b> left', href: 'shop.html' }
    ]
  };
  const S = {
    close: ['Хаах', 'Close'], inspect: ['360° шалгах', 'Inspect 360°'], play: ['Эргүүлэх', 'Play'], pause: ['Зогсоох', 'Pause'],
    zoom: ['Томруулах', 'Zoom'], reset: ['Анхны байрлал', 'Reset'], drag: ['Чирж эргүүлнэ · Хоёр товшиж томруулна', 'Drag to turn · double-click to zoom'],
    front: ['Урд', 'Front'], side: ['Хажуу', 'Side'], back: ['Ар', 'Back'], other: ['Нөгөө тал', 'Other side'],
    studio_k: ['360° студи', '360° Studio'], studio_h: ['Худалдаж авахаасаа өмнө <em>бүх талаас</em> нь хар', 'See it from <em>every side</em> before you buy'],
    studio_p: ['Пүүз бүрийн 36 өнцгийн бодит зураг. Чирж эргүүлээд, томруулж оёдол, ул, материалыг нь шалгаарай.', '36 real angles of every pair. Drag to turn, zoom in on the stitching, sole and materials.'],
    studio_all: ['360°-тай бүх пүүз', 'All 360° sneakers'], view: ['Барааг үзэх', 'View product'],
    w_k: ['−40°C', '−40°C'], w_h: ['Монголын өвөлд <em>зориулсан</em>', 'Built for a <em>Mongolian</em> winter'],
    w_p: ['Парк, өдөн куртка, дулаан гутал — хүйтний зэргээр нь ангилсан.', 'Parkas, down jackets and warm boots — sorted by how cold it gets.'], w_cta: ['Өвлийн цуглуулга', 'Shop the Winter Edit'],
    warm: ['Дулааны түвшин', 'Warmth'], warm_to: ['{t}°C хүртэл', 'to {t}°C'], warm_note: ['LEVERA-ийн ойролцоо заавар — давхарлалт, хөдөлгөөнөөс хамаарна.', 'LEVERA guide, approximate — depends on layering and activity.'],
    layer: ['Давхарлах', 'Layer'],
    look_k: ['Бүрэн бэлтгэл', 'Complete the look'], look_h: ['Хүйтэнд <em>бүрэн</em> бэлд', 'Gear up <em>head to toe</em>'], look_add: ['Бүгдийг сагслах', 'Add all to bag'],
    look_added: ['Сагсанд нэмэгдлээ', 'Added to bag'], look_sum: ['{n} бараа · нийт {x}', '{n} pieces · total {x}'], pick_size: ['Хэмжээ', 'Size'],
    w_title: ['Шинэ бараа, хямдралыг хамгийн түрүүнд', 'First to new drops and sales'], w_p2: ['Имэйлээ үлдээвэл шинэ ирэлт, хязгаарлагдмал хямдралын мэдээг илгээнэ. Спам байхгүй.', 'Leave your email for new arrivals and limited sales. No spam.'],
    w_btn: ['Бүртгүүлэх', 'Sign me up'], w_ok: ['Баярлалаа! Та жагсаалтад орлоо.', 'Thank you — you are on the list.'], w_no: ['Дараа', 'Not now'], email: ['Имэйл хаяг', 'Email address'],
    d: ['өдөр', 'd'], h: ['цаг', 'h'], m: ['мин', 'm']
  };
  const t = k => (S[k] ? S[k][mn() ? 0 : 1] : k);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ''));

  /* ---------- 360° data ---------- */
  const FRAMES = 36;
  const frameUrl = (b, n, w = 1000) => `https://images.stockx.com/360/${b}/Images/${b}/Lv2/img${String(n + 1).padStart(2, '0')}.jpg?fm=webp&w=${w}&q=${w > 600 ? 75 : 60}`;
  let SPIN = null;
  const spinReady = fetch('assets/spin.json', { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(j => (SPIN = j || {}));
  LV.spinOf = id => (SPIN && SPIN[id]) || null;

  /* ---------- warmth guide (−40°C) ---------- */
  // Our own approximate guide by type and model — not a brand rating. Returns { to: °C, kind } or null.
  const RX = [
    [/expedition|snow mantra|himalayan|mcmurdo|arctic parka|polar|macai|thorium sv|baffin|caribou|impact|-40|−40|antarctica|summit series/i, -40],
    [/parka|chateau|langford|wyndham|carson|maya 70|grenoble|beamz|bugaboot|chilkat|titan pass|ultra warm/i, -30],
    [/nuptse|down|puffer|cyclone|chilliwack|ecrins|maya|cuvellier|crofton|atom heavy|thorium|tazz|classic|ultra mini|6 inch|premium boot/i, -20]
  ];
  // OFFICIAL temperature ratings published by the makers (boots: comfort rating on the box/listing;
  // Canada Goose: its Thermal Experience Index lower bound). Only these get a badge and a scale; everything
  // else still sorts into the winter page by its type, but shows no number.
  const OFFICIAL = [
    [/baffin.*(impact|apex)/i, -100, 'Baffin'], [/sorel.*caribou/i, -40, 'Sorel'], [/sorel.*1964 pac/i, -40, 'Sorel'],
    [/sorel.*joan of arctic/i, -32, 'Sorel'], [/sorel.*buxton/i, -32, 'Sorel'],
    [/salomon.*toundra pro/i, -40, 'Salomon'], [/the-north-face.*chilkat v 400/i, -40, 'The North Face'],
    [/columbia.*bugaboot/i, -32, 'Columbia'], [/columbia.*fairbanks/i, -32, 'Columbia'],
    [/ugg.*butte/i, -32, 'UGG'], [/ugg.*adirondack/i, -32, 'UGG'],
    [/canada-goose.*(snow mantra|expedition)/i, -30, 'Canada Goose TEI 5'],
    [/canada-goose.*(langford|chateau|wyndham)/i, -30, 'Canada Goose TEI 4'],
    [/canada-goose.*(trillium|chilliwack)/i, -25, 'Canada Goose TEI 3'], [/canada-goose.*crofton/i, -20, 'Canada Goose TEI 2']
  ];
  LV.officialWarmth = p => { if (!p) return null; const k = p.b + ' ' + (p.line || '') + ' ' + (p.en || ''); for (const [re, to, src] of OFFICIAL) if (re.test(k)) return { to, src }; return null; };
  LV.warmth = p => {
    if (!p) return null;
    const off = LV.officialWarmth(p);
    if (off) return { to: off.to, kind: p.type === 'boot' ? 'boot' : 'outer', official: true, src: off.src };
    const name = (p.line || '') + ' ' + (p.en || ''), type = p.type;
    const cold = ['puffer', 'coat'].includes(type) || (type === 'boot') || (type === 'jacket' && /arcteryx|the-north-face|columbia|canada-goose|moncler/.test(p.b));
    if (!cold && !['beanie', 'scarf'].includes(type)) return null;
    if (['beanie', 'scarf'].includes(type)) return { to: null, kind: 'acc' };
    if (/slipper|slide|tasman/i.test(name)) return null;
    if (/vest|gilet/i.test(name)) return { to: -10, kind: 'layer' };
    for (const [re, to] of RX) if (re.test(name)) return { to, kind: type === 'boot' ? 'boot' : 'outer' };
    if (type === 'puffer') return { to: -20, kind: 'outer' };
    if (type === 'coat') return { to: -15, kind: 'outer' };
    if (type === 'boot') return { to: -15, kind: 'boot' };
    return { to: -5, kind: 'layer' };
  };
  const thermo = w => {
    const lvl = w.to == null ? 1 : w.to <= -40 ? 4 : w.to <= -30 ? 3 : w.to <= -20 ? 2 : 1;
    return '<span class="bx-therm l' + lvl + '" title="' + esc(t('warm_note')) + '"><i></i><i></i><i></i><i></i><b>' + (w.to == null ? t('layer') : fill(t('warm_to'), { t: w.to })) + '</b></span>';
  };

  /* ---------- 1. campaign bar ---------- */
  function bar() {
    if ($('#bxBar') || store.get('bx-bar-off', 0) > Date.now() || /admin|checkout/.test(location.pathname)) return;
    const end = Date.parse(CAMPAIGN.ends), lines = CAMPAIGN.lines.filter(l => !l.countdown || end > Date.now());
    if (!lines.length) return;
    document.body.insertAdjacentHTML('afterbegin', '<div class="bx-bar" id="bxBar" role="region" aria-label="Announcement"><div class="bx-bar-in" aria-live="polite"></div><button type="button" class="bx-bar-x" aria-label="' + esc(t('close')) + '">×</button></div>');
    document.body.classList.add('bx-has-bar');
    const box = $('#bxBar .bx-bar-in'); let i = 0;
    const cd = () => { const s = Math.max(0, end - Date.now()) / 1000, d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d + t('d') + ' ' + h + t('h') + ' ' + String(m).padStart(2, '0') + t('m'); };
    const draw = () => { const l = lines[i % lines.length]; box.innerHTML = '<a href="' + l.href + '">' + (mn() ? l.mn : l.en) + ' <span aria-hidden="true">→</span></a>'; const c = box.querySelector('[data-cd]'); if (c) c.textContent = cd(); box.firstChild.classList.add('in'); };
    draw();
    clearInterval(bar.tm); bar.tm = setInterval(() => { i++; draw(); }, 5200);
    $('#bxBar .bx-bar-x').addEventListener('click', () => { clearInterval(bar.tm); $('#bxBar').remove(); document.body.classList.remove('bx-has-bar'); store.set('bx-bar-off', Date.now() + 3 * 864e5); });
    if (!bar.on) { bar.on = 1; const onS = () => document.body.classList.toggle('bx-up', scrollY > 40); addEventListener('scroll', onS, { passive: true }); onS(); }
  }

  /* ---------- 2. 360° Inspect (fullscreen) ---------- */
  let ins = null;
  function inspect(id) {
    const base = LV.spinOf(id), p = LV.byId.get(id); if (!base || !p) return;
    if (!ins) {
      document.body.insertAdjacentHTML('beforeend',
        '<div class="bx-ins" id="bxIns" role="dialog" aria-modal="true" aria-labelledby="bxInsT" hidden>' +
        '<div class="bx-ins-top"><div><div class="mono bx-ins-b"></div><h2 id="bxInsT"></h2></div><div class="bx-ins-ang mono" aria-live="off"></div><button type="button" class="bx-ins-x" aria-label="' + esc(t('close')) + '">×</button></div>' +
        '<div class="bx-ins-stage"><div class="bx-ins-zoom"><img alt="" draggable="false"></div><div class="bx-ins-load"><i></i></div><p class="bx-ins-hint mono"></p></div>' +
        '<div class="bx-ins-ctl"><button type="button" data-a="play" class="bx-pill"></button><div class="bx-ins-views"></div>' +
        '<label class="bx-ins-z"><span class="mono">' + esc(t('zoom')) + '</span><input type="range" min="1" max="3" step="0.05" value="1"></label><button type="button" data-a="reset" class="bx-pill ghost"></button>' +
        '<a class="btn ink bx-ins-go"></a></div>' +
        '<input class="bx-ins-dial" type="range" min="0" max="' + (FRAMES - 1) + '" value="0" aria-label="360°"></div>');
      ins = $('#bxIns');
      wireInspector();
    }
    ins.dataset.base = base; ins.dataset.id = id;
    $('.bx-ins-b', ins).textContent = p.brand; $('#bxInsT').textContent = LV.nm(p);
    $('.bx-ins-hint', ins).textContent = t('drag');
    $('[data-a=play]', ins).textContent = t('pause'); $('[data-a=reset]', ins).textContent = t('reset');
    const go = $('.bx-ins-go', ins); go.href = LV.url(p); go.innerHTML = '<span>' + esc(t('view')) + '</span><span aria-hidden="true">→</span>';
    $('.bx-ins-views', ins).innerHTML = [[0, 'side'], [9, 'front'], [18, 'other'], [27, 'back']].map(([n, k]) => '<button type="button" class="bx-view" data-n="' + n + '"><img alt="" loading="lazy" src="' + frameUrl(base, n, 160) + '"><span>' + esc(t(k)) + '</span></button>').join('');
    ins.hidden = false; document.documentElement.classList.add('bx-lock');
    ins._open(base);
    $('.bx-ins-x', ins).focus();
  }
  LV.inspect360 = inspect;
  function wireInspector() {
    const img = $('.bx-ins-zoom img', ins), zw = $('.bx-ins-zoom', ins), stage = $('.bx-ins-stage', ins), dial = $('.bx-ins-dial', ins), zr = $('.bx-ins-z input', ins), load = $('.bx-ins-load i', ins), ang = $('.bx-ins-ang', ins), playB = $('[data-a=play]', ins);
    let frames = [], ok = [], i = 0, playing = !reduce, z = 1, px = 0, py = 0, raf = 0, last = 0, drag = null, token = 0;
    const apply = () => { zw.style.transform = 'translate(' + px + 'px,' + py + 'px) scale(' + z + ')'; zr.value = z; stage.classList.toggle('zoomed', z > 1.01); };
    const clampPan = () => { const r = stage.getBoundingClientRect(), mx = r.width * (z - 1) / 2, my = r.height * (z - 1) / 2; px = Math.max(-mx, Math.min(mx, px)); py = Math.max(-my, Math.min(my, py)); };
    const show = n => { i = ((Math.round(n) % FRAMES) + FRAMES) % FRAMES; dial.value = i; ang.textContent = (i * 10) + '°'; if (ok[i]) img.src = frames[i].src; else if (frames[i]) img.src = frames[i].src; };
    const setPlay = v => { playing = v; playB.textContent = t(v ? 'pause' : 'play'); playB.setAttribute('aria-pressed', String(v)); if (v) loop(); };
    const loop = () => { cancelAnimationFrame(raf); const tick = ts => { if (!playing || ins.hidden) return; if (ts - last > 70) { last = ts; show(i + 1); } raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); };
    ins._open = base => {
      const my = ++token; frames = []; ok = []; z = 1; px = py = 0; apply(); stage.classList.remove('ready'); load.style.width = '0';
      let done = 0;
      for (let n = 0; n < FRAMES; n++) { const im = new Image(); im.decoding = 'async'; im.onload = () => { if (my !== token) return; ok[n] = true; done++; load.style.width = (done / FRAMES * 100) + '%'; if (n === i) img.src = im.src; if (done === FRAMES) stage.classList.add('ready'); }; im.onerror = () => { done++; if (done === FRAMES) stage.classList.add('ready'); }; im.src = frameUrl(base, n, 1400); frames[n] = im; }
      show(0); setPlay(!reduce);
    };
    const close = () => { ins.hidden = true; playing = false; cancelAnimationFrame(raf); document.documentElement.classList.remove('bx-lock'); };
    $('.bx-ins-x', ins).addEventListener('click', close);
    ins.addEventListener('keydown', e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') { setPlay(false); show(i + 1); }
      else if (e.key === 'ArrowLeft') { setPlay(false); show(i - 1); }
      else if (e.key === '+' || e.key === '=') { z = Math.min(3, z + .25); clampPan(); apply(); }
      else if (e.key === '-') { z = Math.max(1, z - .25); clampPan(); apply(); }
      else if (e.key === ' ') { e.preventDefault(); setPlay(!playing); }
    });
    playB.addEventListener('click', () => setPlay(!playing));
    $('[data-a=reset]', ins).addEventListener('click', () => { z = 1; px = py = 0; apply(); show(0); });
    $('.bx-ins-views', ins).addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) { setPlay(false); show(+b.dataset.n); } });
    dial.addEventListener('input', () => { setPlay(false); show(+dial.value); });
    zr.addEventListener('input', () => { z = +zr.value; clampPan(); apply(); });
    stage.addEventListener('wheel', e => { e.preventDefault(); z = Math.max(1, Math.min(3, z - e.deltaY * .0015)); clampPan(); apply(); }, { passive: false });
    stage.addEventListener('dblclick', e => { const r = stage.getBoundingClientRect(); if (z > 1.01) { z = 1; px = py = 0; } else { z = 2.2; px = (r.width / 2 - (e.clientX - r.left)) * (z - 1); py = (r.height / 2 - (e.clientY - r.top)) * (z - 1); clampPan(); } apply(); });
    // pointers: one finger turns (or pans when zoomed), two fingers pinch
    const pts = new Map(); let pinch = null;
    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); setPlay(false); stage.classList.add('grab');
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z }; drag = null; } else drag = { x: e.clientX, y: e.clientY, i, px, py }; });
    stage.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; z = Math.max(1, Math.min(3, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); clampPan(); apply(); return; }
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (z > 1.01) { px = drag.px + dx; py = drag.py + dy; clampPan(); apply(); } else show(drag.i - dx / 8); });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { drag = null; stage.classList.remove('grab'); } };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  }

  /* ---------- 3. product page: Inspect button + warmth + complete the look ---------- */
  const pid = new URLSearchParams(location.search).get('id');
  function pdp() {
    if (!pid || !$('#pdp')) return;
    const p = LV.byId.get(pid); if (!p) return;
    const fr = $('#gFrame');
    if (fr && LV.spinOf(pid) && !$('.bx-insp-btn', fr)) {
      fr.insertAdjacentHTML('beforeend', '<button type="button" class="bx-insp-btn" aria-label="' + esc(t('inspect')) + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>' + esc(t('inspect')) + '</span></button>');
      $('.bx-insp-btn', fr).addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); inspect(pid); });
    }
    const w = LV.warmth(p), info = $('.pdp-incl');
    if (w && w.official && info && !$('.bx-warm-pdp')) info.insertAdjacentHTML('afterend', '<div class="bx-warm-pdp"><span class="mono">' + esc(t('warm')) + '</span>' + thermo(w) + '<small>' + esc((mn() ? 'Үйлдвэрлэгчийн албан ёсны үнэлгээ: ' : 'Manufacturer rating: ') + w.src) + '</small></div>');
    if (w && !$('#bxLook')) look(p);
  }
  function look(p) {
    const rel = $('#related'); if (!rel) return;
    const ps = LV.products, pick = (f) => ps.filter(x => x.id !== p.id && f(x)).sort((a, b) => (b.feat - a.feat) || (Math.abs(a.price - p.price * .4) - Math.abs(b.price - p.price * .4)))[0];
    const want = p.type === 'boot' ? [x => x.type === 'puffer' && (LV.warmth(x) || {}).to <= -20, x => x.type === 'beanie', x => x.type === 'scarf']
      : [x => x.type === 'boot' && (LV.warmth(x) || {}).to <= -15, x => x.type === 'beanie', x => x.type === 'scarf' || x.type === 'sweatpants'];
    const items = [p, ...want.map(pick).filter(Boolean)];
    if (items.length < 3) return;
    const total = items.reduce((s, x) => s + x.price, 0);
    rel.insertAdjacentHTML('beforebegin', '<section class="block bx-look" id="bxLook"><div class="wrap"><div class="sec-head"><div><div class="eyebrow">' + esc(t('look_k')) + '</div><h2>' + t('look_h') + '</h2></div></div>' +
      '<div class="bx-look-row">' + items.map((x, k) => (k ? '<span class="bx-plus" aria-hidden="true">+</span>' : '') + '<div class="bx-look-i" data-id="' + esc(x.id) + '"><a href="' + LV.url(x) + '"><img loading="lazy" alt="" src="' + esc(x.img) + '"></a><div class="mono">' + esc(x.brand) + '</div><div class="bx-look-n">' + esc(LV.base ? LV.base(x) : LV.nm(x)) + '</div><b>' + money(x.price) + '</b>' +
        (x.sizes.length > 1 ? '<label class="bx-look-s"><span class="sr-only">' + esc(t('pick_size')) + '</span><select>' + x.sizes.map(s => '<option>' + esc(s) + '</option>').join('') + '</select></label>' : '') + '</div>').join('') +
      '<div class="bx-look-buy"><p>' + esc(fill(t('look_sum'), { n: items.length, x: money(total) })) + '</p><button type="button" class="btn ink" id="bxLookAdd"><span>' + esc(t('look_add')) + '</span><span aria-hidden="true">+</span></button></div></div></div></section>');
    // default the main piece's size to the one chosen on the page, when there is one
    $('#bxLookAdd').addEventListener('click', e => {
      $$('#bxLook .bx-look-i').forEach(el => { const s = el.querySelector('select'); LV.bag.add(el.dataset.id, s ? s.value : null); });
      const b = e.currentTarget; b.firstChild.textContent = t('look_added'); setTimeout(() => { b.firstChild.textContent = t('look_add'); }, 1600);
    });
  }

  /* ---------- 4. cards: 360° badge, hover turn, warmth chip ---------- */
  function cards(root = document) {
    $$('.card[data-id]:not([data-bx])', root).forEach(c => {
      c.dataset.bx = '1';
      const id = c.dataset.id, p = LV.byId.get(id), fr = c.querySelector('.frame'); if (!p || !fr) return;
      const w = LV.warmth(p);
      if (w && w.official) fr.insertAdjacentHTML('beforeend', '<span class="bx-chip-w" title="' + esc(w.src) + '">' + w.to + '°C</span>');   // only a maker's own rating
      return;   // cards stay clean: the 360° lives on the product page (owner's request)
      const base = LV.spinOf(id); if (!base) return;
      c.classList.add('bx-has360');
      fr.insertAdjacentHTML('beforeend', '<button type="button" class="bx-chip-360" aria-label="' + esc(t('inspect')) + '">360°</button>');
      fr.querySelector('.bx-chip-360').addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); inspect(id); });
      if (matchMedia('(hover: none)').matches) return;
      const img = fr.querySelector('.frame-link img'); if (!img) return;
      let pre = null, orig = img.src;
      fr.addEventListener('pointerenter', () => { if (!pre) { pre = []; for (let n = 0; n < FRAMES; n += 3) { const im = new Image(); im.src = frameUrl(base, n, 600); pre[n] = im; } } });
      fr.addEventListener('pointermove', e => { const r = fr.getBoundingClientRect(), k = Math.floor(Math.max(0, Math.min(.999, (e.clientX - r.left) / r.width)) * 12) * 3; const im = pre && pre[k]; if (im && im.complete && im.naturalWidth) { img.src = im.src; fr.classList.add('bx-turning'); } });
      fr.addEventListener('pointerleave', () => { img.src = orig; fr.classList.remove('bx-turning'); });
    });
  }

  /* ---------- 5. home: 360° Studio + −40°C band ---------- */
  function home() {
    const anchor = $('#houses'); if (!anchor || $('#studio360')) return;
    const ids = Object.keys(SPIN || {}).filter(id => SPIN[id] && LV.byId.get(id));
    // a varied line-up: one per model, favourites first
    const seen = new Set(), picks = [];
    for (const id of ids.sort((a, b) => (LV.byId.get(b).feat || 0) - (LV.byId.get(a).feat || 0))) { const p = LV.byId.get(id), k = p.b + '|' + p.line; if (seen.has(k)) continue; seen.add(k); picks.push(p); if (picks.length >= 10) break; }
    if (picks.length >= 3) {
      anchor.insertAdjacentHTML('beforebegin', '<section class="block bx-studio" id="studio360"><div class="wrap bx-studio-in">' +
        '<div class="bx-studio-copy"><div class="eyebrow">' + esc(t('studio_k')) + '</div><h2>' + t('studio_h') + '</h2><p>' + esc(t('studio_p')) + '</p>' +
        '<div class="bx-studio-pick" role="list">' + picks.map((p, k) => '<button type="button" role="listitem" data-id="' + esc(p.id) + '"' + (k ? '' : ' aria-current="true"') + '><img alt="" loading="lazy" src="' + frameUrl(SPIN[p.id], 0, 200) + '"><span>' + esc(p.brand) + '</span></button>').join('') + '</div>' +
        '<div class="bx-studio-act"><button type="button" class="btn ink" id="bxStudioGo"><span>' + esc(t('inspect')) + '</span><span aria-hidden="true">⤢</span></button><a class="btn" href="shop.html?cat=footwear&spin=1"><span>' + esc(t('studio_all')) + '</span><span aria-hidden="true">→</span></a></div></div>' +
        '<div class="bx-studio-stage" id="bxStage" tabindex="0" aria-label="360°"><div class="bx-ring" aria-hidden="true"></div><img alt="" draggable="false"><div class="bx-studio-cap"><span class="mono" id="bxCapB"></span><b id="bxCapN"></b><span id="bxCapP"></span></div><span class="bx-deg mono" id="bxDeg">0°</span></div>' +
        '</div></section>' +
        '<section class="bx-winter-band"><div class="wrap"><div><div class="eyebrow">' + esc(t('w_k')) + '</div><h2>' + t('w_h') + '</h2><p>' + esc(t('w_p')) + '</p></div><a class="btn light" href="winter.html"><span>' + esc(t('w_cta')) + '</span><span aria-hidden="true">→</span></a></div><div class="bx-snow" aria-hidden="true"></div></section>');
      const stage = $('#bxStage'), img = stage.querySelector('img');
      let cur = picks[0], fr = [], i = 0, auto = !reduce, raf = 0, last = 0, d = null;
      const load = p => { cur = p; fr = []; for (let n = 0; n < FRAMES; n++) { const im = new Image(); im.src = frameUrl(SPIN[p.id], n, 900); fr[n] = im; } img.src = fr[0].src; $('#bxCapB').textContent = p.brand; $('#bxCapN').textContent = LV.nm(p); $('#bxCapP').textContent = money(p.price); };
      const show = n => { i = ((Math.round(n) % FRAMES) + FRAMES) % FRAMES; const im = fr[i]; if (im && im.complete && im.naturalWidth) img.src = im.src; $('#bxDeg').textContent = i * 10 + '°'; };
      const tick = ts => { if (auto && ts - last > 90 && isVisible()) { last = ts; show(i + 1); } raf = requestAnimationFrame(tick); };
      let vis = false; new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(stage); const isVisible = () => vis;
      load(cur); raf = requestAnimationFrame(tick);
      stage.addEventListener('pointerdown', e => { auto = false; d = { x: e.clientX, i }; stage.setPointerCapture(e.pointerId); stage.classList.add('grab'); });
      stage.addEventListener('pointermove', e => { if (d) show(d.i - (e.clientX - d.x) / 7); });
      const up = () => { d = null; stage.classList.remove('grab'); }; stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { auto = false; show(i + 1); } if (e.key === 'ArrowLeft') { auto = false; show(i - 1); } });
      stage.addEventListener('dblclick', () => inspect(cur.id));
      $('#studio360 .bx-studio-pick').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (!b) return; $$('#studio360 .bx-studio-pick [aria-current]').forEach(x => x.removeAttribute('aria-current')); b.setAttribute('aria-current', 'true'); i = 0; auto = !reduce; load(LV.byId.get(b.dataset.id)); });
      $('#bxStudioGo').addEventListener('click', () => inspect(cur.id));
    }
  }

  /* ---------- 6. shop: ?spin=1 shows only pieces with a 360° ---------- */
  function shopSpin() {
    if (!/shop\.html/.test(location.pathname) || new URLSearchParams(location.search).get('spin') !== '1') return;
    document.body.classList.add('bx-only360');
  }

  /* ---------- 7. nav link ---------- */
  function navLink() {
    const nav = $('.nav-links'); if (!nav || $('.bx-nav-w', nav)) return;
    nav.insertAdjacentHTML('afterbegin', '<a href="winter.html" class="bx-nav-w"' + (/winter\.html/.test(location.pathname) ? ' aria-current="page"' : '') + '>−40°C</a><a href="ski.html" class="bx-nav-w bx-nav-ski"' + (/ski.html/.test(location.pathname) ? ' aria-current="page"' : '') + '>' + (mn() ? 'Цана' : 'Ski') + '</a>');
  }

  /* ---------- 8. welcome sign-up (once, after a while or on exit intent; never during checkout) ---------- */
  function welcome() {
    if (store.get('bx-welcome', 0) || /checkout|admin|account/.test(location.pathname)) return;
    let shown = false;
    const show = () => {
      if (shown || document.querySelector('.ov:not([hidden]), .bx-ins:not([hidden])')) return; shown = true; store.set('bx-welcome', Date.now());
      document.body.insertAdjacentHTML('beforeend', '<div class="bx-wel" id="bxWel" role="dialog" aria-modal="true" aria-labelledby="bxWelT"><div class="bx-wel-back"></div><form class="bx-wel-card"><button type="button" class="bx-wel-x" aria-label="' + esc(t('close')) + '">×</button><div class="eyebrow">LEVERA</div><h2 id="bxWelT">' + esc(t('w_title')) + '</h2><p>' + esc(t('w_p2')) + '</p><label class="sr-only" for="bxWelE">' + esc(t('email')) + '</label><input id="bxWelE" type="email" required autocomplete="email" placeholder="' + esc(t('email')) + '"><button class="btn ink" type="submit"><span>' + esc(t('w_btn')) + '</span><span aria-hidden="true">→</span></button><button type="button" class="link bx-wel-no">' + esc(t('w_no')) + '</button><p class="bx-wel-ok" hidden></p></form></div>');
      const el = $('#bxWel'), kill = () => el.remove();
      el.querySelector('.bx-wel-x').onclick = kill; el.querySelector('.bx-wel-no').onclick = kill; el.querySelector('.bx-wel-back').onclick = kill;
      el.addEventListener('keydown', e => { if (e.key === 'Escape') kill(); });
      el.querySelector('form').addEventListener('submit', async e => {
        e.preventDefault(); const email = $('#bxWelE').value.trim(); if (!email) return;
        try { await LV.api('/api/newsletter', { method: 'POST', body: JSON.stringify({ email, interests: ['winter'], lang: LV.lang }) }); } catch (err) {}
        const ok = el.querySelector('.bx-wel-ok'); ok.textContent = t('w_ok'); ok.hidden = false; setTimeout(kill, 1800);
      });
      setTimeout(() => $('#bxWelE') && $('#bxWelE').focus(), 50);
    };
    setTimeout(show, 35000);
    document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY < 8) show(); });
  }

  /* ---------- boot ---------- */
  bar(); navLink();
  Promise.all([LV.ready, spinReady]).then(() => {
    home(); pdp(); cards(); shopSpin(); welcome();
    new MutationObserver(() => { cards(); pdp(); }).observe(document.body, { childList: true, subtree: true });
  });
  const relang = window.LV_onLang;
  window.LV_onLang = () => {
    if (relang) relang();
    const b = $('#bxBar'); if (b) { b.remove(); document.body.classList.remove('bx-has-bar'); bar(); }
    if (!SPIN) return;
    ['#studio360', '.bx-winter-band', '#bxLook', '.bx-warm-pdp', '.bx-insp-btn'].forEach(s => $$(s).forEach(x => x.remove()));
    $$('.bx-chip-360').forEach(x => x.setAttribute('aria-label', t('inspect')));
    home(); pdp();
  };
})();
