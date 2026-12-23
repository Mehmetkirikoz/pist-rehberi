{
  const $ = (i) => document.getElementById(i),
    NS = 'http://www.w3.org/2000/svg';
  let stop = null,
    cur0 = null;
  function boot(K) {
    stop?.();
    cur0 = K;
    const C = R[K],
      { N, L, P, W, LN, PR } = C,
      SL = C.P.some((p) => p[2]), // eğim biliniyor
      NR = !C.nm; // pistler numarayla anılıyor
    let dead = false;
    const DN = C.dn,
      V = [2.5, 4, 7, 8];
    const xy = (k) => [N[k][1], N[k][2]],
      plen = (a) => a.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) : 0), 0);
    const E = [];
    for (const [n, d, g, mp, path] of P)
      if (path)
        for (const part of path.split('|')) {
          let a = null,
            pts = [];
          for (const t of part.trim().split(/\s+/)) {
            if (t.includes(',')) {
              pts.push(t.split(',').map(Number));
              continue;
            }
            pts.push(xy(t));
            if (a) {
              const m = plen(pts) * mp;
              E.push({ k: 'p', n, d, g, a, b: t, pts, m, s: m / V[d] });
            }
            a = t;
            pts = [xy(t)];
          }
        }
    for (const p of P)
      if (LN[p[0]] && p[4]) {
        const f = p[4]
            .split('|')[0]
            .trim()
            .split(/\s+/)
            .map((t) => (t.includes(',') ? t.split(',').map(Number) : xy(t))),
          k = LN[p[0]] / (plen(f) * p[3]);
        for (const e of E)
          if (e.k == 'p' && e.n == p[0]) {
            e.m *= k;
            e.s *= k;
          }
      }
    for (const [no, n, a, b, m, v, t] of L)
      if (a) {
        E.push({ k: 'l', n, no, t, a, b, pts: [xy(a), xy(b)], m, s: m / v });
        if (t == 'gondol') E.push({ k: 'l', dn: 1, n, no, t, a: b, b: a, pts: [xy(b), xy(a)], m, s: m / v });
      }
    for (const [a, b, one] of W) {
      const f = (a, b) => E.push({ k: 'w', n: 'Geçiş', a, b, pts: [xy(a), xy(b)], m: 0, s: one ? 20 : 120 });
      f(a, b);
      one || f(b, a);
    }
    const out = {};
    E.forEach((e) => (out[e.a] ??= []).push(e));
    const PI = {};
    P.forEach((p) => (PI[p[0]] = { d: p[1], g: p[2] }));
    // C.file resmî siteden alınan açık/kapalı tablosudur; C.S0 yalnızca dosya okunamazsa kullanılır
    let S0 = { ...C.S0 };
    const adopt = () => {
      S.at = S0.at;
      S.lc = [...S0.lc];
      S.pc = [...S0.pc];
    };
    let S = { from: C.from, to: C.to, lvl: 2, ...S0 };
    try {
      const o = JSON.parse(localStorage.getItem(K + '1'));
      if (o && o.lc && o.pc) S = { ...S, ...o, at: o.at };
    } catch {}
    if (S.at != S0.at && !(S.at > S0.at)) adopt();
    const save = () => {
      try {
        localStorage.setItem(K + '1', JSON.stringify(S));
      } catch {}
    };
    const ok = (e, r) =>
      e.k == 'w' || (e.k == 'l' ? r.open || !S.lc.includes(e.n) : (r.lvl || e.d <= S.lvl) && (r.open || !S.pc.includes(e.n)));
    const pen = (e) =>
      e.k == 'p' ? (e.m / 5) * (1 + 0.25 * Math.max(0, e.d - 1)) + 15 : e.s + (e.dn ? 1500 : e.k == 'l' ? 180 : 60);
    // en kısa süreli yol: src düğümünden her yere
    function dijk(src, r) {
      const D = { [src]: 0 },
        B = {},
        Q = new Set([src]),
        fin = new Set();
      while (Q.size) {
        let u = null;
        for (const q of Q) if (u === null || D[q] < D[u]) u = q;
        Q.delete(u);
        fin.add(u);
        for (const e of out[u] || [])
          if (!fin.has(e.b) && ok(e, r)) {
            const c = D[u] + pen(e);
            if (!(c >= D[e.b])) {
              D[e.b] = c;
              B[e.b] = e;
              Q.add(e.b);
            }
          }
      }
      return { D, B };
    }
    const back = (B, src, t) => {
      const o = [];
      while (t != src) {
        const e = B[t];
        o.unshift(e);
        t = e.a;
      }
      return o;
    };
    function cut(e, t) {
      let L0 = plen(e.pts) * t,
        i = 1;
      for (; i < e.pts.length - 1; i++) {
        const s = plen(e.pts.slice(i - 1, i + 1));
        if (L0 <= s) break;
        L0 -= s;
      }
      const [p, q] = [e.pts[i - 1], e.pts[i]],
        s = plen([p, q]) || 1,
        f = Math.min(1, L0 / s);
      return {
        ...e,
        pts: [[p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], ...e.pts.slice(i)],
        m: e.m * (1 - t),
        s: e.s * (1 - t),
        part: 1,
      };
    }
    function startOf() {
      if (!S.from) return null;
      const [k, v, t] = S.from.split(':');
      if (k == 'n') return { node: v, pre: [] };
      if (k == 'e') {
        const e = E[+v];
        return { node: e.b, pre: [cut(e, +t)], e };
      }
      const e = E.find((x) => x.k == 'p' && x.n == v);
      return { node: e.b, pre: [e], e };
    }
    function solve(r) {
      const s = startOf(),
        { D, B } = dijk(s.node, r),
        [k, v] = S.to.split(':');
      if (k == 'n') {
        return D[v] === undefined ? null : [...s.pre, ...back(B, s.node, v)];
      }
      const es = E.filter((e) => e.k == 'p' && e.n == v);
      let idx = -1;
      if (s.e && s.e.n == v && s.e.k == 'p') {
        const i = es.findIndex((e) => e.a == s.e.a && e.b == s.e.b),
          o = [...s.pre];
        let b = s.e.b;
        for (const e of es.slice(i + 1))
          if (e.a == b && ok(e, r)) {
            o.push(e);
            b = e.b;
          }
        return o;
      }
      for (let i = 0; i < es.length; i++)
        if (D[es[i].a] !== undefined && ok(es[i], r)) {
          idx = i;
          break;
        }
      if (idx < 0) return null;
      const o = [...s.pre, ...back(B, s.node, es[idx].a), es[idx]];
      let b = es[idx].b;
      for (const e of es.slice(idx + 1))
        if (e.a == b) {
          o.push(e);
          b = e.b;
        }
      return o;
    }
    let steps = [],
      pos = 0,
      cur = 0,
      playing = false,
      speed = 1,
      pick = null,
      last = 0;
    function mk(es) {
      const o = [];
      for (const e of es) {
        const l = o.at(-1);
        if (l && l.k == e.k && l.n == e.n && !!l.dn == !!e.dn && e.k != 'l') {
          l.pts = [...l.pts, ...e.pts.slice(1)];
          l.m += e.m;
          l.s += e.s;
          l.b = e.b;
          l.es.push(e);
        } else o.push({ ...e, es: [e] });
      }
      o.forEach((s) => (s.px = plen(s.pts) || 1));
      return o;
    }
    const chip = (e) => {
      const c = document.createElement('span');
      c.className = 'chip ' + (e.k == 'l' ? 'lf' : e.k == 'w' ? 'wk' : 'd' + e.d);
      c.textContent = e.k == 'l' ? e.no : e.k == 'w' ? '→' : num(e.n) ? e.n : '↘';
      return c;
    };
    const nm = (k) => N[k][0] || '',
      min = (s) => Math.max(1, Math.round(s / 60)) + ' dk',
      num = (n) => n.length < 4,
      pn = (n) => (NR ? n + ' numaralı pist' : `${C.nm[n]} (${n})`),
      po = (n) => (NR ? n + ' numara' : `${n} ${C.nm[n]}`);
    const ttl = (e) =>
      e.k == 'l'
        ? e.dn
          ? `${e.n} ile aşağı in`
          : `${e.n}: ${e.t == 'gondol' ? 'gondola' : e.t == 'teleski' ? 'teleskiye' : 'telesiyeje'} bin`
        : e.k == 'w'
          ? 'Kısa geçiş'
          : num(e.n)
            ? NR
              ? `${e.n} numaralı pistten kay`
              : `${pn(e.n)} pistinden kay`
            : e.n;
    function sub(e, i) {
      const nx = steps[i + 1];
      if (e.k == 'l')
        return e.dn ? 'Kayaklı iniş için önce görevliye sor' : `${e.m.toLocaleString('tr')} m, yaklaşık ${min(e.s)}`;
      if (e.k == 'w') return nm(e.b) ? `Hedef: ${nm(e.b)}` : 'Piste çık';
      let t = `${DN[e.d]}${e.g ? `, en dik yeri %${e.g}` : ''}`;
      if (nx && nx.k == 'p')
        t += `. Ayrımda ${num(nx.n) ? (NR ? nx.n + ' numaraya' : pn(nx.n) + ' pistine') : 'bağlantı pistine'} geç`;
      else if (nm(e.b)) t += `. Bitiş: ${nm(e.b)}`;
      return t;
    }
    function label() {
      if (!S.from) return S.to ? 'Neredesin?' : 'Boş harita';
      const [k, v] = S.from.split(':');
      return k == 'n'
        ? nm(v)
        : k == 'e'
          ? E[+v].k == 'l'
            ? E[+v].n + ' üzerinde'
            : NR
              ? E[+v].n + ' numaralı pistte'
              : pn(E[+v].n) + ' pistinde'
          : NR
            ? v + ' numaralı pistte'
            : pn(v) + ' pistinde';
    }
    let T = null;
    function totals() {
      const g = (k, f) => steps.filter((s) => s.k == k).reduce((a, s) => a + s[f], 0),
        mm = (x) => Math.round(x / 60),
        tt = $('tot');
      tt.hidden = !steps.length;
      T = null;
      if (!steps.length) return;
      const km = Math.round(g('p', 'm') / 10) * 10,
        lm = Math.round(g('l', 'm') / 10) * 10,
        all = Math.max(1, mm(g('p', 's') + g('l', 's') + g('w', 's'))),
        l = mm(g('l', 's')),
        w = mm(g('w', 's')),
        k = Math.max(0, all - l - w),
        n = steps.filter((s) => s.k == 'l').length;
      T = [`${n} lift`, `${all} dk`, `${km.toLocaleString('tr')} m kayış`];
      const box = (a, b) => {
          const d = document.createElement('div'),
            x = document.createElement('strong'),
            y = document.createElement('span');
          x.textContent = a;
          y.textContent = b;
          d.append(x, y);
          return d;
        },
        p = document.createElement('p');
      p.className = 'note';
      p.textContent =
        [k ? `Kayış ${k} dk` : '', n ? `liftte ${l} dk (${lm.toLocaleString('tr')} m)` : '', w ? `kısa geçişler ${w} dk` : '']
          .filter(Boolean)
          .join(', ') + '. Süre yaklaşıktır, kuyruk ve mola hariç.';
      tt.replaceChildren(
        box(n, 'lift binişi'),
        box(all + ' dk', 'toplam süre'),
        box(km.toLocaleString('tr') + ' m', 'toplam kayış'),
        p,
      );
    }
    function calc() {
      lk = null;
      save();
      playing = false;
      pos = 0;
      cur = 0;
      let m = '',
        r = S.from && S.to ? solve({}) : [];
      if (!S.from || !S.to);
      else if (S.from == S.to && S.to[0] == 'n') {
        r = [];
        m = 'Zaten buradasın. Başka bir hedef seç.';
      } else if (!r) {
        const a = solve({ lvl: 1 }),
          b = solve({ open: 1 }),
          c = solve({ lvl: 1, open: 1 });
        r = a || b || c;
        const cl = r
            ? [
                ...new Set(
                  r
                    .filter((e) => e.k != 'w' && (e.k == 'l' ? S.lc : S.pc).includes(e.n))
                    .map((e) => (e.k == 'l' ? e.n : pn(e.n))),
                ),
              ]
            : [],
          hd = r ? [...new Set(r.filter((e) => e.k == 'p' && e.d > S.lvl).map((e) => e.n))] : [];
        m =
          r && P.every((p) => !num(p[0]) || S.pc.includes(p[0]))
            ? 'Resmî listede bütün pistler kapalı görünüyor. Bu rota, geçtiği pist ve liftler açıkken geçerlidir.' +
              (hd.length ? ` Seviyenden zor pist var: ${hd.join(', ')}.` : '')
            : r
              ? 'Seçtiğin koşullarla yol yok. Gösterilen rota için ' +
                [
                  cl.length ? `${cl.join(', ')} açık olmalı` : '',
                  hd.length ? `seviyenden zor olan ${hd.join(', ')} gerekiyor` : '',
                ]
                  .filter(Boolean)
                  .join(' ve ') +
                '.'
              : 'Haritada bu iki nokta arasında bir bağlantı görünmüyor.';
      }
      if (r?.some((e) => e.dn) && !m)
        m =
          S.lvl == 1
            ? 'Kolay pistlerle bağlantı olmadığı için gondolla iniş gösteriliyor. Kayaklı inişe izin olup olmadığını görevliye sor.'
            : 'Rotada gondolla iniş var; izin olup olmadığını görevliye sor.';
      steps = mk(r || []);
      $('msg').textContent = m;
      totals();
      $('sum').textContent = steps.length
        ? 'Yerini ve hedefini haritaya dokunarak da seçebilirsin.'
        : S.from && !S.to
          ? 'Şimdi haritada gideceğin yere dokun ya da listeden seç.'
          : 'Haritaya dokunarak yerini seç.';
      const rp = [...new Set(steps.filter((s) => s.k == 'p' && num(s.n)).map((s) => s.n))];
      bars('rb', rp);
      $('rbt').hidden = !rp.length;
      bars(
        'ab',
        RK.map((p) => p[0]),
      );
      const so = startOf()?.e,
        tp = S.to[0] == 'p' ? S.to.slice(2) : null;
      foc = tp || (so && so.k == 'p' ? so.n : rp[0]) || (S.from && S.to ? foc || C.foc : null);
      $('ss').hidden = !foc;
      $('sa').hidden = $('pl').hidden = !steps.length;
      $('so').hidden = !S.from;
      $('clr').hidden = !S.from && !S.to && !S.vo;
      band();
      $('swap').disabled = !S.from || !S.to;
      $('food').disabled = $('gate').disabled = !S.from;
      ui();
      if (foc) slope(foc);
      draw();
      fit(1);
    }
    const opt = (v, t) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = t;
      return o;
    };
    function fill(sel, val) {
      const s = $(sel);
      s.replaceChildren();
      if (!val) s.append(opt('', 'Seçilmedi'));
      if (val[0] == 'e') s.append(opt(val, label() + ' (haritadan)'));
      const g = (t, a) => {
          const o = document.createElement('optgroup');
          o.label = t;
          o.append(...a);
          s.append(o);
        },
        st = (ks) => ks.map((k) => opt('n:' + k, nm(k)));
      const G = C.gates;
      g(C.gl, st(G));
      g('Lift istasyonları', st(Object.keys(N).filter((k) => N[k][0] && !G.includes(k))));
      g(
        'Pistler',
        P.filter((p) => num(p[0]) && p[4]).map((p) => opt('p:' + p[0], `${po(p[0])}, ${DN[p[1]].toLowerCase()}`)),
      );
      s.value = val;
    }
    function ui() {
      fill('from', S.from);
      fill('to', S.to);
      document.querySelectorAll('#lvl button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.l == S.lvl));
      $('steps').replaceChildren(
        ...steps.map((s, i) => {
          const li = document.createElement('li'),
            b = document.createElement('button'),
            d = document.createElement('span'),
            h = document.createElement('b'),
            m = document.createElement('small');
          h.textContent = ttl(s);
          m.textContent = sub(s, i);
          d.append(h, m);
          b.append(chip(s), d);
          b.onclick = () => {
            playing = false;
            pos = i;
            tick(true);
          };
          li.append(b);
          return li;
        }),
      );
      const s = startOf(),
        seen = new Set(),
        o = [];
      const walk = (n, dep) => {
        for (const e of out[n] || []) {
          if (e.dn) continue;
          if (e.k == 'w') {
            dep < 1 && walk(e.b, dep + 1);
            continue;
          }
          if (!seen.has(e.n)) {
            seen.add(e.n);
            o.push(e);
          }
        }
      };
      if (s) walk(s.node, 0);
      $('opth').textContent = s?.e ? 'İlk ayrımda seçeneklerin' : 'Buradan seçeneklerin';
      $('opts').replaceChildren(
        ...o.map((e) => {
          const b = document.createElement('button'),
            x = !ok(e, { lvl: 1 });
          b.append(chip(e), (e.k == 'l' ? e.n + ' ile çık' : num(e.n) ? DN[e.d] : e.n) + (x ? ' (kapalı)' : ''));
          b.onclick = () => {
            S.to = e.k == 'p' && num(e.n) ? 'p:' + e.n : 'n:' + e.b;
            calc();
          };
          return b;
        }),
      );
      const tg = (id, ns, arr, nm) =>
        $(id).replaceChildren(
          ...ns.map((n) => {
            const b = document.createElement('button');
            b.textContent = nm ? n + ' ' + nm[n] : n;
            b.setAttribute('aria-pressed', !S[arr].includes(n));
            b.onclick = () => {
              S[arr] = S[arr].includes(n) ? S[arr].filter((x) => x != n) : [...S[arr], n];
              calc();
            };
            return b;
          }),
        );
      tg(
        'tl',
        L.map((l) => l[1]),
        'lc',
      );
      tg('tp', P.map((p) => p[0]).filter(num), 'pc', C.nm);
      hud();
    }
    function hud() {
      const h = $('hud');
      h.replaceChildren();
      if (T && !pick && !lk) {
        const x = document.createElement('div');
        x.className = 'ht';
        x.append(
          ...T.map((t) => {
            const q = document.createElement('span');
            q.textContent = t;
            return q;
          }),
        );
        h.append(x);
      }
      const d = document.createElement('div'),
        b = document.createElement('b'),
        m = document.createElement('small');
      let sl = null;
      if (pick) {
        b.textContent = pick == 'from' ? 'Bulunduğun yere dokun' : 'Gideceğin piste ya da istasyona dokun';
        m.textContent = 'Yakınlaştırmak için iki parmağını kullan';
      } else if (lk) {
        const p = PI[lk];
        h.append(chip({ k: 'p', n: lk, d: p.d }));
        b.textContent = NR ? lk + ' numaralı pistin eğimi' : pn(lk);
        m.textContent = DN[p.d] + (SL ? ', en dik yerinde' : '');
        sl = mkd('div', SL ? '%' + p.g : uz(lk), 'hs');
        SL && sl.append(mkd('small', deg(p.g) + '°'));
      } else if (!steps.length) {
        b.textContent = S.vo && !S.from ? 'Açık pistler' : label();
        m.textContent =
          S.vo && !S.from
            ? 'Kesik gri çizgiler kapalı. Yerine dokunarak başla'
            : !S.from
              ? 'Bulunduğun yere dokunarak başla'
              : S.from == S.to
                ? 'Başka bir hedef seç'
                : 'Şimdi gideceğin yere dokun';
      } else if (pos >= steps.length) {
        b.textContent = 'Vardın';
        m.textContent = $('to').selectedOptions[0]?.textContent || '';
      } else {
        const s = steps[cur];
        h.append(chip(s));
        b.textContent = ttl(s);
        m.textContent = sub(s, cur);
        if (s.g) {
          sl = mkd('div', '%' + s.g, 'hs');
          sl.append(mkd('small', deg(s.g) + '°'));
        }
      }
      d.append(b, m);
      h.append(d, sl || '');
      $('play').textContent = playing
        ? 'Duraklat'
        : pos >= steps.length && steps.length
          ? 'Baştan oynat'
          : pos > 0
            ? 'Devam et'
            : 'Kayışı oynat';
      $('play').disabled = !steps.length;
      [...$('steps').children].forEach((l, i) => {
        l.className = i < cur || pos >= steps.length ? 'done' : i == cur ? 'now' : '';
      });
    }
    function band() {
      const d = new Date(S0.at),
        n = new Date(),
        same = d.toDateString() == n.toDateString(),
        ch = [...S.lc].sort().join() != [...S0.lc].sort().join() || [...S.pc].sort().join() != [...S0.pc].sort().join();
      $('dt').textContent = !same && !ch ? 'Bugünün listesi yok' : `${PN - S.pc.length} pist, ${L.length - S.lc.length} lift açık`;
      $('dn').textContent =
        (ch ? 'Senin değiştirdiğin liste. ' : !same ? 'Harita eski listeye göre.' + ' ' : S.pc.length == PN ? 'Resmî sitede hepsi kapalı görünüyor. ' : '') +
        (C.al || 'Resmî siteden alındı: ') +
        d.toLocaleDateString('tr', { day: 'numeric', month: 'long' }) +
        ' ' +
        d.toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }) +
        (same ? '' : '. Bugün değişmiş olabilir');
      $('dr').className = same ? '' : 'old';
      $('vo').setAttribute('aria-pressed', !!S.vo);
    }
    // eğim
    let foc = null,
      lk = null;
    const deg = (g) => Math.round(Math.atan(g / 100) * 57.2958),
      RK = SL ? P.filter((p) => p[2]).sort((a, b) => b[2] - a[2]) : P.filter((p) => p[4]).sort((a, b) => LN[b[0]] - LN[a[0]]),
      PN = P.filter((p) => num(p[0])).length,
      uz = (n) => LN[n].toLocaleString('tr') + ' m',
      MX = SL ? 49 : LN[RK[0][0]];
    const mkd = (t, x, c) => {
      const e = document.createElement(t);
      if (x != null) e.textContent = x;
      if (c) e.className = c;
      return e;
    };
    function bars(id, ns) {
      $(id).replaceChildren(
        ...ns.map((n) => {
          const p = PI[n],
            b = mkd('button'),
            t = mkd('span'),
            i = mkd('i', null, 'd' + p.d);
          i.style.width = ((SL ? p.g : LN[n]) / MX) * 100 + '%';
          t.append(i);
          b.dataset.n = n;
          b.append(chip({ k: 'p', n, d: p.d }), t, mkd('span', SL ? `%${p.g} · ${deg(p.g)}°` : uz(n)));
          b.setAttribute('aria-label', SL ? `${po(n)}, yüzde ${p.g}, ${deg(p.g)} derece` : `${po(n)}, ${uz(n)}`);
          b.onclick = () => look(n);
          return b;
        }),
      );
    }
    function slope(n) {
      if (!SL) {
        if (!PI[n] || !LN[n]) return;
        foc = n;
        const p = PI[n],
          h = mkd('h3'),
          v = mkd('div');
        h.append(chip({ k: 'p', n, d: p.d }), `${C.nm[n]}, ${DN[p.d].toLowerCase()}`);
        v.append(mkd('strong', uz(n)), mkd('span', 'pist uzunluğu'));
        $('slp').replaceChildren(
          h,
          v,
          mkd('p', `${RK.length} pist içinde uzunlukta ${RK.filter((x) => LN[x[0]] > LN[n]).length + 1}. sırada.`),
        );
        $('sp').value = n;
        document.querySelectorAll('.bars button').forEach((x) => x.classList.toggle('on', x.dataset.n == n));
        return;
      }
      if (!PI[n]?.g) return;
      foc = n;
      const p = PI[n],
        b = $('slp'),
        w = 200,
        h = (w * p.g) / 100,
        H = 112,
        c = ['#2c8a2b', '#0f86c6', '#d9000d', 'light-dark(#000,#e9eef2)'][p.d],
        a = deg(p.g),
        hd = mkd('h3');
      hd.append(chip({ k: 'p', n, d: p.d }), `${NR ? pn(n) : C.nm[n]}, ${DN[p.d].toLowerCase()}`);
      const g = document.createElementNS(NS, 'svg');
      g.setAttribute('viewBox', '0 0 214 124');
      g.setAttribute('role', 'img');
      g.setAttribute('aria-label', `${a} derecelik eğim çizimi`);
      el('path', { d: `M6 ${H - h}L${6 + w} ${H}H6Z`, fill: 'light-dark(#fff,#284a69)' }, g);
      el('path', { d: `M6 ${H - h}L${6 + w} ${H}`, style: `stroke:${c}`, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
      const k = el(
        'g',
        {
          transform: `translate(${6 + w * 0.4} ${H - h * 0.6}) rotate(${a}) translate(0 -3)`,
          stroke: '#ff6a00',
          fill: 'none',
          'stroke-width': 3.2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        g,
      );
      el('path', { d: 'M-14-1H16M0-2 5-9-2-14 5-22M3-18 12-15' }, k);
      el('circle', { cx: 8, cy: -27, r: 3.6, fill: '#ff6a00', stroke: 'none' }, k);
      const v = mkd('div');
      v.append(mkd('strong', '%' + p.g), mkd('span', a + ' derece'));
      const rk = RK.filter((x) => x[2] > p.g).length + 1,
        sm = RK.filter((x) => x[2] == p.g).length;
      b.replaceChildren(
        hd,
        g,
        v,
        mkd(
          'p',
          `${LN[n] ? `Uzunluğu ${LN[n].toLocaleString('tr')} m. ` : ''}En dik yerinde 100 m ilerlerken ${p.g} m alçalırsın. ${RK.length} pist içinde diklikte ${rk}. sırada${sm > 1 ? ` (aynı eğimde ${sm} pist var)` : ''}.`,
        ),
      );
      $('sp').value = n;
      document.querySelectorAll('.bars button').forEach((x) => x.classList.toggle('on', x.dataset.n == n));
    }
    function look(n) {
      playing = false;
      pick && setPick(null);
      lk = n;
      slope(n);
      const es = E.filter((e) => e.k == 'p' && e.n == n),
        a = es.flatMap((e) => e.pts),
        xs = a.map((p) => p[0]),
        ys = a.map((p) => p[1]),
        [w, h] = size(),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      gF.replaceChildren();
      for (const [c, sw] of [
        ['#ff8a00', 16],
        ['#fff', 10],
        [col(es[0]), 6],
      ])
        for (const e of es)
          el(
            'polyline',
            {
              points: e.pts.map((p) => p.join()).join(' '),
              fill: 'none',
              stroke: c,
              'stroke-width': sw,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'vector-effect': 'non-scaling-stroke',
            },
            gF,
          );
      const c = es[0].pts[Math.floor(es[0].pts.length / 2)];
      if (!steps.some((s) => s.k == 'p' && s.n == n)) tag(c, es[0], gF, 1);
      cam = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.max(300, (x1 - x0) * 1.4, ((y1 - y0) * 1.9 * w) / h) };
      view();
      hud();
    }
    function tag(c, s, par, big) {
      const g = el('g', { 'data-s': big ? 1 : 0.85, 'data-x': c[0], 'data-y': c[1] }, par);
      if (s.g) {
        el('rect', { x: -4, y: -11, width: 54, height: 22, rx: 11, fill: '#fff', stroke: col(s), 'stroke-width': 2 }, g);
        el(
          'text',
          {
            x: 31,
            y: 5,
            'text-anchor': 'middle',
            'font-size': 13,
            'font-weight': 700,
            fill: '#0d2437',
            'font-family': 'Rubik,sans-serif',
          },
          g,
        ).textContent = '%' + s.g;
      }
      el('circle', { r: 14, fill: col(s), stroke: '#fff', 'stroke-width': 2.5 }, g);
      el(
        'text',
        { y: 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#fff', 'font-family': 'Rubik,sans-serif' },
        g,
      ).textContent = s.n;
    }
    $('sp').replaceChildren(
      ...P.filter((p) => num(p[0]) && p[4]).map((p) =>
        opt(p[0], `${po(p[0])}, ${DN[p[1]].toLowerCase()}, ${SL ? '%' + p[2] : LN[p[0]].toLocaleString('tr') + ' m'}`),
      ),
    );
    $('sp').onchange = (e) => look(e.target.value);
    // harita çizimi
    const svg = $('svg'),
      el = (t, a = {}, p = svg) => {
        const e = document.createElementNS(NS, t);
        for (const k in a) e.setAttribute(k, a[k]);
        p.append(e);
        return e;
      };
    svg.replaceChildren();
    const gB = el('g');
    const veil = el('rect', { x: -3000, y: -3000, width: 9000, height: 9000, fill: '#fff' }),
      gC = el('g'),
      gR = el('g'),
      gF = el('g'),
      gN = el('g', { 'pointer-events': 'none' }),
      gM = el('g');
    const [X0, X1, Y0, Y1] = C.box;
    let cam = { x: 1000, y: 770, w: 900 },
      drag = new Map(),
      moved = 0;
    const size = () => [svg.clientWidth || 400, svg.clientHeight || 300];
    const hh = () => $('hud').offsetHeight + 14;
    // pist adları: rozetin yanında ya da çizgi boyunca boş yer arar, sığmazsa yakınlaşana dek gizlenir
    const adlar = [],
      kutular = new Map();
    let adK = 0;
    const kutu = (e, k) => {
      if (!kutular.has(e)) kutular.set(e, e.getBBox());
      const b = kutular.get(e),
        s = k * e.dataset.s,
        x = +e.dataset.x,
        y = +e.dataset.y;
      return [x + b.x * s, y + b.y * s, x + (b.x + b.width) * s, y + (b.y + b.height) * s];
    };
    function adYerlestir(k) {
      if (Math.abs(k / adK - 1) < 0.002) return;
      adK = k;
      const dolu = [...gB.querySelectorAll('[data-s]'), ...gC.querySelectorAll('[data-s]'), ...gM.querySelectorAll('[data-s]')]
        .filter((e) => e != skier)
        .map((e) => kutu(e, k));
      for (const n in N) if (N[n][0]) dolu.push([N[n][1] - 10, N[n][2] - 10, N[n][1] + 10, N[n][2] + 10]);
      for (const a of adlar) {
        const w = (a.w / 2 + 1) * k,
          h = 6 * k,
          yer = ([x, y, dx, dy]) => [x + dx * k, y + dy * k],
          bos = (c) => {
            const [x, y] = yer(c);
            return !dolu.some((d) => x - w < d[2] && x + w > d[0] && y - h < d[3] && y + h > d[1]);
          },
          c = a.son && bos(a.son) ? a.son : a.aday.find(bos);
        a.son = c;
        a.g.style.display = c ? '' : 'none';
        if (!c) continue;
        const [x, y] = yer(c);
        a.g.dataset.x = x;
        a.g.dataset.y = y;
        dolu.push([x - w, y - h, x + w, y + h]);
      }
    }
    function view() {
      const [w, h] = size(),
        mx = C.tall ? Math.max(X1 - X0, ((Y1 - Y0) * w) / Math.max(60, h - hh())) : X1 - X0;
      cam.w = Math.max(160, Math.min(cam.w, mx));
      const H = (cam.w * h) / w,
        B = (hh() * cam.w) / w;
      cam.x = cam.w >= X1 - X0 ? (X0 + X1) / 2 : Math.max(X0 + cam.w / 2, Math.min(X1 - cam.w / 2, cam.x));
      cam.y = H - B >= Y1 - Y0 ? (Y0 + Y1 + B) / 2 : Math.max(Y0 + H / 2, Math.min(Y1 - H / 2 + B, cam.y));
      svg.setAttribute('viewBox', `${cam.x - cam.w / 2} ${cam.y - H / 2} ${cam.w} ${H}`);
      const k = cam.w / w;
      gR.style.setProperty('--k', k);
      adYerlestir(k);
      svg
        .querySelectorAll('[data-s]')
        .forEach((e) => e.setAttribute('transform', `translate(${e.dataset.x} ${e.dataset.y}) scale(${k * e.dataset.s})`));
    }
    const col = (s) => (s.k == 'l' ? '#ffb000' : s.k == 'w' ? '#51606c' : ['#2c8a2b', '#0f86c6', '#d9000d', '#000'][s.d]);
    let skier, rot;
    const pin = (p, c, t) => {
      const g = el('g', { 'data-s': 1, 'data-x': p[0], 'data-y': p[1] }, gM);
      el('path', { d: 'M0 0C-4-9-13-14-13-24a13 13 0 0 1 26 0C13-14 4-9 0 0Z', fill: c, stroke: '#fff', 'stroke-width': 2 }, g);
      const x = el(
        'text',
        { y: -19, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#fff', 'font-family': 'Rubik,sans-serif' },
        g,
      );
      x.textContent = t;
    };
    function draw() {
      gR.replaceChildren();
      gF.replaceChildren();
      gC.replaceChildren();
      gM.replaceChildren();
      kutular.clear();
      adK = 0;
      veil.setAttribute('opacity', S.vo ? 0.6 : steps.length ? 0.35 : 0);
      if (S.vo) {
        const pl = (e, c, w, x = {}) =>
            el(
              'polyline',
              {
                points: e.pts.map((p) => p.join()).join(' '),
                fill: 'none',
                stroke: c,
                'stroke-width': w,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
                'vector-effect': 'non-scaling-stroke',
                ...x,
              },
              gC,
            ),
          up = E.filter((e) => e.k == 'p' && num(e.n) && !S.pc.includes(e.n));
        E.filter((e) => e.k == 'p' && S.pc.includes(e.n)).forEach((e) => pl(e, '#7b8792', 2, { 'stroke-dasharray': '2 6' }));
        E.filter((e) => e.k == 'l' && !e.dn && !S.lc.includes(e.n)).forEach((e) => pl(e, '#3a4650', 2));
        up.forEach((e) => pl(e, '#fff', 7));
        up.forEach((e) => pl(e, col(e), 4));
      }
      for (const e of E)
        if ((S.from || S.to || S.vo) && e.k == 'l' && !e.dn && S.lc.includes(e.n)) {
          const x = (e.pts[0][0] + e.pts[1][0]) / 2,
            y = (e.pts[0][1] + e.pts[1][1]) / 2,
            g = el('g', { 'data-s': 0.8, 'data-x': x, 'data-y': y }, gC);
          el('circle', { r: 11, fill: '#fff', stroke: '#b00020', 'stroke-width': 3 }, g);
          el('path', { d: 'M-5-5 5 5M5-5-5 5', stroke: '#b00020', 'stroke-width': 3 }, g);
        }
      const ln = (s, c, w, x = {}) =>
        el(
          'polyline',
          {
            points: s.pts.map((p) => p.join()).join(' '),
            fill: 'none',
            stroke: c,
            'stroke-width': w,
            'stroke-linejoin': 'round',
            'stroke-linecap': 'round',
            'vector-effect': 'non-scaling-stroke',
            ...x,
          },
          gR,
        );
      steps.forEach((s) => ln(s, '#fff', 10));
      steps.forEach((s) =>
        ln(
          s,
          col(s),
          s.k == 'w' ? 4 : 6,
          s.k == 'w' ? { 'stroke-dasharray': '2 8' } : s.k == 'l' ? { 'stroke-dasharray': '12 6', 'stroke-linecap': 'butt' } : {},
        ),
      );
      steps.forEach((s) => {
        if (s.k == 'w' || (s.k == 'p' && !num(s.n))) return;
        const c = cut(s, 0.5).pts[0];
        if (s.k == 'p') {
          tag(c, s, gM);
          return;
        }
        const g = el('g', { 'data-s': 0.85, 'data-x': c[0], 'data-y': c[1] }, gM);
        el(
          s.k == 'l' ? 'rect' : 'circle',
          {
            ...(s.k == 'l' ? { x: -12, y: -12, width: 24, height: 24, rx: 5 } : { r: 14 }),
            fill: s.k == 'l' ? '#f3b63f' : col(s),
            stroke: '#fff',
            'stroke-width': 2.5,
          },
          g,
        );
        el(
          'text',
          {
            y: 5,
            'text-anchor': 'middle',
            'font-size': 14,
            'font-weight': 700,
            fill: s.k == 'l' ? '#231800' : '#fff',
            'font-family': 'Rubik,sans-serif',
          },
          g,
        ).textContent = s.k == 'l' ? s.no : s.n;
      });
      if (!steps.length && S.to && S.to != S.from) {
        const [k, v] = S.to.split(':');
        pin(k == 'n' ? xy(v) : E.find((e) => e.n == v).pts[0], '#c2410c', 'B');
      }
      const s0 = startOf();
      if (!s0) {
        view();
        return;
      }
      const a = s0.pre[0]?.pts[0] || xy(s0.node);
      pin(a, '#0b62a8', 'A');
      if (steps.length) pin(steps.at(-1).pts.at(-1), '#c2410c', 'B');
      skier = el('g', { 'data-s': 1, 'data-x': a[0], 'data-y': a[1] }, gM);
      rot = el('path', { d: 'M21 0 12-7V7Z', fill: '#ff6a00' }, skier);
      el('circle', { r: 13, fill: '#ff6a00', stroke: '#fff', 'stroke-width': 3 }, skier);
      el(
        'path',
        {
          d: 'M1-3-3 2 2 3 1 7M-1-2 5 0M-7 6 7 9',
          fill: 'none',
          stroke: '#fff',
          'stroke-width': 2.2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        },
        skier,
      );
      el('circle', { cx: 3, cy: -6, r: 2.5, fill: '#fff' }, skier);
      place();
      view();
    }
    function place() {
      if (!steps.length) return startOf();
      cur = Math.min(Math.floor(pos), steps.length - 1);
      const s = steps[cur],
        c = cut(s, Math.min(1, pos - cur)),
        p = c.pts[0];
      let q = c.pts.find((z) => Math.hypot(z[0] - p[0], z[1] - p[1]) > 1);
      if (q) rot.setAttribute('transform', `rotate(${Math.atan2(q[1] - p[1], q[0] - p[0]) * 57.3})`);
      skier.dataset.x = p[0];
      skier.dataset.y = p[1];
      return p;
    }
    function fit(near) {
      const a = steps.flatMap((s) => s.pts);
      if (!a.length) {
        if (!near || (!S.from && !S.to)) cam = { x: 0, y: 0, w: 9999 };
        view();
        return;
      }
      const xs = a.map((p) => p[0]),
        ys = a.map((p) => p[1]),
        [w, h] = size(),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      cam = { x: (x0 + x1) / 2, y: 0, w: Math.max(320, (x1 - x0) * 1.2, ((y1 - y0) * 1.35 * w) / (h - hh())) };
      cam.y = (y0 + y1) / 2 + ((hh() / 2) * cam.w) / w;
      const mc = ((Y1 - Y0) * w) / (h - hh());
      if (near && cam.w > mc) {
        const p = a[0];
        cam = { x: p[0] + (x1 - p[0] > p[0] - x0 ? 1 : -1) * mc * 0.3, y: p[1] + ((hh() / 2) * mc) / w, w: mc };
      }
      view();
    }
    let shown = -1;
    function tick(jump) {
      if (lk) {
        lk = null;
        shown = -1;
      }
      const p = place();
      if (Array.isArray(p)) {
        const tw = Math.min(520, Math.max(300, size()[0] * 0.75));
        cam.w += (tw - cam.w) * (jump ? 1 : 0.05);
        const f = jump ? 1 : 0.12;
        cam.x += (p[0] - cam.x) * f;
        cam.y += (p[1] + ((hh() / 2) * cam.w) / size()[0] - cam.y) * f;
      }
      view();
      const k = cur + (pos >= steps.length ? 0.5 : 0);
      if (jump || k != shown) {
        shown = k;
        gF.replaceChildren();
        const s = steps[cur];
        if (pos < steps.length && s?.k == 'p' && num(s.n)) slope(s.n);
        hud();
      }
    }
    function loop(t) {
      if (!playing) return;
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      let mv = 75 * speed * dt;
      while (mv > 0 && pos < steps.length) {
        const i = Math.floor(pos),
          s = steps[i],
          len = Math.max(s.px, 40),
          left = (1 - (pos - i)) * len;
        if (mv >= left) {
          pos = i + 1;
          mv -= left;
        } else {
          pos += mv / len;
          mv = 0;
        }
      }
      if (pos >= steps.length) {
        pos = steps.length;
        playing = false;
      }
      tick(false);
      if (playing) requestAnimationFrame(loop);
      else hud();
    }
    // kayakçının gözünden 3B görüntü (kayis3d.js); açılamazsa kayış haritada oynar
    let uc = null;
    $('play').onclick = async () => {
      if (playing) {
        playing = false;
        hud();
        return;
      }
      if (!steps.length || $('play').dataset.bekle) return;
      if (pos >= steps.length) pos = 0;
      setPick(null);
      const rota = steps;
      $('play').dataset.bekle = 1;
      $('play').textContent = 'Hazırlanıyor…';
      try {
        const m = await import('./kayis3d.js');
        if (dead || rota != steps || $('panel').inert) return;
        uc = m.ac({
          steps: rota,
          pos,
          hiz: speed,
          merkez: K,
          cip: (i) => chip(rota[i]),
          baslik: (i) => ttl(rota[i]),
          alt: (i) => sub(rota[i], i),
          ad: (i) => (rota[i].k == 'w' ? 'Kısa geçiş' : num(rota[i].n) ? (NR ? rota[i].n + ' numaralı pist' : C.nm[rota[i].n]) : rota[i].n),
          bilgi: (i) => (rota[i].k == 'w' ? sub(rota[i], i) : DN[rota[i].d] + (rota[i].g ? `, en dik yeri %${rota[i].g}` : '')),
          bitis: (i) => nm(rota[i].b) || (rota[i + 1] ? 'Pist ayrımı' : 'Bitiş'),
          hedef: () => $('to').selectedOptions[0]?.textContent || '',
          yer: (p) => (p >= rota.length ? rota.at(-1).pts.at(-1) : cut(rota[Math.floor(p)], p % 1).pts[0]),
          kapandi: (p, h) => {
            uc = null;
            if (dead) return;
            pos = p;
            speed = h;
            $('spd').textContent = speed + '×';
            tick(true);
            $('play').focus({ preventScroll: true });
          },
        });
      } catch (e) {
        console.warn('3B görüntü açılamadı', e);
        if (dead || rota != steps) return;
        playing = true;
        last = performance.now();
        requestAnimationFrame(loop);
      } finally {
        delete $('play').dataset.bekle;
        if (!dead) hud();
      }
    };
    $('next').onclick = () => {
      playing = false;
      pos = Math.min(steps.length, Math.floor(pos) + 1);
      tick(true);
    };
    $('prev').onclick = () => {
      playing = false;
      pos = Math.max(0, Math.ceil(pos) - 1);
      tick(true);
    };
    $('spd').onclick = () => {
      speed = speed == 1 ? 2 : speed == 2 ? 4 : 1;
      $('spd').textContent = speed + '×';
    };
    function setPick(v) {
      pick = v;
      $('pf').setAttribute('aria-pressed', v == 'from');
      $('pt').setAttribute('aria-pressed', v == 'to');
      hud();
    }
    $('pf').onclick = () => {
      playing = false;
      setPick(pick == 'from' ? null : 'from');
    };
    $('pt').onclick = () => {
      playing = false;
      setPick(pick == 'to' ? null : 'to');
    };
    $('from').onchange = (e) => {
      S.from = e.target.value;
      calc();
    };
    $('to').onchange = (e) => {
      S.to = e.target.value;
      calc();
    };
    $('lvl').onclick = (e) => {
      const l = e.target.dataset.l;
      if (l) {
        S.lvl = +l;
        calc();
      }
    };
    $('swap').onclick = () => {
      const f = S.from,
        sn = startOf().node,
        [k, v] = S.to.split(':');
      let nf = S.to;
      if (k == 'p') {
        const l = steps.at(-1);
        nf = l && nm(l.b) ? 'n:' + l.b : 'p:' + v;
      }
      S.from = nf;
      S.to =
        f[0] == 'e'
          ? nm(sn)
            ? 'n:' + sn
            : E[+f.split(':')[1]].k == 'p'
              ? 'p:' + E[+f.split(':')[1]].n
              : 'n:' + E[+f.split(':')[1]].b
          : f;
      calc();
    };
    const near = (ks) => () => {
      const s = startOf(),
        { D } = dijk(s.node, {}),
        b = ks.filter((k) => D[k] !== undefined).sort((a, c) => D[a] - D[c])[0];
      if (b) {
        S.to = 'n:' + b;
        calc();
      } else $('msg').textContent = 'Seçtiğin koşullarla ulaşılabilen bir nokta yok.';
    };
    $('food').onclick = near(C.food);
    $('gate').onclick = near(C.gates);
    $('vo').onclick = () => {
      S.vo = !S.vo;
      save();
      band();
      $('clr').hidden = !S.from && !S.to && !S.vo;
      draw();
      if (S.vo) {
        playing = false;
        fit();
      }
      hud();
    };
    $('clr').onclick = () => {
      S.from = S.to = '';
      S.vo = false;
      setPick(null);
      calc();
      $('panel').scrollTop = 0;
    };
    $('s21').onclick = () => {
      adopt();
      calc();
    };
    $('sall').onclick = () => {
      S.lc = [];
      S.pc = [];
      calc();
    };
    $('pre').replaceChildren(
      ...PR.map(([t, a, b]) => {
        const x = document.createElement('button');
        x.textContent = t;
        x.onclick = () => {
          S.from = 'n:' + a;
          S.to = 'n:' + b;
          calc();
          $('panel').scrollTop = 0;
        };
        return x;
      }),
    );
    // dokunma, sürükleme, yakınlaştırma
    const toMap = (cx, cy) => {
      const r = svg.getBoundingClientRect(),
        k = cam.w / r.width;
      return [cam.x + (cx - r.left - r.width / 2) * k, cam.y + (cy - r.top - r.height / 2) * k, k];
    };
    function zoomAt(f, cx, cy) {
      const r = svg.getBoundingClientRect();
      cx ??= r.left + r.width / 2;
      cy ??= r.top + r.height / 2;
      const [x, y] = toMap(cx, cy);
      cam.w *= f;
      view();
      const [a, b] = toMap(cx, cy);
      cam.x += x - a;
      cam.y += y - b;
      view();
    }
    function tap(cx, cy) {
      const [x, y, k] = toMap(cx, cy);
      let best = null,
        bd = 26 * k,
        ns = null,
        nd = 15 * k;
      for (const n in N)
        if (N[n][0]) {
          const d = Math.hypot(N[n][1] - x, N[n][2] - y);
          if (d < nd) {
            nd = d;
            ns = n;
          }
        }
      E.forEach((e, i) => {
        if (e.k == 'w' || e.dn) return;
        const T = plen(e.pts);
        let acc = 0;
        for (let j = 1; j < e.pts.length; j++) {
          const [p, q] = [e.pts[j - 1], e.pts[j]],
            dx = q[0] - p[0],
            dy = q[1] - p[1],
            l = Math.hypot(dx, dy) || 1,
            t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l / l)),
            d = Math.hypot(p[0] + dx * t - x, p[1] + dy * t - y);
          if (d < bd) {
            bd = d;
            best = [i, (acc + l * t) / T];
          }
          acc += l;
        }
      });
      const w = pick || (S.from && !S.to ? 'to' : 'from');
      if (!ns && !best) {
        if (pick) $('msg').textContent = 'Bir pistin, liftin ya da istasyonun üzerine dokun.';
        return;
      }
      if (w == 'from') {
        S.from = ns ? 'n:' + ns : `e:${best[0]}:${best[1].toFixed(3)}`;
      } else {
        const e = best && E[best[0]];
        S.to = ns ? 'n:' + ns : e.k == 'p' && num(e.n) ? 'p:' + e.n : 'n:' + e.b;
      }
      setPick(null);
      calc();
    }
    svg.onpointerdown = (e) => {
      svg.setPointerCapture(e.pointerId);
      if (!drag.size) moved = 0;
      drag.set(e.pointerId, [e.clientX, e.clientY]);
      if (drag.size > 1) moved = 99;
    };
    svg.onpointermove = (e) => {
      const o = drag.get(e.pointerId);
      if (!o) return;
      const nw = [e.clientX, e.clientY];
      moved += Math.hypot(nw[0] - o[0], nw[1] - o[1]);
      if (moved < 8 && drag.size == 1) return;
      playing && ((playing = false), hud());
      if (drag.size == 1) {
        const k = cam.w / size()[0];
        cam.x -= (nw[0] - o[0]) * k;
        cam.y -= (nw[1] - o[1]) * k;
        view();
      } else {
        const q = [...drag].find((d) => d[0] != e.pointerId)[1],
          a = Math.hypot(o[0] - q[0], o[1] - q[1]),
          b = Math.hypot(nw[0] - q[0], nw[1] - q[1]);
        if (b > 5) zoomAt(a / b, (nw[0] + q[0]) / 2, (nw[1] + q[1]) / 2);
      }
      drag.set(e.pointerId, nw);
    };
    svg.onpointerup = (e) => {
      const h = drag.delete(e.pointerId);
      if (h && !drag.size && moved < 8) tap(e.clientX, e.clientY);
    };
    svg.onpointercancel = (e) => drag.delete(e.pointerId);
    svg.onwheel = (e) => {
      e.preventDefault();
      zoomAt(e.deltaY > 0 ? 1.15 : 0.87, e.clientX, e.clientY);
    };
    $('zin').onclick = () => zoomAt(0.7);
    $('zout').onclick = () => zoomAt(1.4);
    $('fit').onclick = () => {
      playing = false;
      fit();
      hud();
    };
    const ro = new ResizeObserver(() => {
      if (!playing && pos == 0) fit(1);
      else view();
    });
    ro.observe(svg);
    stop = () => {
      dead = true;
      playing = false;
      uc?.kapat(true);
      ro.disconnect();
    };
    // açık/kapalı dosyasını oku; yeni tablo geldiyse uygula
    const pull = () =>
      fetch(C.file, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (dead || !d || !Array.isArray(d.kapali_liftler) || !Array.isArray(d.kapali_pistler) || String(d.alindi) < S0.at)
            return;
          S0 = {
            at: String(d.alindi),
            lc: d.kapali_liftler.filter((n) => L.some((l) => l[1] == n)),
            pc: d.kapali_pistler.filter((n) => PI[n]),
          };
          if (S.at != S0.at) {
            adopt();
            calc();
          } else band();
        })
        .catch(() => {});
    // merkeze göre değişen metinler
    document.querySelectorAll('#mk button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k == K));
    $('h').textContent = C.ad + ' pist rehberi';
    svg.setAttribute('aria-label', C.ad + ' kayak haritası; rota üzerinde çizilir');
    $('gate').textContent = C.gt;
    $('tel').textContent = C.tel;
    $('src').textContent = C.src;
    $('web').href = C.web;
    $('web').textContent = C.host;
    $('cn').href = C.web;
    $('cn').textContent = C.cn || 'Canlı durumu resmî sitede gör ›';
    $('lt').textContent =
      C.lt || 'Liste resmî sitedeki tablodan alındı. Tabelada farklı görürsen adına dokunup değiştir; rota yeniden hesaplanır.';
    $('wl').textContent = C.lt ? 'Merkezin duyuruları:' : 'Resmî tablo:';
    $('s21').textContent = C.lt ? 'Haberdeki duruma dön' : 'Sitedeki duruma dön';
    $('sh').textContent = SL ? 'Pist eğimi' : 'Pist uzunluğu';
    $('spl').textContent = SL ? 'Eğimine bakılan pist' : 'Bakılan pist';
    $('abt').textContent = SL ? 'Bütün pistler, dikten yumuşağa' : 'Bütün pistler, uzundan kısaya';
    $('sn').textContent = C.sn
      ? C.sn
      : SL
      ? 'Değerler kayak haritasındaki en yüksek eğimlerdir; pistin geri kalanı daha yumuşaktır. Metre metre eğim verisi yayımlanmadığı için gösterilmiyor.'
      : 'Palandöken için pist eğimi yayımlanmadığından eğim gösterilmiyor. Zorluğu renkten anlayabilirsin.';
    $('spd').textContent = '1×';
    setPick(null);
    {
      const p = (d, f, o = 1) => el('path', { d, fill: f, opacity: o }, gB),
        T = (x, y, t) => {
          const g = el('g', { 'data-s': 1, 'data-x': x, 'data-y': y }, gB),
            a = { 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 500, 'font-family': 'Rubik,sans-serif' };
          el('text', { ...a, stroke: '#fff', 'stroke-width': 4, 'stroke-linejoin': 'round', fill: '#fff' }, g).textContent = t;
          el('text', { ...a, fill: '#0d2437' }, g).textContent = t;
        };
      const tr = (x, y, n, w, h, z = 1) => {
        let q = 7;
        for (let i = 0; i < n; i++) {
          q = (q * 73 + 41) % 997;
          const a = x + (q % w);
          q = (q * 57 + 13) % 997;
          const b = y + (q % h);
          p(`M${a} ${b - 34 * z}l${13 * z} ${34 * z}h${-26 * z}Z`, '#4d6b68');
        }
      };
      el('rect', { x: -3000, y: -3000, width: 9000, height: 4200, fill: '#7fb2d6' }, gB);
      if (K == 'erciyes') {
        p(
          'M-3000 760C-1200 560-500 640-100 610 120 590 260 520 420 560 560 595 640 540 760 520 1000 480 1300 500 1480 510 1640 470 1760 500 1880 560 1990 490 2100 540 2230 600 2600 560 3600 640 6000 760V6000H-3000Z',
          '#c3dbea',
        );
        p(
          'M-3000 900C-1000 800-300 760 0 730 180 712 330 690 460 650 560 618 650 598 750 578 850 560 920 545 980 500 1030 462 1070 432 1121 402 1165 425 1200 452 1240 488 1310 552 1390 552 1462 560 1560 572 1650 610 1740 650 1840 692 1980 720 2120 780 2260 840 2600 920 6000 1000V6000H-3000Z',
          '#f4f9fc',
        );
        for (const d of [
          'M1121 402C1165 425 1200 452 1240 488 1290 540 1330 640 1400 740 1330 720 1270 650 1220 590 1180 540 1160 470 1121 402Z',
          'M980 500C1030 462 1070 432 1121 402 1080 470 1050 520 1000 560 960 590 900 600 870 640 890 580 930 545 980 500Z',
          'M1462 560C1420 640 1400 700 1330 800 1300 850 1290 880 1280 840 1300 740 1370 640 1410 554Z',
          'M1840 692C1980 720 2120 780 2260 840 2360 900 2330 930 2260 900 2100 830 1960 780 1840 692Z',
          'M460 650C420 700 330 740 240 760 150 780 60 770 0 730 180 712 330 690 460 650Z',
          'M1330 940C1500 890 1700 960 1890 1010 1720 1020 1500 1000 1330 940Z',
          'M960 980C1100 940 1260 960 1400 1040 1260 1060 1080 1040 960 980Z',
          'M430 1000C560 960 680 990 790 1040 660 1050 520 1040 430 1000Z',
        ])
          p(d, '#cfe2ef', 0.8);
        for (const d of [
          'M1121 402C1150 470 1170 540 1215 600 1180 590 1130 540 1115 480Z',
          'M1462 560C1450 610 1430 650 1395 700 1400 650 1415 600 1430 556Z',
        ])
          p(d, '#a9c8de', 0.75);
        el('ellipse', { cx: 52, cy: 948, rx: 70, ry: 30, fill: '#4a9cc9' }, gB);
        el('ellipse', { cx: 1545, cy: 722, rx: 15, ry: 7, fill: '#4a9cc9' }, gB);
        el(
          'path',
          {
            d: 'M-400 760C-100 780 40 830 110 890 180 950 250 985 400 1012 560 1040 720 1060 866 1092 1000 1120 1200 1150 1500 1200 2200 1320 3000 1400 6000 1500M866 1092C870 1040 880 1000 862 945',
            fill: 'none',
            stroke: '#8d99a3',
            'stroke-width': 9,
            'stroke-linecap': 'round',
          },
          gB,
        );
        tr(1000, 960, 26, 240, 90, 0.7);
        tr(1980, 1010, 24, 180, 80, 0.7);
        tr(560, 1090, 20, 220, 90, 0.7);
      } else if (K == 'yildiztepe') {
        p(
          'M-3000 1000C-1500 860-700 900 0 800 300 750 520 690 780 720 1000 740 1150 640 1400 610 1700 590 1950 680 2250 700 2700 740 3300 800 6000 900V6000H-3000Z',
          '#c3dbea',
        );
        p(
          'M-3000 1300C-1500 1150-500 1120 200 1010 600 940 900 800 1150 690 1300 620 1420 575 1530 570 1680 570 1800 630 1960 700 2200 810 2700 960 6000 1150V6000H-3000Z',
          '#f4f9fc',
        );
        for (const d of [
          'M1530 570C1480 720 1380 860 1250 1010 1130 1160 1080 1300 1100 1480 1010 1330 1010 1150 1120 980 1230 830 1400 720 1530 570Z',
          'M1960 700C2080 850 2160 1050 2140 1300 2110 1500 2030 1640 1990 1820 1960 1640 2020 1450 2060 1250 2080 1040 2040 860 1960 700Z',
          'M1530 570C1600 760 1700 900 1740 1080 1770 1240 1700 1380 1640 1520 1610 1360 1660 1220 1620 1060 1580 900 1540 740 1530 570Z',
          'M200 1700C500 1600 700 1720 900 1900 1100 2060 1300 2080 1500 2060 1250 2180 1000 2160 800 2040 600 1930 400 1840 200 1700Z',
          'M1000 2560C1300 2430 1700 2420 2100 2480 1800 2580 1400 2620 1000 2560Z',
        ])
          p(d, '#cfe2ef', 0.75);
        for (const d of [
          'M1530 570C1500 700 1450 800 1370 900 1390 800 1450 690 1530 570Z',
          'M1960 700C2020 800 2060 900 2070 1010 2020 910 1980 810 1960 700Z',
        ])
          p(d, '#a9c8de', 0.7);
        tr(1130, 1080, 40, 420, 640);
        tr(1180, 1880, 26, 430, 330);
        tr(2030, 1150, 26, 170, 900);
        tr(420, 1250, 30, 240, 780);
        tr(560, 1650, 18, 200, 420);
        tr(1880, 1560, 12, 110, 520);
        tr(700, 2280, 14, 420, 90);
      } else {
        p(
          'M-3000 1100 -900 900-300 990 120 860 420 930 760 820 1100 900 1500 800 1900 880 2300 790 2800 900 3500 820 6000 1000V6000H-3000Z',
          '#c3dbea',
        );
        p(
          'M-3000 1500-600 1250 0 1130 420 1080 700 960 900 890 1010 770 1130 812 1300 850 1560 860 1760 930 1990 990 2200 1120 2600 1260 3400 1400 6000 1500V6000H-3000Z',
          '#f4f9fc',
        );
        for (const d of [
          'M1010 770 1130 812 1080 1010 960 1230 800 1330 700 1560 610 1620 780 1290 900 1040Z',
          'M1560 860 1760 930 1700 1010 1590 960Z',
          'M1990 990 2200 1120 2280 1350 2160 1290Z',
          'M420 1080 700 960 640 1180 470 1400 400 1330Z',
          'M1500 1200 1640 1350 1760 1560 1700 1600 1560 1420Z',
          'M1240 1590 1330 1700 1390 1830 1330 1850Z',
          'M900 1620 1010 1880 860 2130 700 2330 560 2470 720 2160 850 1900Z',
          'M2200 1500 2600 1700 3200 1800 2700 1830 2150 1720Z',
          'M1300 2050 1700 2130 2100 2080 1700 2220 1250 2200Z',
        ])
          p(d, '#cfe2ef', 0.75);
        for (const d of [
          'M1010 770 1040 870 960 1060 880 1180 930 980Z',
          'M700 960 760 1060 690 1200 640 1180Z',
          'M1400 1100 1460 1260 1420 1400 1380 1250Z',
        ])
          p(d, '#a9c8de', 0.7);
        el('ellipse', { cx: 580, cy: 1768, rx: 58, ry: 34, fill: '#4a9cc9' }, gB);
        el('ellipse', { cx: 2128, cy: 1572, rx: 62, ry: 28, transform: 'rotate(-24 2128 1572)', fill: '#4a9cc9' }, gB);
        tr(540, 1860, 30, 230, 130);
        tr(560, 2540, 34, 200, 150);
      }
      const pl = (e, c, w, x = {}) =>
          el(
            'polyline',
            {
              points: e.pts.map((q) => q.join()).join(' '),
              fill: 'none',
              stroke: c,
              'stroke-width': w,
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round',
              'vector-effect': 'non-scaling-stroke',
              ...x,
            },
            gB,
          ),
        ps = E.filter((e) => e.k == 'p');
      E.filter((e) => e.k == 'l' && !e.dn).forEach((e) => pl(e, '#46535e', 1.6));
      ps.forEach((e) => pl(e, '#fff', 5));
      ps.forEach((e) => pl(e, col(e), 2.5));
      // rozet: en uzun parçanın ortası; başka rozete biniyorsa aynı pist üzerinde en boş yere kayar
      const [gw, gh] = size(),
        ara = 19 * (C.tall ? Math.max((X1 - X0) / gw, (Y1 - Y0) / gh) : (X1 - X0) / gw),
        boy = (n) => ps.filter((e) => e.n == n).reduce((s, e) => s + plen(e.pts), 0),
        rozet = [];
      for (const n of P.filter((q) => q[4])
        .map((q) => q[0])
        .sort((a, b) => boy(a) - boy(b))) {
        const es = ps.filter((e) => e.n == n).sort((a, b) => plen(b.pts) - plen(a.pts)),
          e = es[0],
          nk = [0.5, 0.35, 0.65, 0.2, 0.8].flatMap((t) => es.map((s) => cut(s, t).pts[0])),
          uzak = (q) => Math.min(...rozet.map((r) => Math.hypot(r[0] - q[0], r[1] - q[1]))),
          c = nk.find((q) => uzak(q) >= ara) || nk.reduce((a, b) => (uzak(b) > uzak(a) ? b : a)),
          ad = num(n) ? C.nm?.[n] : n;
        if (ad) {
          const g = el('g', { 'data-s': 1, 'data-x': c[0], 'data-y': c[1], 'data-ad': n }, gN),
            a = { y: 3.5, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 500, 'font-family': 'Rubik,sans-serif' };
          el('text', { ...a, stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round', fill: '#fff' }, g).textContent = ad;
          const w = el('text', { ...a, fill: ['#1f6b1e', '#0a5f8f', '#b3000b', '#000'][e.d] }, g);
          w.textContent = ad;
          const o = { g, w: 0, aday: [] };
          o.olc = () => {
            const y = w.getBBox().width / 2;
            o.w = y * 2;
            o.aday = [
              ...(num(n)
                ? [
                    [...c, 0, 17],
                    [...c, 0, -17],
                    [...c, y + 13, 0],
                    [...c, -y - 13, 0],
                  ]
                : []),
              ...nk.flatMap((q) => [
                [...q, y + 6, 0],
                [...q, -y - 6, 0],
                [...q, 0, 10],
                [...q, 0, -10],
              ]),
            ];
            o.son = null;
          };
          o.olc();
          adlar.push(o);
        }
        if (!num(n)) continue;
        rozet.push(c);
        const g = el('g', { 'data-s': 0.62, 'data-x': c[0], 'data-y': c[1], 'data-pist': n }, gB);
        el('circle', { r: 14, fill: col(e), stroke: '#fff', 'stroke-width': 2 }, g);
        el(
          'text',
          {
            y: 4.5,
            'text-anchor': 'middle',
            'font-size': n.length > 2 ? 11 : 13,
            'font-weight': 700,
            fill: '#fff',
            'font-family': 'Rubik,sans-serif',
          },
          g,
        ).textContent = n;
      }
      for (const k in N)
        if (N[k][0])
          el(
            'rect',
            { x: N[k][1] - 9, y: N[k][2] - 9, width: 18, height: 18, rx: 4, fill: '#0d2437', stroke: '#fff', 'stroke-width': 3 },
            gB,
          );
      if (K == 'erciyes') {
        T(1121, 392, 'Zirve lifti');
        T(180, 962, 'Develi Kapı');
        T(341, 1040, 'Tekir Kapı');
        T(857, 966, 'Hisarcık Kapı');
        T(2120, 1112, 'Hacılar Kapı');
      } else if (K == 'yildiztepe') {
        T(1522, 545, 'Yıldıztepe zirvesi');
        T(1810, 2330, 'Tesisler');
      } else {
        T(1040, 748, 'Ejder zirvesi');
        T(500, 2620, 'Ana istasyon');
        T(860, 1960, 'Dedeman');
        T(560, 1625, 'Kuzey');
        T(1700, 2000, 'Vadi');
      }
      // pist numaraları yer adlarının altında kalmasın
      gB.append(...gB.querySelectorAll('[data-pist]'));
    }
    // yazı tipi sonradan gelirse ad genişliklerini yeniden ölç
    document.fonts?.ready.then(() => {
      if (dead) return;
      kutular.clear();
      adlar.forEach((o) => o.olc());
      adK = 0;
      view();
    });
    pull();
    try {
      calc();
    } catch {
      S = { from: C.from, to: C.to, lvl: 2, ...S0 };
      calc();
    }
  }
  let k0 = 'erciyes';
  try {
    k0 = localStorage.getItem('rehber-merkez') || k0;
  } catch {}
  $('mk').onclick = (e) => {
    const k = e.target.dataset.k;
    if (R[k]) location.hash = k;
  };
  $('hm').onclick = () => {
    location.hash = '';
    go();
  };
  boot(R[k0] ? k0 : 'erciyes');
  // giriş ekranı: #erciyes, #palandoken ve #yildiztepe doğrudan merkezi açar, hash yoksa giriş görünür
  const go = () => {
    const k = location.hash.slice(1),
      on = !!R[k];
    $('home').hidden = on;
    $('map').inert = $('panel').inert = !on;
    document.title = (on ? R[k].ad + ' ' : 'Kayak ') + 'pist rehberi';
    if (on && k != cur0) {
      try {
        localStorage.setItem('rehber-merkez', k);
      } catch {}
      boot(k);
    }
    if (on) $('panel').scrollTop = 0;
    else $('home').scrollTop = 0;
  };
  addEventListener('hashchange', go);
  go();
  for (const k in R)
    fetch(R[k].file, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => {
        const C = R[k],
          P = C.P.filter((p) => p[0].length < 4).length,
          o =
            d && Array.isArray(d.kapali_pistler) && Array.isArray(d.kapali_liftler)
              ? { at: String(d.alindi), p: P - d.kapali_pistler.length, l: C.L.length - d.kapali_liftler.length }
              : { at: C.S0.at, p: P - C.S0.pc.length, l: C.L.length - C.S0.lc.length },
          t = new Date(o.at);
        $('c-' + k).textContent = t.toDateString() != new Date().toDateString() ? 'Bugünün listesi yok' : o.p + o.l ? `${o.p} pist, ${o.l} lift açık` : 'Hepsi kapalı görünüyor';
        $('t-' + k).textContent = isNaN(t)
          ? ''
          : t.toLocaleDateString('tr', { day: 'numeric', month: 'long' }) +
            ' ' +
            t.toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }) +
            ' listesi' +
            (t.toDateString() == new Date().toDateString() ? '' : ', eski');
      });
}
