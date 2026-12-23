// Resmî sitelerdeki açık/kapalı listelerini okuyup site/ içindeki dosyaları yeniler.
// Liste eksik ya da farklıysa o merkezin dosyasına dokunmaz.
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
const SITE = path.join(__dirname, '..', 'site');
const ER = process.env.ERCIYES_URL || 'https://kayserierciyes.com.tr/pist-ve-teleferik-bilgisi';
const PA = process.env.PALANDOKEN_URL || 'https://www.ejder3200.com/merkez/lok-01/canli-bilgi';
const E_LIFT = [
  'Lifos Gondol',
  'Hitit',
  'Karakulak',
  'Yalçın',
  'Sırt',
  'Divan',
  'Ottoman',
  'Keven',
  'Eğitim T-Bar',
  'Tekir Gondol',
  'Zümrüt',
  'Kartın',
  'Kültepe',
  'Kaniş',
];
const E_PIST =
  '1,1a,1b,2,2a,2b,3,3a,3b,4,5,6,6a,7,7a,8,9,10,10a,11,11a,12,13,13a,13b,14,14a,15,15a,15b,15c,16,16a,16b,16c,17,18,18a,19,19a,19b'.split(
    ',',
  );
const P_PIST = {
  'PL-01': '1A',
  'PL-02': '4A',
  'PL-03': '4D',
  'PL-04': '1B',
  'PL-05': '4B',
  'PL-06': '2',
  'PL-07': '5B',
  'PL-08': '14',
  'PL-09': '4E',
  'PL-10': '4C',
  'PL-11': '12A',
  'PL-12': '3',
  'PL-13': '7A',
  'PL-14': '7B',
  'PL-15': '9',
  'PL-16': '13A',
  'PL-17': '6A',
  'PL-18': '8',
  'PL-19': '13D',
  'PL-20': '13B',
  'PL-21': '13C',
  'PL-22': '6B',
  'PL-23': '12B',
  'PL-24': '10',
  'PL-25': 'SS',
  'PL-26': '11',
  'PL-36': 'SP',
  'S-44': 'AC',
};
const P_LIFT = {
  'L-01': 'Gondol 1',
  'L-02': 'A Lifti (İlk Adım)',
  'L-03': 'Alt Halı',
  'L-04': 'B Lifti (Sultan Tahtı)',
  'L-05': 'C Lifti (Kuzey)',
  'L-06': 'Dedeman Halı',
  'L-07': 'Ejder Lifti',
  'L-08': 'Gondol 2',
  'L-09': 'Gondol Halı',
  'L-10': 'Vadi Lifti',
};
const saat = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Istanbul' }).slice(0, 16).replace(' ', 'T');
const yaz = (dosya, kaynak, l, p) =>
  fs.writeFileSync(
    path.join(SITE, dosya),
    JSON.stringify({ alindi: saat(), kaynak, kapali_liftler: l, kapali_pistler: p }) + '\n',
  );
const tam = (ad, bekle, bul) => {
  const e = bekle.filter((x) => !(x in bul));
  if (e.length) throw Error(`${ad}: bulunamadı: ${e.join(', ')}`);
};

async function erciyes(s) {
  await s.goto(ER, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await s.waitForFunction(
    () => [...document.querySelectorAll('td')].filter((t) => /^\s*-?\s*(Açık|Kapalı)\s*$/.test(t.textContent)).length > 50,
    null,
    { timeout: 45000 },
  );
  const satir = await s.$$eval('tr', (r) =>
    r
      .map((x) => [...x.querySelectorAll('td')].map((t) => t.textContent.replace(/\s+/g, ' ').trim()))
      .filter((x) => x.length >= 3),
  );
  const l = {},
    p = {};
  for (const [tur, ad, durum] of satir) {
    const acik = /Açık/.test(durum);
    if (!acik && !/Kapalı/.test(durum)) continue;
    if (tur == 'Teleferikler') {
      const n = /^T\s*-\s*Bar$/i.test(ad) ? 'Eğitim T-Bar' : ad;
      if (E_LIFT.includes(n)) l[n] = acik;
    }
    if (tur == 'Pistler') {
      const m = ad.match(/^No\s*(\d+[a-z]?)/i);
      if (m && E_PIST.includes(m[1].toLowerCase())) p[m[1].toLowerCase()] = acik;
    }
  }
  tam('Erciyes lift', E_LIFT, l);
  tam('Erciyes pist', E_PIST, p);
  yaz(
    'durum.json',
    ER,
    E_LIFT.filter((x) => !l[x]),
    E_PIST.filter((x) => !p[x]),
  );
  console.log(`Erciyes: ${E_PIST.filter((x) => p[x]).length} pist, ${E_LIFT.filter((x) => l[x]).length} lift açık`);
}
async function liste(s, sekme, kodlar) {
  await s.goto(`${PA}?tab=${sekme}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const n = Object.keys(kodlar).length,
    main = s.locator('main');
  const red = s.getByRole('button', { name: 'Reddet' });
  await main.getByRole('button', { name: `Tümü (${n})` }).waitFor({ timeout: 45000 });
  if (await red.isVisible().catch(() => false)) await red.click();
  await main.getByRole('button', { name: `Tümü (${n})` }).click();
  await main.getByText(Object.keys(kodlar)[0], { exact: true }).first().waitFor({ timeout: 15000 });
  const { bul, acik } = await s.evaluate((ks) => {
    const m = document.querySelector('main'),
      bul = {},
      D = /Açık|Kapalı|Bakımda/g,
      K = /\b(?:PL|S|L)-\d\d\b/g;
    for (const e of m.querySelectorAll('*')) {
      const k = e.textContent.trim();
      if (e.children.length || !ks.includes(k)) continue;
      for (let u = e; u && u != m; u = u.parentElement) {
        const t = u.textContent;
        if (new Set(t.match(K)).size > 1) break;
        const d = t.match(D);
        if (d) {
          bul[k] = d.at(-1) == 'Açık';
          break;
        }
      }
    }
    const b = [...m.querySelectorAll('button')].map((x) => x.textContent.trim().match(/^Açık \((\d+)\)$/)).find(Boolean);
    return { bul, acik: b ? +b[1] : -1 };
  }, Object.keys(kodlar));
  tam('Palandöken ' + sekme, Object.keys(kodlar), bul);
  const say = Object.values(bul).filter(Boolean).length;
  if (say != acik) throw Error(`Palandöken ${sekme}: ${say} açık sayıldı, sitede ${acik} yazıyor`);
  return bul;
}
async function palandoken(s) {
  const p = await liste(s, 'pistes', P_PIST),
    l = await liste(s, 'lifts', P_LIFT),
    k = (o, b) =>
      Object.keys(o)
        .filter((x) => !b[x])
        .map((x) => o[x]);
  yaz('durum-palandoken.json', PA, k(P_LIFT, l), k(P_PIST, p));
  console.log(`Palandöken: ${28 - k(P_PIST, p).length} pist, ${10 - k(P_LIFT, l).length} lift açık`);
}
(async () => {
  const b = await chromium.launch();
  let hata = 0;
  const oku = async (f) => {
    const s = await b.newPage({ locale: 'tr-TR' });
    try {
      await f(s);
    } catch (e) {
      hata++;
      console.log(`::warning::${f.name} yenilenemedi, eski liste kaldı. ${String(e.message).split('\n')[0]}`);
    }
    await s.close();
  };
  await Promise.all([erciyes, palandoken].map(oku));
  await b.close();
  if (hata == 2) console.log('::warning::İki liste de yenilenemedi.');
})();
