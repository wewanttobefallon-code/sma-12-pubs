// Компания на карте: персонажи гуляют по снежной полянке вокруг точки, где сейчас все.
// Холст лежит внутри метки Leaflet и не ловит нажатия, поэтому карта под ним двигается как обычно.
{
  const K = 4, calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  let cv, x, W = 90, H = 86, inside = false, agents = [], last = 0, raf = 0;
  const R = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  const LAMPS = ["#ffd035", "#ff6f86", "#7fd0ff", "#8fe0ae"];
  const TREE = [[1, 28], [3, 25], [5, 22], [4, 19], [7, 16], [9, 13], [7, 11], [10, 8], [12, 6]];
  const BALLS = [[-3, 12], [2, 9], [5, 6], [-6, 6], [0, 15], [-1, 20], [3, 18]];
  const flakes = Array.from({ length: 26 }, () => [Math.random(), Math.random(), .0015 + Math.random() * .002]);
  // полянка: эллипс в нижней части холста, над ней место для роста и имён
  const TOP = 34, ground = () => ({ cx: W / 2, cy: (TOP + H) / 2, rx: W / 2 - 1, ry: (H - TOP) / 2 - 1 });
  const dest = a => { const g = ground(), t = Math.random() * 7, r = Math.sqrt(Math.random()) * .8; a.tx = g.cx + Math.cos(t) * r * (g.rx - 8); a.ty = g.cy + 3 + Math.sin(t) * r * (g.ry - 5); };
  function step(k) {
    for (const a of agents) {
      a.moving = false; if ((a.wait -= k) > 0) continue;
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      if (d < 1) { a.wait = 90 + Math.random() * 300; dest(a); continue; }
      a.x += dx / d * .14 * k; a.y += dy / d * .14 * k; a.t += k; a.moving = true;
    }
    for (const f of flakes) { f[1] += f[2] * k; if (f[1] > 1) { f[1] = 0; f[0] = Math.random(); } }
  }
  function paint(t) {
    const g = ground(), tw = calm ? 0 : Math.floor(t / 600);
    x.setTransform(K, 0, 0, K, 0, 0); x.imageSmoothingEnabled = false; x.clearRect(0, 0, W, H);
    for (let y = Math.ceil(g.cy - g.ry); y <= g.cy + g.ry; y++) { const w = Math.round(g.rx * Math.sqrt(1 - ((y - g.cy) / g.ry) ** 2)); R(g.cx - w, y, w * 2, 1, inside ? "#ffe3a3b0" : "#ffffffb0"); R(g.cx - w, y, 2, 1, inside ? "#e7a23a" : "#b9cbe6"); R(g.cx + w - 2, y, 2, 1, inside ? "#e7a23a" : "#b9cbe6"); }
    const tx = Math.round(g.cx + g.rx * .62), ty = Math.round(g.cy - g.ry * .35), objs = [{ y: ty, d: () => {
      R(tx - 1, ty - 4, 3, 5, "#6e3a20"); for (const [w, d] of TREE) R(tx - w, ty - d, w * 2 + 1, 3, "#0e6a44"); R(tx - 1, ty - 31, 3, 3, "#ffd035");
      BALLS.forEach(([a, b], i) => R(tx + a, ty - b, 1, 1, LAMPS[(i + tw) % 4])); } }];
    if (inside) { const a = Math.round(g.cx - g.rx * .6), y = Math.round(g.cy - 4); objs.push({ y: y + 8, d: () => { R(a + 9, y + 3, 2, 7, "#8a4b2a"); R(a, y, 20, 4, "#b06a3c"); for (const q of [3, 13]) { R(a + q, y - 3, 3, 3, "#e7a23a"); R(a + q, y - 4, 3, 1, "#fff"); } } }); }
    for (const a of agents) objs.push({ y: a.y, d: () => { R(a.x - 5, a.y - 1, 10, 2, "#2b111533"); x.drawImage(Look.sprite(a.look, K, a.moving ? 1 + Math.floor(a.t / 16) % 2 : 0, a.beer), a.x - 9, a.y - 25, Look.GW, Look.GH); } });
    objs.sort((a, b) => a.y - b.y).forEach(o => o.d());
    if (!inside) for (const f of flakes) R(Math.round(f[0] * W), Math.round(f[1] * H), 1, 1, "#fff");
    x.setTransform(1, 0, 0, 1, 0, 0); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 23px Rubik, system-ui, sans-serif";
    for (const a of [...agents].sort((p, q) => p.y - q.y)) {
      const w = x.measureText(a.name).width + 12, cx = Math.max(w / 2 + 2, Math.min(W * K - w / 2 - 2, a.x * K)), y = (a.y - 29) * K;
      x.fillStyle = a.me ? "#c4122f" : "#fffaf1ee"; x.beginPath(); x.roundRect(cx - w / 2, y - 15, w, 30, 7); x.fill(); x.fillStyle = a.me ? "#fff" : "#2b1115"; x.fillText(a.name, cx, y + 1);
    }
  }
  function loop(t) {
    raf = 0; if (!cv?.isConnected || !cv.offsetParent || document.hidden) return;
    if (t - last > 30) { step(Math.min(3, (t - last) / 16.7)); paint(t); last = t; } // 30 кадров хватает и бережёт батарею
    raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!cv) return; paint(last); if (!calm && !raf) raf = requestAnimationFrame(loop); };
  document.addEventListener("visibilitychange", wake); document.fonts?.ready.then(wake);
  window.Scene = {
    set(el, o) { // {inside, people:[{id,name,look,me,beer}]}
      if (cv !== el) { cv = el; x = cv.getContext("2d"); }
      const n = o.people.length, w = Math.min(150, 84 + n * 7), size = w !== W || !cv.width_; inside = o.inside; W = w; H = TOP + Math.round(w * .5);
      if (size) { cv.width_ = 1; cv.width = W * K; cv.height = H * K; cv.style.width = W * 2 + "px"; cv.style.height = H * 2 + "px"; cv.style.marginBottom = -(H - TOP) + "px"; } // центр полянки ровно на точке
      agents = o.people.map(p => { let a = agents.find(q => q.id === p.id); if (!a) { a = { wait: Math.random() * 200, t: 0 }; dest(a); a.x = a.tx; a.y = a.ty; dest(a); } else if (size) { dest(a); a.x = a.tx; a.y = a.ty; } return Object.assign(a, p); });
      wake();
    },
    hit(cx, cy) { // кто под пальцем
      if (!cv?.isConnected) return null;
      const r = cv.getBoundingClientRect(), a = (cx - r.left) / r.width * W, y = (cy - r.top) / r.height * H;
      return agents.filter(q => Math.abs(q.x - a) < 9 && y > q.y - 32 && y < q.y + 3).sort((p, q) => q.y - p.y)[0]?.id || null;
    },
  };
}
