// Kayışı oynat: seçilen rotayı kayakçının gözünden gösteren 3B görüntü.
// Virajlar haritadaki çizgiden, diklik eğim verisinden gelir; çevre temsilîdir. Mesafe kısaltılır (bol).
import * as T from './three.js';

const RENK = ['#2c8a2b', '#0f86c6', '#d9000d', '#111111'],
  EGIM = [0.12, 0.2, 0.32, 0.42], // eğimi yayımlanmamış pistler için zorluğa göre
  DZ = 2.5, // arazi satır aralığı, m
  EN = 13, // pist yarı genişliği, m
  LIFT = 170; // lift sahnesinin uzunluğu, m
const ORMAN = { yildiztepe: 1, palandoken: 0.12, erciyes: 0 };

// ---- yardımcılar
const sik = (x, a, b) => Math.max(a, Math.min(b, x)),
  kar = (a, b, t) => a + (b - a) * t,
  yum = (t) => ((t = sik(t, 0, 1)), t * t * (3 - 2 * t));
const rast = (n) => () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0), n / 4294967296);
const nokta = (x, y) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
};
const gur = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = yum(x - i),
    b = yum(y - j);
  return kar(kar(nokta(i, j), nokta(i + 1, j), a), kar(nokta(i, j + 1), nokta(i + 1, j + 1), a), b);
};
const yumusat = (a, r) => {
  const t = [0];
  for (const x of a) t.push(t.at(-1) + x);
  return a.map((_, i) => {
    const p = Math.max(0, i - r),
      q = Math.min(a.length, i + r + 1);
    return (t[q] - t[p]) / (q - p);
  });
};

// ---- rotayı sahnelere böl: art arda gelen pist ve geçişler tek iniş, her lift ayrı sahne
function bol(steps) {
  const o = [];
  steps.forEach((s, i) => {
    const lift = s.k == 'l',
      it = { i, s, boy: lift ? LIFT : s.k == 'w' ? 60 : sik(s.m / 4, 120, 900) };
    if (!lift && o.length && !o.at(-1).lift) o.at(-1).it.push(it);
    else o.push({ lift, it: [it] });
  });
  return o;
}

// ---- yol: haritadaki yönler korunur ama sahne hep +z yönünde ilerlesin diye viraj açıları yumuşatılır
function yolKur(b) {
  const yon = [],
    egim = [];
  let top = 0;
  const A = b.it[0].s.pts[0],
    Z = b.it.at(-1).s.pts.at(-1),
    ana = Math.atan2(Z[0] - A[0], Z[1] - A[1]);
  let onceki = ana;
  for (const it of b.it) {
    const p = it.s.pts,
      px = p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0) || 1,
      n = Math.max(2, Math.round(it.boy)),
      g = it.s.k == 'w' ? 0.03 : it.s.g ? it.s.g / 100 : EGIM[it.s.d] || 0.2,
      tepe = 0.35 + 0.25 * (nokta(it.i, 7) * 0.5 + 0.5);
    it.bas = top;
    let j = 1,
      acc = 0;
    for (let k = 0; k < n; k++) {
      const hedef = (k / n) * px;
      let l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
      while (j < p.length - 1 && acc + l < hedef) {
        acc += l;
        j++;
        l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
      }
      let a = Math.atan2(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
      while (a - onceki > Math.PI) a -= 2 * Math.PI;
      while (a - onceki < -Math.PI) a += 2 * Math.PI;
      onceki = a;
      yon.push(b.lift ? 0 : Math.tanh((a - ana) / 1.3));
      const t = k / n - tepe;
      egim.push(b.lift ? (it.s.dn ? 0.26 : -0.26) : g * (0.5 + 0.5 * Math.exp(-t * t * 22)));
    }
    top += n;
    it.son = top;
  }
  const y = yumusat(yumusat(yon, 26), 18),
    e = yumusat(egim, 14);
  // eşit z aralıklı satırlar; başta ve sonda düzlük
  const X = [],
    Y = [],
    S = [],
    G = [];
  let x = 0,
    h = 0,
    z = 0,
    s = -45;
  const son = top + (b.lift ? 200 : 330);
  while (s < son) {
    const i = sik(Math.floor(s), 0, top - 1),
      a = y[i] * (s < 0 ? 0 : s > top ? 1 - yum((s - top) / 60) : 1),
      eg = b.lift ? (s < 0 || s > top ? 0.02 * Math.sign(e[i]) : e[i]) : e[i] * (s < 0 ? 0.25 : s > top ? 0.35 * (1 - yum((s - top) / 70)) : 1);
    X.push(x);
    Y.push(h);
    S.push(s);
    G.push(eg);
    const ds = DZ / Math.cos(a);
    x += Math.tan(a) * DZ;
    h -= eg * ds;
    s += ds;
    z += DZ;
  }
  return { X, Y, S, G, top, n: X.length };
}

const satir = (yol, s) => {
  let a = 0,
    b = yol.n - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (yol.S[m] <= s) a = m;
    else b = m;
  }
  return a + sik((s - yol.S[a]) / (yol.S[b] - yol.S[a]), 0, 1);
};
const oku = (d, r) => {
  const i = sik(Math.floor(r), 0, d.length - 2);
  return kar(d[i], d[i + 1], sik(r - i, 0, 1));
};

// ---- dokular
function tuval(w, h, f) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
const tarak = () => {
  const t = tuval(128, 128, (g) => {
    const r = rast(5);
    g.fillStyle = '#f3f8fc';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(120,165,205,.24)';
      g.fillRect(i * 8, 0, 3, 128);
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.fillRect(i * 8 + 4, 0, 2, 128);
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.7)' : 'rgba(150,185,212,.35)';
      g.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 5);
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
const pano = (yazi, alt, renk) =>
  tuval(1024, 192, (g, w, h) => {
    g.fillStyle = renk;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let p = 92;
    do g.font = `700 ${p}px Rubik, sans-serif`;
    while (g.measureText(yazi).width > w - 60 && (p -= 4) > 24);
    g.fillText(yazi, w / 2, alt ? 74 : h / 2);
    if (alt) {
      p = 46;
      do g.font = `500 ${p}px Rubik, sans-serif`;
      while (g.measureText(alt).width > w - 60 && (p -= 2) > 18);
      g.fillText(alt, w / 2, 148);
    }
  });

// ---- geometri yardımcıları
const geo = (poz, renk, uv, idx) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(poz, 3));
  if (renk) g.setAttribute('color', new T.Float32BufferAttribute(renk, 3));
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
function cam() {
  // üç katlı, uçları karlı çam
  const poz = [],
    renk = [],
    ye = new T.Color('#1f6b45'),
    ka = new T.Color('#eef6fb'),
    c = new T.Color();
  for (const [r, h, y] of [
    [0.24, 0.34, 0.26],
    [0.2, 0.32, 0.45],
    [0.155, 0.3, 0.63],
    [0.105, 0.28, 0.83],
  ]) {
    const k = new T.ConeGeometry(r, h, 10, 3, true).toNonIndexed(),
      p = k.attributes.position;
    for (let i = 0; i < p.count; i++) {
      poz.push(p.getX(i), p.getY(i) + y, p.getZ(i));
      c.copy(ye).lerp(ka, p.getY(i) > h * 0.4 ? 0.95 : p.getY(i) > h * 0.1 ? 0.5 : p.getY(i) > -h * 0.3 ? 0.1 : 0);
      renk.push(c.r, c.g, c.b);
    }
    k.dispose();
  }
  return geo(poz, renk);
}

// ---- bir sahnenin arazisi ve çevresi
function sahneKur(b, o, yol) {
  const sc = new T.Scene(),
    r = rast(b.it[0].i * 97 + 11),
    tohum = b.it[0].i * 31 + 3,
    W = b.lift ? 7 : EN;
  sc.fog = new T.Fog('#d5e6f2', 90, 560);
  sc.add(new T.HemisphereLight('#f2f8ff', '#c3d4e2', 2.35));
  const gun = new T.DirectionalLight('#fff0d6', 2.2);
  gun.position.set(-0.75, 0.55, 0.35);
  sc.add(gun);

  const egri = (z, yan) => 0.1 + 0.2 * gur(z / 110 + tohum, yan * 3.7);
  const yuk = (rr, u) => {
    const z = rr * DZ,
      a = Math.abs(u) - W;
    let y = oku(yol.Y, rr) + 0.22 * gur(z / 17, u / 9 + tohum);
    if (a > 0) {
      const k = yum(a / 9);
      y += 0.7 * k + a * egri(z, Math.sign(u)) * k * (a > 130 ? 130 / a : 1) + gur(z / 26, u / 21 + 9) * Math.min(a * 0.13, 5) + gur(z / 7, u / 6) * 0.3 * k;
    }
    return y;
  };
  const dunya = (rr, u) => [oku(yol.X, rr) + u, yuk(rr, u), rr * DZ];

  const serit = (us, tar) => {
    const poz = [],
      renk = [],
      uv = [],
      idx = [],
      c = new T.Color(),
      a1 = new T.Color('#ffffff'),
      a2 = new T.Color('#cfe4f4');
    for (let i = 0; i < yol.n; i++)
      for (const u of us) {
        const [x, y, z] = dunya(i, u);
        poz.push(x, y, z);
        uv.push(u / 2.4, yol.S[i] / 5);
        c.copy(a1).lerp(a2, tar ? 0.12 + 0.2 * (gur(z / 30, u / 12) * 0.5 + 0.5) : 0.25 + 0.4 * (gur(z / 19, u / 15) * 0.5 + 0.5));
        renk.push(c.r, c.g, c.b);
      }
    const n = us.length;
    for (let i = 0; i < yol.n - 1; i++)
      for (let j = 0; j < n - 1; j++) {
        const p = i * n + j;
        idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
      }
    sc.add(new T.Mesh(geo(poz, renk, uv, idx), new T.MeshLambertMaterial({ vertexColors: true, map: tar ? tarak() : null, side: T.DoubleSide })));
  };
  const dis = [0, 1.5, 4, 8, 13, 20, 30, 44, 64, 92, 130, 190, 280, 420].map((x) => x + W);
  serit([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((x) => x * W), !b.lift);
  serit(dis.map((x) => -x).reverse(), false);
  serit(dis, false);

  // ağaçlar ve kayalar
  const nes = new T.Object3D(),
    sac = (adet, g, m, yaz) => {
      if (!adet) return;
      const im = new T.InstancedMesh(g, m, adet);
      for (let i = 0; i < adet; i++) {
        yaz(i);
        nes.updateMatrix();
        im.setMatrixAt(i, nes.matrix);
      }
      im.frustumCulled = false;
      sc.add(im);
    };
  const orman = ORMAN[o.merkez] ?? 0.4,
    rasgele = (en, bas) => {
      const rr = r() * (yol.n - 2),
        u = (r() < 0.5 ? -1 : 1) * (W + bas + r() ** 1.7 * en);
      return [...dunya(rr, u), rr, u];
    };
  sac(Math.round(sik(yol.n * 3.2, 200, 1900) * orman), cam(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), () => {
    const [x, y, z] = rasgele(130, 5.5),
      h = 5 + r() * 7;
    nes.position.set(x, y - 0.8, z);
    nes.rotation.set(0, r() * 6.3, 0);
    nes.scale.set(h * (0.8 + r() * 0.35), h, h * (0.8 + r() * 0.35));
  });
  sac(Math.round(yol.n * (orman > 0.5 ? 0.06 : 0.35)), new T.DodecahedronGeometry(1), new T.MeshLambertMaterial({ color: '#66727d', flatShading: true }), () => {
    const [x, y, z] = rasgele(120, 7),
      k = 0.5 + r() ** 3 * 4;
    nes.position.set(x, y - k * 0.15, z);
    nes.rotation.set(r() * 3, r() * 3, r() * 3);
    nes.scale.set(k * 1.3, k * 0.8, k);
  });

  const tabela = (rr, yazi, alt, renk) => {
    const g = new T.Group(),
      [x, y, z] = dunya(rr, 0),
      m = new T.MeshLambertMaterial({ color: '#33424f' });
    for (const k of [-1, 1]) {
      const d = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 6.5, 8), m);
      d.position.set(k * 6.2, 3, 0);
      g.add(d);
    }
    const p = new T.Mesh(new T.PlaneGeometry(12.4, 2.3), new T.MeshBasicMaterial({ map: pano(yazi, alt, renk) }));
    p.position.y = 5.2;
    p.rotation.y = Math.PI;
    g.add(p);
    g.position.set(x, y, z);
    sc.add(g);
  };

  if (b.lift) {
    const it = b.it[0],
      gondol = it.s.t == 'gondol',
      teleski = it.s.t == 'teleski',
      ust = teleski ? 4 : 11,
      koyu = new T.MeshLambertMaterial({ color: '#4a5966' }),
      dir = [];
    for (let s = -20; s < yol.top + 180; s += 48) dir.push(satir(yol, s));
    sac(dir.length, new T.CylinderGeometry(0.28, 0.4, 1, 8), koyu, (i) => {
      const [x, , z] = dunya(dir[i], 0),
        y = oku(yol.Y, dir[i]);
      nes.position.set(x - 3, y + ust / 2, z);
      nes.rotation.set(0, 0, 0);
      nes.scale.set(1, ust + 3, 1);
    });
    sac(dir.length, new T.BoxGeometry(7.4, 0.3, 0.4), koyu, (i) => {
      const [x, , z] = dunya(dir[i], 0);
      nes.position.set(x - 3, oku(yol.Y, dir[i]) + ust + 1.4, z);
      nes.scale.set(1, 1, 1);
    });
    for (const u of [0, -6]) {
      const poz = [],
        idx = [];
      for (let i = 0; i < yol.n; i++) {
        const y = yol.Y[i] + ust + 1.2;
        poz.push(u - 0.04, y, i * DZ, u + 0.04, y, i * DZ, u, y + 0.08, i * DZ);
        if (i) for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) idx.push(i * 3 - 3 + p, i * 3 + p, i * 3 - 3 + q, i * 3 - 3 + q, i * 3 + p, i * 3 + q);
      }
      sc.add(new T.Mesh(geo(poz, null, null, idx), new T.MeshBasicMaterial({ color: '#26323c', side: T.DoubleSide })));
    }
    // karşıdan gelen ve öndeki koltuklar ya da kabinler
    const kab = [];
    for (let s = -30; s < yol.top + 180; s += gondol ? 34 : 17) kab.push([s, -6], [s + 9, 0]);
    const cis = new T.Group();
    b.kabin = kab.map(([s, u]) => {
      const g = new T.Group(),
        as = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 2.2, 5), koyu);
      as.position.y = -1.1;
      g.add(as);
      if (gondol) {
        const k = new T.Mesh(new T.BoxGeometry(1.8, 1.9, 2.1), new T.MeshLambertMaterial({ color: '#d9480f' })),
          c = new T.Mesh(new T.BoxGeometry(1.84, 0.8, 1.7), new T.MeshLambertMaterial({ color: '#16303f' }));
        k.position.y = -3;
        c.position.y = -2.75;
        g.add(k, c);
      } else if (!teleski) {
        const k = new T.Mesh(new T.BoxGeometry(2, 0.12, 0.55), koyu),
          a = new T.Mesh(new T.BoxGeometry(2, 0.7, 0.08), koyu);
        k.position.y = -2.5;
        a.position.set(0, -2.1, u ? 0.3 : -0.3);
        g.add(k, a);
      } else {
        const k = new T.Mesh(new T.BoxGeometry(1.1, 0.08, 0.08), koyu);
        k.position.y = -2.3;
        g.add(k);
      }
      cis.add(g);
      return { g, s, u };
    });
    sc.add(cis);
    b.ust = ust;
    tabela(satir(yol, yol.top + 34), o.bitis(b.it[0].i), '', '#0b62a8');
  } else {
    // pist kenarı direkleri: rengi pistin zorluğu
    const dg = new T.CylinderGeometry(0.07, 0.07, 2.4, 6),
      tg = new T.CylinderGeometry(0.34, 0.34, 0.07, 14);
    for (const it of b.it) {
      const s = it.s,
        rk = s.k == 'w' ? '#51606c' : RENK[s.d],
        yer = [];
      for (let d = it.bas + 4; d < it.son; d += 22) for (const k of [-1, 1]) yer.push([satir(yol, d), k * (EN + 0.6)]);
      const koy = (dy, x) => (i) => {
        const [px, py, pz] = dunya(...yer[i]);
        nes.position.set(px, py + dy, pz);
        nes.rotation.set(x, 0, 0);
        nes.scale.set(1, 1, 1);
      };
      sac(yer.length, dg, new T.MeshLambertMaterial({ color: rk }), koy(1.1, 0));
      sac(yer.length, tg, new T.MeshLambertMaterial({ color: rk }), koy(2.3, Math.PI / 2));
      tabela(satir(yol, it.bas + 24), o.ad(it.i), o.bilgi(it.i), rk);
    }
    tabela(satir(yol, yol.top + 6), o.bitis(b.it.at(-1).i), '', '#c2410c');
  }

  // uzak dağlar ve gökyüzü kamerayla birlikte gider
  const uzak = new T.Group();
  const kub = new T.SphereGeometry(2200, 24, 14),
    kr = [],
    c = new T.Color(),
    u1 = new T.Color('#2f7fc4'),
    u2 = new T.Color('#d5e6f2');
  for (let i = 0; i < kub.attributes.position.count; i++) {
    c.copy(u2).lerp(u1, yum(kub.attributes.position.getY(i) / 1500));
    kr.push(c.r, c.g, c.b);
  }
  kub.setAttribute('color', new T.Float32BufferAttribute(kr, 3));
  uzak.add(new T.Mesh(kub, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false })));
  [
    [1900, 330, '#a9c9e0', '#e4eff7', 5],
    [1500, 210, '#bcd5e6', '#f4f9fc', 9],
  ].forEach(([R, H, alt, tepe, k]) => {
    const poz = [],
      renk = [],
      idx = [],
      N = 160,
      p = new T.Color(alt),
      q = new T.Color(tepe);
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2,
        t = (i % N) / N,
        y = H * (0.35 + 0.65 * Math.abs(gur(t * 22, k)) + 0.35 * gur(t * 60, k + 5));
      poz.push(Math.sin(a) * R, -900, Math.cos(a) * R, Math.sin(a) * R, y * 0.45, Math.cos(a) * R, Math.sin(a) * R, y, Math.cos(a) * R);
      for (const e of [u2, p, q]) renk.push(e.r, e.g, e.b);
      if (i) for (const e of [0, 1]) idx.push(i * 3 - 3 + e, i * 3 + e, i * 3 - 2 + e, i * 3 - 2 + e, i * 3 + e, i * 3 + 1 + e);
    }
    uzak.add(new T.Mesh(geo(poz, renk, null, idx), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })));
  });
  sc.add(uzak);
  return { sc, uzak, dunya, yuk };
}

const bosalt = (sc) =>
  sc.traverse((m) => {
    m.geometry?.dispose();
    m.material?.map?.dispose();
    m.material?.dispose();
    m.isInstancedMesh && m.dispose();
  });

// ---- kayaklar, batonlar, lift koltuğu: kameraya bağlı
function kayakci() {
  const kok = new T.Group(),
    kayak = new T.Group(),
    turuncu = new T.Color('#ff6a00'),
    lac = new T.Color('#0d2437'),
    ak = new T.Color('#ffffff');
  const tek = (x) => {
    const g = new T.BoxGeometry(0.105, 0.022, 1.95, 1, 1, 26),
      p = g.attributes.position,
      renk = [];
    for (let i = 0; i < p.count; i++) {
      const t = 0.5 - p.getZ(i) / 1.95; // 0 kuyruk, 1 burun
      if (t > 0.84) {
        const k = (t - 0.84) / 0.16;
        p.setY(i, p.getY(i) + k * k * 0.16);
        p.setX(i, p.getX(i) * (1 - k * k * 0.65));
      } else p.setX(i, p.getX(i) * (0.82 + 0.18 * Math.abs(t - 0.45) * 2.2));
      const c = t > 0.93 ? ak : t > 0.62 && t < 0.66 ? ak : t > 0.5 ? turuncu : lac;
      renk.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(renk, 3));
    g.computeVertexNormals();
    const k = new T.Group(),
      bot = new T.Mesh(new T.BoxGeometry(0.11, 0.16, 0.3), new T.MeshLambertMaterial({ color: '#1b2a37' }));
    bot.position.set(0, 0.09, 0.42);
    k.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true })), bot);
    k.position.x = x;
    return k;
  };
  const sol = tek(-0.15),
    sag = tek(0.15);
  kayak.add(sol, sag);
  kok.add(kayak);
  const baton = (y) => {
    const g = new T.Group(),
      c = new T.Mesh(new T.CylinderGeometry(0.011, 0.008, 1.15, 8), new T.MeshLambertMaterial({ color: '#dfe7ed' })),
      s = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.012, 10), new T.MeshLambertMaterial({ color: '#0d2437' })),
      el = new T.Mesh(new T.SphereGeometry(0.047, 14, 12), new T.MeshLambertMaterial({ color: '#12456e' })),
      kol = new T.Mesh(new T.CylinderGeometry(0.036, 0.055, 0.56, 14), new T.MeshLambertMaterial({ color: '#0b62a8' }));
    c.position.y = -0.5;
    s.position.y = -1.0;
    el.scale.set(0.9, 1.15, 1);
    const sopa = new T.Group(),
      omuz = new T.Group();
    sopa.add(c, s);
    kol.position.y = -0.3;
    omuz.add(kol);
    omuz.rotation.set(-0.85, 0, y * 0.22);
    g.add(sopa, el, omuz);
    g.userData.sopa = sopa;
    return g;
  };
  const bl = baton(-1),
    br = baton(1);
  kok.add(bl, br);
  // telesiyej emniyet çubuğu, gondol penceresi
  const koyu = new T.MeshLambertMaterial({ color: '#33424f' }),
    kutu = (w, h, d, x, y, z, m = koyu) => {
      const k = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      k.position.set(x, y, z);
      return k;
    };
  const koltuk = new T.Group();
  koltuk.add(kutu(2.4, 0.05, 0.05, 0, -0.62, -0.75), kutu(0.05, 0.9, 0.05, -0.95, -0.2, -0.72), kutu(0.05, 0.9, 0.05, 0.95, -0.2, -0.72));
  const gondol = new T.Group();
  gondol.add(kutu(4, 0.9, 0.08, 0, -1.02, -1.3), kutu(4, 0.4, 0.08, 0, 1.2, -1.3), kutu(4, 0.06, 0.1, 0, -0.55, -1.28, new T.MeshLambertMaterial({ color: '#d9480f' })));
  for (const x of [-1.35, 1.35]) gondol.add(kutu(0.12, 2.4, 0.1, x, 0, -1.3));
  kok.add(koltuk, gondol);
  return { kok, kayak, sol, sag, bl, br, koltuk, gondol };
}

// ---- ekran
const HTML = `<canvas class="f-tuval" aria-hidden="true"></canvas>
<div class="f-perde"><div><span class="f-kc"></span><b></b><small></small></div></div>
<div class="f-ust"><span class="f-cip"></span><div aria-live="polite"><b class="f-ad"></b><small class="f-alt"></small></div><button class="f-kapat" aria-label="Haritaya dön">✕</button></div>
<canvas class="f-harita" width="220" height="220" aria-hidden="true"></canvas>
<div class="f-hiz" aria-hidden="true"><strong></strong><span>km/sa</span></div>
<div class="f-dip"><div class="f-cubuk" aria-hidden="true"><i></i></div><div class="f-dug"><button class="f-geri" aria-label="Önceki adım">‹</button><button class="f-oyna go">Duraklat</button><button class="f-kat" aria-label="Oynatma hızı">1×</button><button class="f-ileri" aria-label="Sonraki adım">›</button></div><p>Görüntü temsilîdir, mesafe kısaltılmıştır. Pistteki tabelalara uy.</p></div>`;

export function ac(o) {
  const kutu = document.createElement('div');
  kutu.id = 'fps';
  kutu.setAttribute('role', 'dialog');
  kutu.setAttribute('aria-modal', 'true');
  kutu.setAttribute('aria-label', 'Kayışı kayakçının gözünden izle');
  kutu.innerHTML = HTML;
  const q = (s) => kutu.querySelector(s),
    ren = new T.WebGLRenderer({ canvas: q('.f-tuval'), antialias: true, powerPreference: 'high-performance' });
  document.body.append(kutu);
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  const sakin = matchMedia('(prefers-reduced-motion: reduce)').matches,
    kamera = new T.PerspectiveCamera(75, 1, 0.05, 2600),
    ben = kayakci(),
    bolumler = bol(o.steps);
  kamera.rotation.order = 'YXZ';

  // kar serpintisi
  const NP = 150,
    pp = new Float32Array(NP * 3).fill(-9999),
    pv = Array.from({ length: NP }, () => [0, 0, 0, 0]),
    pg = new T.BufferGeometry();
  pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3));
  const parca = new T.Points(
    pg,
    new T.PointsMaterial({
      size: 0.075,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      map: tuval(32, 32, (g) => {
        const d = g.createRadialGradient(16, 16, 1, 16, 16, 15);
        d.addColorStop(0, '#fff');
        d.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = d;
        g.fillRect(0, 0, 32, 32);
      }),
    }),
  );
  parca.frustumCulled = false;
  let pi = 0;

  let b = null,
    yol = null,
    dn = null,
    s = 0,
    hiz = 0,
    oynuyor = true,
    kat = o.hiz || 1,
    bitti = false,
    gecis = 0, // sahne geçişinde perdenin kalan süresi
    gosterilen = -1,
    once = 0,
    kare = 0,
    acik = true,
    yat = 0,
    sal = 0;

  function boyut() {
    const w = kutu.clientWidth || 1,
      h = kutu.clientHeight || 1;
    ren.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.fov = w < h ? 82 : 70;
    kamera.updateProjectionMatrix();
    const x = Math.min(0.5, Math.tan((kamera.fov * Math.PI) / 360) * kamera.aspect * 0.92 * 0.74);
    ben.bl.userData.x = -x;
    ben.br.userData.x = x;
  }
  const bul = (i) => bolumler.findIndex((x) => x.it.some((t) => t.i == i));
  function git(pos) {
    const i = Math.min(Math.floor(pos), o.steps.length - 1),
      yeni = bolumler[bul(i)];
    if (yeni != b) {
      if (dn) {
        dn.sc.remove(kamera, parca);
        bosalt(dn.sc);
      }
      b = yeni;
      yol = yolKur(b);
      dn = sahneKur(b, o, yol);
      kamera.add(ben.kok);
      dn.sc.add(kamera, parca);
      hiz = b.lift ? 0 : 3;
      yat = 0;
    }
    const it = b.it.find((x) => x.i == i);
    s = kar(it.bas, it.son, Math.min(1, pos - i));
    pp.fill(-9999);
    bitti = pos >= o.steps.length;
    gosterilen = -1;
    perde(1.5);
  }
  function perde(t) {
    gecis = t;
    const it = simdi(),
      d = q('.f-perde');
    d.querySelector('.f-kc').replaceChildren(bitti ? '' : o.cip(it.i));
    d.querySelector('b').textContent = bitti ? 'Vardın' : o.baslik(it.i);
    d.querySelector('small').textContent = bitti ? o.hedef() : o.alt(it.i);
    d.classList.add('var');
  }
  const simdi = () => b.it.find((x) => s < x.son) || b.it.at(-1);
  const posNe = () => {
    if (bitti) return o.steps.length;
    const it = simdi();
    return it.i + sik((s - it.bas) / (it.son - it.bas), 0, 0.9999);
  };
  function yazilar() {
    const it = simdi(),
      n = bitti ? -2 : it.i;
    if (n != gosterilen) {
      gosterilen = n;
      q('.f-cip').replaceChildren(bitti ? '' : o.cip(it.i));
      q('.f-ad').textContent = bitti ? 'Vardın' : o.baslik(it.i);
      q('.f-alt').textContent = bitti ? o.hedef() : o.alt(it.i);
      kutu.dataset.adim = bitti ? 'son' : it.i;
      kutu.dataset.tur = b.lift ? 'lift' : 'pist';
    }
    q('.f-oyna').textContent = bitti ? 'Baştan oynat' : oynuyor ? 'Duraklat' : 'Devam et';
    q('.f-kat').textContent = kat + '×';
  }

  // küçük harita
  const hc = q('.f-harita').getContext('2d'),
    tum = o.steps.flatMap((x) => x.pts),
    kx = tum.map((p) => p[0]),
    ky = tum.map((p) => p[1]),
    x0 = Math.min(...kx),
    y0 = Math.min(...ky),
    kw = Math.max(...kx) - x0 || 1,
    kh = Math.max(...ky) - y0 || 1,
    ko = 176 / Math.max(kw, kh),
    hp = (p) => [22 + (176 - kw * ko) / 2 + (p[0] - x0) * ko, 22 + (176 - kh * ko) / 2 + (p[1] - y0) * ko];
  function haritaCiz(pos) {
    hc.clearRect(0, 0, 220, 220);
    hc.lineCap = hc.lineJoin = 'round';
    for (const x of o.steps) {
      hc.beginPath();
      x.pts.forEach((p, i) => hc[i ? 'lineTo' : 'moveTo'](...hp(p)));
      hc.strokeStyle = '#fff';
      hc.lineWidth = 11;
      hc.stroke();
      hc.strokeStyle = x.k == 'l' ? '#ffb000' : x.k == 'w' ? '#51606c' : RENK[x.d];
      hc.lineWidth = 6;
      hc.stroke();
    }
    const [x, y] = hp(o.yer(pos));
    hc.beginPath();
    hc.arc(x, y, 11, 0, 7);
    hc.fillStyle = '#ff6a00';
    hc.fill();
    hc.strokeStyle = '#fff';
    hc.lineWidth = 4;
    hc.stroke();
  }

  function ilerle(dt) {
    const son = yol.top;
    if (b.lift) hiz += (LIFT / 11 - hiz) * Math.min(1, dt * 1.5);
    else {
      const g = oku(yol.G, satir(yol, s)),
        kalan = son - s,
        hd = Math.min(8 + 30 * g, b == bolumler.at(-1) ? 2.5 + kalan * 0.35 : 99);
      hiz += (hd - hiz) * Math.min(1, dt * 0.9);
    }
    s += hiz * dt;
    if (s < son) return;
    const i = b.it.at(-1).i + 1;
    if (i >= o.steps.length) {
      s = son;
      hiz = 0;
      bitti = true;
      oynuyor = false;
      perde(9e9);
    } else git(i);
  }

  function kamerayiKoy(t, dt) {
    const rr = satir(yol, s),
      D = 0.35,
      lift = b.lift,
      it = b.it[0].s,
      yerde = !lift || it.t == 'teleski';
    let u = 0;
    // dönüş: pist içinde sağa sola S çizer
    const dal = 64,
      gen = sakin || lift ? 0 : 4.6 * yum(s / 40) * yum((yol.top - s) / 40),
      su = (x) => gen * Math.sin((x / dal) * Math.PI * 2);
    u = su(s);
    const [x, y, z] = dn.dunya(rr, u),
      r2 = satir(yol, s + 5),
      [x2, y2, z2] = dn.dunya(r2, su(s + 5)),
      yaw = Math.atan2(-(x2 - x), -(z2 - z)),
      ivme = lift ? 0 : -gen * Math.sin((s / dal) * Math.PI * 2),
      egilme = Math.atan2(y2 - y, Math.hypot(x2 - x, z2 - z));
    // +z yönünde giderken sol taraf +x: +x'e dönüşte sola yat
    yat += ((sakin ? 0 : ivme * 0.045 * Math.min(1, hiz / 10)) - yat) * Math.min(1, dt * 5 + (oynuyor ? 0 : 1));
    const titre = sakin || !yerde ? 0 : Math.sin(t * 23) * 0.012 * Math.min(1, hiz / 15);
    if (yerde) {
      kamera.position.set(x, y + 1.72 + titre, z);
      kamera.rotation.set(egilme * 0.9 - (kamera.aspect < 1 ? 0.2 : 0.17), yaw, yat);
    } else {
      sal += dt;
      kamera.position.set(oku(yol.X, rr), oku(yol.Y, rr) + b.ust - 1.55, z);
      kamera.rotation.set(egilme * 0.55 - 0.16, yaw + (sakin ? 0 : Math.sin(sal * 0.5) * 0.05), sakin ? 0 : Math.sin(sal * 0.9) * 0.014);
    }
    dn.uzak.position.copy(kamera.position);

    // kayaklar
    const gon = lift && it.t == 'gondol',
      tel = lift && !yerde && !gon,
      k = ben.kayak;
    ben.gondol.visible = gon;
    ben.koltuk.visible = tel;
    ben.bl.visible = ben.br.visible = yerde;
    if (yerde) {
      k.position.set(0, -0.86 + titre * 0.6, -1.72);
      k.scale.set(1, 1, 1.25);
      k.rotation.set(0.13, -yat * 0.35, -yat * 1.15);
      ben.sol.position.z = yat * 0.35;
      ben.sag.position.z = -yat * 0.35;
      ben.sol.rotation.set(0, 0, 0);
      ben.sag.rotation.set(0, 0, 0);
      const sl = Math.sin((s / dal) * Math.PI * 2);
      for (const [e, yon] of [
        [ben.bl, -1],
        [ben.br, 1],
      ]) {
        const vur = Math.max(0, sl * -yon) * (sakin ? 0 : 1);
        e.position.set(e.userData.x, -0.34 + vur * 0.05 + titre, -0.92 - vur * 0.08);
        e.userData.sopa.rotation.set(0.35 + vur * 0.45, 0, yon * 0.14);
      }
    } else if (tel) {
      // koltukta: kayaklar aşağıda sallanır
      k.position.set(0, -0.92, -1.75);
      k.scale.set(1, 1, 1);
      k.rotation.set(0.02, 0, 0);
      ben.sol.rotation.set(Math.sin(sal * 1.3) * 0.05, 0.05, 0);
      ben.sag.rotation.set(Math.sin(sal * 1.1 + 1) * 0.05, -0.05, 0);
      ben.sol.position.z = ben.sag.position.z = 0;
    } else {
      // gondolda: kayaklar köşede dik durur
      const kx = Math.min(1.05, Math.tan((kamera.fov * Math.PI) / 360) * kamera.aspect * 0.86);
      k.scale.set(0.6, 0.6, 0.6);
      k.position.set(kx, -0.5, -1.15);
      k.rotation.set(Math.PI / 2 - 0.06, 0, 0);
      ben.sol.rotation.set(0, 0, 0);
      ben.sag.rotation.set(0, 0, 0);
      ben.sol.position.z = ben.sag.position.z = 0;
    }
    ben.sol.position.x = gon ? -0.07 : -0.15;
    ben.sag.position.x = gon ? 0.07 : 0.15;

    if (lift)
      for (const c of b.kabin) {
        const tur = yol.top + 210;
        let cs = c.u ? c.s - s : c.s + s;
        cs = ((((cs + 30) % tur) + tur) % tur) - 30;
        const cr = satir(yol, cs),
          fark = Math.abs(cs - s);
        c.g.visible = c.u ? true : fark > 7;
        c.g.position.set(c.u, oku(yol.Y, cr) + b.ust + 1.2, cr * DZ);
      }

    // serpinti
    if (!lift && oynuyor && !sakin && hiz > 5) {
      const adet = Math.min(5, Math.round(Math.abs(yat) * 18 + hiz / 16));
      for (let n = 0; n < adet; n++) {
        const yan = Math.random() < 0.5 ? -0.2 : 0.2,
          si = Math.sin(yaw),
          co = Math.cos(yaw),
          il = 1.5 + Math.random() * 1.2;
        pp[pi * 3] = x - si * il + co * yan;
        pp[pi * 3 + 1] = y + 0.05;
        pp[pi * 3 + 2] = z - co * il - si * yan;
        const d = -Math.sign(yat || yan) * (1 + Math.random() * 3) * (0.4 + Math.abs(yat) * 4);
        pv[pi] = [-si * hiz * 0.75 + co * d, 0.8 + Math.random() * 2.2, -co * hiz * 0.75 - si * d, 0.7];
        pi = (pi + 1) % NP;
      }
    }
    if (oynuyor)
      for (let n = 0; n < NP; n++) {
        const v = pv[n];
        if (v[3] <= 0) {
          pp[n * 3 + 1] = -9999;
          continue;
        }
        v[3] -= dt;
        v[1] -= 6 * dt;
        for (let e = 0; e < 3; e++) pp[n * 3 + e] += v[e] * dt;
      }
    pg.attributes.position.array.set(pp);
    pg.attributes.position.needsUpdate = true;
  }

  function cerceve(t) {
    if (!acik) return;
    kare = requestAnimationFrame(cerceve);
    const dt = Math.min(0.05, (t - once) / 1000 || 0);
    once = t;
    if (gecis > 0) {
      gecis -= dt * (oynuyor ? Math.sqrt(kat) : 1);
      if (gecis <= 0) q('.f-perde').classList.remove('var');
    }
    // perde kapalıyken bekle, açılırken harekete başla
    if (oynuyor && !bitti && gecis < 0.5) for (let n = 0; n < kat && !bitti && gecis < 0.5; n++) ilerle(dt);
    kamerayiKoy(t / 1000, dt);
    yazilar();
    const p = posNe();
    q('.f-hiz strong').textContent = Math.round(hiz * 3.6);
    q('.f-hiz').hidden = b.lift || bitti;
    q('.f-cubuk i').style.width = (p / o.steps.length) * 100 + '%';
    haritaCiz(p);
    ren.render(dn.sc, kamera);
  }

  let gecmis = false;
  function kapat(geriden) {
    if (!acik) return;
    acik = false;
    cancelAnimationFrame(kare);
    removeEventListener('popstate', geri);
    removeEventListener('keydown', tus, true);
    gz.disconnect();
    const p = posNe();
    bosalt(dn.sc);
    bosalt(ben.kok);
    ren.dispose();
    ren.forceContextLoss();
    kutu.remove();
    if (gecmis && geriden !== true) history.back();
    o.kapandi(p, kat);
  }
  const geri = () => kapat(true);
  const oynaDur = () => {
    if (bitti) {
      oynuyor = true;
      git(0);
    } else oynuyor = !oynuyor;
  };
  const adim = (y) => {
    const i = bitti ? o.steps.length : simdi().i;
    if (y > 0 && i + 1 >= o.steps.length) return;
    git(Math.max(0, y < 0 && !bitti && posNe() - i > 0.12 ? i : i + y));
  };
  const tus = (e) => {
    if (e.key == 'Escape') kapat();
    else if (e.key == 'ArrowRight') adim(1);
    else if (e.key == 'ArrowLeft') adim(-1);
    else if (e.key == ' ' && e.target.tagName != 'BUTTON') oynaDur();
    else if (e.key == 'Tab') {
      // odak pencerenin içinde kalsın
      const d = [...kutu.querySelectorAll('button')],
        i = d.indexOf(document.activeElement);
      d[(i + (e.shiftKey ? d.length - 1 : 1)) % d.length].focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };
  q('.f-kapat').onclick = () => kapat();
  q('.f-oyna').onclick = oynaDur;
  q('.f-ileri').onclick = () => adim(1);
  q('.f-geri').onclick = () => adim(-1);
  q('.f-kat').onclick = () => (kat = kat == 1 ? 2 : kat == 2 ? 4 : 1);
  const gz = new ResizeObserver(boyut);
  gz.observe(kutu);
  try {
    boyut();
    git(o.pos);
    ren.compile(dn.sc, kamera);
  } catch (e) {
    acik = false;
    gz.disconnect();
    kutu.remove();
    throw e;
  }
  addEventListener('keydown', tus, true);
  // telefonun geri tuşu görüntüyü kapatsın
  history.pushState({ fps: 1 }, '');
  gecmis = true;
  addEventListener('popstate', geri);
  q('.f-oyna').focus({ preventScroll: true });
  once = performance.now();
  kare = requestAnimationFrame(cerceve);
  return { kapat };
}
