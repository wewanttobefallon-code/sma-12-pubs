// Карточка для сторис: 1080 на 1920, всё рисуется на холсте из данных вечера.
{
  const W = 1080, H = 1920, RED = "#c4122f", DEEP = "#8d0b22", GRN = "#0e6a44", GOLD = "#ffd035", CARD = "#fffaf1", INK = "#2b1115", PINK = "#ffb9c3";
  const HEAD = "Unbounded, Rubik, sans-serif", TEXT = "Rubik, sans-serif";
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  let x;
  const box = (a, b, w, h, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  // строка: уменьшает шрифт, пока не влезет в ширину
  const line = (s, a, b, size, max, { f = "#fff", w = 800, font = HEAD, al = "left" } = {}) => {
    for (; ;) { x.font = `${w} ${size}px ${font}`; if (size <= 20 || x.measureText(s).width <= max) break; size -= 2; }
    x.fillStyle = f; x.textAlign = al; x.textBaseline = "alphabetic"; x.fillText(s, a, b); return size;
  };
  const wrap = (s, a, b, size, max, rows, o = {}) => { // перенос по словам, возвращает низ последней строки
    x.font = `${o.w || 500} ${size}px ${o.font || TEXT}`; const out = [""];
    for (const w of s.split(" ")) { const t = (out.at(-1) + " " + w).trim(); if (x.measureText(t).width > max && out.at(-1) && out.length < rows) out.push(w); else out[out.length - 1] = t; }
    out.forEach((l, i) => line(l, a, b + i * size * 1.25, size, max, { w: 500, font: TEXT, ...o })); return b + (out.length - 1) * size * 1.25;
  };
  const mug = (a, b, k, on) => { // кружка 9 на 11 клеток
    const p = (u, v, w, h, f) => { x.fillStyle = f; x.fillRect(a + u * k, b + v * k, w * k, h * k); }, e = on ? "#fff" : "#ffffff33";
    p(6, 4, 2, 1, e); p(8, 5, 1, 3, e); p(6, 8, 2, 1, e);
    if (on) { p(0, 2, 6, 9, "#e7a23a"); p(1, 3, 1, 7, "#ffdf8a"); p(0, 1, 6, 2, "#fff"); p(1, 0, 3, 1, "#fff"); }
    else p(0, 2, 6, 9, "#ffffff33");
  };
  const mark = (a, b, pass) => { box(a, b, 48, 48, 24, "#fff"); box(a + 5, b + 5, 38, 38, 19, pass ? GRN : RED); x.strokeStyle = "#fff"; x.lineWidth = 6; x.lineCap = "round"; x.beginPath(); if (pass) { x.moveTo(a + 15, b + 25); x.lineTo(a + 22, b + 32); x.lineTo(a + 34, b + 17); } else { x.moveTo(a + 17, b + 17); x.lineTo(a + 31, b + 31); x.moveTo(a + 31, b + 17); x.lineTo(a + 17, b + 31); } x.stroke(); };

  // что человек успел: только его собственные отметки, финиш вне счёта
  function facts(p, S) {
    const been = S.bars.filter(b => !b.out && (p.marks[b.id]?.arrived_at || p.marks[b.id]?.photos || p.marks[b.id]?.result));
    const tasks = S.bars.filter(b => b.challenge_id && p.marks[b.id] && (been.includes(b) || b.finish)).sort((a, b) => (a.challenge_at || "") < (b.challenge_at || "") ? -1 : 1)
      .map(b => ({ c: S.challenges.find(c => c.id === b.challenge_id), r: p.marks[b.id].result })).filter(t => t.c);
    const ach = Look.ACH.filter(a => p.ach[a.id]).sort((a, b) => p.ach[a.id] < p.ach[b.id] ? 1 : -1);
    return { bars: been.length, beer: S.drunk(p), fines: S.fines(p), pass: tasks.filter(t => t.r === "pass").length, tasks, ach, total: S.game.total, end: !!S.game.finished_at };
  }

  async function draw(p, S, when) {
    const F = facts(p, S), pre = !F.bars && !F.end, c = document.createElement("canvas"); c.width = W; c.height = H;
    const knit = getComputedStyle(document.documentElement).getPropertyValue("--knit").trim().replace(/^url\(["']?|["']?\)$/g, "");
    const all = `${p.first} ${when} 12 баров СМА ABC აბგ`;
    const [band] = await Promise.all([image(knit), document.fonts.load("800 60px Unbounded", all), document.fonts.load("800 40px Rubik", all), document.fonts.load("500 40px Rubik", all)].map(q => q.catch(() => null)));
    x = c.getContext("2d"); x.imageSmoothingEnabled = false;
    x.fillStyle = DEEP; x.fillRect(0, 0, W, H);
    x.fillStyle = "#ffffff1f"; for (let i = 0; i < 90; i++) x.fillRect(i * 397 % W, 140 + i * 613 % (H - 280), i % 3 ? 8 : 14, i % 3 ? 8 : 14); // снег
    if (band) for (const y of [0, H - 130]) { const w = band.width * 1.3; for (let a = -60; a < W; a += w) x.drawImage(band, a, y, w, 130); }

    const now = S.cur && !F.end ? S.cur : null, title = pre ? T("Я иду!") : F.end ? F.bars >= F.total ? "We survived!" : T("Вечер закончен") : now?.finish ? T("Финиш!") : T("Бар {0} из {1}", F.bars, F.total);
    const tag = pre ? T("12 баров, 12 пив, один свитер") : F.fines >= 3 ? T("Чача знает меня по имени") : F.fines ? T("Чача уже здоровается") : T("Чача меня пока не поймала");
    line(T("12 баров СМА") + " · 2026 edition", 60, 236, 38, 640, { f: GOLD }); line(when, W - 60, 234, 32, 440, { f: GOLD, w: 600, font: TEXT, al: "right" });
    line(title, 60, 336, 88, 960); line(tag, 60, 396, 40, 960, { f: PINK, w: 500, font: TEXT });

    const top = 436, ph = pre ? 1290 : 570; // сцена с персонажем
    x.save(); x.beginPath(); x.roundRect(60, top, 960, ph, 40); x.clip();
    x.fillStyle = GRN; x.fillRect(60, top, 960, ph); x.fillStyle = "#0a5033"; x.fillRect(60, top + ph - 74, 960, 74);
    ["#ff5a72", GOLD, "#7fd0ff", "#9ff0c0"].forEach((f, k) => { x.fillStyle = f; for (let i = k; i < 20; i += 4) x.fillRect(84 + i * 48, top + 18 + (i % 2) * 14, 22, 22); });
    const s = pre ? 34 : 18, spr = Look.sprite(p.look, s, 0, F.beer > 0);
    x.drawImage(spr, pre ? (W - spr.width) / 2 : 80, top + ph - spr.height - (pre ? 200 : 30)); x.restore();
    if (pre) {
      box(110, top + ph - 210, 860, 160, 32, CARD); line(p.first, W / 2, top + ph - 105, 76, 800, { f: INK, al: "center" });
    } else {
      const a = 440, m = 540; line(p.first, a, top + 150, 72, m);
      let y = top + 200;
      if (now) { line(T(S.moving ? "Сейчас иду в" : "Сейчас здесь"), a, y + 20, 32, m, { f: "#bfe6d0", w: 500, font: TEXT }); y = wrap(now.name, a, y + 68, 42, m, 2, { w: 800 }) + 40; }
      // редкие вещи: мало, значит с названием, много, значит плитками, чтобы влезли все
      const R = F.ach, room = top + ph - 24 - y - 50, pic = (q, u, v, w, h) => { const [a, b, n] = Look.zoom(q.cat, q.item), i = Look.sprite({ ...p.look, [q.cat]: q.item }, 1, 0, false), k = Math.floor(Math.min(w, h) / n); x.drawImage(i, a, b, n, n, Math.round(u + (w - n * k) / 2), Math.round(v + (h - n * k) / 2), n * k, n * k); };
      if (R.length) { line(T("Редкие вещи: {0} из {1}", R.length, Look.ACH.length), a, y + 26, 32, m, { f: GOLD, w: 800, font: TEXT }); y += 50; }
      if (R.length * 104 - 12 <= room) for (const q of R) { box(a, y, m, 92, 22, CARD); pic(q, a + 10, y + 2, 92, 88); line(T(q.itemName), a + 116, y + 42, 34, m - 136, { f: INK, w: 800, font: TEXT }); line(T.f(q, "title"), a + 116, y + 74, 24, m - 136, { f: "#7a5a55", font: TEXT }); y += 104; }
      else { let n = 4, z; for (; ; n++) { z = (m - (n - 1) * 12) / n; if (Math.ceil(R.length / n) * (z + 12) - 12 <= room || n > 12) break; } R.forEach((q, i) => { const u = a + i % n * (z + 12), v = y + Math.floor(i / n) * (z + 12); box(u, v, z, z, 16, CARD); pic(q, u + 2, v + 2, z - 4, z - 4); }); }
    }
    if (pre) return { canvas: c, facts: F };
    const n = Math.max(F.total, 1), step = 960 / n, k = Math.min(7, Math.floor(step / 10.5)); // кружки: сколько выпито
    for (let i = 0; i < n; i++) mug(60 + i * step + (step - 9 * k) / 2, 1036, k, i < F.beer);
    [[T("Бары"), `${F.bars}/${F.total}`], [T("Пиво"), F.beer], [T("Зачёты"), F.pass], [T("Штрафы"), F.fines, 1]].forEach(([l, v, hot], i) => {
      const a = 60 + i * 246; box(a, 1140, 222, 170, 28, hot && v ? RED : CARD); line(String(v), a + 111, 1228, 66, 190, { f: hot && v ? "#fff" : INK, al: "center" }); line(l, a + 111, 1282, 32, 198, { f: hot && v ? "#fff" : "#7a5a55", w: 600, font: TEXT, al: "center" });
    });
    const t = F.tasks, cols = t.length <= 8 ? 4 : 5, w = (960 - (cols - 1) * 24) / cols, h = w * 40 / 64, big = t.length <= 4;
    if (t.length) line(T("Мои задания"), 60, 1374, 36, 960, { f: GOLD });
    for (const [i, q] of t.entries()) {
      const a = 60 + i % cols * (w + 24), b = 1402 + Math.floor(i / cols) * (h + 20), im = await image(Art.url(q.c.id)).catch(() => null);
      x.save(); x.beginPath(); x.roundRect(a, b, w, h, 18); x.clip(); if (im) x.drawImage(im, a, b, w, h); x.restore();
      if (q.r) mark(a + w - 40, b - 10, q.r === "pass");
      if (big) wrap(T.f(q.c, "title"), a, b + h + 42, 30, w, 2, { w: 600 });
    }
    return { canvas: c, facts: F };
  }
  async function make(p, S, when) {
    const { canvas, facts: f } = await draw(p, S, when), blob = await new Promise(r => canvas.toBlob(r, "image/png"));
    return { blob, facts: f, file: new File([blob], "sma-12-pubs.png", { type: "image/png" }) };
  }
  window.Story = { make };
}
