{
// Letreiro da intro do reel redesenhado em vetor, num quadro de 1226 x 150. O primeiro número é a linha no celular.
const G = [
  [0, 'M2 0H85C118 0 136 22 136 52C136 84 116 104 85 104H41V148H4L7 12ZM42 10V95H70C92 94 104 78 104 53C104 28 94 12 72 10Z'],
  [0, 'M146 0H275V28H186V67H262V79H186V118H275V148H143V110C144 90 154 86 159 74C154 62 146 56 146 36Z'],
  [0, 'M290 0H360C410 0 437 35 437 74C437 115 410 148 365 148H290ZM330 10V104C330 124 342 138 362 138C388 138 403 118 403 88C403 48 376 14 330 10Z'],
  [0, 'M432 0H530C568 0 585 20 585 46C585 70 568 88 545 92L584 148H540L500 94H488V148H450V52Q450 38 460 31H432ZM493 10Q488 22 488 40V84H530C546 84 556 72 556 52C556 26 544 10 520 10Z'],
  [0, 'M676 -1A80 75 0 1 0 676.1 -1ZM621 25C645 12 690 34 715 66C740 98 742 122 728 130C704 142 660 118 636 86C612 54 606 34 621 25Z'],
  [1, 'M812 0H869L866 118H952V148H833V52Q833 38 842 31H812Z'],
  [1, 'M938 0H998C990 20 992 50 993 90C995 125 1010 140 1030 140C1060 140 1075 120 1076 85V0H1088V85C1088 128 1065 150 1030 150C985 150 962 125 962 85Q961 50 969 31H938Z'],
  [1, 'M1097 0H1223V28L1136 118H1226V148H1094V120L1183 30H1097Z'],
];
const EDGE = [[0, 139], [139, 283], [283, 438], [438, 590], [590, 765], [805, 940], [940, 1090], [1090, 1230]];
const $ = s => document.querySelector(s), root = document.documentElement;
// quem desliga animações no sistema vê o site parado, com um botão para ligar. O rastro curto do scroll funciona sempre.
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let chose = false; try { chose = localStorage.anim === '1'; } catch (e) {}
const still = calm && !chose;
root.classList.toggle('still', still);
const sw = $('#anim');
if (calm) { sw.hidden = false; sw.textContent = still ? sw.dataset.on : sw.dataset.off; sw.onclick = () => { try { still ? localStorage.anim = '1' : localStorage.removeItem('anim'); } catch (e) {} location.reload(); }; }
const light = () => root.dataset.theme === 'light';
const word = $('.word');
word.setAttribute('viewBox', '0 -2 1228 154');
word.innerHTML = G.map(g => `<path fill-rule="evenodd" d="${g[1]}"/>`).join('');

// ---------- palco: o rastro do After (comp TEXT_TRAIL do LOGO_PDRLUZ.aep) refeito em canvas
// No After: duas cópias do letreiro com Echo (Add) > Gaussian Blur > Colorama pela alfa,
// Glow por cima e o letreiro limpo no topo. Os números abaixo são os do projeto.
// Medidas do After em px de 1920x1080, onde a letra tem 200 px; aqui a letra tem 150 unidades.
// gain: ajuste fino medido comparando quadro a quadro com o render do After (TEXT_TRAIL, 0,6 a 3,4 s).
const AE = 150 / 200;
const ECHO = [
  { time: .01, decay: .99, start: .15, blur: 20 * AE, gain: .24 },  // rastro longo (250 ecos)
  { time: .005, decay: .93, start: 1, blur: 12 * AE, gain: .35 },   // rastro curto (50 ecos), por cima do longo
];
const GLOW = { radius: 75 * AE, intensity: .3 };
const HOVER = 1.6; // força do rastro quando o mouse passa (só o longo)
const DROP = 404 * AE, FALL = 1.001, FADE_IN = .1668, GAP = .3337;
// queda: Y Position com saída em velocidade 0 / influência 33% e chegada em velocidade 0 / influência 100%
const ease = (() => {
  const x1 = .33, x2 = 0, bx = t => 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t * t * x2 + t ** 3;
  const by = t => 3 * (1 - t) * t * t + t ** 3;
  return p => { if (p <= 0) return 0; if (p >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; bx(m) < p ? lo = m : hi = m; } return by((lo + hi) / 2); };
})();
// Colorama (fase pela alfa), cores medidas no render do After. A cor é sempre viva: o que escurece
// o fim do rastro é a alfa baixa sobre o fundo. Verde > lima > amarelo > laranja > coral
const PAL = {
  dark: [[0, 110, 215, 10], [.5, 150, 245, 10], [.75, 195, 248, 12], [.83, 230, 215, 18], [.9, 248, 150, 30], [.95, 248, 100, 42], [1, 248, 70, 50]],
  light: [[0, 255, 205, 120], [.5, 255, 150, 70], [.8, 255, 60, 80], [1, 170, 0, 36]],
};
const lut = {};
function paint() {
  for (const k in PAL) {
    const r = PAL[k], t = lut[k] = new Uint8Array(256 * 3);
    for (let a = 0; a < 256; a++) {
      const v = a / 255; let i = 1; while (i < r.length - 1 && r[i][0] < v) i++;
      const A = r[i - 1], B = r[i], f = Math.min(1, Math.max(0, (v - A[0]) / (B[0] - A[0])));
      for (let j = 0; j < 3; j++) t[a * 3 + j] = A[j + 1] + (B[j + 1] - A[j + 1]) * f;
    }
  }
}
paint();
// cores do rastro curto do letreiro pequeno do topo
const RAMP = {
  dark: [[0, 255, 92, 100], [.14, 255, 92, 100], [.28, 255, 150, 20], [.42, 214, 255, 0], [.8, 120, 235, 0], [1.35, 40, 90, 5], [1.9, 38, 38, 38]],
  light: [[0, 60, 0, 12], [.14, 170, 0, 36], [.3, 255, 60, 80], [.5, 255, 140, 60], [.9, 255, 205, 120], [1.9, 255, 255, 255]],
};
const colour = (r, a) => {
  let i = 1; while (i < r.length - 1 && r[i][0] < a) i++;
  const A = r[i - 1], B = r[i], k = Math.min(1, Math.max(0, (a - A[0]) / (B[0] - A[0])));
  return `rgb(${[1, 2, 3].map(j => A[j] + (B[j] - A[j]) * k | 0)})`;
};

const cv = $('#stage'), cx = cv.getContext('2d'), mark = $('#mark');
const letters = G.map(([row, d]) => ({ row, path: new Path2D(d), at: -99 }));
const ghosts = []; // quedas invisíveis: só alimentam o Echo, a letra fica parada
let W, H, ox, oy, sc, two, grid, raf = 0, seen = true;
// buffers do efeito em baixa resolução
const cov = document.createElement('canvas'), kx = cov.getContext('2d', { willReadFrequently: true });
const out = document.createElement('canvas'), olx = out.getContext('2d');
const tiny = document.createElement('canvas'), tny = tiny.getContext('2d');
let R = 1, bw = 0, bh = 0, acc = [], tmp, img, energy = 0, prev = 0;

function size() {
  const r = cv.getBoundingClientRect(), m = mark.getBoundingClientRect(), q = Math.min(2, devicePixelRatio || 1);
  W = r.width; H = r.height; cv.width = W * q; cv.height = H * q;
  two = m.width / m.height < 4; ox = m.left - r.left; oy = m.top - r.top; sc = m.width / (two ? 756 : 1226);
  R = Math.min(.5, 480 / W); bw = Math.ceil(W * R); bh = Math.ceil(H * R);
  cov.width = out.width = bw; cov.height = out.height = bh;
  tiny.width = Math.ceil(bw / 6); tiny.height = Math.ceil(bh / 6);
  acc = ECHO.map(() => new Float32Array(bw * bh)); tmp = new Float32Array(bw * bh); img = olx.createImageData(bw, bh);
  // grade com a leve curvatura de tubo da intro
  grid = new Path2D;
  const s = Math.max(64, W / 17), RR = Math.hypot(W, H) / 2;
  const bend = (x, y) => { const dx = x - W / 2, dy = y - H / 2, k = 1.06 - .09 * (dx * dx + dy * dy) / (RR * RR); return [W / 2 + dx * k, H / 2 + dy * k]; };
  const line = (a, b, c, d) => { for (let i = 0; i <= 24; i++) { const p = bend(a + (c - a) * i / 24, b + (d - b) * i / 24); i ? grid.lineTo(...p) : grid.moveTo(...p); } };
  for (let x = W / 2 % s - s; x < W + s; x += s) line(x, -s, x, H + s);
  for (let y = H / 2 % s - s; y < H + s; y += s) line(-s, y, W + s, y);
}
const base = g => [ox - (two && g.row ? 812 * sc : 0), oy + (two && g.row ? 195 * sc : 0)];

// ---------- rastro do scroll no letreiro pequeno do topo: curto enquanto a página anda, some em FADE segundos
const FADE = 2.2, CAP = 62, pull = letters.map(() => 0);
const tail = $('#tail'), tx = tail.getContext('2d');
let heat = 0, top = 0, sy = scrollY, moved = -9, last = 0;
function tick(now) {
  const dt = Math.min(.25, Math.max(.001, now - last)), dy = scrollY - sy; last = now; sy = scrollY;
  if (dy) {
    moved = now;
    const aim = Math.sign(dy) * CAP * Math.min(1, Math.sqrt(Math.abs(dy) / dt / 1800));
    pull.forEach((p, i) => { if (Math.sign(p) !== Math.sign(aim) || Math.abs(aim) > Math.abs(p)) pull[i] = p + (aim - p) * (1 - Math.exp(-dt * (16 - i * 1.3))); });
    top = heat = Math.min(1, heat + dt * 12);
    // no palco, o scroll vira uma queda curta e invisível de cada letra
    if (seen && !still) letters.forEach((g, i) => { if (now - (g.nudge || 0) > .5) { g.nudge = now; ghosts.push({ i, t0: now + i * .03, len: -Math.sign(dy) * 70, dur: .5 }); } });
  } else heat = top * Math.min(1, Math.max(0, 1 - (now - moved - .09) / FADE));
  if (!heat) pull.fill(0);
  return heat > 0;
}
function head() {
  const r = tail.getBoundingClientRect(); if (!r.width) return;
  const q = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * q), h = Math.round(r.height * q);
  if (tail.width !== w || tail.height !== h) { tail.width = w; tail.height = h; }
  tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, w, h); if (!heat) return;
  const k = w / 1228, ramp = RAMP[light() ? 'light' : 'dark'];
  letters.forEach((g, i) => {
    const len = pull[i]; if (Math.abs(len) < 1) return;
    for (let v = Math.abs(len); v > 0; v -= 2.5) {
      tx.setTransform(k, 0, 0, k, 0, h / 2 - 75 * k + Math.sign(len) * v * 2.2 * k);
      tx.fillStyle = colour(ramp, .12 + v / CAP * .75 + (1 - heat) * .35); tx.fill(g.path, 'evenodd');
    }
  });
  tail.style.opacity = heat;
}

// blur gaussiano aproximado por três passadas de caixa, na horizontal e na vertical
function blur(a, w, h, sigma) {
  const r = Math.max(0, Math.round(Math.sqrt(12 * sigma * sigma / 3 + 1) / 2 - .5)); if (!r) return a;
  const n = 2 * r + 1;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) { // horizontal, a -> tmp
      const o = y * w; let s = a[o] * (r + 1); for (let x = 1; x <= r; x++) s += a[o + Math.min(w - 1, x)];
      for (let x = 0; x < w; x++) { tmp[o + x] = s / n; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) { // vertical, tmp -> a
      let s = tmp[x] * (r + 1); for (let y = 1; y <= r; y++) s += tmp[Math.min(h - 1, y) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = s / n; s += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]; }
    }
  }
  return a;
}
const work = [];
function effect(now) {
  const dt = Math.min(.1, Math.max(.001, now - prev)); prev = now;
  // 1. o que cada letra cobre durante este quadro (letras caindo + quedas invisíveis).
  // O After amostra a cada 0,005 s; aqui o quadro é dividido em passos parecidos e somado, para o rastro sair contínuo
  for (let k = ghosts.length; k--;) if ((now - dt - ghosts[k].t0) / ghosts[k].dur > 1.05) ghosts.splice(k, 1);
  const n = Math.min(24, Math.max(1, Math.ceil(dt / .005)));
  const put = (g, y, a) => { const [bx, by] = base(g); kx.globalAlpha = a / n; kx.setTransform(R * sc, 0, 0, R * sc, R * bx, R * (by + y * sc)); kx.fill(g.path, 'evenodd'); };
  const pass = draw => {
    kx.setTransform(1, 0, 0, 1, 0, 0); kx.clearRect(0, 0, bw, bh); kx.fillStyle = '#fff'; kx.globalCompositeOperation = 'lighter';
    let any = false;
    for (let s = 1; s <= n; s++) any = draw(now - dt * (1 - s / n)) || any;
    kx.globalAlpha = 1; kx.globalCompositeOperation = 'source-over';
    return any ? kx.getImageData(0, 0, bw, bh).data : null;
  };
  const fall = pass(T => { let any = false; letters.forEach(g => { const t = T - g.at; if (t >= 0 && t < FALL + .05) { any = true; put(g, (ease(t / FALL) - 1) * DROP, Math.min(1, t / FADE_IN)); } }); return any; });
  // a queda invisível do mouse entra só no rastro longo, que é o suave
  const ghost = ghosts.length ? pass(T => { let any = false; ghosts.forEach(h => { const p = (T - h.t0) / h.dur; if (p >= 0 && p <= 1.05) { any = true; put(letters[h.i], (1 - (1 - Math.min(1, p)) ** 3 - 1) * h.len, Math.min(1, p * 2) ** 2); } }); return any; }) : null;
  // 2. Echo (Add): cada eco vale start × decay^n, um a cada `time` segundos
  energy = 0;
  ECHO.forEach((e, L) => {
    const a = acc[L], keep = e.decay ** (dt / e.time), add = e.start * dt / e.time * (e.gain ?? 1), gh = L ? null : ghost;
    for (let i = 0; i < a.length; i++) {
      let v = a[i] * keep;
      if (fall) v += fall[i * 4 + 3] / 255 * add;
      if (gh) v += gh[i * 4 + 3] / 255 * add * HOVER;
      a[i] = v; if (v > energy) energy = v;
    }
  });
  if (energy < .004) return false;
  // 3. Gaussian Blur e Colorama em cada cópia; a curta fica por cima da longa
  const d = img.data, pal = lut[light() ? 'light' : 'dark']; d.fill(0);
  ECHO.forEach((e, L) => {
    const w = work[L] && work[L].length === acc[L].length ? work[L] : (work[L] = new Float32Array(acc[L].length));
    for (let i = 0; i < w.length; i++) w[i] = Math.min(1, acc[L][i]);
    blur(w, bw, bh, e.blur * sc * R / 2);
    for (let i = 0, j = 0; i < w.length; i++, j += 4) {
      const al = w[i]; if (al < .003) continue;
      const k = (al * 255 | 0) * 3, ba = d[j + 3] / 255, oa = al + ba * (1 - al);
      d[j] = (pal[k] * al + d[j] * ba * (1 - al)) / oa; d[j + 1] = (pal[k + 1] * al + d[j + 1] * ba * (1 - al)) / oa; d[j + 2] = (pal[k + 2] * al + d[j + 2] * ba * (1 - al)) / oa; d[j + 3] = oa * 255;
    }
  });
  olx.putImageData(img, 0, 0);
  return true;
}
function draw(now) {
  const lit = light(), q = cv.width / W;
  cx.setTransform(q, 0, 0, q, 0, 0); cx.clearRect(0, 0, W, H);
  cx.strokeStyle = lit ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.085)'; cx.lineWidth = 1; cx.stroke(grid);
  const hot = !still && effect(now);
  if (hot) {
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
    cx.drawImage(out, 0, 0, W, H);
    // Glow (cores originais, raio 75, intensidade 0.3, somado): o buffer reduzido e ampliado faz o brilho largo
    if (!lit) {
      tny.clearRect(0, 0, tiny.width, tiny.height); tny.drawImage(out, 0, 0, tiny.width, tiny.height);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = GLOW.intensity * 2; cx.drawImage(tiny, 0, 0, W, H);
      cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
    }
  }
  // letreiro limpo por cima
  let busy = hot;
  for (const g of letters) {
    const t = now - g.at;
    if (t < 0) { busy = true; continue; }
    if (t < FALL) busy = true;
    const [bx, by] = base(g), y = t < FALL ? (ease(t / FALL) - 1) * DROP : 0;
    cx.setTransform(q * sc, 0, 0, q * sc, q * bx, q * (by + y * sc));
    cx.globalAlpha = Math.min(1, t / FADE_IN); cx.fillStyle = lit ? '#0c0c0c' : '#fff'; cx.fill(g.path, 'evenodd');
  }
  cx.globalAlpha = 1;
  return busy || ghosts.length > 0;
}
const DBG = /[?&]trail/.test(location.search) ? (window.__trail = { t: null }) : null;
const clock = () => DBG?.t ?? performance.now() / 1000;
function loop() {
  raf = 0; const n = clock(), hot = tick(n), busy = seen && draw(n);
  head(); if (busy || hot) raf = requestAnimationFrame(loop);
}
const kick = () => { if (!raf) { prev = clock(); raf = requestAnimationFrame(loop); } };
function drop(gap = GAP) { const n = clock() + .15; letters.forEach((g, i) => g.at = n + i * gap); kick(); }
// movimento reduzido: só o letreiro, sem rastro
function frozen() { letters.forEach(g => g.at = -99); draw(clock()); }
const refresh = () => { size(); still ? frozen() : kick(); };
size(); still ? frozen() : drop();
new ResizeObserver(refresh).observe($('.hero'));
document.fonts?.ready.then(refresh);
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) kick(); }).observe(cv);
// passar o mouse não derruba a letra: ela fica parada e só ganha o rastro de uma queda curta
if (!still) {
  $('.hero').addEventListener('pointermove', e => {
    const r = mark.getBoundingClientRect(), x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc, n = clock();
    letters.forEach((g, i) => {
      const u = two && g.row ? x + 812 : x, v = two && g.row ? y - 195 : y;
      if (v > -40 && v < 170 && u > EDGE[i][0] && u < EDGE[i][1] && n - g.at > FALL && n - (g.hover || 0) > .7) {
        g.hover = n; ghosts.push({ i, t0: n, len: 190, dur: .6 }); kick();
      }
    });
  });
}

if (DBG) Object.assign(DBG, { ECHO, PAL, paint, drop, draw, effect, ghosts, letters, frame: n => { DBG.t = n; draw(n); } });
addEventListener('scroll', () => { if (!heat) { heat = .01; last = clock() - .016; } kick(); }, { passive: true });

// ---------- a lâmpada acende e apaga o site
const bulbs = document.querySelectorAll('.bulb');
const label = () => bulbs.forEach(b => { const s = light() ? b.dataset.off : b.dataset.on; b.setAttribute('aria-label', s); b.title = s; });
label();
bulbs.forEach(b => b.onclick = () => {
  root.dataset.theme = light() ? 'dark' : 'light';
  try { localStorage.luz = root.dataset.theme; } catch (e) {}
  label(); still ? frozen() : drop(.05);
});

// ---------- os loops só tocam quando estão na tela
if (!still) {
  const io = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause(); }), { threshold: .25 });
  document.querySelectorAll('.tile video').forEach(v => io.observe(v));
}

// ---------- visualizador
const dlg = $('#view'), ids = Object.keys(window.P), box = $('#vid');
let cur;
function show(v) {
  box.textContent = ''; box.classList.toggle('wide', v.r > 1); box.style.setProperty('--r', v.r);
  const el = document.createElement(v.e ? 'iframe' : 'video');
  if (v.e) { el.src = v.e; el.allow = 'autoplay; fullscreen'; el.allowFullscreen = true; }
  else { el.src = `../assets/full/${v.id}.mp4`; el.poster = `../assets/img/${v.id}.jpg`; el.controls = true; el.playsInline = true; }
  if (!v.e) el.onloadedmetadata = () => { el.loop = el.duration < 12; }; // vinhetas curtas repetem
  box.append(el);
  const p = window.P[cur]; $('#vn').textContent = v.n || p.n; $('#vr').textContent = v.f || p.r;
  if (!v.e) el.play().catch(() => {});
  [...$('#vm').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v.id));
}
function open(id, vid) {
  const p = window.P[id]; if (!p) return;
  cur = id;
  $('#vt').textContent = p.c; $('#vd').textContent = p.d + (p.y ? ` ${p.y}.` : '');
  const m = $('#vm'); m.textContent = ''; $('#more').hidden = p.v.length < 2;
  if (p.v.length > 1) p.v.forEach((v, i) => {
    const b = document.createElement('button'), im = new Image;
    b.type = 'button'; b.dataset.v = v.id;     im.src = `../assets/img/${v.id}.jpg`; im.alt = ''; b.append(im, v.n || `${p.c} ${i + 1}`); b.onclick = () => show(v); m.append(b);
  });
  if (!dlg.open) dlg.showModal();
  show(p.v.find(v => v.id === vid) || p.v[0]);
  history.replaceState(null, '', '#' + id);
}
document.querySelectorAll('.tile').forEach(a => a.onclick = e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(a.dataset.p, a.dataset.v); });
dlg.addEventListener('close', () => { box.textContent = ''; history.replaceState(null, '', location.pathname + location.search); });
$('[data-x]').onclick = () => dlg.close();
const go = n => open(ids[(ids.indexOf(cur) + n + ids.length) % ids.length]);
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
dlg.addEventListener('keydown', e => { if (e.target.tagName === 'VIDEO') return; if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
if (window.P[location.hash.slice(1)]) open(location.hash.slice(1));
}
