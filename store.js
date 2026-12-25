// Данные игры в базе артефакта. Экраны знают только про Store.state и методы ниже,
// поэтому переезд на свой сайт с Supabase меняет один этот файл.
//
// game/main           {starts_at,total,current,finished_at,spot:{lat,lng,bar,at}}   пишет только владелец; spot: где компания, ставится руками
// bars/<id>           {finish: точка финиша, food: перерыв на еду с pairs:[[кто покупает, кому]] и pairs_at (обе точки вне счёта), name,lat,lng,note,pos,reserve,goto_at,arrived_at,done_at,challenge_id,challenge_at,spin, crew:[кто был в баре]}
// challenges/<id>     {title,body,title_en,body_en,title_ka,body_ka,classic,enabled,pin,n}
// judge/<участник>    {r:{<бар>:{r:"pass"|"fail"|null,at}}, gifts:{<ачивка>:время|null}}   gifts: выдано ведущим
// says/<id>           {text,at}
// comments/<бар|all>  {<ключ события>: {ru,en}}, реплики Claude
// players/<участник>  {first,last,name,look,hang,hang_at,status,lat,lng,loc_at,created_at,arr:{бар:время},shot:{бар:время},photos:{id:{bar,full,thumb,at}},
//                     ideas:{id:{bar: что заменить, name, link, why, at, state: null|"yes"|"no"}}, votes:{"<участник>/<идея>":true}}
//                     пишет сам участник или владелец; g_... заводит владелец для тех, кто без Claude
{
  const now = () => new Date().toISOString();
  const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(16).padStart(2, "0")).join(""); // randomUUID нет на адресе без https
  const live = { game: null, bars: {}, challenges: {}, players: {}, judge: {}, says: {}, comments: {} };
  let raw = live; // в тестовом режиме это копия в памяти, live продолжает слушать базу
  const ready = new Set(), subs = new Set();
  let db, assets, user;
  const Store = { state: null, me: null, owner: false, canWrite: false, error: "" };

  function build() {
    const g = raw.game || {}, list = o => Object.entries(o).map(([id, d]) => ({ id, ...d }));
    const S = { game: { total: 12, ...g } };
    S.bars = list(raw.bars).map(b => ({ ...b, out: !!(b.finish || b.food) })).sort((a, b) => (!!a.reserve - !!b.reserve) || (!!a.finish - !!b.finish) || a.pos - b.pos || (a.id < b.id ? -1 : 1));
    S.fin = S.bars.find(b => b.finish && !b.reserve); // финиш: точка после последнего бара, в счёт не идёт
    S.bar = Object.fromEntries(S.bars.map(b => [b.id, b]));
    S.challenges = list(raw.challenges).sort((a, b) => a.n - b.n);
    S.ch = Object.fromEntries(S.challenges.map(c => [c.id, c]));
    S.players = list(raw.players).filter(p => p.name).map(p => {
      const res = raw.judge[p.id]?.r || {}, marks = {};
      const photos = Object.entries(p.photos || {}).filter(([, f]) => f).map(([id, f]) => ({ id, ...f, player: p.id }));
      for (const b of S.bars) {
        const here = b.id === g.current && !b.done_at && p.hang !== false, a = p.arr?.[b.id] || (b.arrived_at && (here || b.crew?.includes(p.id)) ? b.arrived_at : undefined), r = res[b.id], n = photos.filter(f => f.bar === b.id).length;
        if (a || r?.r || n) marks[b.id] = { fin: b.out, arrived_at: a, result: r?.r || null, result_at: r?.at, shot_at: r?.r === "fail" && p.shot?.[b.id] > r.at ? p.shot[b.id] : null, photos: n };
      }
      return { ...p, first: p.first || p.name, photos, marks };
    }).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
    S.archive = S.players.filter(p => p.archived); S.players = S.players.filter(p => !p.archived); // архив видит только ведущий, данные целы
    S.away = S.archive.some(p => p.id === Store.me);
    for (const p of [...S.players, ...S.archive]) {
      p.short = p.first;
      p.ach = Look.earned(p, S.players, raw.judge[p.id]?.gifts);
      p.look = Look.clean(p.look, p.ach);
    }
    // где компания: последнее из «пришли в бар» и точки, поставленной вручную
    const spots = S.bars.filter(b => b.arrived_at).map(b => ({ bar: b.id, at: b.arrived_at }));
    if (g.spot?.at) spots.push(g.spot);
    S.here = spots.sort((a, b) => a.at < b.at ? 1 : -1)[0] || null;
    if (S.here?.bar) { const b = S.bar[S.here.bar]; S.here = b ? { ...S.here, lat: b.lat, lng: b.lng, bar: b } : g.spot?.at && g.spot.bar !== S.here.bar && !g.spot.bar ? g.spot : null; }
    S.says = list(raw.says);
    S.comments = Object.assign({}, ...Object.values(raw.comments));
    S.cur = S.bar[g.current] || null;
    S.moving = !!S.cur && !S.cur.arrived_at && !(S.here && S.here.at > S.cur.goto_at);
    S.started = !!(S.here || S.cur);
    S.hanging = S.players.filter(p => p.hang !== false); // группа ходит вся вместе, выпадает только тот, кто нажал «Домой»
    S.doneCount = S.bars.filter(b => b.done_at && !b.out).length;
    S.num = S.bars.filter(b => b.done_at && !b.out && b.id !== g.current).length + (S.cur && !S.cur.out ? 1 : 0);
    S.next = S.cur?.finish ? null : (S.num < S.game.total && S.bars.find(b => !b.reserve && !b.finish && !b.done_at && b.id !== g.current)) || (S.fin?.done_at ? null : S.fin) || null;
    S.drunk = p => Object.values(p.marks).filter(m => m.photos && !m.fin).length;
    S.fines = p => Object.values(p.marks).filter(m => m.result === "fail").length;
    // предложения участников по замене баров; решает ведущий
    S.ideas = S.players.flatMap(p => Object.entries(p.ideas || {}).filter(([, i]) => i?.name).map(([id, i]) => ({ ...i, id, by: p, key: p.id + "/" + id })))
      .map(i => ({ ...i, votes: S.players.filter(p => p.votes?.[i.key]) })).sort((a, b) => b.votes.length - a.votes.length || (a.at < b.at ? -1 : 1));
    S.me = S.players.find(p => p.id === Store.me) || null;
    Store.state = S;
    subs.forEach(f => f());
  }
  let t; const soon = () => { clearTimeout(t); t = setTimeout(() => ready.size === 7 && !Store.test && build(), 20); };

  const say = e => ({
    quota_exceeded: T("Место в базе закончилось. Удали лишние фото"),
    resource_exhausted: T("Слишком часто. Подожди пару секунд"),
    invalid_argument: T("Нет прав на это действие"),
    revoked: T("Доступ к игре закрыт. Обнови страницу"),
  })[e?.code] || (e?.code ? T("Нет связи. Попробуй ещё раз") : e?.message || T("Что-то пошло не так"));
  // тестовая база: пишет только в копию raw
  const isO = v => v && typeof v === "object" && !Array.isArray(v);
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isO(b[k]) && isO(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };
  const memory = path => {
    const [c, id] = path.split("/"), to = v => { if (c === "game") raw.game = v; else { raw[c] = { ...raw[c] }; if (v === undefined) delete raw[c][id]; else raw[c][id] = v; } build(); };
    return { set: async d => to(d), update: async d => to(merge(c === "game" ? raw.game : raw[c][id], d)), delete: async () => to(undefined) };
  };
  const doc = path => Store.test ? memory(path) : db.doc(path);
  // записи в один документ идут строго по очереди
  const queue = {};
  function run(path, fn) {
    const p = (queue[path] || Promise.resolve()).catch(() => {}).then(async () => {
      try { return await fn(doc(path)); }
      catch (e) {
        if (e?.code !== "unavailable") throw new Error(say(e));
        await new Promise(r => setTimeout(r, 600 + Math.random() * 900));
        try { return await fn(doc(path)); } catch (e2) { throw new Error(say(e2)); }
      }
    });
    queue[path] = p; return p;
  }
  const upd = (path, d) => run(path, r => r.update(d)), set = (path, d) => run(path, r => r.set(d)), del = path => run(path, r => r.delete());
  const need = (v, m) => { if (!v) throw new Error(m); };
  const pick = a => a[crypto.getRandomValues(new Uint32Array(1))[0] % a.length];
  const names = (first, self) => {
    first = String(first || "").replace(/\s+/g, " ").trim();
    need(first && first.length <= 20, T("Имя должно быть от 1 до 20 символов"));
    const n = first;
    need(!Store.state.players.some(p => p.id !== self && p.name.toLowerCase() === n.toLowerCase()), T("Имя «{0}» уже занято", n));
    return { first, name: n };
  };
  const fresh = (d, self) => ({ ...names(d.first, self), look: d.look, status: "", hang: null, created_at: now(), arr: {}, shot: {}, photos: {} });

  const blank = { goto_at: null, arrived_at: null, done_at: null, challenge_id: null, challenge_at: null, spin: null, crew: null }, noPairs = { pairs: null, pairs_at: null };

  // у человека остаются имя, персонаж и предложения; отметки, фото и статус стираются
  async function clean(p) {
    for (const f of p.photos) if (!Store.test) for (const a of [f.full, f.thumb]) assets?.delete(a).catch(() => {});
    await set("players/" + p.id, { ...raw.players[p.id], status: "", hang: null, hang_at: null, arr: {}, shot: {}, photos: {}, lat: null, lng: null, loc_at: null });
  }

  Object.assign(Store, {
    onChange: f => subs.add(f),
    async start() {
      if (!window.claude?.use) { Store.error = "Открой эту страницу на claude.ai"; return; }
      [db, assets, user] = await Promise.all(["db", "assets", "user"].map(n => claude.use(n).catch(() => null)));
      if (!db) { Store.error = claude.site ? "Открой игру по ссылке, которую прислал Никита" : "Чтобы попасть в игру, войди в Claude и открой ссылку ещё раз"; subs.forEach(f => f()); return; }
      Store.me = (await user?.id()) || null;
      Store.owner = (await user?.isOwner()) ?? false;
      Store.canWrite = !!Store.me && (Store.owner || (await user?.can("data.write")) !== false);
      Store.canPhoto = !!assets;
      Store.links = claude.site ? await claude.use("links") : null; // на сайте вход по личным ссылкам, в артефакте по аккаунту Claude
      const fail = e => { Store.error = say(e); subs.forEach(f => f()); };
      const slow = setTimeout(() => { if (!Store.state) { Store.error = "Данные пока не загрузились. Проверь интернет, страница ждёт связи"; subs.forEach(f => f()); } }, 10000);
      db.doc("game/main").onSnapshot(s => { live.game = s.exists ? s.data() : null; ready.add("game"); soon(); }, fail);
      for (const c of ["bars", "challenges", "players", "judge", "says", "comments"])
        db.collection(c).onSnapshot(s => {
          live[c] = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
          ready.add(c); clearTimeout(slow); Store.error = ""; soon();
        }, fail);
    },

    // players: боты; null возвращает к настоящей игре
    sandbox(players) {
      Store.test = !!players;
            raw = players ? { game: { ...live.game, current: null, finished_at: null, spot: null }, bars: Object.fromEntries(Object.entries(live.bars).map(([id, b]) => [id, { ...b, ...blank, ...(b.food ? noPairs : {}) }])), challenges: { ...live.challenges }, players, judge: {}, says: {}, comments: {} } : live;
      build();
    },
    testPhoto: (id, bar, url) => upd("players/" + id, { photos: { [rid()]: { bar, full: url, thumb: url, at: now() } } }),

    // ---- участник (id: кто; владелец может действовать за других) ----
    async join(d) { return set("players/" + Store.me, fresh(d, Store.me)); },
    async addGuest(d) { return set("players/g_" + rid(), fresh(d)); },
    async profile(id, d) { return upd("players/" + id, d.first != null ? { ...d, ...names(d.first, id) } : d); },
    hang: (id, on) => upd("players/" + id, { hang: on, hang_at: now(), lat: null, lng: null, loc_at: null }),
    status: (id, status) => upd("players/" + id, { status: String(status).trim().slice(0, 40), status_at: now() }),
    checkin(id, bar, on = true) {
      const b = Store.state.bar[bar];
      return upd("players/" + id, { arr: { [bar]: on ? now() : null }, ...(on ? { hang: true, hang_at: now(), lat: b.lat, lng: b.lng, loc_at: now() } : {}) });
    },
    async idea(d) {
      const mine = Store.state.ideas.filter(i => i.by.id === Store.me && !i.state), clean = (v, n) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n), name = clean(d.name, 60), link = clean(d.link, 400);
      need(Store.state.me, T("Сначала запишись")); need(name, T("Как называется бар?")); need(!link || /^https:\/\/[^\s"<>]+$/.test(link), T("Ссылка должна начинаться с https://")); need(mine.length < 5, T("Хватит пяти предложений. Убери лишнее"));
      const id = rid(); return upd("players/" + Store.me, { ideas: { [id]: { bar: d.bar, name, link, why: clean(d.why, 160), at: now(), state: null } }, votes: { [Store.me + "/" + id]: true } });
    },
    ideaDrop: i => upd("players/" + i.by.id, { ideas: { [i.id]: null } }),
    vote: (key, on) => upd("players/" + Store.me, { votes: { [key]: on ? true : null } }),
    shot: (id, bar) => upd("players/" + id, { shot: { [bar]: now() } }),
    async photo(id, bar, full, thumb) {
      need(assets, T("Загружать фото могут только приглашённые редакторы"));
      const p = Store.state.players.find(x => x.id === id), b = Store.state.bar[bar];
      need(p.photos.filter(f => f.bar === bar).length < 4, T("Хватит 4 фото на бар. Удали лишнее"));
      let a, c;
      try { [a, c] = await Promise.all([full, thumb].map(f => Store.test ? { id: URL.createObjectURL(f) } : assets.upload(f))); }
      catch (e) { throw new Error(e?.code === "unsupported_type" ? e.message : say(e)); }
      const at = now();
      await upd("players/" + id, { photos: { [rid()]: { bar, full: a.id, thumb: c.id, at } }, ...(p.arr?.[bar] ? {} : { arr: { [bar]: at }, hang: true, hang_at: at, lat: b.lat, lng: b.lng, loc_at: at }) });
    },
    async photoDelete(f) {
      await upd("players/" + f.player, { photos: { [f.id]: null } });
      if (!Store.test) for (const a of [f.full, f.thumb]) assets?.delete(a).catch(() => {});
    },
    url: id => /^(blob:|data:image\/)/.test(id) && Store.test ? id : assets?.url ? assets.url(id, () => Store.state && build()) : "/_blob/" + encodeURIComponent(id),

    // ---- ведущий ----
    // ведущий сам выбирает, где группа, без барабана и по порядку: бары до этого места пройдены, после него чистые; null: ещё не начали
    async place(id) {
      const S = Store.state, L = S.bars.filter(b => !b.reserve), i = L.findIndex(b => b.id === id), at = now(); need(id === null || i >= 0, T("Этого бара нет в маршруте"));
      const toast = L[i]?.finish && !L[i].challenge_id && S.challenges.find(c => c.enabled && c.pin === "last");
      await Promise.all(L.map((b, k) => k < i ? b.done_at ? 0 : upd("bars/" + b.id, { done_at: at }) : k > i || id === null ? b.goto_at || b.arrived_at || b.done_at || b.challenge_id || b.pairs ? upd("bars/" + b.id, { ...blank, ...(b.food ? noPairs : {}) }) : 0
        : upd("bars/" + b.id, { goto_at: at, arrived_at: at, done_at: null, crew: Store.crew({}), ...(toast ? { challenge_id: toast.id, challenge_at: at } : {}) })));
      await upd("game/main", { current: id, finished_at: null, ...(id === null ? { spot: null } : {}) });
    },
    archive: (id, on) => upd("players/" + id, { archived: on }),
    wipe: async id => { const S = Store.state; await clean([...S.players, ...S.archive].find(p => p.id === id)); if (raw.judge[id]) await del("judge/" + id); },
    // запись эфира собирается из данных, поэтому её не удаляем, а прячем вместе с её временем
    hide: (key, at) => run("comments/hidden", ref => { const v = { [key + "@" + at]: { hide: true } }; return raw.comments.hidden ? ref.update(v) : ref.set(v); }),
    // кто в баре: все, кто с группой; отмечаться никому не нужно
    crew: b => [...new Set([...(b.crew || []), ...Store.state.hanging.map(p => p.id)])],
    async goto(bar) {
      const { cur, game } = Store.state;
      if (cur && cur.id !== bar && cur.arrived_at && !cur.done_at) await upd("bars/" + cur.id, { done_at: now(), crew: Store.crew(cur) });
      const toast = Store.state.bar[bar].finish && !Store.state.bar[bar].challenge_id && Store.state.challenges.find(c => c.enabled && c.pin === "last"); // на финише без барабана: общий тост
      await upd("bars/" + bar, { done_at: null, reserve: false, ...(game.current === bar ? {} : { goto_at: now() }), ...(toast ? { challenge_id: toast.id, challenge_at: now() } : {}) });
      await upd("game/main", { current: bar, finished_at: null });
    },
    async spin() {
      const S = Store.state, b = S.cur; need(b && !b.food, T("Сначала выбери, куда идём")); need(!b.arrived_at || !b.challenge_id, T("Задание уже есть. Крутить можно, когда пойдёте в следующий бар"));
      const before = S.bars.filter(x => x.done_at && !x.out && x.id !== b.id).length;
      const slot = before === 0 ? "first" : before === S.game.total - 1 && !S.fin ? "last" : before === 3 || before === 2 && Math.random() < .5 ? "3-4" : null;
      const pinned = !b.challenge_id && slot && S.challenges.find(c => c.enabled && c.pin === slot && !S.bars.some(x => x.challenge_id === c.id)); // барабан крутится и тут, но останавливается на закреплённом
      const used = new Set(S.bars.map(x => x.challenge_id));
      const pool = S.challenges.filter(c => c.enabled && !c.pin && !used.has(c.id));
      need(pinned || pool.length, T("Задания закончились. Добавь новые или включи выключенные"));
      const sectors = []; while (pool.length && sectors.length < (pinned ? 11 : 12)) { const c = pick(pool); pool.splice(pool.indexOf(c), 1); sectors.push(c.id); }
      if (pinned) sectors.splice(Math.floor(Math.random() * (sectors.length + 1)), 0, pinned.id);
      const win = pinned ? pinned.id : pick(sectors), at = now();
      return upd("bars/" + b.id, { challenge_id: win, challenge_at: at, spin: { at, sectors, win } });
    },
    // кто кому покупает еду: один случайный круг, поэтому себе не выпадает и никто не остаётся без еды
    pairs(ids) {
      const b = Store.state.cur, a = [...ids], c = []; need(b?.food, T("Сначала выбери, куда идём")); need(a.length > 1, T("Нужно хотя бы двое"));
      while (a.length) { const x = pick(a); a.splice(a.indexOf(x), 1); c.push(x); }
      return upd("bars/" + b.id, { pairs: c.map((x, i) => [x, c[(i + 1) % c.length]]), pairs_at: now() });
    },
    assign: ch => upd("bars/" + Store.state.cur.id, { challenge_id: ch, challenge_at: ch ? now() : null, spin: null }),
    arrive: on => upd("bars/" + Store.state.cur.id, { arrived_at: on ? now() : null, crew: on ? Store.crew({}) : null, ...(on ? {} : { done_at: null }) }),
    async here(lat, lng, bar) { // тап по бару, куда и так идём, это «мы пришли»
      const { cur } = Store.state;
      if (bar && bar === cur?.id && !cur.arrived_at) return Store.arrive(true);
      return upd("game/main", { spot: { lat, lng, bar: bar || null, at: now() } });
    },
    async finish(on) {
      const { cur } = Store.state;
      if (cur?.arrived_at) await upd("bars/" + cur.id, { done_at: on ? now() : null, ...(on ? { crew: Store.crew(cur) } : {}) });
      await upd("game/main", { finished_at: on ? now() : null });
    },
    mark: (id, bar, r) => run("judge/" + id, async ref => {
      const v = { r: { [bar]: { r, at: now() } } };
      return raw.judge[id] ? ref.update(v) : ref.set(v);
    }),
    gift: (id, ach, on) => run("judge/" + id, async ref => {
      const v = { gifts: { [ach]: on ? now() : null } };
      return raw.judge[id] ? ref.update(v) : ref.set(v);
    }),
    async barSave(b) {
      need(b.name.trim(), T("Как называется бар?")); need(Math.abs(b.lat) <= 90 && Math.abs(b.lng) <= 180, T("Поставь точку на карте"));
      const d = { name: b.name.trim().slice(0, 60), note: (b.note || "").trim().slice(0, 200), lat: b.lat, lng: b.lng };
      if (b.id) return upd("bars/" + b.id, d);
      return set("bars/b_" + rid(), { ...d, reserve: !!b.reserve, pos: Math.max(0, ...Store.state.bars.filter(x => !x.finish).map(x => x.pos)) + 1, ...blank });
    },
    async barDelete(id) {
      need(!Store.state.players.some(p => p.photos.some(f => f.bar === id)), T("В этом баре уже есть фото. Убери его в запас"));
      if (Store.state.game.current === id) await upd("game/main", { current: null });
      await del("bars/" + id);
    },
    ideaState: (i, state) => upd("players/" + i.by.id, { ideas: { [i.id]: { state } } }),
    // новый бар встаёт на место старого, старый уходит в запас; b: новые данные или id бара из запаса
    async barSwap(old, b, idea) {
      const S = Store.state, o = S.bar[old]; need(o && !o.goto_at && !o.reserve, T("Этот бар уже не заменить"));
      if (typeof b === "string") await upd("bars/" + b, { reserve: false, pos: o.pos });
      else { need(b.name.trim(), T("Как называется бар?")); await set("bars/b_" + rid(), { name: b.name.trim().slice(0, 60), note: (b.note || "").trim().slice(0, 200), lat: b.lat, lng: b.lng, reserve: false, pos: o.pos, ...blank }); }
      await upd("bars/" + old, { reserve: true, pos: Math.max(...S.bars.filter(x => !x.finish).map(x => x.pos)) + 1 });
      if (idea) await Store.ideaState(idea, "yes");
    },
    barReserve: (id, reserve) => upd("bars/" + id, { reserve }),
    async barMove(id, dir) {
      const L = Store.state.bars.filter(b => !b.reserve && !b.finish), i = L.findIndex(b => b.id === id), j = i + dir;
      if (i < 0 || j < 0 || j >= L.length) return;
      [L[i], L[j]] = [L[j], L[i]];
      await Promise.all(L.map((b, k) => b.pos === k + 1 ? 0 : upd("bars/" + b.id, { pos: k + 1 })));
    },
    chSave(c) {
      need(c.title.trim() && c.body.trim(), T("Нужны название и текст задания"));
      const d = { title: c.title.trim().slice(0, 18), body: c.body.trim().slice(0, 300), title_en: (c.title_en || "").trim().slice(0, 18), body_en: (c.body_en || "").trim().slice(0, 300), title_ka: (c.title_ka || "").trim().slice(0, 18), body_ka: (c.body_ka || "").trim().slice(0, 300), pin: c.pin || null };
      return c.id ? upd("challenges/" + c.id, d) : set("challenges/c_" + rid(), { ...d, classic: false, enabled: true, n: Math.max(0, ...Store.state.challenges.map(x => x.n)) + 1 });
    },
    chEnable: (id, enabled) => upd("challenges/" + id, { enabled }),
    chDelete(id) { need(!Store.state.bars.some(b => b.challenge_id === id), T("Это задание уже выпало")); return del("challenges/" + id); },
    say(text) { need(text.trim(), T("Напиши реплику")); return set("says/" + rid(), { text: text.trim().slice(0, 240), at: now() }); },
    sayDelete: id => del("says/" + id),
    comment(list) { // [{doc: бар или all, key, text}]: по документу на бар, чтобы не упереться в размер
      const by = {};
      for (const x of list) (by[x.doc] ||= {})[x.key] = x.text;
      return Promise.all(Object.entries(by).map(([d, v]) => run("comments/" + d, ref => raw.comments[d] ? ref.update(v) : ref.set(v))));
    },
    async playerDelete(id) { await del("players/" + id); if (raw.judge[id]) await del("judge/" + id); },
    settings: d => upd("game/main", d),
    async reset() { // после репетиции: участники, бары и задания остаются
      const S = Store.state;
      await upd("game/main", { current: null, finished_at: null, spot: null });
      for (const b of S.bars) if (b.goto_at || b.arrived_at || b.challenge_id || b.done_at || b.pairs) await upd("bars/" + b.id, { ...blank, ...(b.food ? noPairs : {}) });
      for (const p of [...S.players, ...S.archive]) await clean(p);
      for (const c of ["judge", "says", "comments"]) for (const id of Object.keys(raw[c])) await del(`${c}/${id}`);
    },
  });
  window.Store = Store;
}
