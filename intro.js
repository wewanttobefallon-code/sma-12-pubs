// Заставка для новичков: девять живых сцен с персонажами. Сама листается, тап вперёд и назад, показывается один раз.
{
  const W = 104, H = 92, K = 8, G = 78; // холст в клетках, G: линия земли
  const RED = "#c4122f", GRN = "#0e6a44", GOLD = "#ffd035", INK = "#2b1115", BEER = "#e7a23a", LAMPS = [GOLD, "#ff6f86", "#7fd0ff", "#8fe0ae"];
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const CAST = [
    { skin: 1, hairc: 1, cloth: 0, pantc: 0, head: "santa", top: "deer", hair: "short", face: "happy", beard: "full", hand: "beer" },
    { skin: 0, hairc: 3, cloth: 1, pantc: 4, head: "muffs", top: "tree", hair: "long", face: "dots", beard: "none", bottom: "skirt", hand: "two" },
    { skin: 3, hairc: 0, cloth: 3, pantc: 1, head: "beanie", top: "twelve", hair: "afro", face: "wide", beard: "goatee", hand: "big" },
    { skin: 2, hairc: 5, cloth: 5, pantc: 2, head: "elf", top: "lights", hair: "curly", face: "beers", beard: "none", hand: "wand" },
    { skin: 1, hairc: 4, cloth: 2, pantc: 3, head: "ushanka", top: "georgia", hair: "side", face: "wink", beard: "santa", hand: "horn" },
  ].map(l => ({ ...Look.BASE, ...l }));
  let x, S, cv;
  const R = (a, b, w, h, f) => { x.fillStyle = f; x.fillRect(Math.round(a), Math.round(b), w, h); };
  const man = (l, a, y, { f = 0, beer, s = 1 } = {}) => { const c = Look.sprite(l, K, f, beer); x.drawImage(c, Math.round(a - Look.GW * s / 2), Math.round(y - Look.GH * s), Look.GW * s, Look.GH * s); };
  const walk = t => 1 + Math.floor(t / 180) % 2, hop = (t, i) => Math.max(0, Math.sin(t / 170 + i * 1.7)) * 4;
  const sky = f => R(0, 0, W, H, f), snowland = () => { R(0, G, W, H - G, "#fff"); R(0, G, W, 1, "#d5e2f2"); };
  const flakes = Array.from({ length: 40 }, (_, i) => [i * 37 % W, i * 53 % H, .006 + i % 5 * .002]);
  const snow = t => flakes.forEach(([a, b, v]) => R(a + Math.sin(t / 900 + b) * 2, (b + t * v) % G, 1, 1, "#fff"));
  const lights = t => { for (let i = 0; i < 18; i++) R(2 + i * 6, 3 + (i % 2) * 2, 2, 2, LAMPS[(i + Math.floor(t / 400)) % 4]); };
  const tree = (a, y, t, k = 1) => { R(a - k, y - 4 * k, 3 * k, 5 * k, "#6e3a20"); for (const [w, d] of [[1, 28], [3, 25], [5, 22], [4, 19], [7, 16], [9, 13], [7, 11], [10, 8], [12, 6]]) R(a - w * k, y - d * k, (w * 2 + 1) * k, 3 * k, GRN); R(a - k, y - 31 * k, 3 * k, 3 * k, GOLD); [[-3, 12], [2, 9], [5, 6], [-6, 6], [0, 15], [-1, 20], [3, 18]].forEach(([p, q], i) => R(a + p * k, y - q * k, k, k, LAMPS[(i + Math.floor(t / 400)) % 4])); };
  const mug = (a, b, on) => { const e = on ? "#fff" : "#ffffff55"; R(a + 6, b + 4, 2, 1, e); R(a + 8, b + 5, 1, 3, e); R(a + 6, b + 8, 2, 1, e); if (on) { R(a, b + 2, 6, 9, BEER); R(a + 1, b + 3, 1, 7, "#ffdf8a"); R(a, b + 1, 6, 2, "#fff"); R(a + 1, b, 3, 1, "#fff"); } else R(a, b + 2, 6, 9, "#ffffff33"); };
  const house = (a, w, h, f, t, i) => { R(a, G - h, w, h, f); R(a - 1, G - h - 2, w + 2, 3, "#fff"); R(a + 3, G - 14, 7, 14, "#4a2314"); R(a + 8, G - 7, 1, 1, GOLD); for (let q = 0; q < 2; q++) R(a + 3 + q * 10, G - h + 6, 6, 7, (Math.floor(t / 900) + q + i) % 3 ? "#ffd98a" : "#7d5a4a"); R(a + 13, G - 13, w - 16, 8, "#ffd98a"); mug(a + w - 9, G - h + 16, true); };
  const pics = {}; const pic = id => { if (!pics[id]) { pics[id] = new Image(); pics[id].src = Art.url(id); } return pics[id]; };
  const text = (s, a, b, size, f = "#fff", al = "center") => { x.font = `800 ${size}px Unbounded, Rubik, sans-serif`; x.textAlign = al; x.textBaseline = "middle"; x.fillStyle = f; x.fillText(s, a, b); };

  const route = t => { // настоящие точки маршрута
    sky("#f7ecdc"); const L = S.bars.filter(b => !b.reserve); if (L.length < 2) return;
    const la = L.map(b => b.lat), ln = L.map(b => b.lng), a0 = Math.min(...la), a1 = Math.max(...la), n0 = Math.min(...ln), n1 = Math.max(...ln), k = Math.min((H - 42) / (a1 - a0), (W - 28) / ((n1 - n0) * .747));
    const at = (lat, lng) => [W / 2 + (lng - (n0 + n1) / 2) * .747 * k, H / 2 + 11 - (lat - (a0 + a1) / 2) * k], P = L.map(b => at(b.lat, b.lng));
    x.lineCap = "round"; for (const [c, , f] of PAB_MAP.w) { if (c < 2) continue; x.strokeStyle = c > 2 ? "#f2cf86" : "#ead3b4"; x.lineWidth = c > 2 ? 2 : 1.2; x.beginPath(); for (let i = 0; i < f.length; i += 2) x[i ? "lineTo" : "moveTo"](...at(PAB_MAP.origin[0] + f[i] * 1e-5, PAB_MAP.origin[1] + f[i + 1] * 1e-5)); x.stroke(); }
    const pos = calm ? P.length - 1 : Math.min(P.length - 1, Math.max(0, t - 500) / 420), i = Math.floor(pos), q = P[Math.min(i + 1, P.length - 1)], me = [P[i][0] + (q[0] - P[i][0]) * (pos - i), P[i][1] + (q[1] - P[i][1]) * (pos - i)];
    x.strokeStyle = RED; x.lineWidth = 1.1; x.beginPath(); P.slice(0, i + 1).forEach(([a, b], j) => x[j ? "lineTo" : "moveTo"](a, b)); x.lineTo(...me); x.stroke();
    let n = 0; L.forEach((b, j) => { if (!b.out) n++; if (j > pos) return; const [a, c] = P[j]; x.fillStyle = b.food ? GRN : b.finish ? GOLD : RED; x.beginPath(); x.arc(a, c, 3.4, 0, 7); x.fill(); text(b.finish ? "★" : b.food ? "+" : n, a, c + .2, 3.4, b.finish ? INK : "#fff"); });
    man(CAST[0], me[0], me[1] - 3, { f: pos < P.length - 1 ? walk(t) : 0, s: .8 });
  };
  const TOPS = ["deer", "tree", "snowman", "beer", "gift", "georgia", "argyle", "tux"];
  const say = (...k) => k.map(q => T(...[].concat(q)));
  // сцена: [заголовок, абзацы, рисунок]
  const SCENES = [
    [() => T("12 баров СМА"), () => say("Уникальное событие, 2026 edition. «Сма» по-грузински значит «пить».", "Уже второй год: в последнюю субботу года обходим компанией 12 баров Тбилиси."),
      t => { sky("#8d0b22"); lights(t); snow(t); R(20, 10, 64, 12, GOLD); text("2026 edition", W / 2, 16.3, 6.6, INK); snowland(); tree(W / 2, G + 2, t, 1.6); CAST.forEach((c, i) => man(c, [12, 30, 52, 74, 92][i], G + 7 + i % 2 * 3 - hop(t, i), { beer: true })); }],
    [() => T("Откуда это"), () => say("В Ирландии перед Рождеством есть традиция «12 Pubs of Christmas»: бары, глупые свитера и дурацкие задания.", "У нас то же самое, только в Тбилиси, с гостями бара SMA и пивом."),
      t => { sky("#23305c"); const o = calm ? 0 : t * .018; for (let i = 0; i < 5; i++) { const a = ((i * 36 - o) % 180 + 180) % 180 - 38; house(a, 32, 40 + i % 3 * 6, ["#9c3b2a", "#2f6b57", "#b06a3c", "#5a4a86", "#8d0b22"][i], t, i); } snow(t); snowland(); CAST.forEach((c, i) => man(c, 14 + i * 19, G + 8 + i % 2 * 2, { f: calm ? 0 : walk(t + i * 90), beer: i % 2 })); }],
    [() => T("Когда и где"), () => { const L = S.bars.filter(b => !b.reserve); return [Intro.when(), ...say(["Старт: {0} (@sma.tbilisi). Дальше 12 баров пешком и финиш снова в SMA.", L[0]?.name || "SMA"], ...(L.some(b => b.food) ? [["По пути перерыв на еду: {0}. Каждый покупает еду случайному другу.", L.find(b => b.food).name]] : []))]; }, route],
    [() => T("Глупый новогодний свитер"), () => say("Это пропуск на вечер. Без свитера первый штраф.", "Купить можно в Waikiki, Koton, H&M или в «Галерее» рядом с SMA. За редким экземпляром иди на Дезертирский рынок."),
      t => { sky("#0e6a44"); lights(t); R(0, G, W, H - G, "#0a5033"); const i = Math.floor(t / 750); man({ ...CAST[0], beard: "none", hand: "none", face: i % 3 ? "happy" : "wide", top: TOPS[i % TOPS.length], cloth: [0, 2, 3, 4, 5, 6][i % 6] }, W / 2, G + 8, { s: 2.6 }); [[14, 1], [90, 2]].forEach(([a, j]) => man({ ...CAST[j], top: TOPS[(i + j * 3) % TOPS.length], cloth: [0, 2, 3, 4, 5, 6][(i + j) % 6] }, a, G + 8 - hop(t, j))); }],
    [() => T("12 баров, 12 напитков"), () => say("В каждом баре один напиток. Сфотографируй стакан на сайте, и бар засчитан.", "Вода разрешена всегда, еда не чит."),
      t => { sky("#8d0b22"); const n = calm ? 12 : Math.min(12, Math.floor(t / 330)); for (let i = 0; i < 12; i++) mug(11 + i % 6 * 15, 12 + Math.floor(i / 6) * 17 - (i === n - 1 ? hop(t, 0) / 2 : 0), i < n); R(0, G - 6, W, 4, "#b06a3c"); R(0, G - 2, W, H, "#7a4426"); [0, 2, 3].forEach((j, i) => man(CAST[j], 20 + i * 32, G + 9 - hop(t, i) / 2, { beer: true })); }],
    [() => T("Одно задание в каждом баре"), () => say("Его выбирает барабан, а крутит ведущий. Например, вот такие.", "Для себя барабан можно крутить сколько угодно."),
      t => { sky("#ffd035"); const a = S.challenges.filter(c => c.enabled), c = a[Math.floor(t / 1300) * 5 % (a.length || 1)]; R(17, 7, 70, 46, INK); if (c) { const p = pic(c.id); if (p.complete && p.naturalWidth) x.drawImage(p, 19, 9, 66, 42); x.fillStyle = "#fffaf1"; x.fillRect(17, 54, 70, 9); let z = 5; const s = T.f(c, "title"); do text(s, W / 2, 58.7, z -= .3, INK); while (x.measureText(s).width > 66 && z > 2); } const h = pics.host ||= Object.assign(new Image(), { src: Art.host(true) }); if (h.complete && h.naturalWidth) x.drawImage(h, W / 2 - 16, H - 27, 32, 27); man(CAST[1], 14, H - 2 - hop(t, 1)); man(CAST[2], 90, H - 2 - hop(t, 2)); }],
    [() => T("Не справился? Штраф"), () => say("Штраф это шот самой плохой чачи в этом баре.", "Какой именно, решает бармен. Обсуждению не подлежит."),
      t => { sky("#3a0510"); const q = calm ? 1 : t % 3200 / 3200, d = q > .55; R(0, G - 2, W, H, "#7a4426"); R(0, G - 5, W, 4, "#b06a3c"); const sh = d && !calm ? Math.round(Math.sin(t / 30)) : 0; man({ ...CAST[4], face: d ? "wide" : "dots", hand: d ? "none" : "horn", skin: d ? 1 : 0 }, 34 + sh, G + 3, { s: 2 }); if (d) for (let i = 0; i < 6; i++) R(22 + i * 5 + sh, 26 - (q - .55) * 40 - i % 2 * 3, 2, 2, i % 2 ? "#ff5a2a" : GOLD); const a = 74; R(a, 38, 14, 34, "#dff0ea"); R(a + 4, 28, 6, 11, "#dff0ea"); R(a + 4, 25, 6, 4, "#6d4630"); R(a + 1, 48, 12, 14, "#fff"); x.fillStyle = INK; text(T("чача"), a + 7, 53, 2.6, RED); text("☠", a + 7, 58, 5, INK); R(a + 1, 64, 12, 7, "#c9e2da"); R(62, 66, 7, 7, "#ffffff66"); if (!d) R(63, 68, 5, 4, "#eafff6"); }],
    [() => T("Что делать на сайте"), () => say("Собери персонажа и фотографируй стаканы: за ачивки открываются новые вещи. На карте видно, где компания сейчас.", "Не нравится какой-то бар? Предложи замену во вкладке «Маршрут»."),
      t => { sky("#7fd0ff"); snowland(); const i = Math.floor(t / 900); const own = ["santa", "antlers", "halo", "star", "elf"], hand = ["beer", "two", "big", "champ", "horn"]; R(W / 2 - 24, 10, 48, 70, INK); R(W / 2 - 22, 12, 44, 66, "#f3e2c7"); man({ ...CAST[3], face: "happy", head: own[i % 5], hand: hand[i % 5], top: TOPS[i * 3 % 8], cloth: i % 7 }, W / 2, 74, { s: 2.1 }); for (let j = 0; j < 5; j++) R(W / 2 - 20 + j * 9, 14, 6, 3, j <= i % 5 ? GRN : "#d8c7ab"); man(CAST[0], 13, G + 8 - hop(t, 0)); man(CAST[1], 92, G + 8 - hop(t, 1)); snow(t); }],
    [() => T("Кто начал, тот герой"), () => say("Не все дойдут до двенадцатого бара. Но каждый, кто вышел на старт, уже герой.", "Возьми с собой праздничное настроение. Остальное нальют."),
      t => { sky("#0b1f45"); for (let j = 0; j < 3; j++) { const q = (t / 1500 + j / 3) % 1, a = [24, 78, 52][j], b = [22, 18, 30][j]; for (let i = 0; i < 10; i++) if (q < .85) R(a + Math.cos(i * .63) * q * 17, b + Math.sin(i * .63) * q * 17 + q * q * 8, q > .6 ? 1 : 2, q > .6 ? 1 : 2, LAMPS[(j + i % 2) % 4]); } snowland(); R(12, 50, 80, 3, GOLD); R(12, 50, 2, 34, "#8a4b2a"); R(90, 50, 2, 34, "#8a4b2a"); R(12, 40, 80, 11, RED); text("12 / 12", W / 2, 46, 7, GOLD); CAST.forEach((c, i) => man({ ...c, face: "happy" }, 20 + i * 16, G + 9 - hop(t, i), { beer: true })); }],
  ];

  let i = 0, t0 = 0, raf = 0, dur = 0, end = null, box, shown = "", held = 0;
  const esc = s => String(s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";");
  function show(n) {
    i = Math.max(0, Math.min(SCENES.length - 1, n)); t0 = performance.now(); S = Store.state;
    const [title, body] = SCENES[i], P = body(), last = i === SCENES.length - 1; dur = 2600 + (title() + P.join("")).length * 48;
    box.querySelector(".bars").innerHTML = SCENES.map((_, j) => `<i class="${j < i ? "d" : ""}"><b></b></i>`).join("");
    box.querySelector(".txt").innerHTML = `${i ? "" : `<p class="date">${esc(Intro.when())}</p>`}<h2>${esc(title())}</h2>${P.map(p => `<p>${esc(p)}</p>`).join("")}`;
    box.querySelector("[data-i=skip]").textContent = T("Пропустить"); box.querySelector("[data-i=skip]").style.visibility = last ? "hidden" : "";
    box.querySelector("[data-i=back]").textContent = T("Назад"); box.querySelector("[data-i=back]").disabled = !i;
    box.querySelector("[data-i=next]").textContent = last ? Store.state.me ? T("Понятно") : T("Я с вами") : T("Листать дальше"); shown = T.lang; frame(t0);
  }
  function frame(now) {
    cancelAnimationFrame(raf); if (!box?.open) return; const t = now - t0;
    x.setTransform(K, 0, 0, K, 0, 0); x.imageSmoothingEnabled = false; SCENES[i][2](Math.max(0, t));
    const b = box.querySelectorAll(".bars b")[i]; if (b) b.style.width = calm ? "100%" : Math.min(100, t / dur * 100) + "%";
    if (!calm && t > dur && i < SCENES.length - 1) return show(i + 1);
    if (!calm || t < 900) raf = requestAnimationFrame(frame); // без движения: дорисовать, когда загрузятся картинки, и замереть
  }
  window.Intro = {
    when: () => "", // подставляет app.js
    open(done) {
      end = done; box = document.getElementById("intro"); box.setAttribute("aria-label", T("Что это за поход"));
      box.innerHTML = `<div class="bars" aria-hidden="true"></div><div class="tools"><div class="langs">${[["en", "EN"], ["ka", "GE"], ["ru", "RU"]].map(([l, n]) => `<button data-a="lang" data-id="${l}" aria-pressed="${T.lang === l}">${n}</button>`).join("")}</div><button data-i="skip"></button></div><canvas width="${W * K}" height="${H * K}" aria-hidden="true"></canvas><div class="txt" aria-live="polite"></div><div class="nav"><button data-i="back"></button><button class="big" data-i="next"></button></div>`;
      cv = box.querySelector("canvas"); x = cv.getContext("2d"); if (!box.open) box.showModal(); show(0); box.tabIndex = -1; box.focus({ preventScroll: true });
      document.fonts?.load("800 20px Unbounded", "12");
    },
    relang() { if (box?.open && shown !== T.lang) { box.querySelectorAll("[data-a=lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.id === T.lang)); show(i); } },
    get on() { return !!box?.open; },
    SCENES: SCENES.length,
    // кадр сцены на чужом холсте и её текст: из этого собирается видео, site/video.mjs
    still(n, t, ctx) { S = Store.state; x = ctx; ctx.setTransform(K, 0, 0, K, 0, 0); ctx.imageSmoothingEnabled = false; SCENES[n][2](t); return [SCENES[n][0](), SCENES[n][1](), n ? "" : Intro.when()]; }, W: W * K, H: H * K,
  };
  const el = document.getElementById("intro");
  el.addEventListener("click", e => {
    const b = e.target.closest("[data-i]")?.dataset.i;
    if (b === "skip" || b === "next" && i === SCENES.length - 1) return el.close();
    if (b === "next") show(i + 1); else if (b === "back") show(i - 1);
    else if (e.target.tagName === "CANVAS") { const r = e.target.getBoundingClientRect(); show(i + (e.clientX - r.left < r.width * .3 ? -1 : 1)); }
  });
  el.addEventListener("close", () => { if (el.open) return; cancelAnimationFrame(raf); el.innerHTML = ""; end?.(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) held = performance.now(); else if (held) { t0 += performance.now() - held; held = 0; } });
}
