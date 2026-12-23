// Değişiklikten sonra çalıştır: npm run kontrol
// Her merkezde, her şey açık ve seviye siyahken, bütün nokta çiftlerinde rota çıkıyor mu; sayfa hatasız ve taşmasız mı bakar.
const { chromium } = require('playwright'),
  sunucu = require('./sunucu');
(async () => {
  const s = sunucu();
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  const adres = `http://localhost:${s.address().port}/`,
    tarayici = await chromium.launch();
  let hata = 0;
  const yaz = (tamam, m) => {
    console.log((tamam ? 'TAMAM ' : 'HATA  ') + m);
    if (!tamam) hata++;
  };
  for (const [ad, boyut] of [
    ['telefon', { width: 390, height: 844 }],
    ['bilgisayar', { width: 1200, height: 850 }],
  ]) {
    const b = await tarayici.newContext({ viewport: boyut, serviceWorkers: 'block' });
    const p = await b.newPage();
    const js = [];
    p.on('pageerror', (e) => js.push(e.message));
    await p.goto(adres);
    const merkezler = await p.$$eval('#mk button', (x) => x.map((y) => y.dataset.k));
    for (const k of merkezler) {
      await p.goto(adres + '#' + k);
      await p.waitForTimeout(500);
      const tasma = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      yaz(tasma <= 0, `${ad}, ${k}: yatay taşma ${tasma} px`);
      // çizgisi olan her pistin rozeti (bağlantıların adı) var mı; en yakın görünümde bütün adlar sığıyor mu
      const [eksik, gizli] = await p.evaluate(async (k) => {
        const var_ = (s) => new Set([...document.querySelectorAll(`[${s}]`)].map((e) => e.getAttribute(s))),
          pist = R[k].P.filter((q) => q[4]).map((q) => q[0]),
          roz = var_('data-pist'),
          adi = var_('data-ad');
        const eksik = pist.filter((n) => (n.length > 3 ? !adi.has(n) : !roz.has(n) || (R[k].nm && !adi.has(n))));
        for (let i = 0; i < 12; i++) {
          document.getElementById('zin').click();
          await new Promise((r) => setTimeout(r, 30));
        }
        const gizli = [...document.querySelectorAll('[data-ad]')].filter((e) => e.style.display == 'none').map((e) => e.dataset.ad);
        document.getElementById('fit').click();
        return [eksik, gizli];
      }, k);
      yaz(!eksik.length && !gizli.length, `${ad}, ${k}: etiketsiz pist ${eksik.length} ${eksik.join(', ')}; yakında gizli ad ${gizli.length} ${gizli.join(', ')}`);
      if (ad === 'telefon') continue;
      await p.evaluate(() => (document.getElementById('st').open = true));
      await p.click('#sall');
      await p.click('[data-l="3"]');
      const [n, kotu] = await p.evaluate(() => {
        const el = (i) => document.getElementById(i),
          sec = (e, v) => {
            e.value = v;
            e.onchange({ target: e });
          },
          kotu = [];
        const v = [...el('from').options].map((o) => o.value).filter(Boolean);
        for (const a of v)
          for (const c of v)
            if (a !== c) {
              sec(el('from'), a);
              sec(el('to'), c);
              if (/yol yok|bağlantı görünmüyor/.test(el('msg').textContent)) kotu.push(a + ' > ' + c);
            }
        return [v.length, kotu];
      });
      yaz(!kotu.length, `${k}: ${n} nokta arasında rotasız çift ${kotu.length} ${kotu.slice(0, 5).join(', ')}`);
    }
    // 3B kayış: açılıyor mu, ilerliyor mu, kapanınca harita kaldığı yerden sürüyor mu
    if (merkezler.length) {
      await p.goto(adres + '#' + merkezler[0]);
      await p.click('#play');
      const acildi = await p.waitForSelector('#fps', { timeout: 20000 }).then(() => true, () => false);
      let gitti = false;
      if (acildi) {
        const en = () => p.evaluate(() => parseFloat(document.querySelector('.f-cubuk i').style.width) || 0);
        const a = await en();
        gitti = await p.waitForFunction((a) => parseFloat(document.querySelector('.f-cubuk i').style.width) > a, a, { timeout: 30000 }).then(() => true, () => false);
        await p.click('.f-kapat');
      }
      yaz(acildi && gitti && !(await p.$('#fps')), `${ad}, ${merkezler[0]}: 3B kayış açıldı ${acildi}, ilerledi ${gitti}`);
    }
    yaz(!js.length, `${ad}: sayfa hatası ${js.length} ${js.slice(0, 3).join(' | ')}`);
    await b.close();
  }
  await tarayici.close();
  s.close();
  process.exit(hata ? 1 : 0);
})();
