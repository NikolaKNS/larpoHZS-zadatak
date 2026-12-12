import { useEffect, useRef } from 'react';

// Coarse original coastlines, [lon, lat]. Overlaps are fine: a cell is land if any ring contains it.
const LAND = [
  [
    [-168, 66], [-161, 64], [-166, 60], [-153, 59], [-140, 60], [-130, 55], [-124, 49],
    [-124, 40], [-117, 32], [-109, 23], [-97, 16], [-87, 13], [-81, 8], [-77, 8], [-83, 15],
    [-90, 16], [-97, 20], [-97, 26], [-90, 29], [-83, 29], [-81, 25], [-80, 25], [-82, 31],
    [-75, 35], [-74, 40], [-67, 45], [-60, 47], [-56, 52], [-64, 60], [-78, 62], [-88, 74],
    [-110, 74], [-140, 70], [-156, 71], [-166, 68],
  ],
  [
    [-62, 82], [-44, 83], [-22, 75], [-20, 70], [-44, 60], [-56, 66], [-68, 76],
  ],
  [
    [-80, 9], [-71, 12], [-61, 8], [-50, 2], [-35, -6], [-39, -18], [-42, -23], [-48, -28],
    [-53, -34], [-62, -40], [-68, -52], [-74, -52], [-73, -40], [-71, -18], [-76, -14],
    [-81, -2], [-79, 8],
  ],
  [
    [-6, 36], [-17, 21], [-16, 12], [-8, 4], [8, 4], [9, 0], [13, -12], [12, -18], [18, -34],
    [27, -34], [33, -26], [36, -20], [42, -16], [43, -1], [51, 11], [43, 12], [39, 14],
    [33, 30], [10, 37], [-5, 36],
  ],
  [
    [43, -12], [50, -16], [47, -25], [43, -25],
  ],
  [
    [-8, 54], [-6, 58.6], [-3, 58.8], [1.8, 52.8], [1.5, 51], [0.4, 50.5], [-5.2, 49.9], [-6, 52],
  ],
  [
    [-10.4, 51.4], [-10.2, 55.4], [-6, 55.3], [-6, 51.6],
  ],
  [
    [4, 55], [5, 63], [12, 66], [18, 69], [25, 71], [31, 70], [28, 63], [20, 56], [12, 55], [8, 56],
  ],
  [
    [-9.4, 43.2], [-9.3, 36.8], [-6, 36.2], [0.2, 36.8], [3.4, 42.2], [-1.6, 43.4],
  ],
  [
    [3.2, 51.2], [3.2, 53.6], [7.2, 53.6], [7, 51.2],
  ],
  [
    [7, 44.2], [10, 44.4], [12.5, 42], [15.5, 41], [18.4, 40.2], [16.2, 38], [12.2, 41.5], [9.5, 43.6],
  ],
  [
    [-5, 48], [-1, 43], [3, 43], [7, 44], [10, 46], [16, 45], [20, 40], [23, 36.8], [27, 41],
    [29, 45], [40, 47], [30, 52], [24, 55], [14, 55], [8, 54], [3, 51], [-2, 49.5],
  ],
  [
    [26, 41], [26, 36], [36, 36], [45, 37], [44, 42], [32, 42],
  ],
  [
    [34, 31], [34, 15], [43, 12.5], [57, 26], [48, 30], [39, 31],
  ],
  [
    [68, 24], [72, 19], [77, 8], [80, 13], [88, 22], [92, 27], [74, 32], [69, 26],
  ],
  [
    [92, 22], [97, 16], [100, 6], [104, 1.2], [109, 14], [108, 21], [100, 20],
  ],
  [
    [95, 6], [104, -3], [118, -8], [131, -8], [141, -2], [128, 2], [110, 3], [100, 2],
  ],
  [
    [74, 42], [80, 30], [98, 22], [108, 21], [122, 30], [127, 38], [132, 43], [135, 49],
    [120, 52], [100, 50], [86, 48], [78, 45],
  ],
  [
    [130, 31], [131, 34], [136, 35], [141, 35], [145, 43], [141, 45], [139, 40], [134, 34],
  ],
  [
    [28, 58], [30, 70], [44, 68], [70, 70], [100, 77], [140, 73], [170, 66], [180, 70], [180, 64],
    [150, 58], [110, 54], [70, 54], [40, 55],
  ],
  [
    [40, 52], [44, 40], [58, 36], [74, 40], [78, 52], [60, 58],
  ],
  [
    [113, -22], [113, -35], [124, -34], [136, -35], [146, -39], [153, -28], [145, -15],
    [136, -12], [126, -14], [114, -20],
  ],
  [
    [166, -41], [166, -46], [175, -46], [178, -37], [174, -35],
  ],
];

const CITIES = {
  'novi-sad': { lat: 45.267, lon: 19.833, home: true },
  belgrade: { lat: 44.787, lon: 20.457, home: true },
  nis: { lat: 43.32, lon: 21.9, local: true },
  subotica: { lat: 46.1, lon: 19.67, local: true },
  kragujevac: { lat: 44.01, lon: 20.91, local: true },
  berlin: { lat: 52.52, lon: 13.405 },
  london: { lat: 51.507, lon: -0.128 },
  amsterdam: { lat: 52.367, lon: 4.904 },
  stockholm: { lat: 59.329, lon: 18.069 },
  zurich: { lat: 47.377, lon: 8.541 },
  paris: { lat: 48.857, lon: 2.352 },
  'san-francisco': { lat: 37.775, lon: -122.419 },
  'new-york': { lat: 40.713, lon: -74.006 },
};

const ARCS = [
  ['novi-sad', 'berlin'],
  ['belgrade', 'london'],
  ['novi-sad', 'amsterdam'],
  ['belgrade', 'paris'],
  ['novi-sad', 'stockholm'],
  ['belgrade', 'zurich'],
  ['novi-sad', 'san-francisco'],
  ['belgrade', 'new-york'],
  ['novi-sad', 'nis'],
  ['belgrade', 'subotica'],
  ['novi-sad', 'kragujevac'],
];

const DRAW = 1500;
const HOLD = 520;
const FADE = 420;
const STAGGER = 460;
const LIFE = DRAW + HOLD + FADE;
const CYCLE = STAGGER * ARCS.length;

function contains(lon, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-9) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function isLand(lon, lat) {
  for (let i = 0; i < LAND.length; i++) if (contains(lon, lat, LAND[i])) return true;
  return false;
}

function layoutOf(w, h) {
  const aspect = 2;
  let dw;
  let dh;
  if (w / h > aspect) {
    dh = h;
    dw = h * aspect;
  } else {
    dw = w;
    dh = w / aspect;
  }
  const ox = (w - dw) / 2;
  const oy = (h - dh) / 2;
  const gap = Math.max(7, dw / 104);
  const dots = [];
  for (let y = oy + gap * 0.5; y < oy + dh; y += gap) {
    for (let x = ox + gap * 0.5; x < ox + dw; x += gap) {
      const lon = ((x - ox) / dw) * 360 - 180;
      const lat = 90 - ((y - oy) / dh) * 180;
      if (isLand(lon, lat)) dots.push(x, y);
    }
  }
  const project = (lon, lat) => ({
    x: ox + ((lon + 180) / 360) * dw,
    y: oy + ((90 - lat) / 180) * dh,
  });
  const cities = {};
  for (const [id, city] of Object.entries(CITIES)) cities[id] = { ...city, ...project(city.lon, city.lat) };
  return { w, h, dw, dots, gap, cities };
}

function quad(a, b, t, bow) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const lift = Math.max(bow, Math.min(len * 0.34, 92));
  const cx = mx - (dy / len) * lift * 0.28;
  const cy = my - lift;
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
    y: u * u * a.y + 2 * u * t * cy + t * t * b.y,
  };
}

function ease(t) {
  return 1 - (1 - t) ** 3;
}

function arcPhase(now, index) {
  let t = (now % CYCLE) - index * STAGGER;
  if (t < 0) t += CYCLE;
  if (t > LIFE) return null;
  if (t < DRAW) return { p: ease(t / DRAW), alpha: 1, arrive: t / DRAW };
  if (t < DRAW + HOLD) return { p: 1, alpha: 1, arrive: 1 };
  return { p: 1, alpha: 1 - (t - DRAW - HOLD) / FADE, arrive: 1 };
}

function strokeArc(ctx, a, b, p, alpha, color, bow) {
  const steps = 32;
  const last = Math.max(1, Math.round(steps * p));
  ctx.beginPath();
  for (let s = 0; s <= last; s++) {
    const q = quad(a, b, s / steps, bow);
    if (s) ctx.lineTo(q.x, q.y);
    else ctx.moveTo(q.x, q.y);
  }
  ctx.globalAlpha = alpha * 0.28;
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function paint(ctx, layout, now, motion) {
  const { w, h, dots, gap, cities } = layout;
  ctx.clearRect(0, 0, w, h);
  const dotR = Math.max(1.05, gap * 0.16);
  ctx.fillStyle = 'rgba(238, 233, 255, 0.78)';
  ctx.beginPath();
  for (let i = 0; i < dots.length; i += 2) {
    ctx.moveTo(dots[i] + dotR, dots[i + 1]);
    ctx.arc(dots[i], dots[i + 1], dotR, 0, Math.PI * 2);
  }
  ctx.fill();

  const homeA = cities['novi-sad'];
  const homeB = cities.belgrade;
  const home = { x: (homeA.x + homeB.x) / 2, y: (homeA.y + homeB.y) / 2 };
  const bow = Math.max(16, layout.dw * 0.02);

  ARCS.forEach(([from, to], index) => {
    const phase = motion ? arcPhase(now, index) : { p: 1, alpha: 0.42, arrive: 1 };
    if (!phase) return;
    strokeArc(ctx, cities[from], cities[to], phase.p, phase.alpha, '#b7a6ff', bow);
    if (phase.arrive > 0.72) {
      const end = cities[to];
      const glow = motion ? 0.45 + 0.55 * Math.sin(now / 180 + index) : 0.7;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 2.2 + glow * 3.2, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(198, 186, 255, ${phase.alpha * (0.35 + glow * 0.45)})`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  });

  for (const city of Object.values(cities)) {
    if (city.home) continue;
    ctx.beginPath();
    ctx.arc(city.x, city.y, city.local ? 2.4 : 2.1, 0, Math.PI * 2);
    ctx.fillStyle = city.local ? '#ffb91e' : '#efeaff';
    ctx.fill();
  }

  const beat = motion ? 0.5 + 0.5 * Math.sin(now / 420) : 0.65;
  ctx.beginPath();
  ctx.arc(home.x, home.y, 7 + beat * 7, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(255, 185, 30, ${0.28 + beat * 0.45})`;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(home.x, home.y, 3.3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffb91e';
  ctx.fill();

  ctx.font = '650 13px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const label = 'Novi Sad · Beograd';
  const lx = home.x + 12;
  const ly = home.y - 14;
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(23, 25, 40, 0.72)';
  ctx.strokeText(label, lx, ly);
  ctx.fillStyle = '#fff6dc';
  ctx.fillText(label, lx, ly);
}

export function SignalMap() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let stopped = false;
    let cached = null;
    let cachedKey = '';
    const ctx = canvas.getContext('2d');

    function draw(now) {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const key = w + 'x' + h;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      if (key !== cachedKey) {
        cached = layoutOf(w, h);
        cachedKey = key;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paint(ctx, cached, now, !reduce.matches);
    }

    function loop(now) {
      if (stopped) return;
      if (!document.hidden) draw(now);
      if (!reduce.matches) frame = requestAnimationFrame(loop);
    }

    frame = requestAnimationFrame(loop);
    const observer = new ResizeObserver(() => draw(performance.now()));
    observer.observe(wrap);
    const onReduce = () => {
      cancelAnimationFrame(frame);
      if (reduce.matches) draw(0);
      else frame = requestAnimationFrame(loop);
    };
    reduce.addEventListener('change', onReduce);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      reduce.removeEventListener('change', onReduce);
    };
  }, []);

  return (
    <figure className="signal-map" ref={wrapRef}>
      <canvas ref={canvasRef} aria-hidden="true" />
      <figcaption>Mentori i timovi, povezani</figcaption>
      <p className="sr-only">
        Novi Sad i Beograd, uz Niš, Suboticu i Kragujevac, povezani su lukovima sa Berlinom,
        Londonom, Amsterdamom, Stokholmom, Cirihom, Parizom, San Franciskom i Njujorkom.
      </p>
    </figure>
  );
}
