(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const layer = document.getElementById('digits');

  /* ---------- Segments : a,b,c,d,e,f,g ---------- */
  const CHARS = {
    '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg',
    '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
    '-': 'g', ' ': '',
    A: 'abcefg', C: 'adef', D: 'bcdeg', E: 'adefg', I: 'ef', J: 'bcd',
    L: 'def', M: 'abcef', N: 'ceg', R: 'eg', S: 'acdfg', U: 'bcdef', V: 'bcdef'
  };

  const pts = (arr) => arr.map((p) => p.join(',')).join(' ');
  const hexH = (x1, x2, y, t) => pts([
    [x1, y], [x1 + t / 2, y - t / 2], [x2 - t / 2, y - t / 2],
    [x2, y], [x2 - t / 2, y + t / 2], [x1 + t / 2, y + t / 2]
  ]);
  const hexV = (x, y1, y2, t) => pts([
    [x, y1], [x + t / 2, y1 + t / 2], [x + t / 2, y2 - t / 2],
    [x, y2], [x - t / 2, y2 - t / 2], [x - t / 2, y1 + t / 2]
  ]);

  function makeCell(x, y, w, h, t) {
    const g = t * 0.13;
    const ym = y + h / 2;
    const yb = y + h;
    const xr = x + w;
    const defs = {
      a: hexH(x + g, xr - g, y, t),
      g: hexH(x + g, xr - g, ym, t),
      d: hexH(x + g, xr - g, yb, t),
      f: hexV(x, y + g, ym - g, t),
      b: hexV(xr, y + g, ym - g, t),
      e: hexV(x, ym + g, yb - g, t),
      c: hexV(xr, ym + g, yb - g, t)
    };
    const segs = {};
    for (const k of Object.keys(defs)) {
      const p = document.createElementNS(NS, 'polygon');
      p.setAttribute('points', defs[k]);
      layer.appendChild(p);
      segs[k] = p;
    }
    let last = null;
    return {
      set(ch) {
        if (ch === last) return;
        last = ch;
        const on = CHARS[ch] || '';
        for (const k in segs) segs[k].classList.toggle('on', on.includes(k));
      }
    };
  }

  function makeColon(cx, ys, r) {
    return ys.map((cy) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx);
      c.setAttribute('cy', cy);
      c.setAttribute('r', r);
      layer.appendChild(c);
      return c;
    });
  }

  /* ---------- Mise en page (reprend l'image) ---------- */
  const W = 112, T = 42;
  const timeCells = [57, 246, 511, 686].map((x) => makeCell(x, 46, W, 278, T));
    const colon = makeColon(424, [135, 235], 15);

  const D = { y: 444, w: 52, h: 122, t: 15 };
  const row = (xs) => xs.map((x) => makeCell(x, D.y, D.w, D.h, D.t));
  const yearCells  = row([32, 104, 176, 248]);   // DATE  -> année
  const monthCells = row([352, 424]);            // MOIS  -> 12
  const dayCells   = row([532, 604]);            // JOUR  -> 09
  const tempCells  = row([708, 780]);
  const tenth      = makeCell(874, 520, 26, 45, 8);
  const unitC      = makeCell(914, 474, 14, 28, 6);
  unitC.set('C');

  const put = (cells, str) => cells.forEach((c, i) => c.set(str[i] || ' '));
  const pad2 = (n) => String(n).padStart(2, '0');

  /* ---------- Heure / date ---------- */
  let lastMinute = -1;
  function tick() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');

    if (d.getMinutes() !== lastMinute) {
      lastMinute = d.getMinutes();
      put(timeCells, hh + mm);
      put(yearCells, String(d.getFullYear()));
      put(monthCells, pad2(d.getMonth() + 1));
      put(dayCells, pad2(d.getDate()));
    }
    const blink = d.getSeconds() % 2 === 0;
    colon.forEach((c) => c.classList.toggle('off', !blink));
  }

  /* ---------- Température (Open-Meteo, sans clé) ---------- */
  const FALLBACK = { lat: 6.4969, lon: 2.6289 }; // Porto-Novo
  const TEMP_KEY = 'horloge.temp';

  function showTemp(value) {
    if (typeof value !== 'number' || Number.isNaN(value)) {
      put(tempCells, '--');
      tenth.set('-');
      return;
    }
    const neg = value < 0;
    const rounded = Math.round(Math.abs(value) * 10) / 10;
    const int = Math.floor(rounded);
    const dec = Math.round((rounded - int) * 10);
    let s = String(int);
    if (neg) s = '-' + s;
    s = s.padStart(2, ' ');
    put(tempCells, s);
    tenth.set(String(dec));
  }

  async function fetchTemp(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`;
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    const v = j.current && j.current.temperature_2m;
    if (typeof v !== 'number') throw new Error('no data');
    try { localStorage.setItem(TEMP_KEY, String(v)); } catch (_) {}
    showTemp(v);
  }

  function refreshTemp() {
    const go = (lat, lon) => fetchTemp(lat, lon).catch(() => {
      let cached = NaN;
      try { cached = parseFloat(localStorage.getItem(TEMP_KEY)); } catch (_) {}
      showTemp(cached);
    });
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (p) => go(p.coords.latitude, p.coords.longitude),
        () => go(FALLBACK.lat, FALLBACK.lon),
        { timeout: 6000, maximumAge: 3600000 }
      );
    } else {
      go(FALLBACK.lat, FALLBACK.lon);
    }
  }

  /* ---------- Rétroéclairage ---------- */
  const lcd = document.getElementById('lcd');
  lcd.addEventListener('click', () => lcd.classList.toggle('backlit'));

  /* ---------- Écran toujours allumé (si supporté) ---------- */
  let wake = null;
  async function keepAwake() {
    try {
      if ('wakeLock' in navigator && document.visibilityState === 'visible') {
        wake = await navigator.wakeLock.request('screen');
      }
    } catch (_) {}
  }
  document.addEventListener('visibilitychange', keepAwake);

  /* ---------- Démarrage ---------- */
  showTemp(NaN);
  tick();
  setInterval(tick, 500);
  refreshTemp();
  setInterval(refreshTemp, 15 * 60 * 1000);
  keepAwake();

  /* ---------- PWA ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
