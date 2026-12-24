// Тестовый режим ведущего: копия игры в памяти страницы и боты вместо друзей.
// Store.sandbox подменяет базу, поэтому в настоящую игру отсюда ничего не пишется.
{
  const NAMES = [["Гоги", "Бот"], ["Мари", "Бот"], ["Лёша", "Бот"], ["Аня", "Бот"], ["Дима", "Бот"], ["Саша", "Бот"]];
  const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();
  let picture, stepping = false;
  function photo() { // нарисованная кружка вместо фото
    if (picture) return picture;
    const c = document.createElement("canvas"); c.width = c.height = 420; const x = c.getContext("2d");
    x.fillStyle = "#0e6a44"; x.fillRect(0, 0, 420, 420); x.drawImage(Look.sprite({ ...Look.BASE, hand: "big" }, 12), 100, 40);
    return picture = c.toDataURL("image/jpeg", .8);
  }
  const bots = () => Store.state.players.filter(p => p.id.startsWith("bot"));
  const waiting = () => { const b = Store.state.cur; return b?.arrived_at && !b.done_at && bots().every(p => !p.marks[b.id]); };
  async function crowd() { // боты отмечаются, пьют, проходят или проваливают задание
    const b = Store.state.cur, list = bots(), n = Store.state.doneCount;
    for (const [i, p] of list.entries()) {
      if (i === 5 && n % 3 === 2) { await Store.hang(p.id, false); continue; } // один иногда отстаёт
      await Store.checkin(p.id, b.id); await Store.testPhoto(p.id, b.id, photo());
      const fail = (i + n) % 4 === 0;
      await Store.mark(p.id, b.id, fail ? "fail" : "pass");
      if (fail && i % 2 === 0) { await new Promise(r => setTimeout(r, 5)); await Store.shot(p.id, b.id); }
    }
  }
  const next = () => Store.state.bars.find(b => !b.reserve && !b.done_at && b.id !== Store.state.game.current);
  window.TestMode = {
    on: false,
    start() {
      const players = Object.fromEntries(NAMES.map(([first, last], i) => ["bot" + i, { first: T(first), last: T(last), name: T(first) + " " + T(last), look: Look.random(), status: "", hang: null, created_at: iso(-6e5 + i * 6e4), arr: {}, shot: {}, photos: {} }]));
      Store.sandbox(players); this.on = true;
    },
    stop() { Store.sandbox(null); this.on = false; },
    label() { // что сделает кнопка следующего шага
      const S = Store.state, b = S.cur;
      if (S.game.finished_at) return "";
      if (!b) return T("Идём в {0}", next()?.name);
      if (!b.challenge_id) return T("Крутить барабан");
      if (!b.arrived_at) return T("Мы пришли");
      if (waiting()) return T("Боты пьют и сдают задание");
      return S.num >= S.game.total || !next() ? T("Закончить вечер") : T("Дальше: {0}", next().name);
    },
    async step(quick) {
      if (stepping) return; stepping = true;
      try {
        const S = Store.state, b = S.cur;
        if (S.game.finished_at) return;
        if (!b) await Store.goto(next().id);
        else if (!b.challenge_id) { await Store.spin(); if (quick && Store.state.cur.spin) await Store.assign(Store.state.cur.challenge_id); }
        else if (!b.arrived_at) await Store.arrive(true);
        else if (waiting()) await crowd();
        else if (S.num >= S.game.total || !next()) await Store.finish(true);
        else await Store.goto(next().id);
      } finally { stepping = false; }
    },
    async all() { for (let i = 0; i < 400 && !Store.state.game.finished_at; i++) { await this.step(true); await new Promise(r => setTimeout(r, 15)); } },
  };
}
