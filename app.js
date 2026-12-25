{
const $ = id => document.getElementById(id);
const h = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const boss = () => Store.owner && !(TestMode.on && asFriend); // в тесте можно посмотреть глазами участника
let asFriend = false;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const hm = d => new Date(d).toLocaleTimeString(T.locale, { hour: "2-digit", minute: "2-digit" });
const saved = (k, v) => { try { if (v === undefined) return localStorage.getItem("pab-" + k); localStorage.setItem("pab-" + k, v); } catch { return null; } };
let S, tab = "now", spinning = false, seenSpin, placing = null, draftBar = null, dlgCtx = null, draft = null, back = null; // back: недописанная анкета, переживает обновление страницы

const ST = ["Пью", "Выполняю задание", "Иду", "На перекуре", "Ем", "В туалете", "SOS, где вы?", "Отдыхаю с водой"];
const TABS = [["now", "Карта"], ["way", "Маршрут"], ["live", "Эфир"], ["people", "Компания"], ["desk", "Пульт"]];

// вязаный узор из пикселей: ёлка, S M A, снежинка
{
  const art = ["...#......ooo..o...o...oo......*....", "..###....o.....oo.oo..o..o...*.*.*..", ".#####...o.....o.o.o..o..o....***...", "..###.....oo...o.o.o..oooo..*******.", ".#####......o..o...o..o..o....***...", "#######.....o..o...o..o..o...*.*.*..", "...#.....ooo...o...o..o..o.....*...."], W = art[0].length + 1;
  const knit = (col, bg) => { let r = ""; art.forEach((l, y) => [...l].forEach((c, x) => { if (col[c]) r += `<path fill="${col[c]}" d="M${x} ${y + 1.5}l.5.35.5-.35v.75l-.5.35-.5-.35z"/>`; }));
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 10" width="${W * 10}" height="100"><rect width="${W}" height="10" fill="${bg}"/>${r}</svg>`)}")`; };
  const st = document.documentElement.style;
  st.setProperty("--knit", knit({ "#": "#ffd035", o: "#ff9aa8", "*": "#fff" }, "#0e6a44")); st.setProperty("--knit2", knit({ "#": "#ffd035", o: "#fff", "*": "#ffd9de" }, "#c4122f"));
}

const put = (id, html) => { const e = $(id); if (e._h !== html) { e._h = html; e.innerHTML = html; } };
const toast = m => { const t = $("toast"); t.textContent = m; t.classList.add("show"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 3200); };
const av = (p, tag = "span", attr = "") => `<${tag} class="av" ${attr}><img alt="" src="${Look.url(p.look)}"></${tag}>`;
const full = (look, h = 162) => `<img class="full-av" alt="" height="${h}" src="${Look.url(look, "full")}">`;
const chT = c => c && T.f(c, "title"), chB = c => T.f(c, "body");
const artImg = (c, cls = "art") => `<img class="${cls}" alt="" src="${Art.url(c.id)}">`;
const usedCh = () => new Set(S.bars.map(b => b.challenge_id)), onWheel = () => { const u = usedCh(), n = S.num; return S.challenges.filter(c => c.enabled && !u.has(c.id) && (!c.pin || c.pin === "3-4" && n < 5)); };
const barNo = b => S.bars.filter(x => !x.reserve && !x.food).indexOf(b) + 1;
const nextBar = () => S.next;
const barTag = b => b.finish ? "★" : b.food ? "🍴" : b.reserve ? "+" : barNo(b);
const gmaps = b => `https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=${b.lat},${b.lng}`;
// весь маршрут одной ссылкой: точки идут в самом адресе, у вида с waypoints предел девять. !3e2: пешком
const routeLink = () => { const L = S.bars.filter(b => !b.reserve); return L.length > 1 ? `<a class="btn" style="width:100%" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/${L.map(b => b.lat + "," + b.lng).join("/")}/data=!4m2!4m1!3e2">${T("Весь маршрут в Google Картах")}</a>` : ""; };
function doing(p) {
  const c = S.cur, m = c && p.marks[c.id];
  if (p.status && (!c?.goto_at || p.status_at > c.goto_at)) return T(p.status);
  if (S.game.finished_at) return T("Дошли до конца вечера");
  if (!S.started) return T("Готовится к старту");
  if (p.hang === false) return T("Дома");
  if (!c) return T("С компанией");
  if (m?.result === "fail" && !m.shot_at) return T("Ждёт чачу");
  if (c.food && (m?.photos || m?.arrived_at)) return T(m.photos ? "Ем" : "Выбирает еду");
  if (m?.photos) return T("Пиво засчитано");
  if (m?.arrived_at) return T("В баре, пиво впереди");
  return T("В пути");
}

// ---------- барабан ----------
const WC = [["#c4122f", "#fff"], ["#fff3df", "#2b1115"], ["#0e6a44", "#fff"], ["#ffd035", "#2b1115"]];
function drawWheel(ids) {
  const names = ids.map(id => chT(S.ch[id]) || "?"), n = names.length, a = 2 * Math.PI / n; let o = "";
  names.forEach((t, i) => {
    const s = i * a - Math.PI / 2, e = s + a, [f, c] = WC[(i === n - 1 && n % 4 === 1 ? 2 : i) % 4], P = r => `${Math.cos(r) * 158} ${Math.sin(r) * 158}`;
    o += `<g data-a="chinfo" data-id="${ids[i]}">` + (n === 1 ? `<circle r="158" fill="${f}"/>` : `<path d="M0 0L${P(s)}A158 158 0 ${a > Math.PI ? 1 : 0} 1 ${P(e)}Z" fill="${f}" stroke="#2b1115" stroke-width="1.5"/>`) + `<text fill="${c}" transform="rotate(${(s + a / 2) * 180 / Math.PI})" x="143">${h(t)}</text></g>`;
  });
  $("disc").innerHTML = o + `<circle r="161" fill="none" stroke="#2b1115" stroke-width="7"/>`;
}
function wheel() {
  const b = S.cur, sp = b?.spin, first = seenSpin === undefined, fresh = sp && sp.at !== seenSpin;
  if (sp) {
    if (!fresh) return;
    seenSpin = sp.at; toy = null;
    const i = sp.sectors.indexOf(sp.win), seg = 360 / sp.sectors.length, d = $("disc");
    drawWheel(sp.sectors);
    const end = -(i + .5) * seg;
    d.classList.add("still"); d.style.transform = `rotate(${first ? end : 0}deg)`;
    if (first) return;
    d.getBoundingClientRect(); d.classList.remove("still");
    spinning = true; d.style.transform = `rotate(${360 * (calm ? 1 : 7) + end}deg)`; // при «меньше движения» один спокойный оборот
    setTimeout(() => { spinning = false; render(); navigator.vibrate?.(200); }, 5700);
  } else { // пока не крутили: то, что ещё осталось
    const left = onWheel(), from = S.doneCount * 5 % (left.length || 1), ids = [...left.slice(from), ...left.slice(0, from)].slice(0, 12).map(c => c.id), sig = T.lang + ids;
    if (seenSpin === sig || toy?.run) return;
    seenSpin = sig; $("disc").classList.add("still"); $("disc").style.transform = ""; drawWheel(ids.length ? ids : ["?"]);
  }
}

// барабан для себя: крутится только на этом телефоне и ни на что не влияет; настоящее вращение ведущего его перебивает
let toy = null; // {id, run}
function toySpin() {
  if (spinning || toy?.run) return;
  const all = S.challenges.filter(c => c.enabled).map(c => c.id), left = onWheel().map(c => c.id), a = left.length > 1 ? left : all, ids = [];
  while (a.length && ids.length < 12) ids.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]);
  if (!ids.length) return;
  const i = Math.floor(Math.random() * ids.length), seg = 360 / ids.length, d = $("disc"), t = toy = { id: ids[i], run: true };
  drawWheel(ids); d.classList.add("still"); d.style.transform = "rotate(0deg)"; d.getBoundingClientRect();
  d.classList.remove("still"); d.style.transform = `rotate(${360 * (calm ? 1 : 7) - (i + .5) * seg}deg)`;
  render(); setTimeout(() => { if (toy !== t) return; t.run = false; render(); navigator.vibrate?.(80); }, 5700);
}

// ---------- сейчас ----------
function mainStep() { // следующий шаг ведущего
  const c = S.cur, n = nextBar();
  if (S.game.finished_at) return "";
  if (!c || c.done_at) return n ? `<button class="big" data-a="goto" data-id="${n.id}">${T("Идём в {0}", h(n.name))}</button>` : "";
  if (!c.challenge_id && !c.food) return `<button class="big" data-a="spin">${T("Крутить барабан")}</button>`;
  if (!c.arrived_at) return `<button class="big" data-a="arrive" ${spinning ? "disabled" : ""}>${T("Мы пришли")}</button>`;
  if (c.food && !c.pairs) return `<button class="big" data-a="draw">${T("Раздать, кто кому покупает")}</button>`;
  return !n ? `<button class="big" data-a="finish">${T("Закончить вечер")}</button>` : `<button class="big" data-a="goto" data-id="${n.id}">${T("Дальше: {0}", h(n.name))}</button>`;
}
// перерыв на еду: каждый покупает случайному участнику
const who = id => S.players.find(p => p.id === id);
function pairsHTML(b) {
  const L = (b.pairs || []).map(q => q.map(who)).filter(q => q[0] && q[1]), mine = L.find(q => q[0].id === Store.me);
  if (!L.length) return `<p class="todo"><b>${T("Каждый покупает еду другому")}</b><br>${T("Кому именно, решит жребий: ведущий запустит его, когда все соберутся.")}</p>`;
  return `${mine ? `<div class="hello buy">${full(mine[1].look, 108)}<div><p class="soft">${T("Ты покупаешь еду для")}</p><p class="name">${h(mine[1].first)}</p></div></div>` : ""}
    <details class="mt" id="allpairs" ${mine && !boss() ? "" : "open"}><summary>${T("Кто кому покупает")}</summary><ul class="list">${L.map(([a, c]) => `<li>${av(a)}<div class="t"><b>${h(a.first)}</b><span class="soft">${T("покупает для: {0}", h(c.first))}</span></div>${av(c)}</li>`).join("")}</ul></details>`;
}
function drawDialog() {
  open(`<h2>${T("Кто сейчас с нами?")}</h2><p>${T("Отметь всех, кто будет есть. Каждому выпадет один человек.")}</p><div class="mt">${S.players.map(p => `<label class="chk"><input type="checkbox" data-pair="${p.id}" ${S.hanging.includes(p) || p.marks[S.cur.id] ? "checked" : ""}>${av(p)} ${h(p.first)}</label>`).join("")}</div><button class="big mt" data-a="drawgo">${T("Раздать")}</button>`);
}
const longest = (a, f, n = 6) => [...a].sort((x, y) => f(y) - f(x)).slice(0, n);
function renderNow() {
  const c = S.cur, me = S.me, end = S.game.finished_at;
  if (end) put("stage", `<h2>We survived 12 Pubs of SMA in Tbilisi</h2><p>${T("Пройдено {0}. Спасибо всем, кто дошёл, и отдельно тем, кто не дошёл.", T.n(S.doneCount, "бар", "бара", "баров"))}</p>`);
  else if (!c) {
    const left = new Date(S.game.starts_at) - Date.now(), d = Math.floor(left / 864e5), hr = Math.floor(left / 36e5) % 24, mi = Math.floor(left / 6e4) % 60;
    put("stage", `<p class="soft">${left > 0 ? T("До старта") : T("Пора")}</p><p class="name">${left > 0 ? (d ? T.n(d, "день", "дня", "дней") + " " : "") + T("{0} ч {1} мин", hr, mi) : T("Собираемся!")}</p>
      <p>${S.bars[0] ? T("Встречаемся: {0}.", `<b>${h(S.bars[0].name)}</b>`) + " " : ""}${T("Свитер обязателен.")}</p>${boss() ? `<div class="mt">${mainStep()}</div>` : ""}`);
  } else put("stage", `<p class="soft">${c.finish ? T("Финиш, вне счёта.") : c.food ? T("Перерыв на еду, вне счёта.") : T("Бар {0} из {1}.", S.num, S.game.total)} ${c.arrived_at ? T("Пришли в {0}", hm(c.arrived_at)) : T("Идём туда")}</p><p class="name">${h(c.name)}</p>${c.note && !c.food ? `<p class="soft">${h(T(c.note))}</p>` : ""}${c.food ? pairsHTML(c) : ""}
      <div class="row"><a class="btn" href="${gmaps(c)}" target="_blank" rel="noopener">${T("Маршрут в Google Maps")}</a></div>${boss() ? `<div class="mt">${mainStep()}</div>` : ""}`);
  $("play").hidden = !!end; // до старта барабан виден, но не крутится
  const ch = c && S.ch[c.challenge_id];
  const mode = spinning || toy?.run ? "spin" : toy ? "toy" : ch ? "done" : "idle", fun = toy && !toy.run && S.ch[toy.id];
  // блок не меняет размер: картинка есть всегда, а под текст заранее занято место самого длинного задания
  const say = (label, title, body, img) => ({ label, title, body, img });
  const v = toy?.run || spinning ? say(T("Чача затаила дыхание."), T("Крутится…"), "") : fun ? say(T("Это не считается. Настоящее задание для бара крутит ведущий"), h(chT(fun)), h(chB(fun)), fun)
    : !c ? say("", T("Барабан ждёт"), boss() ? T("Нажми «Идём в…» выше, и его можно будет крутить.") : T("Первый раз крутим по дороге в первый бар."))
    : c.food ? say("", T("Барабан тоже обедает"), T("На перерыве заданий нет. Крутим снова по дороге в следующий бар."))
    : ch ? say(T("Задание этого бара"), h(chT(ch)), h(chB(ch)), ch) : say("", T("Барабан ждёт"), boss() ? T("Крути перед входом в бар.") : T("Ведущий крутит его перед входом в бар."));
  put("task", `${v.img ? artImg(v.img) : `<div class="art wait ${mode === "spin" ? "run" : ""}" aria-hidden="true"><b>?</b></div>`}<div class="fit"><div><p class="soft">${v.label || "&nbsp;"}</p><h2>${v.title}</h2><p>${v.body}</p></div>${longest(S.challenges.filter(x => x.enabled), x => chB(x).length + chT(x).length).map(x => `<div class="gh" aria-hidden="true"><p class="soft">${T("Это не считается. Настоящее задание для бара крутит ведущий")}</p><h2>${h(chT(x))}</h2><p>${h(chB(x))}</p></div>`).join("")}</div>${boss() && c && !c.out ? `<div class="again">${c.arrived_at && ch ? `<p class="soft">${T("Новое задание можно крутить, когда пойдёте в следующий бар.")}</p>` : `<button class="big" data-a="spin" ${mode === "spin" ? "disabled" : ""}>${ch && !spinning ? T("Крутить ещё раз") : T("Крутить барабан")}</button>`}</div>` : ""}`);

  put("host", `<img alt="${T("Ведущий у барабана")}" src="${Art.host(mode === "spin" || mode === "idle")}"><div class="fit"><div><b>${h(Host.line(mode))}</b><small>${fun ? ch ? T("Это была проба. Настоящее задание этого бара: {0}.", h(chT(ch))) : T("Это была проба. Настоящее задание выпадет, когда крутит ведущий.") : T("На барабане ещё {0}. Нажми на любое, чтобы прочитать.", T.n(onWheel().length, "задание", "задания", "заданий"))}</small></div>${longest(Object.values(Host.LINES[T.lang]).flat(), x => x.length, 3).map(x => `<div class="gh" aria-hidden="true"><b>${h(x)}</b><small>${T("Это была проба. Настоящее задание выпадет, когда крутит ведущий.")}</small></div>`).join("")}</div>`);
  put("toy", !boss() || !c || c.out ? `<button style="width:100%" data-a="toy" ${mode === "spin" ? "disabled" : ""}>${T("Покрутить для себя")}</button>` : "");
  renderChallenges(); renderMap(); renderCrew();
  $("now").classList.toggle("new", !me);
  if (!me) {
    put("mine", S.away ? `<h2>${T("Ты сейчас в архиве")}</h2><p>${T("Твой персонаж цел. Попроси ведущего вернуть тебя в компанию.")}</p>` : Store.canWrite ? `<div class="hello">${full(helloLook)}<div><h2>${T("Собери своего персонажа")}</h2><p>${T("Имя и новогодний образ. Новые вещи открываются за ачивки.")}</p></div></div><button class="big mt" data-a="join">${T("Записаться")}</button>`
      : `<h2>${T("Ты в режиме зрителя")}</h2><p>${T("Видно всё, но записаться пока нельзя. Попроси Никиту пригласить тебя в редакторы страницы или добавить вручную.")}</p>`);
  } else put("mine", c && !end ? actions(me) + storyBtn() : `<div class="row">${av(me)}<div class="grow"><h3>${T("{0}, ты в составе", h(me.first))}</h3><p class="soft">${end ? T("Пиво: {0}, штрафы: {1}", S.drunk(me), S.fines(me)) : T("Ачивки: {0} из {1}", Object.keys(me.ach).length, Look.ACH.length)}</p></div><button data-a="edit" data-id="${me.id}">${T("Персонаж")}</button></div>${S.started && !end && me.hang === false ? hangBtn(me) : ""}${storyBtn()}`);

  const ev = shown().slice(0, 3);
  put("last", `<div class="cmt">${full(CMT, 108)}<div><h2>${T("Комментатор")}</h2><p>${ev[0] ? h(ev[0].line) : T("Раз, раз. Микрофон работает, пиво пока нет. Жду первых участников.")}</p></div></div>${ev.slice(1).map(e => `<div class="say"><p>${h(e.line)}</p><time>${hm(e.at)}</time></div>`).join("")}<div class="row mt"><button data-a="tab" data-id="live">${T("Весь эфир")}</button>${tts ? `<button data-a="voice" class="${voiceOn ? "on" : ""}">${voiceOn ? T("Выключить голос") : T("Читать вслух")}</button>` : ""}</div>`);
  put("tour", `<button style="width:100%" data-a="tour">${T("Что это за поход")}</button>`);
  put("install", Store.links && !TestMode.on && !standalone ? `<button style="width:100%" data-a="install">${T("Иконка на экран телефона")}</button>` : "");
}
function renderChallenges() { // картинки рисуются, только когда список открыт
  if (!$("allch").open) return;
  const u = usedCh(), hide = spinning && S.cur?.challenge_id;
  put("chgrid", `<p class="soft">${T("Нажми на задание, чтобы прочитать, что делать.")}</p><div class="chg">${S.challenges.filter(c => c.enabled || u.has(c.id)).map(c => { const was = u.has(c.id) && c.id !== hide; return `<button class="${was || !c.enabled ? "was" : ""}" data-a="chinfo" data-id="${c.id}">${artImg(c)}<b>${was ? "✓ " : ""}${h(chT(c))}</b></button>`; }).join("")}</div>`);
}
$("allch").addEventListener("toggle", () => S && renderChallenges());
function chInfo(id) {
  const c = S.ch[id]; if (!c) return; const b = S.bars.find(b => b.challenge_id === id && !(spinning && b.id === S.game.current));
  open(`${artImg(c)}<h2 class="mt">${h(chT(c))}</h2><p>${h(chB(c))}</p>${b ? `<p class="soft mt">${T("Уже было: {0}", h(b.name))}</p>` : c.enabled ? "" : `<p class="soft mt">${T("Ведущий убрал его с барабана")}</p>`}`, () => chInfo(id));
}
const hangBtn = p => `<div class="row mt"><button class="grow ${p.hang !== false ? "" : "go"}" data-a="hang" data-id="${p.id}" data-on="${p.hang !== false ? 0 : 1}">${p.hang !== false ? T("Домой") : T("Тусить с компанией")}</button></div>`;
function renderCrew() { // список тех, кто гуляет по карте
  const c = S.cur, end = S.game.finished_at, L = S.hanging, rest = S.players.filter(p => !L.includes(p));
  const chip = p => { const m = c && !end && p.marks[c.id], k = !m ? "" : m.result === "fail" && !m.shot_at ? "fail" : m.photos ? "done" : m.arrived_at ? "here" : "";
    return `<button class="who ${k}" data-a="person" data-id="${p.id}">${av(p)}<span>${h(p.short)}</span>${k ? `<small>${{ fail: T("чача!"), done: T("выпито"), here: T("на месте") }[k]}</small>` : ""}</button>`; };
  put("crew", `<h2>${S.here ? T("Сейчас тусят: {0}", L.length) : T("Записались: {0}", L.length)}</h2>${L.length ? `<div class="chips">${L.map(chip).join("")}</div>` : `<p>${S.here ? T("Пока никого.") : T("Первый в списке получает право жаловаться громче всех.")}</p>`}
    ${rest.length ? `<p class="soft mt">${T("Не с нами")}</p><div class="chips off">${rest.map(chip).join("")}</div>` : ""}`);
}
function actions(p, host) { // своя карточка: фото и персонаж; статус и «Домой» нажимает ведущий в карточке человека
  const c = S.cur, m = p.marks[c.id] || {}, own = p.id === Store.me, st = p.status && (!c.goto_at || p.status_at > c.goto_at) ? p.status : "";
  return `${own ? `<div class="row">${av(p)}<div class="grow"><h3>${h(p.first)}</h3><p class="soft">${T("Пиво: {0}, штрафы: {1}", S.drunk(p), S.fines(p))}</p></div><button data-a="edit" data-id="${p.id}">${T("Персонаж")}</button></div>${p.hang === false && !host ? `<p class="soft mt">${T("Ты сейчас не с группой.")}</p>${hangBtn(p)}` : ""}` : ""}
    ${m.result === "fail" && !m.shot_at ? `<button class="big bad mt" data-a="shot" data-id="${p.id}">${T("Чача выпита, штраф закрыт")}</button>` : ""}
    <div class="row mt"><button class="grow ${m.photos ? "on" : ""}" style="${m.photos ? "" : "background:var(--yellow)"}" data-a="photo" data-id="${p.id}">${m.photos ? T("Ещё фото") : c.food ? T("Фото еды") : T("Фото пива")}</button></div>
    ${host ? `<p class="soft mt">${T("Что делает сейчас")}</p><div class="row">${ST.map(s => `<button class="sm ${s === st ? "on" : ""}" data-a="status" data-id="${p.id}" data-s="${s}">${T(s)}</button>`).join("")}</div>${hangBtn(p)}` : ""}`;
}

// ---------- карта ----------
let streetNames, map, barLayer, man;
// на телефоне один палец листает страницу, карту двигают двумя: иначе она цепляется при прокрутке
const TOUCH = matchMedia("(pointer:coarse)").matches;
if (TOUCH) {
  const box = $("map"), tip = $("maptip"); let from = null, off;
  box.addEventListener("touchstart", e => { from = e.touches.length === 1 && !placing ? e.touches[0] : null; if (!from) tip.hidden = true; }, { passive: true });
  box.addEventListener("touchmove", e => { const f = from && e.touches[0]; if (!f || Math.abs(f.clientX - from.clientX) < 24 || Math.abs(f.clientX - from.clientX) < Math.abs(f.clientY - from.clientY)) return; from = null; tip.hidden = false; clearTimeout(off); off = setTimeout(() => { tip.hidden = true; }, 1600); }, { passive: true });
}
new IntersectionObserver(([e]) => $("tabs").classList.toggle("stuck", !e.isIntersecting)).observe(document.querySelector("header"));
const toCrew = () => { const us = S.here || S.bars[0]; if (us) map.setView([us.lat, us.lng], Math.max(17.5, map.getZoom()), { animate: !calm }); };
function initMap() {
  if (map || !window.L) return;
  const M = PAB_MAP, ll = f => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([M.origin[0] + f[i] * 1e-5, M.origin[1] + f[i + 1] * 1e-5]); return r; };
  const cv = L.canvas({ padding: .4 });
  map = L.map("map", { minZoom: 13, maxZoom: 19, zoomSnap: .5, renderer: cv, zoomControl: false, dragging: !TOUCH, doubleClickZoom: !TOUCH }).setView([41.6906, 44.7998], 16);
  L.control.zoom({ zoomInTitle: T("Ближе"), zoomOutTitle: T("Дальше") }).addTo(map);
  map.attributionControl.setPrefix("").addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, Overture');
  M.p.forEach(p => L.polygon(ll(p), { stroke: false, fillColor: "#b9d9b0", fillOpacity: .8, interactive: false }).addTo(map));
  map.createPane("names").style.cssText = "z-index:450;pointer-events:none";
  const lines = [], W = [[1, "#dcc6ae", "2 4"], [4, "#e8d3bb"], [7, "#e8c79c"], [10, "#f2b84b"]];
  [...M.w].sort((a, b) => a[0] - b[0]).forEach(([k, n, f]) => { const pts = ll(f); lines.push([k, L.polyline(pts, { color: W[k][1], weight: W[k][0], dashArray: W[k][2], interactive: false }).addTo(map)]); });
  // подписи: самый длинный отрезок каждой заметной улицы
  const best = {};
  M.w.forEach(([k, n, f]) => { if (!k || !n || /тупик|переулок|[a-z]/i.test(n)) return; for (let i = 0; i < f.length - 3; i += 2) { const dy = f[i + 2] - f[i], dx = (f[i + 3] - f[i + 1]) * .747, l = Math.hypot(dx, dy); if (l > (best[n]?.l || 60)) best[n] = { l, p: [M.origin[0] + (f[i] + dy / 2) * 1e-5, M.origin[1] + (f[i + 1] + f[i + 3]) / 2 * 1e-5], r: ((Math.atan2(-dy, dx) * 180 / Math.PI + 270) % 180) - 90 }; } });
  const lab = L.layerGroup();
  streetNames = () => { lab.clearLayers(); Object.entries(best).forEach(([n, b]) => L.marker(b.p, { pane: "names", interactive: false, keyboard: false, icon: L.divIcon({ className: "st", iconSize: [0, 0], html: `<span style="--r:${b.r.toFixed(0)}deg">${h(T.lang === "ru" && !/[ა-ჰ]/.test(n) ? n.replace(/^улица /, "") : T.lang === "ka" && PAB_KA.streets[n] || PAB_MAP.en[n] || n)}</span>` }) }).addTo(lab)); };
  streetNames();
  const z = () => { const d = map.getZoom() - 16; lines.forEach(([k, l]) => l.setStyle({ weight: Math.max(1, W[k][0] * 2 ** (d * .8)) })); d >= .5 ? lab.addTo(map) : lab.remove(); };
  map.on("zoomend", z); z();
  barLayer = L.layerGroup().addTo(map);
  map.on("click", e => {
    if (!placing) { const id = tapped(e); if (id) person(id); return; }
    const { lat, lng } = e.latlng, w = placing; stopPlacing();
    if (w === "us") act(() => Store.here(lat, lng), T("Теперь все видят, где мы"));
    else if (w === "bar") { draftBar.lat = lat; draftBar.lng = lng; barDialog(draftBar); }
  });
}
const tapped = e => e.originalEvent && Scene.hit(e.originalEvent.clientX, e.originalEvent.clientY);
const stopPlacing = () => { placing = null; $("maphint").hidden = true; $("map").classList.remove("aim"); if (TOUCH) map?.dragging.disable(); };
function startPlacing(w, msg) { go("now"); placing = w; put("maphint", `<span>${h(msg)}</span><button class="sm" data-a="unaim">${T("Отмена")}</button>`); $("maphint").hidden = false; $("map").classList.add("aim"); if (TOUCH) map.dragging.enable(); $("maphint").scrollIntoView({ block: "center" }); }
const metres = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * .747) * 111320;
function hereText() {
  const e = S.here;
  if (!e) return S.bars[0] ? T("Сбор: {0}", S.bars[0].name) : "";
  if (S.moving) return T("В пути: {0}", S.cur.name);
  if (e.bar) return T("Мы здесь: {0}", e.bar.name);
  const b = [...S.bars].sort((x, y) => metres(x, e) - metres(y, e))[0], d = b && metres(b, e);
  return b && d < 400 ? T("Мы рядом с {0}", b.name) : T("Мы здесь");
}
function renderMap() {
  initMap(); if (!map) return;
  map.invalidateSize();
  const route = S.bars.filter(b => !b.reserve);
  const sig = JSON.stringify([S.bars.map(b => [b.id, b.lat, b.lng, b.reserve, b.done_at, b.name]), S.game.current]);
  if (barLayer._s !== sig) {
    barLayer._s = sig; barLayer.clearLayers();
    if (route.length > 1) L.polyline(route.map(b => [b.lat, b.lng]), { color: "#c4122f", weight: 3, dashArray: "2 9", interactive: false }).addTo(barLayer);
    S.bars.forEach(b => { const cur = b.id === S.game.current, k = cur ? "cur" : b.done_at ? "done" : b.reserve ? "res" : "", s = cur ? 38 : 28;
      L.marker([b.lat, b.lng], { title: b.name, icon: L.divIcon({ className: "mk", iconSize: [s, s], ...(b.finish ? { iconAnchor: [-6, s / 2] } : {}), html: `<span class="num ${k}">${b.done_at && !cur ? "✓" : barTag(b)}</span>` }) })
        .on("click", e => { if (placing === null) { const id = tapped(e); return id ? person(id) : barInfo(b.id); } if (placing !== "us") return; stopPlacing(); act(() => Store.here(b.lat, b.lng, b.id), T("Теперь все видят, где мы")); }).addTo(barLayer); });
    
  }
  const us = S.here || S.bars[0]; if (!us) return; // до старта все топчутся у первого бара
  if (!man) {
    man = L.marker([us.lat, us.lng], { zIndexOffset: 900, keyboard: false, icon: L.divIcon({ className: "us", iconSize: [0, 0], html: '<div><b></b><canvas role="img"></canvas></div>' }) })
      .on("click", () => { const at = S.here || S.bars[0]; if (!placing && (at.bar || !S.here)) barInfo((at.bar || at).id); }).addTo(map);
    map.setView([us.lat, us.lng], 17.5, { animate: false }); map._at = S.here?.at;
  }
  const el = man.getElement(), bar = S.here?.bar, inside = !!bar && !S.moving;
  man.setLatLng([us.lat, us.lng]); el.classList.toggle("meet", !S.here); el.querySelector("b").textContent = hereText();
  el.querySelector("canvas").setAttribute("aria-label", T("Кто тусит") + ": " + (S.hanging.map(p => p.short).join(", ") || "0"));
  Scene.set(el.querySelector("canvas"), { inside, people: S.hanging.map(p => ({ id: p.id, name: p.short, look: p.look, me: p.id === Store.me, beer: !!(inside && p.marks[bar.id]?.photos) })) });
  if (map._at !== S.here?.at) { map._at = S.here?.at; toCrew(); }
  put("mapctl", `<button class="sm" data-a="fit">${T("Весь маршрут")}</button><button class="sm" data-a="crew">${T("Где все")}</button>`);
  put("mapbtns", (boss() ? `<button class="big" data-a="us">${T("Отметить, где мы")}</button>` : "") + (boss() ? `<div class="mt">${routeLink()}</div>` : routeLink()));
}
function renderWay() {
  const route = S.bars.filter(b => !b.reserve);
  put("where", S.hanging.length ? `<h2>${T("Кто идёт")}</h2><ul class="list">${S.hanging.map(p => `<li>${av(p)}<div class="t"><b>${h(p.name)}</b></div><button class="sm" data-a="person" data-id="${p.id}">${T("Открыть")}</button></li>`).join("")}</ul>` : "");
  const res = S.bars.filter(b => b.reserve), li = b => `<li><span class="num ${b.id === S.game.current ? "cur" : b.done_at ? "done" : b.reserve ? "res" : ""}">${b.done_at ? "✓" : barTag(b)}</span><div class="t"><b>${h(b.name)}</b><span class="soft">${b.arrived_at ? T("Были в {0}", hm(b.arrived_at)) : h(T(b.note))}</span></div><button class="sm" data-a="bar" data-id="${b.id}">${T("Открыть")}</button></li>`;
  put("route", `<h2>${T("Маршрут")}</h2>${routeLink()}${boss() ? `<button class="mt" data-a="baradd">${T("Добавить бар")}</button>` : ""}<ul class="list">${route.map(li).join("")}</ul>${res.length ? `<h2 class="mt">${T("Запасные бары")}</h2><ul class="list">${res.map(li).join("")}</ul>` : ""}`);
  renderIdeas();
}

// ---------- предложения по барам ----------
const canSwap = b => b && !b.out && !b.reserve && !b.goto_at;
function renderIdeas() {
  const L = S.ideas, fresh = L.filter(i => !i.state), was = L.filter(i => i.state);
  const li = i => { const mine = i.by.id === Store.me, on = !!S.me?.votes?.[i.key]; return `<li class="idea"><div class="t"><b>${h(i.name)}</b><span class="soft">${T("вместо {0}", h(S.bar[i.bar]?.name || "?"))}. ${T("Предлагает {0}", h(i.by.first))}</span>${i.why ? `<p>${h(i.why)}</p>` : ""}${i.link ? `<a href="${h(i.link)}" target="_blank" rel="noopener noreferrer">${T("Посмотреть на карте")}</a>` : ""}
    <div class="row mt">${i.state ? `<b>${i.state === "yes" ? T("Принято") : T("Не в этот раз")}</b>` : S.me ? `<button class="sm ${on ? "on" : ""}" data-a="vote" data-k="${h(i.key)}" data-on="${on ? 0 : 1}" aria-pressed="${on}">${T("За: {0}", i.votes.length)}</button>` : `<b>${T("За: {0}", i.votes.length)}</b>`}${boss() && !i.state ? `<button class="sm go" data-a="iyes" data-k="${h(i.key)}">${T("Заменить")}</button><button class="sm" data-a="ino" data-k="${h(i.key)}">${T("Отклонить")}</button>` : ""}${mine && !i.state ? `<button class="sm" data-a="idrop" data-k="${h(i.key)}">${T("Убрать")}</button>` : ""}</div></div></li>`; };
  put("ideas", `<h2>${T("Не нравится бар?")}</h2><p>${T("Предложи замену, остальные проголосуют. Последнее слово за ведущим.")}</p><button class="big mt" data-a="inew">${T("Предложить замену")}</button>${fresh.length ? `<ul class="list mt">${fresh.map(li).join("")}</ul>` : ""}${was.length ? `<details class="mt"><summary>${T("Уже решено")}</summary><ul class="list">${was.map(li).join("")}</ul></details>` : ""}`);
}
function ideaDialog(bar) {
  if (!S.me) return toast(T("Сначала запишись"));
  const L = S.bars.filter(canSwap); if (!L.length) return toast(T("Менять уже нечего"));
  open(`<h2>${T("Предложить замену")}</h2><label>${T("Какой бар заменить")}<select id="ibar">${L.map(b => `<option value="${b.id}" ${b.id === bar ? "selected" : ""}>${barNo(b)}. ${h(b.name)}</option>`).join("")}</select></label><label>${T("На какой")}<input id="iname" maxlength="60" list="ires" placeholder="${T("Название бара")}"></label><datalist id="ires">${S.bars.filter(b => b.reserve).map(b => `<option value="${h(b.name)}">`).join("")}</datalist>
    <label>${T("Ссылка из Google Карт, если есть")}<input id="ilink" type="url" maxlength="400" placeholder="https://"></label><label>${T("Почему он лучше")}<input id="iwhy" maxlength="160"></label><button class="big mt" data-a="isave">${T("Предложить")}</button>`);
}
const ideaBy = k => S.ideas.find(i => i.key === k);
const coords = v => { const m = v.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/) || v.match(/@(-?[\d.]+),(-?[\d.]+)/) || v.match(/(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)/); return m ? [+m[1], +m[2]] : [null, null]; };
function takeIdea(i) { // бар из запаса встаёт сразу, новому ведущий ставит точку
  if (!canSwap(S.bar[i.bar])) return toast(T("Этот бар уже не заменить"));
  const old = S.bar[i.bar], r = S.bars.find(b => b.reserve && b.name.toLowerCase() === i.name.toLowerCase());
  if (r) return ask(T("Заменить {0} на {1}?", old.name, r.name), T("Заменить"), () => act(() => Store.barSwap(old.id, r.id, i), T("Маршрут обновлён")));
  const [lat, lng] = coords(i.link || ""); barDialog({ name: i.name, note: "", lat, lng, swap: old.id, idea: i.key, link: i.link });
}

// ---------- эфир ----------
let EV = [];
const shown = () => spinning ? EV.filter(e => !(e.kind === "spin" && e.b.id === S.game.current)) : EV;
function renderLive() {
  put("livetop", `<h2>${T("Прямой эфир")}</h2><p>${cm.on ? T("У микрофона Claude.") : T("Комментатор следит за каждым баром.")}</p><div class="row mt">${tts ? `<button data-a="voice" class="${voiceOn ? "on" : ""}">${voiceOn ? T("Выключить голос") : T("Читать вслух")}</button>` : ""}${boss() && cm.sample ? `<button data-a="cm" class="${cm.on ? "on" : ""}">${cm.on ? T("Отпустить Claude") : T("Позвать Claude к микрофону")}</button>` : ""}${boss() ? `<button data-a="say">${T("Сказать в эфир")}</button>` : ""}</div>`);
  put("feed", shown().slice(0, 120).map(e => `<li><p>${h(e.line)}</p>${e.photo ? `<button class="ph" data-a="pic" data-id="${e.p.id}" data-f="${e.photo.id}"><img loading="lazy" alt="${T("Фото: {0}", h(e.p.name))}, ${h(e.b.name)}" src="${h(Store.url(e.photo.thumb))}"></button>` : ""}<time>${hm(e.at)}${e.b ? ", " + h(e.b.name) : ""}</time>${boss() ? ` <button class="sm" ${e.kind === "say" ? `data-a="saydel" data-id="${e.id}"` : e.photo ? `data-a="picdel" data-id="${e.p.id}" data-f="${e.photo.id}"` : `data-a="evdel" data-k="${h(e.key)}" data-at="${e.at}"`}>${e.photo ? T("Удалить фото") : T("Убрать")}</button>` : ""}</li>`).join(""));
}

// Claude комментирует со страницы ведущего, остальные читают готовое
let tts = null, voiceOn = false, voiceFrom = 0, talking = false; const spoken = new Set();
const cm = { on: false, sample: null, busy: false, next: 0, tried: new Set() };
const line = v => typeof v === "string" ? v.trim().slice(0, 300) : "";
async function commentate() {
  if (!cm.on || cm.busy || !S || Date.now() < cm.next) return;
  const fresh = shown().filter(e => e.kind !== "say" && !e.live && !cm.tried.has(e.key) && Date.now() - e.at < 15 * 6e4 && Date.now() - e.at > 3000).slice(0, 8).reverse();
  if (!fresh.length) return;
  cm.busy = true; fresh.forEach(e => cm.tried.add(e.key));
  try {
    const out = await cm.sample.json(Commentator.prompt(S, fresh, EV.filter(e => e.live).slice(0, 12).map(e => e.said)), { modelTier: "default" });
    const list = (Array.isArray(out) ? out : []).map(o => ({ e: fresh.find(e => e.key === o?.key), text: line(o?.ru), en: line(o?.en) })).filter(o => o.e && o.text);
    if (list.length) await Store.comment(list.map(o => ({ doc: o.e.b?.id || "all", key: o.e.key, text: { ru: o.text, en: o.en || o.text } })));
    cm.next = Date.now() + 12000;
  } catch (e) {
    if (e?.code === "not_granted") { cm.on = false; saved("cm", "0"); toast(T("Claude не получил разрешения комментировать")); render(); }
    else { fresh.forEach(x => cm.tried.delete(x.key)); cm.next = Date.now() + (e?.code === "rate_limited" ? 18e4 : 45000); }
  } finally { cm.busy = false; }
}
async function speak() {
  if (!voiceOn || talking || !S) return;
  const e = [...shown()].reverse().find(e => e.at > voiceFrom && !spoken.has(e.key) && (e.live || e.kind === "say" || Date.now() - e.at > 3e4));
  if (!e) return;
  spoken.add(e.key); talking = true;
  try { await tts.speak(e.line, { language: T.lang }); }
  catch (x) { if (x?.code === "not_granted") { tts = null; voiceOn = false; render(); } }
  finally { talking = false; }
}
setInterval(() => { commentate(); speak(); }, 2000);
setInterval(() => S && tab === "now" && !S.started && renderNow(), 20000);

// ---------- компания ----------
function dots(p) { return `<div class="dots" aria-hidden="true">${S.bars.filter(b => !b.reserve && !b.out).map(b => { const m = p.marks[b.id]; return `<i class="${m?.photos ? "d" : m?.arrived_at ? "h" : ""} ${m?.result === "fail" ? "f" : ""}"></i>`; }).join("")}</div>`; }
function renderPeople() {
  const L = [...S.players].sort((a, b) => S.drunk(b) - S.drunk(a) || S.fines(a) - S.fines(b));
  put("people", `<div><h2>${T("Компания")}</h2>${L.length ? `<ul class="list">${L.map(p => `<li>${av(p, "button", `data-a="person" data-id="${p.id}" aria-label="${h(p.name)}"`)}<div class="t"><b>${h(p.name)}</b>${dots(p)}<span class="soft">${T("Ачивки: {0} из {1}", Object.keys(p.ach).length, Look.ACH.length)}</span>${boss() ? `<br><button class="sm" style="margin:6px 6px 0 0" data-a="arch" data-id="${p.id}" data-on="1">${T("В архив")}</button><button class="sm" style="margin-top:6px" data-a="pdel" data-id="${p.id}">${T("Удалить")}</button>` : ""}</div><div class="score">${S.drunk(p)}<small>${S.fines(p) ? `${T.n(S.fines(p), "штраф", "штрафа", "штрафов")}` : ""}</small></div></li>`).join("")}</ul><p class="soft mt">${T("Число справа: бары с фото. Зелёный: выпито, жёлтый: на месте, красная рамка: штраф.")}</p>` : `<p>${T("Список пока пуст.")}</p>`}
    <div class="row mt">${!S.me && !S.away && Store.canWrite ? `<button class="go" data-a="join">${T("Записаться")}</button>` : ""}${boss() ? `<button data-a="guest">${T(Store.links ? "Добавить человека" : "Добавить человека без Claude")}</button>` : ""}</div>${boss() && S.archive.length ? `<details class="mt" id="arch"><summary>${T("Архив: {0}", S.archive.length)}</summary><p class="soft">${T("Их видишь только ты. Отметки и фото сохранены.")}</p><ul class="list">${S.archive.map(p => `<li>${av(p)}<div class="t"><b>${h(p.name)}</b><br><button class="sm go" style="margin:6px 6px 0 0" data-a="arch" data-id="${p.id}" data-on="0">${T("Вернуть")}</button><button class="sm" style="margin-top:6px" data-a="pdel" data-id="${p.id}">${T("Удалить")}</button></div></li>`).join("")}</ul></details>` : ""}</div>`);
}
function person(id) {
  const p = S.players.find(x => x.id === id); if (!p) return;
  const mineOr = boss() || id === Store.me, bars = S.bars.filter(b => p.photos.some(f => f.bar === b.id));
  open(`<div class="hello">${full(p.look)}<div><h2 style="margin:0">${h(p.name)}</h2><p class="soft">${h(doing(p))}</p></div></div>
    <p class="mt">${T("Пиво: {0}, штрафы: {1}", `<b>${S.drunk(p)}</b>`, `<b>${S.fines(p)}</b>`)}</p>${dots(p)}
    ${mineOr && S.cur && !S.game.finished_at ? `<div class="mt">${id === Store.me ? "" : `<h3>${T("Отметить за участника")}</h3>`}${actions(p, boss())}</div>` : ""}
    <h3 class="mt">${T("Ачивки")}</h3>${boss() ? `<p class="soft">${T("Нажми на ачивку, чтобы выдать её или забрать выданную.")}</p>` : ""}<div class="achs">${Look.ACH.map(a => { const on = p.ach[a.id], tag = boss() ? "button" : "div"; return `<${tag} class="ach ${on ? "got" : ""}" ${boss() ? `data-a="gift" data-id="${id}" data-v="${a.id}" data-on="${on ? 0 : 1}"` : ""}>${full({ ...p.look, [a.cat]: a.item }, 81)}<span><b>${h(chT(a))}</b><small>${h(chB(a))}</small><small>${T("Вещь")}: ${T(a.itemName)}</small></span></${tag}>`; }).join("")}</div>
    ${bars.map(b => `<h3 class="mt">${h(b.name)}</h3><div class="phs">${p.photos.filter(f => f.bar === b.id).map(f => `<button class="ph" data-a="pic" data-id="${id}" data-f="${f.id}"><img alt="${T("Фото из {0}", h(b.name))}" src="${h(Store.url(f.thumb))}"></button>`).join("")}</div>`).join("")}
    ${mineOr ? `<div class="row mt"><button data-a="edit" data-id="${id}">${T("Имя и персонаж")}</button>${Store.links && !TestMode.on ? `<button data-a="mylink" data-id="${id}">${T(id === Store.me ? "Моя личная ссылка" : "Его личная ссылка")}</button>` : ""}${boss() ? `<button data-a="pwipe" data-id="${id}">${T("Стереть отметки и фото")}</button><button data-a="arch" data-id="${id}" data-on="1">${T("В архив")}</button><button data-a="pdel" data-id="${id}">${T("Удалить")}</button>` : ""}</div>` : ""}`, () => person(id));
}
function pic(pid, fid) {
  const p = S.players.find(x => x.id === pid), f = p?.photos.find(x => x.id === fid); if (!f) return $("dlg").close();
  open(`<img class="full" alt="${T("Фото: {0}", h(p.name))}" src="${h(Store.url(f.full))}"><p class="mt"><b>${h(p.name)}</b>, ${h(S.bar[f.bar]?.name)}, ${hm(f.at)}</p>${boss() || pid === Store.me ? `<button class="mt" data-a="picdel" data-id="${pid}" data-f="${fid}">${T("Удалить фото")}</button>` : ""}`, () => pic(pid, fid));
}
// ---------- карточка для сторис ----------
const storyBtn = () => `<button class="mt" style="width:100%" data-a="story">${T("Карточка для сторис")}</button>`;
const CMT = { ...Look.BASE, head: "muffs", top: "tux", cloth: 2, hair: "side", hairc: 1, face: "happy", hand: "mic" }; // комментатор
const standalone = navigator.standalone || matchMedia("(display-mode:standalone)").matches;
// у иконки на айфоне своя память, поэтому перед сохранением в адрес возвращается личная ссылка
async function install() {
  const I = window.PAB_ICON || {};
  if (I.ask && S.me) { const e = I.ask; I.ask = null; try { await e.prompt(); if ((await e.userChoice).outcome === "accepted") { if ($("dlg").open) $("dlg").close(); toast(T("Иконка добавлена на экран")); } return; } catch { /* телефон передумал, показываем подсказку */ } }
  if (S.me || boss()) try { const u = await Store.links.mine(); history.replaceState(null, "", new URL(u).hash); I.pin?.(u); } catch { return toast(T("Нет связи. Попробуй ещё раз")); }
  open(`<div class="row"><img src="icon-180.png" width="72" height="72" alt="" style="border-radius:16px"><h2 class="grow" style="margin:0">${T("Иконка на экран телефона")}</h2></div>${S.me || boss() ? "" : `<p class="mt"><b>${T("Сначала запишись, чтобы иконка открывала твоего персонажа.")}</b></p>`}${I.os === "android" ? "" : `${I.os ? "" : `<h3 class="mt">iPhone, Safari</h3>`}<ol><li>${T("Закрой это окно и нажми «Поделиться» внизу экрана. Нет такой кнопки? Она под тремя точками.")}</li><li>${T("Выбери «На экран „Домой“».")}</li><li>${T("Нажми «Добавить».")}</li></ol>`}${I.os === "ios" ? "" : `${I.os ? "" : `<h3 class="mt">Android, Chrome</h3>`}<p class="mt">${T("Меню с тремя точками, затем «Добавить на главный экран».")}</p>`}<p class="mt">${S.me || boss() ? T("Иконка сразу откроет сайт под твоим персонажем.") + " " : ""}${T("Если сайт открыт внутри Telegram или Инстаграма, сначала открой его в Safari или Chrome по своей личной ссылке.")}</p>`);
}
let card = null; // {url, file}
const whenText = short => { const t = new Date(S.game.starts_at || "2026-12-26T16:30:00+04:00"); let s = t.toLocaleString(T.locale, { ...(short ? {} : { weekday: "long", hour: "2-digit", minute: "2-digit" }), day: "numeric", month: "long", timeZone: "Asia/Tbilisi" }).replace(/ (в|at) /, ", "); if (T.lang === "ka") for (const [k, v] of Object.entries(PAB_KA.dates)) s = s.replace(k, v); return T.lang === "ka" ? s : s[0].toUpperCase() + s.slice(1); };
async function story() {
  if (!S.me) return;
  open(`<h2>${T("Карточка для сторис")}</h2><p class="soft">${T("Рисую…")}</p>`);
  try {
    const r = await Story.make(S.me, S, whenText(true)); if (!$("dlg").open) return;
    if (card) URL.revokeObjectURL(card.url);
    card = { url: URL.createObjectURL(r.blob), file: r.file };
    const can = !!navigator.canShare?.({ files: [r.file] });
    open(`<h2>${T("Карточка для сторис")}</h2><img class="story" alt="${T("Мой вечер: бары {0}, пиво {1}, штрафы {2}", r.facts.bars, r.facts.beer, r.facts.fines)}" src="${card.url}">${can ? `<button class="big mt" data-a="share">${T("Поделиться")}</button>` : ""}<a class="btn mt ${can ? "" : "big"}" style="width:100%" download="sma-12-pubs.png" href="${card.url}">${T("Сохранить картинку")}</a>`);
  } catch { $("dlg").close(); toast(T("Не получилось")); }
}
let toured = false; Intro.when = () => whenText();
const helloLook = Look.random();
function profile(id, guest, from) {
  const p = S.players.find(x => x.id === id), edit = !!p;
  draft = from || newDraft(id, guest, p);
  open(makerHTML(edit ? T("Имя и персонаж") : T("Новый участник"), edit ? T("Сохранить") : T("Добавить")));
  paintMaker();
}
const newDraft = (id, guest, p) => ({ id: id || null, guest: !!guest, first: p?.first || "", look: { ...(p?.look || (guest ? Look.random() : helloLook)) }, ach: p?.ach || {}, cat: "head" });
const makerHTML = (title, button) => `<h2>${title}</h2>
    <div class="maker"><div id="mk"></div><div><label>${T("Как тебя называть")}<input id="pfirst" maxlength="20" autocomplete="nickname" value="${h(draft.first)}"></label></div></div>
    <div id="mkcats" class="cats"></div><div id="mkcols"></div><div id="mkgrid" class="items"></div>
    <button class="big mt" data-a="psave">${button}</button>`;
// плашка тестового режима: видна на всех экранах
let testMore = false;
function renderTest() {
  $("testbar").hidden = !TestMode.on; document.body.classList.toggle("testing", TestMode.on); if (!TestMode.on) return;
  const l = TestMode.label();
  const next = l && !gate();
  put("testbar", `<div class="in"><p><b>${T("Тест")}.</b> ${T("В настоящую игру ничего не пишется.")}</p><div class="row">${next ? `<button class="yel" data-a="tstep" ${spinning ? "disabled" : ""}>${h(l)}</button>` : ""}<button data-a="tmore" aria-expanded="${testMore}">${testMore ? T("Скрыть") : T("Ещё")}</button><button data-a="toff">${T("Выйти")}</button></div>
    ${testMore ? `<div class="row">${next ? `<button data-a="tall" ${spinning ? "disabled" : ""}>${T("До конца вечера")}</button>` : ""}${S.me ? `<button data-a="tach">${T("Все ачивки мне")}</button><button data-a="tme">${T("Записаться заново")}</button>` : ""}<button data-a="tview">${asFriend ? T("Смотреть как ведущий") : T("Смотреть как друг")}</button><button data-a="tstart">${T("Сначала")}</button></div>` : ""}</div>`);
}
const testReset = () => { toy = null; seenSpin = undefined; spinning = false; skipped = false; saved("test-ach-" + Store.me, "[]"); if ($("dlg").open) $("dlg").close(); };
// первый экран: пока человек не записан, видно только создание персонажа
let skipped = false;
const gate = () => !S.me && !S.away && Store.canWrite && !skipped;
function renderSignup() {
  const on = gate(), box = $("signup");
  box.hidden = !on; $("tabs").hidden = on;
  if (!on) { if (box._l) { box._l = ""; put("signup", ""); draft = null; } return on; }
  if (box._l === T.lang) return on;
  if (box._l) readNames(); else draft = back && !back.id && !back.guest ? back : newDraft(null, false, null);
  back = null; box._l = T.lang;
  put("signup", `<div class="ask"><button style="width:100%" data-a="tour">${T("Что это за поход")}</button>${Store.links && !TestMode.on ? `<details class="mt" ${standalone ? "open" : ""}><summary>${T("Уже есть персонаж?")}</summary><p class="soft">${T("Вставь свою личную ссылку, и он вернётся.")}</p><input id="oldlink" autocomplete="off" aria-label="${T("Личная ссылка")}" placeholder="https://…#me="><button class="mt" style="width:100%" data-a="enter">${T("Войти")}</button></details>` : ""}</div><div>${makerHTML(T("Собери своего персонажа"), T("Я в деле"))}<p class="soft mt">${T(Store.links ? "После записи получишь личную ссылку: по ней попадёшь к своему персонажу с любого телефона." : "Персонаж привяжется к твоему аккаунту Claude. Зайди с ним с любого телефона, и попадёшь сразу сюда.")}</p><button class="mt" style="width:100%" data-a="skip">${T("Пока просто посмотреть")}</button>${boss() && !TestMode.on ? `<button class="mt" style="width:100%" data-a="tstart">${T("Тестовый режим")}</button>` : ""}</div>`);
  paintMaker(); return on;
}
function paintMaker() {
  const d = draft, L = d.look, colFor = { hair: "hairc", beard: "hairc", face: "skin", top: "cloth", bottom: "pantc" }[d.cat];
  put("mk", full(L, 189) + `<button class="sm" data-a="mkrnd">${T("Случайный")}</button>`);
  put("mkcats", Look.CATS.map(([k, n]) => `<button class="sm ${k === d.cat ? "on" : ""}" data-a="mkcat" data-v="${k}">${T(n)}</button>`).join(""));
  put("mkcols", colFor ? `<p class="soft">${T({ hairc: "Цвет волос", skin: "Кожа", cloth: "Цвет свитера", pantc: "Цвет низа" }[colFor])}</p><div class="cols">${Look.COLORS[colFor].map((c, i) => `<button data-a="mkcol" data-k="${colFor}" data-v="${i}" class="${L[colFor] === i ? "on" : ""}" style="background:${c}" aria-label="${T("Цвет {0}", i + 1)}"></button>`).join("")}</div>` : "");
  put("mkgrid", Look.ITEMS[d.cat].map(([k, n, a]) => { const lock = a && !d.ach[a], A = a && Look.ACH.find(x => x.id === a);
    return `<button class="item ${L[d.cat] === k ? "on" : ""} ${lock ? "lock" : ""}" data-a="mkitem" data-v="${k}">${full({ ...L, [d.cat]: k }, 81)}<b>${T(n)}</b>${A ? `<small>${lock ? h(chB(A)) : T("За ачивку")}</small>` : ""}</button>`; }).join(""));
}
function readNames() { if (draft && $("pfirst")) draft.first = $("pfirst").value; return draft; }

// новая ачивка: окно показывается один раз, вещь можно сразу надеть
let muted = false;
function newAch() {
  const me = S?.me; if (!me || spinning || muted || $("dlg").open) return;
  const key = (TestMode.on ? "test-" : "") + "ach-" + me.id; let seen = []; try { seen = JSON.parse(saved(key) || "[]"); } catch {}
  const got = Object.keys(me.ach), a = Look.ACH.find(x => me.ach[x.id] && !seen.includes(x.id));
  const keep = seen.filter(x => got.includes(x)); if (a) keep.push(a.id);
  if (a || keep.length !== seen.length) saved(key, JSON.stringify(keep));
  if (!a) return;
  open(`<div class="prize"><p class="soft">${T("Новая ачивка")}</p><h2>${h(chT(a))}</h2>${full({ ...me.look, [a.cat]: a.item }, 216)}<p>${h(chB(a))}.</p><p><b>${T("Открыта вещь")}: ${T(a.itemName)}</b></p></div><button class="big mt" data-a="wear" data-k="${a.cat}" data-v="${a.item}">${T("Надеть")}</button>`);
}

// ---------- бары ----------
function barInfo(id) {
  const b = S.bar[id]; if (!b) return; const c = S.ch[b.challenge_id], shots = S.players.flatMap(p => p.photos.filter(f => f.bar === id)), i = barNo(b);
  open(`<p class="soft">${b.finish ? T("Финиш, вне счёта.") : b.food ? T("Перерыв на еду, вне счёта.") : b.reserve ? T("Запасной бар") : T("Номер {0} в маршруте", i)}</p><h2>${h(b.name)}</h2>${b.note && !b.food ? `<p>${h(T(b.note))}</p>` : ""}${b.food ? pairsHTML(b) : ""}${b.arrived_at ? `<p>${T("Пришли в {0}", hm(b.arrived_at))}.</p>` : ""}${c && !(spinning && id === S.game.current) ? `<div class="mt">${artImg(c)}</div><p class="mt"><b>${h(chT(c))}</b><br>${h(chB(c))}</p>` : ""}
    <div class="row mt"><a class="btn" href="${gmaps(b)}" target="_blank" rel="noopener">${T("Маршрут в Google Maps")}</a>${S.me && canSwap(b) ? `<button data-a="inew" data-id="${id}">${T("Предложить замену")}</button>` : ""}</div>
    ${shots.length ? `<div class="phs mt">${shots.map(f => `<button class="ph" data-a="pic" data-id="${f.player}" data-f="${f.id}"><img alt="${T("Фото из бара")}" src="${h(Store.url(f.thumb))}"></button>`).join("")}</div>` : ""}
    ${boss() ? `<h3 class="mt">${T("Управление")}</h3><div class="row mt">${id !== S.game.current ? `<button class="go" data-a="goto" data-id="${id}">${T("Идём сюда")}</button>` : ""}${b.reserve || id === S.game.current && b.arrived_at ? "" : `<button data-a="place" data-id="${id}">${T("Мы уже здесь")}</button>`}${b.reserve || b.finish ? "" : `<button data-a="mv" data-id="${id}" data-d="-1">${T("Раньше")}</button><button data-a="mv" data-id="${id}" data-d="1">${T("Позже")}</button>`}${id !== S.game.current ? `<button data-a="bres" data-id="${id}" data-on="${b.reserve ? 0 : 1}">${b.reserve ? T("В маршрут") : T("В запас")}</button>` : ""}<button data-a="bedit" data-id="${id}">${T("Изменить")}</button><button data-a="bdel" data-id="${id}">${T("Удалить")}</button></div>` : ""}`, () => barInfo(id));
}
function barDialog(b) {
  draftBar = b;
  open(`<h2>${b.id ? T("Изменить бар") : b.swap ? T("Новый бар вместо {0}", h(S.bar[b.swap]?.name)) : T("Новый бар")}</h2>${b.link ? `<p><a href="${h(b.link)}" target="_blank" rel="noopener noreferrer">${T("Посмотреть на карте")}</a></p>` : ""}<label>${T("Название")}<input id="bname" maxlength="60" value="${h(b.name)}"></label><label>${T("Заметка")}<input id="bnote" maxlength="200" value="${h(b.note)}"></label>
    <label>${T("Координаты или длинная ссылка Google Maps")}<input id="bpos" value="${b.lat != null ? b.lat.toFixed(6) + ", " + b.lng.toFixed(6) : ""}" placeholder="41.6903, 44.8001"></label><div class="row mt"><button data-a="bpick">${T("Указать на карте")}</button></div>
    ${b.id || b.swap ? "" : `<label class="chk mt"><input type="checkbox" id="bres" ${b.reserve ? "checked" : ""}>${T("Пока в запас")}</label>`}<button class="big mt" data-a="bsave">${T("Сохранить")}</button>`);
}
function readBar() {
  const [lat, lng] = coords($("bpos").value);
  Object.assign(draftBar, { name: $("bname").value, note: $("bnote").value, lat, lng }); if ($("bres")) draftBar.reserve = $("bres").checked;
  return draftBar;
}

// ---------- пульт ----------
function renderDesk() {
  if (!boss()) return;
  const c = S.cur, ch = c && S.ch[c.challenge_id], used = usedCh(), left = onWheel().length;
  const open = [...document.querySelectorAll("#desk details[open]")].map(d => d.id);
  put("desk", `<div><h2>${S.game.finished_at ? T("Вечер закончен") : c ? c.finish ? T("Финиш: {0}", h(c.name)) : c.food ? T("Перерыв на еду: {0}", h(c.name)) : T("Бар {0}: {1}", S.num, h(c.name)) : T("Вечер ещё не начался")}</h2>${mainStep()}${S.ideas.some(i => !i.state) ? `<button class="mt" style="width:100%" data-a="tab" data-id="way">${T("Предложения по барам: {0}", S.ideas.filter(i => !i.state).length)}</button>` : ""}<div class="row mt">
      ${c && !S.game.finished_at && !c.arrived_at && !c.finish && c.challenge_id ? `<button data-a="spin">${T("Перекрутить")}</button>` : ""}${c?.food && c.pairs && !S.game.finished_at ? `<button data-a="draw">${T("Раздать заново")}</button>` : ""}${c && !c.food && !S.game.finished_at ? `<button data-a="assign">${T("Выбрать задание вручную")}</button>` : ""}${c?.arrived_at && !S.game.finished_at ? `<button data-a="unarrive">${T("Отменить «пришли»")}</button>` : ""}${c && !S.game.finished_at && S.next ? `<button data-a="finish">${T("Закончить вечер")}</button>` : ""}${S.game.finished_at ? `<button data-a="unfinish">${T("Вернуть вечер")}</button>` : ""}</div></div>
    ${c && ch ? `<div><h2>${T("Судейство")}: ${spinning ? "…" : h(chT(ch))}</h2><ul class="list">${S.players.map(p => { const r = p.marks[c.id]?.result; return `<li>${av(p)}<div class="t"><b>${h(p.name)}</b><span class="soft">${h(doing(p))}</span></div><button class="sm ${r === "pass" ? "on" : ""}" data-a="mark" data-id="${p.id}" data-r="${r === "pass" ? "" : "pass"}">${T("Зачёт")}</button><button class="sm ${r === "fail" ? "bad" : ""}" data-a="mark" data-id="${p.id}" data-r="${r === "fail" ? "" : "fail"}">${T("Чача")}</button></li>`; }).join("") || `<li>${T("Пока никого нет")}</li>`}</ul></div>` : ""}
    <div><h2>${T("Подготовка")}</h2><label>${T("Где мы сейчас")}<select id="placesel"><option value="">${T("Ещё не начали")}</option>${S.bars.filter(b => !b.reserve).map(b => `<option value="${b.id}" ${b.id === S.game.current ? "selected" : ""}>${barTag(b)} ${h(b.name)}</option>`).join("")}</select></label><button class="go mt" style="width:100%" data-a="place">${T("Поставить группу сюда")}</button><p class="soft mt">${T("Без барабана и по любому порядку, вперёд и назад.")}</p><button class="big mt" data-a="route0">${T("Обнулить маршрут")}</button><p class="soft mt">${T("Группа вернётся к началу, выпавшие задания сбросятся. Участники, фото и отметки останутся.")}</p>
      <button class="bad mt" style="width:100%" data-a="reset">${T("Стереть всё и начать сначала")}</button><p class="soft mt">${T("Сотрутся фото, отметки, штрафы, эфир и ход вечера. Участники, бары и задания останутся. Нажми перед стартом, когда всё настроишь.")}</p></div>
    <div><details id="dch"><summary>${T("Задания: на барабане ещё {0}", left)}</summary><button class="mt" data-a="chadd">${T("Добавить задание")}</button><ul class="list mt">${S.challenges.map(x => `<li><label class="chk"><input type="checkbox" data-c="chen" data-id="${x.id}" ${x.enabled ? "checked" : ""} aria-label="${T("На барабане")}: ${h(chT(x))}"></label><button class="thumb" data-a="chinfo" data-id="${x.id}" aria-label="${h(chT(x))}">${artImg(x)}</button><div class="t"><b>${h(chT(x))}</b><span class="soft">${used.has(x.id) ? T("Уже выпало. ") : ""}${x.pin === "first" ? T("Всегда в первом баре. ") : x.pin === "last" ? T("Всегда на финише. ") : x.pin === "3-4" ? T("В третьем или четвёртом баре. ") : ""}${h(chB(x))}</span></div><button class="sm" data-a="chedit" data-id="${x.id}">${T("Изменить")}</button></li>`).join("")}</ul></details></div>
    <div><details id="dset"><summary>${T("Настройки и репетиция")}</summary><div class="row mt">${Store.links && !TestMode.on ? `<button class="go" data-a="invite">${T("Ссылка для друзей")}</button><button data-a="bosslink">${T("Моя ссылка ведущего")}</button>` : ""}<button data-a="baradd">${T("Добавить бар")}</button><button data-a="guest">${T(Store.links ? "Добавить человека" : "Добавить человека без Claude")}</button><button data-a="when">${T("Время старта и число баров")}</button>${TestMode.on ? "" : `<button class="go" data-a="tstart">${T("Тестовый режим")}</button>`}</div><p class="soft mt">${T("Порядок баров меняется на карте: открой бар и нажми «Раньше» или «Позже».")}</p></details></div>`);
  open.forEach(i => $(i) && ($(i).open = true));
}

// ---------- окна и действия ----------
function open(html, again) { const d = $("dlg"), top = d.open && again ? d.scrollTop : 0; dlgCtx = again || null; d.innerHTML = html + `<button class="mt" style="width:100%" data-a="close">${T("Закрыть")}</button>`; if (!d.open) d.showModal(); d.scrollTop = top; }
$("dlg").addEventListener("click", e => e.target === $("dlg") && $("dlg").close());
$("dlg").addEventListener("close", () => { dlgCtx = null; draft = null; setTimeout(newAch, 400); });
const ask = (q, yes, f) => { open(`<h2>${h(q)}</h2><button class="big bad" data-a="yes">${h(yes)}</button>`); ask.f = f; };
let busy = 0;
async function act(f, ok) { if (busy) return; busy = 1; try { await f(); if (ok) toast(ok); return true; } catch (e) { toast(e.message || T("Не получилось")); } finally { busy = 0; } }
const closing = async (f, ok) => { if (!await act(f, ok)) return false; $("dlg").close(); return true; };
const hashFor = t => window.PAB_ICON?.hash ? window.PAB_ICON.hash : Store.owner && Store.links ? "#host" : t === "desk" ? location.pathname : "#" + t; // у ведущего в адресе всегда host, без ключа
function go(t) { tab = t; stopPlacing(); if ($("dlg").open) $("dlg").close(); try { history.replaceState(null, "", hashFor(t)); sessionStorage.setItem("pab-desk", t === "desk" ? "1" : ""); } catch {} render(); scrollTo(0, Math.min(scrollY, document.querySelector("nav").offsetTop)); }

async function shrink(file, max, q) {
  const u = URL.createObjectURL(file), im = new Image(); im.src = u;
  try { await im.decode(); } catch { throw new Error(T("Этот файл не открывается как фото")); } finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
  const { naturalWidth: w, naturalHeight: g } = im;
  const k = Math.min(1, max / Math.max(w, g)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(g * k);
  c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
  return new Promise((r, j) => c.toBlob(b => b ? r(b) : j(new Error(T("Не получилось сжать фото"))), "image/jpeg", q));
}
let fileFor; $("file").addEventListener("change", async () => {
  const f = $("file").files[0], w = fileFor; $("file").value = ""; if (!f || !w) return;
  toast(T("Загружаю фото…"));
  act(async () => { const [a, b] = await Promise.all([shrink(f, 1400, .8), shrink(f, 420, .75)]); await Store.photo(w.id, w.bar, a, b); }, S.bar[w.bar]?.food ? T("Фото добавлено") : T("Есть! Стакан засчитан"));
});
const A = {
  lang: d => setLang(d.id),
  tab: d => go(d.id), close: () => $("dlg").close(), yes: () => { const f = ask.f; $("dlg").close(); f(); },
  join: () => { skipped = false; render(); scrollTo(0, 0); }, skip: () => { skipped = true; render(); scrollTo(0, 0); }, guest: () => profile(null, true), edit: d => profile(d.id),
  mkcat: d => { draft.cat = d.v; paintMaker(); }, mkcol: d => { draft.look[d.k] = +d.v; paintMaker(); }, mkrnd: () => { draft.look = Look.random(); paintMaker(); },
  mkitem: d => { const a = Look.ITEMS[draft.cat].find(x => x[0] === d.v)[2]; if (a && !draft.ach[a]) return toast(T("Откроется за ачивку: {0}", chB(Look.ACH.find(x => x.id === a)))); draft.look[draft.cat] = d.v; paintMaker(); },
  story: () => story(), install: () => install(), share: () => navigator.share({ files: [card.file] }).catch(e => { if (e.name !== "AbortError") toast(T("Не получилось")); }),
  psave: () => { const { id, guest, first, look } = readNames(), d = { first, look }; closing(() => id ? Store.profile(id, d) : guest ? Store.addGuest(d) : Store.join(d), id ? T("Сохранено") : guest ? T("Участник добавлен") : T("Ты в составе!")).then(saved => { if (saved && !id && !guest && Store.links && !TestMode.on) A.mylink({ id: Store.me }); }); },
  mylink: d => act(async () => { const u = await Store.links.of(d.id), own = d.id === Store.me; if (own) window.PAB_ICON?.pin(u); linkDialog(own ? T("Твоя личная ссылка") : T("Личная ссылка: {0}", S.players.find(p => p.id === d.id)?.name), own ? T("Сохрани её себе, например в «Избранное» в Telegram. По ней ты вернёшься к своему персонажу с любого телефона. Другим не отправляй: кто её откроет, будет играть за тебя.") : T("Отправь её только этому человеку: по ней он попадёт к своему персонажу."), u, own && !standalone); }),
  bosslink: () => act(async () => linkDialog(T("Моя ссылка ведущего"), T("Открывает «Пульт» на любом устройстве. Никому её не отправляй."), await Store.links.mine())),
  invite: () => act(async () => linkDialog(T("Ссылка для друзей"), T("Отправь её в общий чат. Каждый откроет, создаст персонажа и появится на карте."), await Store.links.invite())),
  copy: async () => { const i = $("mylink"); try { await navigator.clipboard.writeText(i.value); } catch { i.select(); document.execCommand("copy"); } $("copied").textContent = T("Скопировано"); },
  share: () => navigator.share({ title: T("12 баров СМА"), url: $("mylink").value }).catch(() => {}),
  wear: d => closing(() => Store.profile(S.me.id, { look: { ...S.me.look, [d.k]: d.v } }), T("Обновка на тебе")),
  hang: d => act(() => Store.hang(d.id, d.on === "1")), gift: d => act(() => Store.gift(d.id, d.v, d.on === "1").then(() => { if (d.on !== "1" && S.players.find(p => p.id === d.id)?.ach[d.v]) toast(T("Эта ачивка заработана, забрать нельзя")); })),
  tstart: () => { testReset(); asFriend = false; tab = "now"; TestMode.start(); scrollTo(0, 0); },
  toff: () => { testReset(); tab = "now"; TestMode.stop(); scrollTo(0, 0); },
  tstep: () => { if (!spinning) act(async () => { if (tab !== "now") go("now"); await TestMode.step(); if (spinning) $("play").scrollIntoView({ block: "center" }); }); }, tall: () => act(() => TestMode.all()),
  tview: () => { asFriend = !asFriend; render(); toast(asFriend ? T("Так приложение видят друзья") : T("Снова пульт ведущего")); },
  tme: () => act(async () => { const id = Store.me; testReset(); await Store.playerDelete(id); scrollTo(0, 0); }),
  tach: () => act(async () => { muted = true; try { for (const a of Look.ACH) await Store.gift(S.me.id, a.id, true); } finally { muted = false; } saved("test-ach-" + S.me.id, JSON.stringify(Look.ACH.map(a => a.id))); A.edit({ id: S.me.id }); }),
  tmore: () => { testMore = !testMore; render(); },
  us: () => startPlacing("us", T("Нажми на бар или на любую точку, где сейчас компания")), unaim: stopPlacing,
  fit: () => map.fitBounds(S.bars.filter(b => !b.reserve).map(b => [b.lat, b.lng]), { paddingTopLeft: [28, 64], paddingBottomRight: [28, 28] }),
  crew: toCrew, chinfo: d => { if (!spinning) chInfo(d.id); }, person: d => person(d.id), pic: d => pic(d.id, d.f), bar: d => barInfo(d.id),
  picdel: d => ask(T("Удалить это фото?"), T("Удалить"), () => act(() => Store.photoDelete(S.players.find(p => p.id === d.id).photos.find(f => f.id === d.f)), T("Фото удалено"))),
  pdel: d => ask(T("Удалить участника {0} со всеми отметками?", [...S.players, ...S.archive].find(p => p.id === d.id)?.name), T("Удалить"), () => act(() => Store.playerDelete(d.id), T("Участник удалён"))),
  shot: d => act(() => Store.shot(d.id, S.cur.id), T("Штраф закрыт")),
  photo: d => { if (!Store.canPhoto) return toast(T("Загружать фото могут только приглашённые редакторы")); fileFor = { id: d.id, bar: S.cur.id }; $("file").click(); },
  status: d => act(() => Store.status(d.id, S.players.find(p => p.id === d.id).status === d.s ? "" : d.s)),
  goto: d => { $("dlg").close(); const f = () => act(() => Store.goto(d.id)); S.cur && !S.cur.arrived_at && d.id !== S.cur.id ? ask(T("В бар {0} ещё не пришли. Пропустить его?", S.cur.name), T("Пропустить"), f) : f(); },
  toy: () => toySpin(), draw: () => drawDialog(),
  drawgo: () => closing(() => Store.pairs([...document.querySelectorAll("[data-pair]:checked")].map(e => e.dataset.pair)), T("Готово, все видят, кому покупать")),
  spin: () => { if (!spinning) act(async () => { if (tab !== "now") go("now"); await Store.spin(); $("play").scrollIntoView({ block: "center" }); }); },
  arrive: () => act(() => Store.arrive(true)), unarrive: () => act(() => Store.arrive(false)),
  finish: () => ask(T("Закончить вечер?"), T("Закончить"), () => act(() => Store.finish(true))), unfinish: () => act(() => Store.finish(false)),
  mark: d => act(() => Store.mark(d.id, S.cur.id, d.r || null)),
  assign: () => { const used = new Set(S.bars.map(b => b.challenge_id)); open(`<h2>${T("Задание для {0}", h(S.cur.name))}</h2><ul class="list">${S.challenges.filter(c => !used.has(c.id)).map(c => `<li><div class="t"><b>${h(chT(c))}</b><span class="soft">${h(chB(c))}</span></div><button class="sm" data-a="setch" data-id="${c.id}">${T("Выбрать")}</button></li>`).join("")}</ul>${S.cur.challenge_id ? `<button data-a="setch" data-id="">${T("Снять задание")}</button>` : ""}`); },
  setch: d => closing(() => Store.assign(d.id || null)),
  inew: d => ideaDialog(d.id), isave: () => { const d = { bar: $("ibar").value, name: $("iname").value, link: $("ilink").value, why: $("iwhy").value }; closing(() => Store.idea(d), T("Предложение отправлено")); },
  vote: d => act(() => Store.vote(d.k, d.on === "1")), idrop: d => act(() => Store.ideaDrop(ideaBy(d.k))), ino: d => act(() => Store.ideaState(ideaBy(d.k), "no")), iyes: d => takeIdea(ideaBy(d.k)),
  tour: () => Intro.open(),
  enter: () => { const m = $("oldlink").value.match(/#(me|host|admin)=[0-9a-f]{32,128}/); if (!m) return toast(T("Это не личная ссылка. Она длинная, с #me= в середине.")); if (location.hash === m[0]) location.reload(); else location.hash = m[0]; },
  arch: d => { const f = () => act(() => Store.archive(d.id, d.on === "1"), d.on === "1" ? T("Участник в архиве") : T("Участник вернулся")).then(() => d.on === "1" && $("dlg").open && $("dlg").close()); f(); },
  pwipe: d => ask(T("Стереть у {0} все отметки, штрафы и фото?", S.players.find(p => p.id === d.id)?.name), T("Стереть"), () => act(() => Store.wipe(d.id), T("Стёрто"))),
  evdel: d => act(() => Store.hide(d.k, +d.at)),
  route0: () => ask(T("Обнулить маршрут? Группа вернётся к началу, участники и фото останутся."), T("Обнулить"), () => act(() => Store.place(null), T("Маршрут обнулён"))),
  place: d => { const id = (d.id ?? $("placesel").value) || null, L = S.bars.filter(b => !b.reserve), i = L.findIndex(b => b.id === id), lost = L.filter((b, k) => (id === null || k > i) && (b.challenge_id || b.pairs)); $("dlg").close();
    const f = () => act(() => Store.place(id), id ? T("Группа теперь здесь: {0}", S.bar[id].name) : T("Вечер снова не начат")); lost.length ? ask(T("Вернуться назад? Задания дальше по маршруту сбросятся: {0}.", lost.map(b => b.name).join(", ")), T("Вернуться"), f) : f(); },
  baradd: () => barDialog({ name: "", note: "", lat: null, lng: null, reserve: true }), bedit: d => barDialog({ ...S.bar[d.id] }),
  bpick: () => { readBar(); startPlacing("bar", T("Нажми на карту там, где бар")); }, bsave: () => { const b = readBar(); if (b.lat == null) return toast(T("Поставь точку на карте или вставь координаты")); closing(() => b.swap ? Store.barSwap(b.swap, b, ideaBy(b.idea)) : Store.barSave(b), b.swap ? T("Маршрут обновлён") : T("Бар сохранён")); },
  mv: d => act(() => Store.barMove(d.id, +d.d)), bres: d => act(() => Store.barReserve(d.id, d.on === "1")),
  bdel: d => ask(T("Удалить бар {0}?", S.bar[d.id].name), T("Удалить"), () => act(() => Store.barDelete(d.id))),
  chadd: () => chDialog({ title: "", body: "" }), chedit: d => chDialog(S.ch[d.id]),
  chsave: d => closing(() => Store.chSave({ id: d.id || null, title: $("ctitle").value, body: $("cbody").value, title_en: $("ctitleen").value, body_en: $("cbodyen").value, title_ka: $("ctitleka").value, body_ka: $("cbodyka").value, pin: $("cpin").value }), T("Задание сохранено")), chdel: d => closing(() => Store.chDelete(d.id)),
  say: () => open(`<h2>${T("Сказать в эфир")}</h2><label>${T("Реплика")}<textarea id="stext" rows="3" maxlength="240"></textarea></label><button class="big mt" data-a="saysend">${T("В эфир")}</button>`), saysend: () => closing(() => Store.say($("stext").value)), saydel: d => act(() => Store.sayDelete(d.id)),
  cm: () => { cm.on = !cm.on; saved("cm", cm.on ? "1" : "0"); cm.next = 0; render(); if (cm.on) { toast(T("Claude у микрофона. Держи эту страницу открытой")); commentate(); } },
  voice: () => { voiceOn = !voiceOn; voiceFrom = Date.now(); if (!voiceOn) tts.stop(); render(); if (voiceOn) toast(T("Буду читать новые реплики вслух")); },
  when: () => { const t = new Date(S.game.starts_at), z = new Date(t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); open(`<h2>${T("Старт и число баров")}</h2><label>${T("Старт")}<input type="datetime-local" id="wstart" value="${z}"></label><label>${T("Сколько баров проходим")}<input type="number" id="wtotal" min="1" max="40" value="${S.game.total}"></label><button class="big mt" data-a="wsave">${T("Сохранить")}</button>`); },
  wsave: () => { const t = new Date($("wstart").value), n = +$("wtotal").value; if (isNaN(t) || !(n >= 1 && n <= 40)) return toast(T("Проверь дату и число баров")); closing(() => Store.settings({ starts_at: t.toISOString(), total: Math.round(n) }), T("Сохранено")); },
  reset: () => ask(T("Стереть у всех фото, отметки, штрафы и эфир? Вернуть их будет нельзя. Участники, бары и задания останутся."), T("Стереть"), () => act(() => Store.reset(), T("Готово, можно начинать заново"))),
};
function linkDialog(title, text, u, icon) { open(`<h2>${h(title)}</h2><p>${h(text)}</p><input id="mylink" class="mt" readonly value="${h(u)}" aria-label="${h(title)}"><div class="row mt"><button class="go grow" data-a="copy">${T("Скопировать")}</button>${navigator.share ? `<button class="grow" data-a="share">${T("Поделиться")}</button>` : ""}</div><p id="copied" class="soft mt" role="status"></p>${icon ? `<div class="hello icon mt"><img src="icon-180.png" width="64" height="64" alt=""><div><h3>${T("Сделай иконку на телефоне")}</h3><p>${T("Одно нажатие, и ты сразу под своим персонажем. Ссылку искать не придётся.")}</p></div></div><button class="big mt" data-a="install">${T("Добавить иконку")}</button>` : ""}`); }
function chDialog(c) {
  open(`<h2>${T(c.id ? "Изменить задание" : "Новое задание")}</h2><label>${T("Название на барабане")}<input id="ctitle" maxlength="18" value="${h(c.title)}"></label><label>${T("Что делать и за что штраф")}<textarea id="cbody" rows="4" maxlength="300">${h(c.body)}</textarea></label>
    <label>${T("Название по-английски")}<input id="ctitleen" maxlength="18" value="${h(c.title_en)}"></label><label>${T("Текст по-английски")}<textarea id="cbodyen" rows="4" maxlength="300">${h(c.body_en)}</textarea></label><label>${T("Название по-грузински")}<input id="ctitleka" maxlength="18" value="${h(c.title_ka)}"></label><label>${T("Текст по-грузински")}<textarea id="cbodyka" rows="4" maxlength="300">${h(c.body_ka)}</textarea></label><p class="soft">${T("Без перевода в английской версии будет русский текст.")}</p>
    <label>${T("Когда выпадает")}<select id="cpin">${[["", "На барабане"], ["first", "Всегда в первом баре"], ["3-4", "В третьем или четвёртом баре"], ["last", "Всегда на финише"]].map(([v, t]) => `<option value="${v}" ${(c.pin || "") === v ? "selected" : ""}>${T(t)}</option>`).join("")}</select></label>
    <button class="big mt" data-a="chsave" data-id="${c.id || ""}">${T("Сохранить")}</button>${c.id ? `<button class="mt" data-a="chdel" data-id="${c.id}">${T("Удалить задание")}</button>` : ""}`);
}
document.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) A[b.dataset.a]?.(b.dataset); });
document.addEventListener("change", e => { const d = e.target.dataset; if (d.c === "chen") act(() => Store.chEnable(d.id, e.target.checked)); });

// ---------- общий рендер ----------
function glasses() {
  const n = S.game.total; $("glasses").style.setProperty("--n", Math.min(n, 12));
  put("glasses", Array.from({ length: n }, (_, i) => { const full = i < S.doneCount && !(S.cur && !S.cur.out && !S.cur.done_at && i >= S.num - 1), cur = !full && S.cur && !S.cur.out && i === S.num - 1;
    return `<svg viewBox="0 0 30 40"><path d="M4 7h18l-2 31H6z" fill="${full ? "#ffd035" : "#ffffff26"}"/>${cur ? `<path d="M5 22h16l-1 16H6z" fill="#ffd035"/>` : ""}<path d="M22 13h4q3 0 3 4v6q0 5-7 5" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M4 7h18l-2 31H6z" fill="none" stroke="#fff" stroke-width="2.4"/>${full ? `<path d="M2 8q0-5 5-5 2-3 6-2 4-1 6 2 5 0 5 5 0 3-4 3H6q-4 0-4-3z" fill="#fff"/>` : ""}</svg>`; }).join(""));
  $("glasses").setAttribute("aria-label", T("Пройдено баров: {0} из {1}", S.doneCount, n));
}
function setLang(l) {
  if (l) { T.set(l); saved("lang", l); }
  document.documentElement.lang = T.lang; document.title = T("12 баров СМА");
  document.querySelectorAll("[data-t]").forEach(e => { e.textContent = T(e.dataset.t); });
  document.querySelectorAll("[data-tl]").forEach(e => e.setAttribute("aria-label", T(e.dataset.tl)));
  document.querySelectorAll("#lang button").forEach(b => b.setAttribute("aria-pressed", b.dataset.id === T.lang));
  if (!l) return;
  $("toast").textContent = ""; $("toast").classList.remove("show");
  if ($("dlg").open && !dlgCtx) $("dlg").close();
  if (map) { document.querySelector(".leaflet-control-zoom-in").title = T("Ближе"); document.querySelector(".leaflet-control-zoom-out").title = T("Дальше"); }
  streetNames?.();
  if (S?.cur?.spin && !spinning) drawWheel(S.cur.spin.sectors);
  Intro.relang();
  render();
}
function render() {
  S = Store.state;
  const err = Store.error;
  $("load").hidden = !err && !!S; if (err) $("load").textContent = T(err); if (!S) return;
  if (!S.bars.length) { $("load").hidden = false; $("load").textContent = T("Маршрут ещё не загружен."); }
  if (tab === "desk" && !boss()) tab = "now";
  EV = Commentator.events(S);
  const t = new Date(S.game.starts_at || "2026-12-26T16:30:00+04:00"); let s = t.toLocaleString(T.locale, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tbilisi" }).replace(/ (в|at) /, ", "); if (T.lang === "ka") for (const [k, v] of Object.entries(PAB_KA.dates)) s = s.replace(k, v);
  $("when").textContent = T.lang === "ka" ? s : s[0].toUpperCase() + s.slice(1);
  put("tabs", TABS.filter(x => x[0] !== "desk" || boss()).map(([k, n]) => `<button data-a="tab" data-id="${k}" ${k === tab ? 'aria-current="page"' : ""}>${T(n)}</button>`).join(""));
  if (!toured && gate() && !boss() && !TestMode.on) { toured = true; if (!saved("intro")) Intro.open(() => saved("intro", "1")); }
  put("hostbar", boss() ? `<div class="in"><b>★ ${T("Режим ведущего")}</b><button data-a="tab" data-id="desk">${T("Пульт")}</button></div>` : ""); document.body.classList.toggle("host", boss());
  const signing = renderSignup(); renderTest();
  for (const [k] of TABS) $(k).hidden = signing || k !== tab;
  glasses(); if (signing) return; wheel(); if (spinning) renderTest(); // кнопка шага гаснет, пока крутится
  ({ now: renderNow, way: renderWay, live: renderLive, people: renderPeople, desk: renderDesk })[tab]();
  if (dlgCtx && $("dlg").open) dlgCtx();
  if (back) { const d = back; back = null; if (!$("dlg").open) profile(d.id, d.guest, d); }
  newAch();
}
const hash = location.hash.slice(1); if (TABS.some(t => t[0] === hash)) tab = hash; // «Пульт» в адресе не виден: открывает его только секретная ссылка ведущего
if (hash === "desk") history.replaceState(null, "", location.pathname);
try { if ((!hash || hash === "host") && sessionStorage.getItem("pab-desk")) tab = "desk"; } catch {}
window.claude?.hot?.snapshot?.(() => ({ tab, draft: readNames() }));
window.claude?.hot?.ready?.(d => { if (TABS.some(t => t[0] === d?.tab)) { tab = d.tab; render(); } back = d?.draft; });
setLang();
Store.onChange(render);
Store.start().then(async () => {
  if (Store.owner && Store.links) history.replaceState(null, "", hashFor(tab));
  render();
  if (!window.claude?.use || !Store.me) return;
  claude.use("tts").then(t => { tts = t; render(); }).catch(() => {});
  if (boss()) claude.use("sample").then(s => { cm.sample = s; cm.on = !!s && saved("cm") === "1"; render(); }).catch(() => {});
});
}
