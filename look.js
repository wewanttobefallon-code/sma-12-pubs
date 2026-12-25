// Пиксельный персонаж в стиле SMA Regulars: вещи, ачивки, рисование.
// Вещь с полем ach открывается ачивкой; закрытая вещь на экране никогда не показывается.
{
  const SKIN = ["#f4d8bf", "#e6b791", "#c48a5f", "#93603d", "#5f3c26"];
  const HAIR = ["#2b1d16", "#6b3a1f", "#c8662c", "#e3c069", "#a39d97", "#cf4a3a", "#4b6fb5"];
  const CLOTH = ["#c4122f", "#0e6a44", "#2f4a86", "#e0a11f", "#efe4d0", "#7d4fb0", "#e58aa4"];
  const PANTS = ["#3a4766", "#2a2522", "#6b6f78", "#8a6a45", "#8d0b22"];
  const COLORS = { skin: SKIN, hairc: HAIR, cloth: CLOTH, pantc: PANTS };
  const ITEMS = {
    head: [["santa", "Колпак Санты"], ["beanie", "Шапка с помпоном"], ["ushanka", "Ушанка"], ["muffs", "Меховые наушники"], ["none", "Без шапки"], ["antlers", "Оленьи рога", "b5"], ["elf", "Колпак эльфа", "p5"], ["halo", "Нимб", "saint"], ["star", "Звезда с ёлки", "b12"]],
    top: [["deer", "Свитер с оленем"], ["tree", "Свитер с ёлкой"], ["flakes", "Свитер со снегом"], ["stripe", "Свитер в полоску"], ["twelve", "Свитер «12»"], ["snowman", "Свитер со снеговиком"], ["santa", "Свитер с Сантой"], ["beer", "Свитер с пивом"], ["gift", "Свитер-подарок"], ["lights", "Свитер с гирляндой"], ["candy", "Свитер-леденец"], ["argyle", "Свитер в ромбик"], ["georgia", "Свитер с флагом Грузии"], ["tux", "Свитер-смокинг"]],
    hair: [["short", "Короткие"], ["side", "Чёлка набок"], ["long", "Длинные"], ["curly", "Кудри"], ["afro", "Афро"], ["bun", "Пучок"], ["mohawk", "Ирокез"], ["bald", "Без волос"]],
    face: [["dots", "Обычные"], ["wide", "Удивлённые"], ["sleepy", "Сонные"], ["wink", "Подмигивает"], ["happy", "Довольные"], ["beers", "Глаза-бокалы"]],
    beard: [["none", "Без бороды"], ["stubble", "Щетина"], ["goatee", "Бородка"], ["full", "Борода"], ["santa", "Борода Санты"]],
    bottom: [["jeans", "Джинсы"], ["pyjama", "Пижама"], ["shorts", "Шорты"], ["skirt", "Юбка"]],
    shoes: [["boots", "Ботинки"], ["valenki", "Валенки"], ["sneak", "Кеды"], ["elf", "Туфли эльфа", "b7"]],
    acc: [["none", "Ничего"], ["glasses", "Очки"], ["scarf", "Праздничный шарф", "b3"], ["garland", "Гирлянда", "p1"], ["nose", "Нос Рудольфа", "b9"], ["shades", "Тёмные очки", "c3"]],
    hand: [["none", "Пусто"], ["beer", "Пиво"], ["wand", "Волшебная палочка"], ["nabeg", "Бутылка Набеглави"], ["cigar", "Сигара"], ["two", "Два пива", "b1"], ["big", "Большое пиво", "lead"], ["horn", "Рог для чачи", "c1"], ["champ", "Шампанское", "photo"]],
  };
  const CATS = [["head", "Голова"], ["top", "Свитер"], ["hair", "Причёска"], ["face", "Глаза"], ["beard", "Борода"], ["bottom", "Низ"], ["shoes", "Обувь"], ["acc", "Аксессуар"], ["hand", "В руке"]];
  // id, название, за что, по-английски
  const ACH = [
    ["b1", "Разминка", "Фото пива в первом баре", "Warm-up", "Beer photo in your first bar"],
    ["b3", "Вошли во вкус", "Фото пива в 3 барах", "Getting a taste", "Beer photos in 3 bars"],
    ["b5", "Олень в упряжке", "Фото пива в 5 барах", "In harness", "Beer photos in 5 bars"],
    ["b7", "Экватор позади", "Фото пива в 7 барах", "Past halfway", "Beer photos in 7 bars"],
    ["b9", "Ведущий упряжки", "Фото пива в 9 барах", "Lead reindeer", "Beer photos in 9 bars"],
    ["b12", "We survived", "Фото пива в 12 барах", "We survived", "Beer photos in 12 bars"],
    ["p1", "Чистая работа", "Первый зачёт за задание", "Clean work", "Pass your first challenge"],
    ["p5", "Помощник Санты", "5 зачётов за задания", "Santa’s little helper", "Pass 5 challenges"],
    ["saint", "Святой", "6 зачётов подряд с начала вечера, без единой чачи", "Saint", "Pass 6 challenges before your first chacha"],
    ["c1", "Крещение чачей", "Первый закрытый штраф", "Baptised in chacha", "Pay your first penalty"],
    ["c3", "Чача знает меня", "3 закрытых штрафа", "On first-name terms", "Pay 3 penalties"],
    ["lead", "Проводник", "Первое фото пива в 2 барах", "Pathfinder", "First beer photo in 2 bars"],
    ["photo", "Фотокор", "10 фото за вечер", "Press photographer", "10 photos in one night"],
  ].map(([id, title, body, title_en, body_en]) => {
    for (const cat in ITEMS) { const it = ITEMS[cat].find(x => x[2] === id); if (it) return { id, title, body, title_en, body_en, title_ka: PAB_KA.ach[id]?.[0], body_ka: PAB_KA.ach[id]?.[1], cat, item: it[0], itemName: it[1] }; }
  });
  const BASE = { skin: 1, hairc: 0, cloth: 0, pantc: 0, head: "santa", top: "deer", hair: "short", face: "dots", beard: "none", bottom: "jeans", shoes: "boots", acc: "none", hand: "none" };

  // Ачивки считаются из отметок вечера, gifts выдаёт ведущий. Возвращает {ачивка: время}.
  function earned(p, players, gifts) {
    const M = Object.entries(p.marks), out = {}, t = a => a.map(x => new Date(x).toISOString()).sort();
    const nth = (id, a, n) => { if (a.length >= n) out[id] = a[n - 1]; };
    const beers = t(M.filter(([, m]) => m.photos && !m.fin).map(([b]) => p.photos.filter(f => f.bar === b).map(f => f.at).sort()[0]));
    for (const n of [1, 3, 5, 7, 9, 12]) nth("b" + n, beers, n);
    const pass = t(M.filter(([, m]) => m.result === "pass").map(([, m]) => m.result_at)), fail = t(M.filter(([, m]) => m.result === "fail").map(([, m]) => m.result_at));
    nth("p1", pass, 1); nth("p5", pass, 5); nth("saint", pass.filter(x => !fail[0] || x < fail[0]), 6);
    const shots = t(M.filter(([, m]) => m.shot_at).map(([, m]) => m.shot_at)); nth("c1", shots, 1); nth("c3", shots, 3);
    const shot = (q, b) => q.photos.filter(f => f.bar === b).map(f => f.at).sort()[0]; // раньше всех, кто был в этом баре
    nth("lead", t(M.filter(([b, m]) => m.photos && !m.fin && players.some(q => q !== p && q.marks[b]?.arrived_at) && players.every(q => q === p || !shot(q, b) || shot(q, b) > shot(p, b))).map(([b]) => shot(p, b))), 2);
    nth("photo", t(p.photos.map(f => f.at)), 10);
    for (const a of ACH) if (gifts?.[a.id] && !out[a.id]) out[a.id] = gifts[a.id];
    return out;
  }
  function clean(look, ach) {
    const r = { ...BASE };
    for (const k in COLORS) if (COLORS[k][look?.[k]]) r[k] = look[k];
    for (const k in ITEMS) { const it = ITEMS[k].find(x => x[0] === look?.[k]); if (it && (!it[2] || ach[it[2]])) r[k] = it[0]; else if (it) r[k] = ITEMS[k].find(x => x[0] === "none")?.[0] || BASE[k]; }
    return r;
  }
  const rnd = n => Math.floor(Math.random() * n);
  function random() {
    const r = {};
    for (const k in COLORS) r[k] = rnd(COLORS[k].length);
    for (const k in ITEMS) { const a = ITEMS[k].filter(x => !x[2]); r[k] = a[rnd(a.length)][0]; }
    if (Math.random() < .6) r.beard = "none";
    return r;
  }
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, k = Math.abs(f), c = v => Math.round(v + (t - v) * k); return "#" + ((1 << 24) + (c(n >> 16) << 16) + (c(n >> 8 & 255) << 8) + c(n & 255)).toString(16).slice(1); }

  // Сетка 18 на 27 клеток: x от -2 до 15, y от -4 до 22, подошвы на y=20.
  const GW = 18, GH = 27;
  function draw(ctx, c, s, frame = 0, beer = false) {
    const p = (x, y, w, h, f) => { ctx.fillStyle = f; ctx.fillRect((x + 2) * s, (y + 4) * s, w * s, h * s); };
    const skin = SKIN[c.skin], hc = HAIR[c.hairc], cl = CLOTH[c.cloth], pc = PANTS[c.pantc], dk = shade(cl, -.25);
    const W = "#fff8ec", RED = "#d2203c", GRN = "#1c8a58", GOLD = "#f0b920", E = "#1d2240", PINK = "#ec6f8c";
    ctx.fillStyle = "rgba(43,17,21,.18)"; ctx.beginPath(); ctx.ellipse(9 * s, 25.3 * s, 5 * s, s, 0, 0, 7); ctx.fill();
    // ноги и обувь
    [[4, 0], [8, 1]].forEach(([x, i]) => {
      const a = frame === i + 1 ? 1 : 0, y = 20 - a, b = c.bottom;
      if (b === "shorts" || b === "skirt") { p(x, 16, 2, 2, pc); p(x, 18, 2, 2 - a, skin); }
      else { p(x, 16, 2, 4 - a, pc); if (b === "pyjama") { p(x, 17, 1, 1, W); p(x + 1, 18, 1, 1, W); } }
      if (c.shoes === "boots") p(x, y - 1, 2, 2, "#4a2e1e");
      if (c.shoes === "valenki") { p(x, y - 2, 2, 3, "#8f8b88"); p(x, y - 2, 2, 1, "#b9b5b1"); }
      if (c.shoes === "sneak") p(x, y, 2, 1, "#f3efe6");
      if (c.shoes === "elf") { p(x, y - 1, 2, 2, GRN); p(i ? x + 2 : x - 1, y - 1, 1, 1, GOLD); p(i ? x + 2 : x - 1, y, 1, 1, GRN); }
    });
    if (c.bottom === "skirt") p(3, 16, 8, 2, pc);
    // свитер
    p(3, 11, 8, 5, cl); p(2, 11, 1, 4, cl); p(11, 11, 1, 4, cl);
    if (c.top === "deer") { const b = c.cloth === 3 ? "#5b2f17" : "#f0c98d"; p(4, 11, 1, 1, b); p(9, 11, 1, 1, b); p(5, 12, 1, 1, b); p(8, 12, 1, 1, b); p(6, 12, 2, 3, b); p(6, 14, 2, 1, c.cloth ? RED : "#ff8a9c"); }
    if (c.top === "tree") { const g = c.cloth === 1 ? W : GRN; p(6, 11, 2, 1, GOLD); p(6, 12, 2, 1, g); p(5, 13, 4, 1, g); p(4, 14, 6, 1, g); p(5, 14, 1, 1, RED); p(8, 13, 1, 1, GOLD); }
    if (c.top === "flakes") [[3, 12], [5, 14], [7, 12], [9, 14], [2, 14], [11, 12]].forEach(([x, y]) => p(x, y, 1, 1, c.cloth === 4 ? RED : W));
    if (c.top === "stripe") { const w = c.cloth === 4 ? GRN : W; p(2, 12, 10, 1, w); p(2, 14, 10, 1, dk); }
    if (c.top === "twelve") { const w = c.cloth === 4 ? RED : W; p(4, 11, 1, 5, w); p(6, 11, 3, 1, w); p(8, 12, 1, 1, w); p(6, 13, 3, 1, w); p(6, 14, 1, 1, w); p(6, 15, 3, 1, w); }
    if (c.top === "snowman") { p(6, 11, 2, 2, W); p(5, 13, 4, 3, W); p(6, 11, 1, 1, E); p(7, 12, 1, 1, "#f08a24"); p(5, 13, 4, 1, c.cloth ? RED : GRN); p(6, 14, 1, 1, E); p(4, 14, 1, 1, "#5b2f17"); p(9, 14, 1, 1, "#5b2f17"); }
    if (c.top === "santa") { const r = c.cloth ? RED : "#7d0a1c"; p(6, 11, 3, 1, r); p(9, 11, 1, 1, W); p(5, 12, 4, 1, W); p(5, 13, 4, 1, "#f4c9a4"); p(5, 13, 1, 1, E); p(8, 13, 1, 1, E); p(5, 14, 4, 1, W); p(6, 15, 2, 1, W); }
    if (c.top === "beer") { p(5, 12, 3, 4, "#e7a23a"); p(5, 12, 1, 4, "#ffdf8a"); p(5, 11, 3, 1, "#fff"); p(8, 12, 1, 1, "#fff"); p(9, 13, 1, 1, "#fff"); p(8, 14, 1, 1, "#fff"); }
    if (c.top === "gift") { const w = c.cloth === 3 ? RED : GOLD; p(6, 11, 2, 5, w); p(2, 13, 10, 1, w); p(5, 12, 1, 1, w); p(8, 12, 1, 1, w); p(6, 13, 2, 1, W); }
    if (c.top === "lights") { p(3, 12, 8, 1, E); [GOLD, "#ff7f96", "#7fd0ff", "#9ff0c0"].forEach((f, i) => p(3 + i * 2, 13, 1, 1, f)); [["#7fd0ff", 4], [GOLD, 6], ["#ff7f96", 8]].forEach(([f, x]) => p(x, 15, 1, 1, f)); }
    if (c.top === "candy") { const w = c.cloth === 4 ? RED : W; for (let y = 0; y < 5; y++) for (let x = 2; x < 12; x++) if ((x + y) % 4 < 2 && !(y === 4 && (x < 3 || x > 10))) p(x, 11 + y, 1, 1, w); }
    if (c.top === "argyle") { const w = c.cloth === 4 ? GRN : W; [4, 8].forEach(x => { p(x, 12, 1, 3, w); p(x - 1, 13, 3, 1, w); }); [2, 6, 10].forEach(x => p(x, 13, x === 6 ? 1 : 2, 1, c.cloth === 3 ? RED : GOLD)); p(6, 11, 1, 1, dk); p(6, 15, 1, 1, dk); p(10, 11, 1, 1, dk); p(10, 15, 1, 1, dk); }
    if (c.top === "georgia") { p(3, 11, 8, 5, "#fff"); p(6, 11, 2, 5, "#e01b2f"); p(3, 13, 8, 1, "#e01b2f"); [[4, 11], [9, 11], [4, 15], [9, 15]].forEach(([x, y]) => p(x, y, 1, 1, "#e01b2f")); }
    if (c.top === "tux") { p(5, 11, 4, 4, "#fff"); p(6, 15, 2, 1, "#fff"); p(5, 11, 1, 1, E); p(8, 11, 1, 1, E); p(6, 11, 2, 1, RED); p(6, 13, 2, 1, E); }
    p(2, 15, 1, 1, skin); p(11, 15, 1, 1, skin);
    if (c.acc === "garland") [GOLD, "#ff7f96", "#7fd0ff", W, GOLD, "#9ff0c0", "#ff7f96", GOLD].forEach((f, i) => p(3 + i, [11, 12, 13, 13, 14, 14, 15, 15][i], 1, 1, f));
    // голова
    p(2, 2, 10, 1, skin); p(1, 3, 12, 7, skin); p(2, 10, 10, 1, skin);
    if (c.acc === "glasses") { const g = "#e0662f"; p(2, 4, 5, 5, g); p(7, 4, 5, 5, g); p(3, 5, 3, 3, skin); p(8, 5, 3, 3, skin); }
    const eye = x => { p(x, 5, 1, 3, "#fff"); p(x + 1, 5, 2, 3, E); }, shut = x => p(x, 6, 3, 1, E), f = c.face;
    if (f === "dots") { eye(3); eye(8); }
    if (f === "wide") [3, 8].forEach(x => { p(x, 4, 3, 4, "#fff"); p(x + 1, 5, 2, 2, E); });
    if (f === "sleepy") { shut(3); shut(8); }
    if (f === "wink") { eye(3); shut(8); }
    if (f === "happy") [3, 8].forEach(x => { p(x, 6, 1, 1, E); p(x + 1, 5, 1, 1, E); p(x + 2, 6, 1, 1, E); });
    if (f === "beers") [[3, 2], [8, 11]].forEach(([x, h]) => { p(x, 5, 3, 3, "#e7a23a"); p(x, 5, 1, 3, "#ffdf8a"); p(x, 4, 3, 1, "#fff"); p(x + 1, 6, 1, 1, E); p(h, 5, 1, 2, "#fff"); });
    const mouth = () => p(f === "happy" ? 5 : 6, 9, f === "happy" ? 4 : 2, 1, PINK);
    if (c.beard === "stubble") p(2, 9, 10, 2, shade(skin, -.18));
    if (c.beard === "goatee") p(5, 10, 4, 1, hc);
    if (c.beard === "full" || c.beard === "santa") { const b = c.beard === "santa" ? "#fbf7f0" : hc; p(1, 8, 1, 2, b); p(12, 8, 1, 2, b); p(2, 8, 10, 3, b); if (c.beard === "santa") { p(3, 11, 8, 2, b); p(5, 13, 4, 1, b); } }
    mouth();
    // волосы
    const hat = ["santa", "beanie", "ushanka", "elf"].includes(c.head), H = c.hair;
    if (H !== "bald") {
      if (hat) { p(1, 3, 1, 3, hc); p(12, 3, 1, 2, hc); if (H === "long") { p(0, 3, 2, 9, hc); p(12, 3, 2, 9, hc); } if (H === "curly" || H === "afro") { p(0, 3, 2, 4, hc); p(12, 3, 2, 4, hc); } }
      else if (H === "mohawk") p(5, -2, 4, 5, hc);
      else if (H === "afro") { p(-1, -1, 16, 5, hc); p(-1, 4, 3, 5, hc); p(12, 4, 3, 5, hc); }
      else if (H === "curly") { p(0, 0, 14, 4, hc); p(2, -1, 3, 1, hc); p(7, -1, 3, 1, hc); p(0, 4, 2, 3, hc); p(12, 4, 2, 3, hc); }
      else { p(1, 1, 12, 3, hc); if (H === "side") { p(1, 4, 6, 1, hc); p(1, 5, 1, 1, hc); } else { if (H === "bun") p(5, -1, 4, 2, hc); p(1, 4, 1, 2, hc); p(12, 4, 1, 1, hc); if (H === "long") { p(0, 2, 2, 10, hc); p(12, 2, 2, 10, hc); } } }
    }
    if (c.acc === "shades") { p(1, 5, 12, 1, "#1f1a17"); p(2, 5, 4, 3, "#1f1a17"); p(8, 5, 4, 3, "#1f1a17"); p(3, 5, 1, 1, "#8a8580"); p(9, 5, 1, 1, "#8a8580"); }
    if (c.acc === "nose") { p(6, 7, 2, 2, "#ff2743"); p(6, 7, 1, 1, "#ff9aa8"); }
    if (c.acc === "scarf") { p(2, 10, 10, 2, GRN); [3, 6, 9].forEach(x => p(x, 10, 1, 2, W)); p(9, 12, 2, 3, GRN); p(9, 13, 2, 1, W); }
    // шапки
    if (c.head === "santa") { p(6, -2, 6, 1, RED); p(4, -1, 9, 1, RED); p(2, 0, 11, 1, RED); p(1, 1, 12, 1, RED); p(13, -1, 1, 3, RED); p(13, 1, 2, 2, "#fff"); p(0, 2, 13, 2, W); }
    if (c.head === "beanie") { p(2, -1, 10, 1, "#3f6fb0"); p(1, 0, 12, 3, "#3f6fb0"); [2, 5, 8, 11].forEach(x => p(x, 1, 1, 1, W)); p(1, 2, 12, 2, "#2d4f80"); p(6, -3, 2, 2, W); }
    if (c.head === "ushanka") { p(2, -1, 10, 1, "#6d4630"); p(1, 0, 12, 2, "#6d4630"); p(0, 1, 14, 3, "#a67c58"); p(-1, 3, 2, 6, "#a67c58"); p(13, 3, 2, 6, "#a67c58"); p(6, 1, 2, 2, RED); }
    if (c.head === "muffs") { p(2, 0, 10, 1, "#5d4a44"); p(1, 1, 1, 4, "#5d4a44"); p(12, 1, 1, 4, "#5d4a44"); p(-1, 4, 2, 4, "#f27f93"); p(13, 4, 2, 4, "#f27f93"); }
    if (c.head === "antlers") { const b = "#8a5a34"; [[3, 1], [10, -1]].forEach(([x, d]) => { p(x, -3, 1, 4, b); p(x - d, -2, 1, 1, b); p(x - 2 * d, -3, 1, 1, b); p(x + d, -4, 1, 1, b); }); p(1, 1, 12, 1, RED); }
    if (c.head === "elf") { p(6, -3, 2, 1, GRN); p(5, -2, 4, 1, GRN); p(4, -1, 6, 1, GRN); p(3, 0, 8, 1, GRN); p(1, 1, 12, 1, GRN); p(1, 2, 12, 1, RED); p(8, -4, 2, 2, GOLD); p(0, 4, 1, 3, skin); p(-1, 3, 1, 2, skin); p(13, 4, 1, 3, skin); p(14, 3, 1, 2, skin); }
    if (c.head === "halo") { p(3, -4, 8, 1, GOLD); p(2, -3, 1, 1, GOLD); p(11, -3, 1, 1, GOLD); p(3, -2, 8, 1, "#ffe28a"); }
    if (c.head === "star") { p(6, -4, 2, 1, GOLD); p(5, -3, 4, 1, GOLD); p(2, -2, 10, 1, GOLD); p(4, -1, 6, 1, GOLD); p(3, 0, 3, 1, GOLD); p(8, 0, 3, 1, GOLD); p(6, -3, 1, 1, "#fff3b0"); p(1, 1, 12, 1, "#b8860b"); }
    // рука: зачтённое пиво видно, если руки свободны
    const h = beer && c.hand === "none" ? "beer" : c.hand;
    const mug = (x, y, w, t, side) => { p(x, y, w, t, "#e7a23a"); p(x, y, 1, t, "#f4c469"); p(x, y - 1, w, 1, "#fff"); p(side > 0 ? x + w : x - 1, y + 1, 1, Math.max(2, t - 2), "#c9c2b6"); };
    if (h === "beer") mug(11, 12, 3, 4, 1);
    if (h === "two") { mug(11, 12, 3, 4, 1); mug(0, 12, 3, 4, -1); }
    if (h === "big") { mug(10, 9, 5, 7, 1); p(9, 7, 6, 2, "#fff"); p(10, 6, 3, 1, "#fff"); }
    if (h === "wand") { p(12, 14, 1, 2, "#2b1115"); p(13, 12, 1, 2, "#2b1115"); p(14, 9, 1, 3, GOLD); p(13, 10, 3, 1, GOLD); p(14, 10, 1, 1, "#fff"); p(12, 8, 1, 1, "#ffe28a"); p(15, 7, 1, 1, "#ffe28a"); }
    if (h === "mic") { p(12, 12, 1, 4, "#2b1115"); p(11, 9, 3, 3, "#8b8f99"); p(11, 9, 1, 1, "#dfe3ea"); } // только у комментатора
    if (h === "nabeg") { p(12, 9, 3, 7, "#2f9e62"); p(12, 9, 1, 7, "#6fd39a"); p(13, 7, 1, 2, "#2f9e62"); p(13, 6, 1, 1, "#1f5fb0"); p(12, 11, 3, 3, "#fff"); p(12, 12, 3, 1, "#1f5fb0"); }
    if (h === "cigar") { p(11, 14, 3, 1, "#6d4630"); p(12, 14, 1, 1, GOLD); p(14, 14, 1, 1, "#ff5a2a"); p(14, 12, 1, 1, "#b9b3ae"); p(15, 10, 1, 1, "#cfcac5"); p(14, 8, 1, 1, "#ded9d4"); }
    if (h === "champ") { p(12, 11, 3, 5, "#1f6b45"); p(12, 13, 3, 1, "#fff"); p(13, 8, 1, 3, GOLD); p(12, 7, 1, 1, "#fff"); p(14, 6, 1, 1, "#fff"); p(15, 8, 1, 1, "#ffe28a"); }
    if (h === "horn") { p(11, 14, 2, 2, "#5b3a22"); p(12, 13, 2, 2, "#7a5233"); p(13, 11, 2, 2, "#e8dcc4"); p(13, 10, 3, 1, GOLD); }
  }
  const cache = new Map();
  function sprite(look, s, frame, beer) { // холст для сцены
    const k = [JSON.stringify(look), s, frame, beer].join(); let c = cache.get(k);
    if (!c) { if (cache.size > 900) cache.clear(); c = document.createElement("canvas"); c.width = GW * s; c.height = GH * s; draw(c.getContext("2d"), look, s, frame, beer); cache.set(k, c); }
    return c;
  }
  const urls = new Map();
  function url(look, kind = "face", beer) { // картинка для разметки: face это голова в квадрате, full весь персонаж
    const k = JSON.stringify(look) + kind + !!beer; if (urls.has(k)) return urls.get(k);
    let c = sprite(look, 6, 0, !!beer);
    if (kind === "face") { const f = document.createElement("canvas"); f.width = f.height = 96; f.getContext("2d").drawImage(c, 6, 0, 96, 96, 0, 0, 96, 96); c = f; }
    if (urls.size > 900) urls.clear();
    const u = c.toDataURL(); urls.set(k, u); return u;
  }
  // куда смотреть, чтобы увидеть вещь: квадрат вокруг клеток, которые она меняет, [слева, сверху, сторона]
  function zoom(cat, k) {
    const px = v => sprite({ ...BASE, [cat]: v }, 1, 0, false).getContext("2d").getImageData(0, 0, GW, GH).data, a = px(k), q = px(ITEMS[cat].find(i => i[0] !== k && (i[0] === "none" || !ITEMS[cat].some(j => j[0] === "none")))[0]); let l = GW, t = GH, r = 0, b = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = (y * GW + x) * 4; if ([0, 1, 2, 3].some(n => a[i + n] !== q[i + n])) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); } }
    const n = Math.min(GW, Math.max(13, r - l, b - t)), at = (p, max) => Math.max(0, Math.min(max - n, Math.round(p - n / 2)));
    return [at((l + r) / 2, GW), at((t + b) / 2, GH), n];
  }
  window.Look = { zoom, ITEMS, CATS, COLORS, ACH, BASE, GW, GH, earned, clean, random, sprite, url };
}
