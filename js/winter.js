/* LEVERA — winter.html: the −40°C edit. Every cold-weather piece in the shop, grouped by our warmth guide
   (LV.warmth in boost.js), with Ulaanbaatar's live temperature (Open-Meteo, no key) and a layering guide. */
(function () {
  const LV = window.LV; if (!LV || !document.getElementById('winterPage')) return;
  const $ = s => document.querySelector(s);
  const mn = () => LV.lang !== 'en';
  const W = {
    k: ['−40°C · Өвлийн цуглуулга', '−40°C · The Winter Edit'],
    h: ['Улаанбаатарын <em>өвөлд</em> бэлэн', 'Ready for an <em>Ulaanbaatar</em> winter'],
    p: ['Дэлхийн хамгийн хүйтэн нийслэлд зориулж сонгосон парк, өдөн куртка, дулаан гутал, малгай, ороолт. Бүх үнэд карго, хүргэлт багтсан.', 'Parkas, down jackets, insulated boots, hats and scarves picked for the world’s coldest capital. Cargo and delivery included in every price.'],
    shop: ['Цуглуулга үзэх', 'Shop the edit'], now: ['Улаанбаатар одоо', 'Ulaanbaatar now'], feel: ['Мэдрэгдэх {t}°C', 'Feels like {t}°C'],
    sort: ['Эрэмбэлэх', 'Sort'], more: ['Цааш үзэх', 'Load more'], count: ['{n} бараа', '{n} pieces'],
    note: ['Дулааны түвшин бол LEVERA-ийн ойролцоо заавар — брэндийн албан ёсны үнэлгээ биш. Давхарлалт, салхи, хөдөлгөөнөөс хамаарна.', 'Warmth levels are LEVERA’s approximate guide, not an official brand rating. Layering, wind and activity all matter.'],
    all: ['Бүгд', 'All'], t40: ['−40°C', '−40°C'], t30: ['−30°C', '−30°C'], t20: ['−20°C', '−20°C'], boots: ['Гутал', 'Boots'], acc: ['Малгай, ороолт', 'Hats & scarves'],
    s_warm: ['Хамгийн дулаан нь эхэндээ', 'Warmest first'], s_low: ['Үнэ: багаас их', 'Price: low to high'], s_high: ['Үнэ: ихээс бага', 'Price: high to low'],
    layers: [
      ['01', 'Суурь давхарга', 'Base layer', 'Биед наалдсан, хөлс шингээдэг — HEATTECH, ноос.', 'Close to the skin, moves sweat away — HEATTECH, merino.', 'shop.html?q=heattech'],
      ['02', 'Дунд давхарга', 'Mid layer', 'Дулаан хадгална — флийс, нимгэн өдөн куртка.', 'Holds the heat — fleece, a light down jacket.', 'shop.html?q=fleece'],
      ['03', 'Гадна давхарга', 'Outer shell', 'Салхи, цаснаас хамгаална — парк, өдөн куртка.', 'Stops wind and snow — a parka or down jacket.', 'shop.html?type=puffer'],
      ['04', 'Хөл, толгой', 'Feet & head', 'Дулаалгатай гутал, малгай, ороолт — дулааны 40% эндээс алдагдана.', 'Insulated boots, a hat, a scarf — where most heat escapes.', 'shop.html?type=boot']
    ],
    faq: [
      ['−40°C-д ямар куртка хэрэгтэй вэ?', 'What jacket do I need for −40°C?', 'Өдөн дүүргэлттэй, өвдөг хүртэл урт, малгайтай парк (Canada Goose Expedition, TNF Himalayan, McMurdo г.м.) хамгийн тохиромжтой. Доор нь суурь, дунд давхарга өмсөөрэй.', 'A knee-length down parka with a hood (Canada Goose Expedition, TNF Himalayan, McMurdo) is the safest choice. Wear a base and a mid layer underneath.'],
      ['Хэмжээгээ яаж сонгох вэ?', 'How do I pick my size?', 'Өвлийн куртканы доор зузаан давхарга өмсдөг тул ихэнх хүн ердийн хэмжээгээ авдаг. Эргэлзвэл барааны хуудасны «Хэмжээний заавар»-ыг үзээд, 9993 5918-д залгаарай.', 'Most people take their usual size, since winter jackets are cut for layers. If unsure, check the size guide on the product page or call 9993 5918.'],
      ['Хэзээ ирэх вэ?', 'When will it arrive?', 'Захиалснаас хойш 7–14 хоногт Улаанбаатарт хүргэнэ. Карго, хүргэлтийн төлбөр үнэд багтсан.', 'Delivered in Ulaanbaatar 7–14 days after you order. Cargo and delivery are in the price.'],
      ['Бараа жинхэнэ үү?', 'Is it authentic?', 'Бид албан ёсны дэлгүүр, баталгаат платформоос худалдан авдаг. Эргэлзээтэй бол захиалахаас өмнө бидэнтэй холбогдоорой.', 'We buy from official stores and verified platforms. Ask us before you order if you have any doubt.']
    ]
  };
  const tx = k => W[k][mn() ? 0 : 1];
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  let tier = 'all', sort = 'warm', shown = 24, list = [];
  const TIERS = [['all', null], ['t40', '#0E2238'], ['t30', '#1E4E79'], ['t20', '#5BA4D9'], ['boots', '#8A6A3D'], ['acc', '#B8A27A']];

  function texts() {
    document.querySelectorAll('[data-wn]').forEach(el => { el.textContent = tx(el.dataset.wn); });
    document.querySelectorAll('[data-wn-html]').forEach(el => { el.innerHTML = tx(el.dataset.wnHtml); });
    document.title = (mn() ? '−40°C Өвлийн цуглуулга' : '−40°C Winter Edit') + ' — LEVERA';
    $('#wnTiers').innerHTML = TIERS.map(([k, c]) => '<button type="button" data-t="' + k + '" aria-pressed="' + (k === tier) + '">' + (c ? '<i style="background:' + c + '"></i>' : '') + tx(k) + '</button>').join('');
    $('#wnSort').innerHTML = ['s_warm', 's_low', 's_high'].map(k => '<option value="' + k.slice(2) + '"' + (k.slice(2) === sort ? ' selected' : '') + '>' + tx(k) + '</option>').join('');
    $('#wnLayers').innerHTML = W.layers.map(l => '<div class="wn-layer"><span class="n">' + l[0] + '</span><b>' + (mn() ? l[1] : l[2]) + '</b><p>' + (mn() ? l[3] : l[4]) + '</p><a href="' + l[5] + '">' + (mn() ? 'Үзэх →' : 'Shop →') + '</a></div>').join('');
    $('#wnFaq').innerHTML = '<div class="eyebrow">FAQ</div>' + W.faq.map(f => '<details><summary>' + (mn() ? f[0] : f[1]) + '</summary><p>' + (mn() ? f[2] : f[3]) + '</p></details>').join('');
  }
  function pool() {
    return LV.products.map(p => ({ p, w: LV.warmth(p) })).filter(x => x.w).filter(({ p, w }) => {
      if (tier === 'all') return true;
      if (tier === 'boots') return w.kind === 'boot';
      if (tier === 'acc') return w.kind === 'acc';
      const lim = { t40: -40, t30: -30, t20: -20 }[tier];
      return w.kind !== 'acc' && w.to != null && w.to <= lim && w.to > lim - 10;
    });
  }
  function render() {
    const by = { warm: (a, b) => ((a.w.to ?? 99) - (b.w.to ?? 99)) || (b.p.feat - a.p.feat), low: (a, b) => a.p.price - b.p.price, high: (a, b) => b.p.price - a.p.price }[sort];
    list = pool().sort(by).map(x => x.p);
    $('#wnCount').textContent = fill(tx('count'), { n: list.length.toLocaleString() });
    $('#wnGrid').innerHTML = list.slice(0, shown).map((p, i) => LV.card(p, i)).join('');
    $('#wnMore').hidden = list.length <= shown;
    if (LV.reveal) LV.reveal($('#wnGrid'));
  }
  // live weather for Ulaanbaatar; quietly stays "—" offline
  function weather() {
    fetch('https://api.open-meteo.com/v1/forecast?latitude=47.92&longitude=106.92&current=temperature_2m,apparent_temperature&timezone=Asia%2FUlaanbaatar')
      .then(r => r.json()).then(j => { const c = j.current || {}; if (c.temperature_2m == null) return; $('#wnTemp').textContent = Math.round(c.temperature_2m) + '°C'; $('#wnFeel').textContent = fill(tx('feel'), { t: Math.round(c.apparent_temperature) }); })
      .catch(() => {});
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#wnTiers [data-t]'); if (b) { tier = b.dataset.t; shown = 24; texts(); render(); }
    if (e.target.closest('#wnMore')) { shown += 24; render(); }
  });
  document.addEventListener('change', e => { if (e.target.id === 'wnSort') { sort = e.target.value; render(); } });
  LV.ready.then(() => { texts(); render(); weather(); });
  const prev = window.LV_onLang; window.LV_onLang = () => { if (prev) prev(); texts(); render(); };
})();
