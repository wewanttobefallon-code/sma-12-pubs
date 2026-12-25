// Обычный сайт: те же claude.use("db" | "assets" | "user" | "tts" | "links"), но поверх Supabase.
// Адрес и открытый ключ базы лежат в site-config.js. Доступ дают ссылки: #i=приглашение, #me=личная, #host=ключ ведущего (старые #admin= тоже работают).
{
  // иконка на экран. Андроид ставит её одной кнопкой, и она открывает тот же вход, что в браузере. Айфон хранит вход иконки отдельно,
  // и Safari на компьютере тоже. Им описание приложения не даём: они запомнят адрес страницы, поэтому личный ключ в нём остаётся (pin).
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  const safari = ios || /Safari/.test(navigator.userAgent) && !/Chrom|Edg|Android/.test(navigator.userAgent);
  window.PAB_ICON = { hash: "", pin: u => { if (safari) history.replaceState(null, "", window.PAB_ICON.hash = "#" + u.split("#")[1]); }, os: ios ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "", ask: null };
  if (!safari) { const l = document.createElement("link"); l.rel = "manifest"; l.href = "app.webmanifest"; document.head.append(l); }
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); window.PAB_ICON.ask = e; });
  const { url, key, open } = window.PAB_SITE, mem = {};
  const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem("pab-" + k) || mem[k]; localStorage.setItem("pab-" + k, v); } catch { if (v === undefined) return mem[k]; } mem[k] = v; };
  const rnd = () => [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, "0")).join("");
  const q = new URLSearchParams(location.hash.slice(1));
  const host = q.get("host") || q.get("admin");
  if (host) { keep("key", host); keep("token", host); keep("boss", "1"); } // у ведущего персонаж привязан к его же ссылке
  else if (q.get("me")) { keep("key", ""); keep("token", q.get("me")); keep("boss", ""); }
  else if (q.get("i") && !keep("boss")) keep("key", q.get("i"));
  if (open && !keep("boss")) keep("key", open); // открытый вход: хватает адреса сайта, код приглашения лежит в site-config.js
  if (["host", "admin", "me", "i"].some(k => q.get(k))) history.replaceState(null, "", location.pathname);
  if (host || q.get("me")) window.PAB_ICON.pin(host ? "#host=" + host : "#me=" + q.get("me"));
  // личную ссылку вставили в уже открытую вкладку: браузер меняет только хвост адреса и страницу не перезагружает
  addEventListener("hashchange", () => { const n = new URLSearchParams(location.hash.slice(1)); if (["host", "admin", "me", "i"].some(k => n.get(k))) location.reload(); });
  if (!keep("token")) keep("token", rnd());
  const who = () => ({ p_key: keep("key") || "", p_token: keep("token") });
  const err = code => Object.assign(new Error(code), { code });
  async function rpc(fn, args) {
    let r; const c = new AbortController(), t = setTimeout(() => c.abort(), 25000);
    try { r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", signal: c.signal, headers: { apikey: key, "content-type": "application/json" }, body: JSON.stringify({ ...who(), ...args }) }); if (!r.ok) throw 0; const v = r.status === 204 ? null : await r.json(); if (v?.error) throw err(v.error); return v; }
    catch (e) { throw e?.code && typeof e.code === "string" ? e : err("unavailable"); }
    finally { clearTimeout(t); }
  }
  let D = {}, rev = 0, me = null, boss = false, dead = false, pulling = null, again = false; const subs = [];
  async function pull() {
    if (pulling) { again = true; return pulling; }
    pulling = (async () => {
      do {
        again = false; const r = await rpc("pab_pull", { p_since: rev }), touched = new Set();
        ({ me, boss } = r);
        for (const [p, d] of r.docs) { if (d) D[p] = d; else delete D[p]; touched.add(p.split("/")[0]); }
        rev = r.rev; for (const s of subs) if (touched.has(s.c)) s.f();
      } while (again);
    })().finally(() => { pulling = null; });
    return pulling;
  }
  const tick = async () => { if (!document.hidden && !dead) try { await pull(); } catch (e) { if (e.code === "revoked") { dead = true; subs.forEach(s => s.bad?.(e)); } } setTimeout(tick, 2500); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !dead) pull().catch(() => {}); });
  const listen = (c, f, bad) => { subs.push({ c, f, bad }); if (rev) setTimeout(f); };
  const write = async (op, path, data) => { await rpc("pab_write", { p_op: op, p_path: path, p_data: data ?? null }); await pull().catch(() => {}); };
  const db = {
    doc: p => ({ set: d => write("set", p, d), update: d => write("update", p, d), delete: () => write("delete", p),
      onSnapshot: (f, bad) => listen(p.split("/")[0], () => f({ id: p.split("/")[1], exists: !!D[p], data: () => D[p] }), bad) }),
    collection: c => ({ onSnapshot: (f, bad) => listen(c, () => f({ docs: Object.keys(D).filter(p => p.startsWith(c + "/")).map(p => ({ id: p.split("/")[1], data: () => D[p] })) }), bad) }),
  };
  // фото: в базе, на телефоне в кэше браузера
  const urls = {}, BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const b64 = blob => new Promise((r, j) => { const f = new FileReader(); f.onload = () => r(f.result.split(",")[1]); f.onerror = j; f.readAsDataURL(blob); });
  async function load(id) {
    const box = await window.caches?.open("pab-photos").catch(() => null), at = "/photo/" + id, hit = await box?.match(at).catch(() => null);
    if (hit) return URL.createObjectURL(await hit.blob());
    const s = await rpc("pab_photo", { p_id: id }); if (!s) throw err("not_found");
    const b = new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))], { type: "image/jpeg" });
    box?.put(at, new Response(b)).catch(() => {}); return URL.createObjectURL(b);
  }
  const assets = {
    upload: async b => { const s = await b64(b), { id } = await rpc("pab_upload", { p_b64: s }); urls[id] = URL.createObjectURL(b); return { id }; },
    delete: id => rpc("pab_photo_delete", { p_id: id }),
    url: (id, done) => { if (urls[id]) return urls[id]; urls[id] = BLANK; load(id).then(u => { urls[id] = u; done(); }, e => { if (e.code === "unavailable") setTimeout(() => { delete urls[id]; done(); }, 4000); }); return BLANK; },
  };
  const link = h => location.origin + location.pathname + "#" + h;
  const links = {
    mine: async () => link((boss ? "host=" : "me=") + keep("token")),
    of: async id => id === me ? links.mine() : link("me=" + (await rpc("pab_link", { p_id: id })).token),
    invite: async () => open ? location.origin + location.pathname : link("i=" + (await rpc("pab_link", {})).invite),
  };
  const tts = window.speechSynthesis && { speak: (t, o) => new Promise(r => { const u = new SpeechSynthesisUtterance(t); u.lang = ({ ru: "ru-RU", ka: "ka-GE" })[o?.language] || "en-GB"; u.onend = u.onerror = r; speechSynthesis.speak(u); }), stop: () => speechSynthesis.cancel() };
  const caps = { assets, links, tts, user: { id: async () => me, isOwner: async () => boss, can: async () => true } };
  // первая загрузка: без неё неизвестно, кто пришёл. Нет связи: ждём, плохая ссылка: базы нет
  const first = (async () => { for (;;) try { await pull(); return db; } catch (e) { if (e.code === "revoked") return null; window.PAB_WAIT?.(); await new Promise(r => setTimeout(r, 3000)); } })();
  first.then(d => d && setTimeout(tick, 2500));
  window.claude = { site: true, use: async n => { const d = await first; return n === "db" ? d : caps[n] || null; } };
}
