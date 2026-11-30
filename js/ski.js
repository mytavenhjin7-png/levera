/* LEVERA — Ski & Snowboard. A snowboard built in code with three.js (no video, no model files): it turns as you
   scroll, its layers pull apart to show how it's made, then the page becomes the shop. Snow falls throughout.
   Without WebGL (or with reduced motion) the page is a still poster plus the products. */
(function () {
  const LV = window.LV; if (!LV) return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mn = () => LV.lang !== 'en', L = (a, b) => (mn() ? a : b);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- copy ---------- */
  function texts() {
    $('#skK').textContent = L('Өвөл 26/27 · Цана & Сноуборд', 'Winter 26/27 · Ski & Snowboard');
    $('#skH').innerHTML = L('Уулын<br><em>оргилоос</em> эхэл.', 'Start at<br>the <em>summit</em>.');
    $('#skP').textContent = L('Burton, Atomic, Rossignol, Salomon сноуборд, цана — Oakley, Smith нүдний шил, дуулга, Arc’teryx куртка. Хүргэлт, карго үнэд багтсан.', 'Burton, Atomic, Rossignol and Salomon boards and skis — Oakley and Smith goggles and helmets, Arc’teryx shells. Cargo and delivery included.');
    $('#skGo').querySelector('span').textContent = L('Хэрэгслээ сонгох', 'Shop the gear');
    $('#skHint').textContent = L('Доош гүйлгэ', 'Scroll');
    const L1 = [['Ул', 'Base', 'Синтерлэсэн ул, тос сайн шингээж хурдан гулсана.', 'Sintered base: holds wax, runs fast.'],
      ['Ган ирмэг', 'Steel edges', 'Хатуу мөсөн дээр ч ирмэг нь барьж эргэнэ.', 'Full-wrap edges that hold on hard ice.'],
      ['Модон гол', 'Wood core', 'Хөнгөн, уян мод — давхарга бүрийн зүрх.', 'Light, springy wood: the heart of it.'],
      ['Шилэн утас', 'Fibreglass', 'Хоёр талын шилэн давхарга нь эргэлтийг хүчтэй болгоно.', 'Glass on both sides for pop and grip.'],
      ['Дээд давхарга', 'Topsheet', 'Хүйтэнд хагардаггүй, зураастай ч гоё харагдана.', 'Cold-proof topsheet that wears well.']];
    $('#skLayers').innerHTML = L1.map((x, i) => '<li style="--i:' + i + '"><span class="mono">0' + (i + 1) + '</span><b>' + L(x[0], x[1]) + '</b><p>' + L(x[2], x[3]) + '</p></li>').join('');
    $('#skLayK').textContent = L('Хэрхэн хийгддэг вэ', 'How it is made');
    $('#skLayH').innerHTML = L('Давхарга <em>бүрээр</em>.', 'Layer <em>by</em> layer.');
    $('#skShopK').textContent = L('Цана · Сноуборд · Хэрэгсэл', 'Ski · Snowboard · Gear');
    $('#skShopH').innerHTML = L('Уулын <em>бүрэн</em> хэрэгсэл.', 'Everything for the <em>mountain</em>.');
    document.title = L('Цана & Сноуборд — LEVERA', 'Ski & Snowboard — LEVERA');
  }

  /* ---------- products ---------- */
  const TYPES = ['snowboard', 'ski', 'goggles', 'helmet'];
  const SKI_BRANDS = new Set(['burton', 'atomic', 'rossignol', 'smith']);
  let filter = 'all';
  function products() {
    const ps = LV.products.filter(p => TYPES.includes(p.type) || SKI_BRANDS.has(p.b) || /\b(Sabre|Freedom Insulated Bib|Montana Pro|Step On|Photon|Hawx|Ski Jacket|Ski Boots)\b|\[ak\]/.test(p.en));
    const groups = [['all', L('Бүгд', 'All')], ['snowboard', L('Сноуборд', 'Snowboards')], ['ski', L('Цана', 'Skis')], ['goggles', L('Нүдний шил', 'Goggles')], ['helmet', L('Дуулга', 'Helmets')], ['wear', L('Хувцас, гутал', 'Wear & boots')]];
    const inG = (p, g) => g === 'all' || (g === 'wear' ? !TYPES.includes(p.type) : p.type === g);
    $('#skFilters').innerHTML = groups.filter(g => ps.some(p => inG(p, g[0]))).map(g => '<button type="button" data-f="' + g[0] + '" aria-pressed="' + (filter === g[0]) + '">' + g[1] + ' <small>' + ps.filter(p => inG(p, g[0])).length + '</small></button>').join('');
    $('#skGrid').innerHTML = ps.filter(p => inG(p, filter)).map(LV.card).join('');
  }
  document.addEventListener('click', e => { const b = e.target.closest('#skFilters [data-f]'); if (!b) return; filter = b.dataset.f; products(); });

  /* ---------- the 3D board ---------- */
  async function three() {
    const canvas = $('#skCanvas');
    if (still || !canvas || !window.THREE) { document.body.classList.add('sk-still'); return; }
    let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { document.body.classList.add('sk-still'); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    cam.position.set(0, 0, 14);
    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x0b1220, 0.9));
    const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(4, 6, 8); scene.add(key);
    const rim = new THREE.DirectionalLight(0xC8A86B, 0.9); rim.position.set(-6, -2, -4); scene.add(rim);

    // a pair of real skis: narrow and long with a waist (sidecut), the topsheet is a real ski graphic
    // (assets/ski-top-b.png, cut from the Atomic Bent product photo); tips and tails turn up
    const len = 7.6, wid = 0.66, waist = 0.07;
    const outline = () => {
      const s = new THREE.Shape(), h = len / 2, w = wid / 2, n = 30, r = w;
      const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n, y = -h + r + t * (len - 2 * r); pts.push([w - waist * Math.sin(Math.PI * t), y]); }
      s.moveTo(pts[0][0], pts[0][1]); pts.forEach(p => s.lineTo(p[0], p[1]));
      s.absarc(0, h - r, w, 0, Math.PI, false);
      for (let i = n; i >= 0; i--) s.lineTo(-pts[i][0], pts[i][1]);
      s.absarc(0, -h + r, w, Math.PI, Math.PI * 2, false);
      return s;
    };
    const tex = new THREE.TextureLoader().load('assets/ski-top-b.png');
    if (tex.colorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace; else tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    // bend the geometry so the tip (and a little of the tail) rises like a real ski
    const rocker = geo => { const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), t = (y + len / 2) / len; let lift = 0; if (t > 0.82) lift = Math.pow((t - 0.82) / 0.18, 2) * 0.55; else if (t < 0.1) lift = Math.pow((0.1 - t) / 0.1, 2) * 0.22; p.setZ(k, p.getZ(k) + lift); } geo.computeVertexNormals(); };
    const LAYERS = [
      { c: 0x0f1115, t: 0.05, m: { roughness: 0.25, metalness: 0.1 } },                                // base
      { c: 0xb9c0c8, t: 0.025, m: { roughness: 0.2, metalness: 0.95 }, edge: 1 },                     // steel edges
      { c: 0x7a5530, t: 0.12, m: { roughness: 0.85, metalness: 0 } },                                 // wood core
      { c: 0xe9f1f4, t: 0.025, m: { roughness: 0.3, metalness: 0, transparent: true, opacity: 0.75 } }, // fibreglass
      { c: 0xffffff, t: 0.035, m: { roughness: 0.4, metalness: 0.05, map: tex }, top: 1 }              // topsheet
    ];
    const board = new THREE.Group(), parts = [];
    for (const side of [-1, 1]) {
      const ski = new THREE.Group(); ski.position.x = side * 0.46; ski.position.y = side * 0.25;
      let z = 0;
      LAYERS.forEach((Ly, i) => {
        const geo = new THREE.ExtrudeGeometry(outline(), { depth: Ly.t, bevelEnabled: true, bevelThickness: 0.008, bevelSize: Ly.edge ? 0.02 : 0.006, bevelSegments: 2, curveSegments: 20, steps: 1 });
        if (Ly.top) { geo.computeBoundingBox(); const bb = geo.boundingBox, uv = geo.attributes.uv, pos = geo.attributes.position;
          for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(k) - bb.min.y) / (bb.max.y - bb.min.y)); }
        rocker(geo);
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: Ly.c, ...Ly.m }));
        mesh.position.z = z; mesh.userData.z = z; mesh.userData.i = i; z += Ly.t + 0.008;
        ski.add(mesh); parts.push(mesh);
      });
      board.add(ski);
    }
    board.rotation.set(-0.35, 0, 0.5);
    scene.add(board);

    // snow
    const N = 900, sp = new Float32Array(N * 3), sv = new Float32Array(N);
    for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - 0.5) * 26; sp[i * 3 + 1] = (Math.random() - 0.5) * 18; sp[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2; sv[i] = 0.4 + Math.random() * 0.9; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32; const dg = dot.getContext('2d'), rg = dg.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); dg.fillStyle = rg; dg.fillRect(0, 0, 32, 32);
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.09, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false, opacity: 0.9 }));
    scene.add(snow);

    const size = () => { const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
    size(); addEventListener('resize', size);

    // scroll progress through the pinned stage: 0 = hero, 1 = fully exploded
    const stage = $('#skStage');
    let prog = 0, sm = 0, mx = 0, my = 0;
    const onScroll = () => { const r = stage.getBoundingClientRect(), total = r.height - innerHeight; prog = Math.max(0, Math.min(1, -r.top / Math.max(1, total))); document.body.style.setProperty('--sk', prog.toFixed(3)); };
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
    const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    let last = performance.now();
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      sm += (prog - sm) * Math.min(1, dt * 6);
      const a = ease(Math.min(1, sm / 0.45)), b = ease(Math.max(0, (sm - 0.45) / 0.55));
      // phase A: the board turns from a tilted hero pose to lying flat, seen from above-side; phase B: layers pull apart
      board.rotation.x = -0.35 + a * (-0.85) + my * 0.15;
      board.rotation.y = a * Math.PI * 1.15 + mx * 0.3 + (1 - a) * Math.sin(now / 2400) * 0.25;
      board.rotation.z = 0.5 * (1 - a) + a * 1.5708;
      board.position.x = (1 - a) * 2.2 - a * 0.4 + b * 2.6;
      board.position.y = (1 - a) * 0.2 + Math.sin(now / 1800) * 0.06;
      parts.forEach(m => { m.position.z = m.userData.z + b * m.userData.i * 0.55; });
      cam.position.z = 14 - a * 2.5 + b * 1.5;
      // snow drifts down and sideways
      const p = sg.attributes.position.array;
      for (let i = 0; i < N; i++) { p[i * 3 + 1] -= sv[i] * dt * 1.1; p[i * 3] += Math.sin(now / 1500 + i) * dt * 0.15; if (p[i * 3 + 1] < -9) p[i * 3 + 1] = 9; }
      sg.attributes.position.needsUpdate = true;
      renderer.render(scene, cam);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  LV.ready.then(() => { texts(); products(); three(); });
  document.addEventListener('lv:lang', () => { texts(); products(); });
})();
