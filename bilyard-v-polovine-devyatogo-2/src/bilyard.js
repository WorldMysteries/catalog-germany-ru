// Живой стол на обложке: три шара, трение, отскоки от бортов и друг от друга.
// Правил нет, счёт не ведётся: важны только линии, которые остаются на сукне.
const IVORY = '243,239,225', RED = '255,106,82';
const DRAG = 0.34, BRAKE = 62; // затухание скорости и трение качения
const STEP = 1 / 120; // шаг постоянный, поэтому прикидка удара в точности совпадает с самим ударом

export function table(canvas, button) {
  const ctx = canvas.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, R = 14, dpr = 1, balls = [], lines = [], hush = [], aim = null, frame = 0, then = 0, rest = 0, over = false;

  const moving = set => set.some(b => b.vx || b.vy);
  const make = (x, y, c, dot) => ({ x, y, vx: 0, vy: 0, c, dot, line: null });

  function place() {
    const tall = H > W;
    balls = tall
      ? [make(W * 0.86, H * 0.73, IVORY), make(W * 0.86, H * 0.09, IVORY, true), make(W * 0.72, H * 0.83, RED)]
      : [make(W * 0.63, H * 0.74, IVORY), make(W * 0.9, H * 0.2, IVORY, true), make(W * 0.8, H * 0.46, RED)];
  }

  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    listen();
    if (w === W && h === H) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const kx = W ? w / W : 1, ky = H ? h / H : 1, first = !W;
    W = w; H = h; R = Math.max(10, Math.min(19, Math.min(W, H) * 0.024));
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (first) place();
    else {
      balls.forEach(b => { b.x = Math.min(W - R, Math.max(R, b.x * kx)); b.y = Math.min(H - R, Math.max(R, b.y * ky)); });
      lines.forEach(l => l.pts.forEach(p => { p[0] *= kx; p[1] *= ky; }));
    }
    draw(performance.now());
  }

  // Строки мелкого текста: под ними линии гаснут, чтобы ничего не перечёркивать.
  function listen() {
    const box = canvas.getBoundingClientRect(), range = document.createRange();
    hush = [...canvas.parentElement.querySelectorAll('.cover-by, .cover-lead, .go-2, .cover-hint')].flatMap(el => {
      range.selectNodeContents(el);
      return [...range.getClientRects()].map(r => [r.left - box.left - 6, r.top - box.top, r.width + 12, r.height]);
    });
  }

  // Один шаг движения. note(шар) вызывается в каждой точке, где путь ломается.
  function step(set, dt, note) {
    const top = Math.max(...set.map(b => Math.hypot(b.vx, b.vy))), n = Math.max(1, Math.ceil(top * dt / (R * 0.5))), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const b of set) {
        if (!b.vx && !b.vy) continue;
        b.x += b.vx * h; b.y += b.vy * h;
        let bent = false;
        if (b.x < R || b.x > W - R) { b.x = b.x < R ? R : W - R; b.vx *= -0.95; bent = true; }
        if (b.y < R || b.y > H - R) { b.y = b.y < R ? R : H - R; b.vy *= -0.95; bent = true; }
        if (bent) note(b, 'wall');
      }
      for (let p = 0; p < set.length; p++) for (let q = p + 1; q < set.length; q++) {
        const a = set[p], b = set[q], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= 2 * R || !d) continue;
        const nx = dx / d, ny = dy / d, push = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, gap = (2 * R - d) / 2;
        a.x -= nx * gap; a.y -= ny * gap; b.x += nx * gap; b.y += ny * gap;
        if (push <= 0) continue;
        a.vx -= push * nx * 0.97; a.vy -= push * ny * 0.97; b.vx += push * nx * 0.97; b.vy += push * ny * 0.97;
        note(a, 'ball'); note(b, 'ball');
      }
    }
    for (const b of set) {
      const v = Math.hypot(b.vx, b.vy); if (!v) continue;
      const left = v * Math.exp(-DRAG * dt) - BRAKE * dt;
      if (left < 7) { b.vx = b.vy = 0; } else { b.vx *= left / v; b.vy *= left / v; }
    }
  }

  // Путь ломается: ставим точку. Если шар стоял, с этой точки начинается его линия.
  function bend(b) {
    if (!b.line) { b.line = { c: b.c, pts: [], ball: b, out: 0 }; lines.push(b.line); }
    b.line.pts.push([b.x, b.y]);
  }

  const power = () => (W + H) * 0.95;

  function strike(angle, speed = power()) {
    const now = performance.now(), cue = balls[0];
    lines.forEach(l => { l.ball = null; l.out = l.out || now; });
    balls.forEach(b => { if (b.line) { b.line.pts.push([b.x, b.y]); b.line = null; } if (b.vx || b.vy) bend(b); });
    cue.vx = Math.cos(angle) * speed; cue.vy = Math.sin(angle) * speed;
    cue.line = null; bend(cue);
    if (calm.matches) { // без движения: сразу показываем итоговый рисунок
      for (let i = 0; i < 3000 && moving(balls); i++) step(balls, STEP, bend);
      lines = lines.filter(l => !l.out);
      return draw(now);
    }
    wake();
  }

  // Прикидываем удар на копии стола: ищем такой, чтобы задеть всех и чтобы шары не легли под текст.
  function tryAngle(angle, speed) {
    const copy = balls.map(b => ({ ...b, vx: 0, vy: 0 }));
    copy[0].vx = Math.cos(angle) * speed; copy[0].vy = Math.sin(angle) * speed;
    let walls = 0; const met = new Set();
    for (let i = 0; i < 2000 && moving(copy); i++) step(copy, STEP, (b, what) => { if (what === 'wall') walls++; else met.add(b); });
    const box = canvas.getBoundingClientRect();
    const words = [...canvas.parentElement.querySelectorAll('h1, .cover-lead, .cover-go, .cover-by, .cover-hint')].map(el => el.getBoundingClientRect());
    const near = R * 1.7;
    const hidden = copy.filter(b => words.some(r => b.x + box.left > r.left - near && b.x + box.left < r.right + near && b.y + box.top > r.top - near && b.y + box.top < r.bottom + near)).length;
    return walls + met.size * 3 - hidden * 14;
  }
  function goodStrike() {
    const until = performance.now() + 70;
    let best = null;
    for (let i = 0; i < 24 || (i < 400 && best.score < 4 && performance.now() < until); i++) {
      const angle = Math.random() * Math.PI * 2, speed = power() * (0.62 + Math.random() * 0.45), score = tryAngle(angle, speed);
      if (!best || score > best.score) best = { angle, speed, score };
    }
    strike(best.angle, best.speed);
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    for (const l of lines) {
      const k = l.out ? Math.max(0, 1 - (now - l.out) / 1500) : 1;
      const pts = l.ball ? [...l.pts, [l.ball.x, l.ball.y]] : l.pts;
      ctx.strokeStyle = `rgba(${l.c},${(l.c === RED ? 0.85 : 0.5) * k})`;
      ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.fillStyle = `rgba(${l.c},${0.8 * k})`;
      l.pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); });
    }
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 14 * dpr; ctx.shadowOffsetX = 9000 * dpr; ctx.fillStyle = '#000';
    hush.forEach(([x, y, w, h]) => ctx.fillRect(x - 9000, y, w, h));
    ctx.restore();
    if (aim && !moving(balls)) {
      const c = balls[0];
      ctx.setLineDash([3, 7]); ctx.strokeStyle = `rgba(${IVORY},.55)`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(aim[0], aim[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const b of balls) {
      ctx.fillStyle = 'rgba(0,0,0,.34)';
      ctx.beginPath(); ctx.ellipse(b.x + R * 0.2, b.y + R * 0.42, R, R * 0.96, 0, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(b.x - R * 0.28, b.y - R * 0.38, R * 0.08, b.x, b.y, R * 1.08);
      if (b.c === RED) { g.addColorStop(0, '#f58270'); g.addColorStop(0.45, '#d2331f'); g.addColorStop(1, '#8f1d0d'); }
      else { g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#f3efe1'); g.addColorStop(1, '#c6bfa8'); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 7); ctx.fill();
      if (b.dot) { ctx.fillStyle = '#6d6653'; ctx.beginPath(); ctx.arc(b.x + R * 0.12, b.y + R * 0.05, R * 0.13, 0, 7); ctx.fill(); }
    }
  }

  function tick(now) {
    frame = 0;
    if (over) return;
    rest += Math.min(0.05, (now - then) / 1000); then = now;
    for (; rest >= STEP; rest -= STEP) if (moving(balls)) step(balls, STEP, bend);
    lines = lines.filter(l => !l.out || now - l.out < 1500);
    draw(now);
    if (moving(balls) || lines.some(l => l.out)) frame = requestAnimationFrame(tick);
  }
  function wake() { if (!frame && !over) { then = performance.now(); rest = 0; frame = requestAnimationFrame(tick); } }

  const at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('click', e => {
    const [x, y] = at(e), c = balls[0], d = Math.hypot(x - c.x, y - c.y);
    strike(Math.atan2(y - c.y, x - c.x), power() * Math.min(1.25, 0.55 + d / (W + H) * 1.7));
  });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { aim = at(e); if (!frame) draw(performance.now()); } });
  canvas.addEventListener('pointerleave', () => { aim = null; if (!frame) draw(performance.now()); });
  button?.addEventListener('click', goodStrike);

  const watch = new ResizeObserver(fit);
  watch.observe(canvas);
  fit();
  document.fonts?.ready.then(() => { if (!over) { listen(); if (!frame) draw(performance.now()); } });
  const first = setTimeout(() => { if (!moving(balls) && !lines.length) goodStrike(); }, 500);

  return () => { over = true; clearTimeout(first); cancelAnimationFrame(frame); watch.disconnect(); };
}
