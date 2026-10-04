/* ===== helpers ===== */
const CONFIG = {
  SUPABASE_URL: "https://byzdfbsgpycavidwidzr.supabase.co/rest/v1",
  SUPABASE_KEY: "sb_publishable_dW6K3Pd1VKhzgEaph7wdSw_LZn9t9-Q",
};

const $ = (s) => document.querySelector(s);
const h = (t, p = {}, ...k) => {
  const e = document.createElement(t);
  for (const [a, v] of Object.entries(p)) {
    if (a === "class") e.className = v;
    else if (a.startsWith("on")) e.addEventListener(a.slice(2), v);
    else if (a.includes("-")) e.setAttribute(a, v);
    else e[a] = v;
  }
  e.append(...k.filter((x) => x != null && x !== false));
  return e;
};
const rid = () => Math.random().toString(36).slice(2, 8);
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const ls = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};
const SC = ["home", "edit", "join", "lobby", "game", "end"];
const go = (id) => { SC.forEach((s) => ($("#" + s).hidden = s !== id)); scrollTo(0, 0); };
const say = (sel, text, cls = "") => { const e = $(sel); e.textContent = text; e.className = "msg " + cls; };

/* ===== Supabase ===== */
async function databaseRequest(body) {
  if (!CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_KEY)
    throw new Error("The database isn't connected. Check the Supabase configuration.");
  try {
    const response = await fetch(`${CONFIG.SUPABASE_URL}/rpc/card_arena_request`, {
      method: "POST",
      headers: {
        apikey: CONFIG.SUPABASE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_request: body }),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(result.message || result.error_description || result.error || `Database request failed (${response.status}).`);
    if (!result || typeof result !== "object") throw new Error("The database returned an invalid response.");
    if (!result.ok) throw new Error(result.error || "The database returned an error.");
    return result;
  } catch (error) {
    if (error instanceof TypeError) throw new Error("Couldn't reach the database service. Check your connection and try again.");
    throw error;
  }
}

/* ===== sets: home + editor ===== */
let sets = ls.get("ca_sets", []);
const saveSets = () => ls.set("ca_sets", sets);
const persist = (s) => { sets = [s, ...sets.filter((x) => x.id !== s.id)]; saveSets(); };
let edit = null;

function renderHome() {
  const box = $("#mySets");
  box.replaceChildren(...(sets.length
    ? sets.map((s) => h("div", { class: "setcard" },
        h("b", { textContent: s.title }),
        h("span", { class: "muted", textContent: `${s.cards.length} cards · ${s.mode === "mc" ? "multiple choice" : "type answer"} · code ${s.id}` }),
        h("div", { class: "row wrap" },
          h("button", { class: "primary", textContent: "Play", onclick: () => openLobby(s) }),
          h("button", { textContent: "Edit", onclick: () => openEdit(s) }),
          h("button", { class: "ghost", textContent: "Delete", onclick: () => {
            if (confirm(`Delete "${s.title}" from this device?`)) { sets = sets.filter((x) => x !== s); saveSets(); renderHome(); }
          } }))))
    : [h("p", { class: "muted", textContent: "No sets yet. Create one to start playing." })]));
}

function renderShared(list) {
  $("#sharedBox").hidden = false;
  $("#shared").replaceChildren(...(list.length
    ? list.map((s) => h("div", { class: "setcard" },
        h("b", { textContent: s.title }),
        h("span", { class: "muted", textContent: `${s.count} cards · by ${s.author || "Anonymous"} · code ${s.id}` }),
        h("div", { class: "row" }, h("button", { class: "primary", textContent: "Add to my sets", onclick: () => fetchSet(s.id) }))))
    : [h("p", { class: "muted", textContent: "Nothing shared yet." })]));
}

async function fetchSet(id) {
  if (!id) return say("#homeMsg", "Enter a set code first.", "bad");
  say("#homeMsg", "Loading set…");
  try {
    const { set } = await databaseRequest({ action: "get", id });
    persist({ id: set.id, title: set.title, mode: set.mode, cards: set.cards });
    renderHome();
    say("#homeMsg", `Added "${set.title}" to My sets.`, "ok");
  } catch (e) { say("#homeMsg", e.message, "bad"); }
}

function openEdit(s) {
  edit = s ? structuredClone(s) : { id: rid(), title: "", mode: "type", cards: [{ q: "", a: "" }, { q: "", a: "" }] };
  $("#title").value = edit.title;
  $("#amode").value = edit.mode;
  say("#editMsg", "");
  renderRows();
  go("edit");
}

function renderRows() {
  $("#rows").replaceChildren(...edit.cards.map((c, i) => h("div", { class: "crow" },
    h("span", { class: "idx", textContent: i + 1 }),
    h("input", { placeholder: "Question", value: c.q, "aria-label": `Question ${i + 1}`, oninput: (e) => (c.q = e.target.value) }),
    h("input", { placeholder: "Answer", value: c.a, "aria-label": `Answer ${i + 1}`, oninput: (e) => (c.a = e.target.value) }),
    h("button", { class: "ghost x", textContent: "×", "aria-label": `Remove card ${i + 1}`, onclick: () => { edit.cards.splice(i, 1); renderRows(); } }))));
}

function collect() {
  const title = $("#title").value.trim();
  const cards = edit.cards.map((c) => ({ q: c.q.trim(), a: c.a.trim() })).filter((c) => c.q && c.a);
  if (!title) return say("#editMsg", "Give your set a title.", "bad");
  if (cards.length < 2) return say("#editMsg", "Add at least 2 cards that have both a question and an answer.", "bad");
  const s = { id: edit.id, title, mode: $("#amode").value, cards };
  persist(s);
  return s;
}

/* ===== answer checking ===== */
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const lev = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
const check = (given, answer, mc) => {
  if (mc) return given === answer;
  const g = norm(given);
  return !!g && answer.split(/[;|]/).some((a) => { const n = norm(a); return g === n || (n.length > 4 && lev(g, n) <= 1); });
};

/* ===== game state (lives on the host only) ===== */
let G = null;          // host game
let V = null;          // latest public view (host and guests render from this)
let net = {
  code: null, hostToken: null, guestId: null, me: null, isHost: false, err: false, error: "",
  pollTimer: null, polling: false, creatingRoom: false, writes: Promise.resolve(),
};
let tint, panelKey = "";
const pl = (id) => G.players.find((p) => p.id === id);
const activeId = () => { const t = G.teams[G.turn]; return t.members[t.ptr % t.members.length]; };

// What players are allowed to see. Unrevealed answers never leave the host.
function view() {
  const base = {
    phase: G.phase, mode: G.mode, title: G.set.title, n: G.set.cards.length, secs: G.secs,
    players: G.players.map((p) => ({ id: p.id, name: p.name, team: p.team, local: !p.peer, gone: !!p.gone })),
  };
  if (G.phase === "lobby") return base;
  const a = pl(activeId());
  return {
    ...base,
    teams: G.teams.map((t) => ({ name: t.name, score: t.score, members: t.members.map((id) => pl(id).name) })),
    turn: G.turn,
    active: { id: a.id, name: a.name, local: !a.peer },
    items: G.items[a.id],
    res: G.res,
    cur: G.cur && {
      idx: G.cur.idx, q: G.cur.q, opts: G.cur.opts, ms: Math.max(0, G.cur.end - Date.now()),
      duration: G.cur.duration, double: G.cur.double,
    },
    last: G.last,
    done: G.res.filter(Boolean).length,
  };
}

function push() {
  if (!G) return;
  const v = view();
  route(v);
  if (net.isHost && net.code && net.hostToken) {
    const session = net;
    const code = session.code;
    const hostToken = session.hostToken;
    net.writes = net.writes
      .then(() => databaseRequest({ action: "roomState", code, hostToken, state: v }))
      .catch((error) => {
        if (net !== session) return;
        net.error = error.message;
        if (G && G.phase === "lobby") renderLobby();
      });
  }
}

function openLobby(s) {
  const name = ls.get("ca_name", "Player 1");
  G = { phase: "lobby", mode: "solo", set: s, secs: 20, seq: 1, res: [], turn: 0, teams: [], cur: null, last: null, timer: null,
        players: [{ id: "p0", name, team: 0, peer: null }] };
  net.isHost = true; net.me = "p0";
  $("#hname").value = name;
  $("#lname").value = "";
  say("#lobMsg", "");
  push();
}

function startGame() {
  let ps = G.players.filter((p) => !p.gone), teams;
  if (G.mode !== "solo" && !net.hostToken)
    return say("#lobMsg", "Create the lobby before starting or sharing its invite link.", "bad");
  if (G.mode === "solo") {
    ps = ps.slice(0, 1);
    teams = [{ name: ps[0].name, members: [ps[0].id] }];
  } else if (G.mode === "duel") {
    if (ps.length !== 2) return say("#lobMsg", "1v1 needs exactly 2 players.", "bad");
    teams = ps.map((p) => ({ name: p.name, members: [p.id] }));
  } else {
    teams = [0, 1].map((i) => ({ name: i ? "Blue" : "Red", members: ps.filter((p) => p.team === i).map((p) => p.id) }));
    if (teams.some((t) => !t.members.length)) return say("#lobMsg", "Each team needs at least one player.", "bad");
  }
  G.teams = teams.map((t) => ({ ...t, score: 0, ptr: 0 }));
  G.items = Object.fromEntries(teams.flatMap((t) => t.members)
    .map((id) => [id, { time: true, double: true, remove: true }]));
  G.res = G.set.cards.map(() => null);
  G.turn = 0; G.cur = null; G.last = null; G.phase = "pick";
  panelKey = "";
  push();
}

// An action from a player (guest message or host's own device). Host validates everything.
function act(from, m) {
  if (!G) return;
  if (m.t === "skip") { if (from === "p0" && G.phase === "pick") advance(); return; }
  if (from !== activeId()) return;
  if (m.t === "item" && G.phase === "answer") {
    const items = G.items[from];
    if (!items) return;
    if (m.item === "time" && items.time) {
      items.time = false;
      G.cur.end += 10000;
      G.cur.duration += 10000;
      clearTimeout(G.timer);
      G.timer = setTimeout(() => resolve(null), Math.max(0, G.cur.end - Date.now()) + 300);
    } else if (m.item === "double" && items.double) {
      items.double = false;
      G.cur.double = true;
    } else if (m.item === "remove" && items.remove && G.cur.opts && G.cur.opts.length >= 4) {
      const answer = G.set.cards[G.cur.idx].a;
      const removed = shuffle(G.cur.opts.filter((option) => option !== answer)).slice(0, 2);
      if (removed.length !== 2) return;
      items.remove = false;
      G.cur.opts = G.cur.opts.filter((option) => !removed.includes(option));
    } else return;
    push();
    return;
  }
  if (m.t === "pick" && G.phase === "pick") {
    const free = G.res.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0);
    const idx = free.includes(m.idx) ? m.idx : free[(Math.random() * free.length) | 0];
    const c = G.set.cards[idx];
    let opts = null;
    if (G.set.mode === "mc") {
      const others = [...new Set(G.set.cards.map((x) => x.a).filter((a) => a !== c.a))];
      if (others.length >= 2) opts = shuffle([c.a, ...shuffle(others).slice(0, 3)]);
    }
    G.cur = { idx, q: c.q, opts, duration: G.secs * 1000, double: false, end: Date.now() + G.secs * 1000 };
    G.phase = "answer";
    G.timer = setTimeout(() => resolve(null), G.secs * 1000 + 300);
    push();
  } else if (m.t === "answer" && G.phase === "answer") {
    resolve(String(m.text ?? "").slice(0, 200));
  }
}

function resolve(given) {
  if (!G || G.phase !== "answer") return;
  clearTimeout(G.timer);
  const c = G.set.cards[G.cur.idx];
  const left = Math.max(0, G.cur.end - Date.now()) / 1000;
  const ok = given !== null && check(given, c.a, !!G.cur.opts);
  const baseGain = ok ? 100 + Math.round(left * 3) : 0;
  const gain = baseGain * (G.cur.double ? 2 : 1);
  G.teams[G.turn].score += gain;
  G.res[G.cur.idx] = ok ? "ok" : "bad";
  G.last = { idx: G.cur.idx, q: c.q, ok, gain, answer: c.a, given, by: pl(activeId()).name };
  G.cur = null;
  G.phase = "reveal";
  push();
  G.timer = setTimeout(advance, 3200);
}

function advance() {
  if (!G) return;
  clearTimeout(G.timer);
  if (G.res.every(Boolean)) G.phase = "end";
  else {
    const prev = G.teams[G.turn];
    prev.ptr = (prev.ptr + 1) % prev.members.length;
    G.turn = (G.turn + 1) % G.teams.length;
    const t = G.teams[G.turn];
    for (let i = 0; i < t.members.length && pl(t.members[t.ptr]).gone; i++) t.ptr = (t.ptr + 1) % t.members.length;
    G.phase = "pick";
  }
  G.cur = null;
  push();
}

/* ===== networking (Supabase room relay) ===== */
const normCode = (value) => {
  let code = String(value || "").trim();
  try {
    if (/^https?:\/\//i.test(code)) {
      const url = new URL(code);
      const params = new URLSearchParams(url.hash.slice(1));
      code = params.get("join") || params.get("room") || code;
    }
  } catch {}
  code = code.trim().toLowerCase();
  return code && !code.startsWith("ca-") ? "ca-" + code : code;
};
const inviteLink = () => location.href.split("#")[0] + "#join=" + net.code;
async function startHostRoom() {
  if (!G || !net.isHost || net.hostToken || net.creatingRoom) return;
  const session = net;
  const code = "ca-" + rid();
  net.err = false;
  net.error = "";
  net.creatingRoom = true;
  renderLobby();
  try {
    const result = await databaseRequest({ action: "roomCreate", code, state: view() });
    if (net !== session || !G || !net.isHost) {
      databaseRequest({ action: "roomLeave", code, hostToken: result.hostToken })
        .catch((error) => console.error("Couldn't close unused room:", error));
      return;
    }
    net.code = code;
    net.hostToken = result.hostToken;
    net.creatingRoom = false;
    push();
    pollHost();
  } catch (error) {
    if (net !== session) return;
    net.creatingRoom = false;
    net.err = true;
    net.error = `Couldn't create the room: ${error.message}`;
    if (G && G.phase === "lobby") renderLobby();
  }
}

function schedulePoll(callback, delay) {
  clearTimeout(net.pollTimer);
  net.pollTimer = setTimeout(callback, delay);
}

async function pollHost() {
  if (!net.isHost || !net.code || !net.hostToken || net.polling) return;
  net.polling = true;
  try {
    const result = await databaseRequest({
      action: "roomHostPoll",
      code: net.code,
      hostToken: net.hostToken,
    });
    net.error = "";
    result.messages.forEach((message) => onGuest({ peer: message.peer }, message));
  } catch (error) {
    net.error = `Room connection interrupted: ${error.message}`;
    if (G && G.phase === "lobby") renderLobby();
  } finally {
    net.polling = false;
    if (net.isHost && net.hostToken) schedulePoll(pollHost, net.error ? 4000 : 1500);
  }
}

async function pollGuest() {
  if (net.isHost || !net.code || !net.guestId || net.polling) return;
  let delay = 1500;
  net.polling = true;
  try {
    const result = await databaseRequest({
      action: "roomGuestPoll",
      code: net.code,
      guestId: net.guestId,
    });
    net.error = "";
    if (result.state) route(result.state);
  } catch (error) {
    net.error = error.message;
    if (/no longer connected|no longer active|room not found/i.test(error.message)) {
      fail(error.message);
      return;
    }
    delay = 4000;
    if ($("#game") && !$("#game").hidden) $("#turn").textContent = `Reconnecting… ${error.message}`;
  } finally {
    net.polling = false;
  }
  if (!net.isHost && net.guestId) schedulePoll(pollGuest, delay);
}

async function sendRelayAction(message) {
  try {
    await databaseRequest({
      action: "roomSend",
      code: net.code,
      guestId: net.guestId,
      message,
    });
  } catch (error) {
    net.error = error.message;
    if (G) $("#turn").textContent = `Couldn't send your action: ${error.message}`;
    else say("#joinMsg", error.message, "bad");
  }
}

function onGuest(c, m) {
  if (!G) return;
  if (m.t === "leave") return dropGuest(c.peer);
  if (m.t === "hello") {
    if (G.players.some((player) => player.peer === c.peer)) return;
    if (G.phase !== "lobby") {
      databaseRequest({ action: "roomKick", code: net.code, hostToken: net.hostToken, guestId: c.peer })
        .catch((error) => console.error("Couldn't reject late room join:", error));
      return;
    }
    if (G.players.length >= 12) return;
    const id = "g" + G.seq++;
    const teamCounts = [0, 1].map((team) => G.players.filter((player) => !player.gone && player.team === team).length);
    const team = teamCounts[0] === teamCounts[1]
      ? G.players.length % 2
      : teamCounts[0] < teamCounts[1] ? 0 : 1;
    G.players.push({ id, name: String(m.name || "Guest").slice(0, 20), team, peer: c.peer });
    const guest = G.players[G.players.length - 1];
    guest.id = c.peer;
    push();
  } else {
    const p = G.players.find((x) => x.peer === c.peer);
    if (p) act(p.id, m);
  }
}

function dropGuest(peer) {
  if (!G) return;
  const p = G.players.find((x) => x.peer === peer);
  if (!p) return;
  if (G.phase === "lobby") G.players = G.players.filter((x) => x !== p);
  else p.gone = true;
  push();
}

async function joinGame(code, name) {
  net.isHost = false;
  say("#joinMsg", "Connecting…");
  net.code = code;
  try {
    const result = await databaseRequest({ action: "roomJoin", code, name });
    net.guestId = result.guestId;
    net.me = result.guestId;
    pollGuest();
  } catch (error) {
    fail(error.message);
  }
}

function fail(msg) {
  clearTimeout(net.pollTimer);
  clearInterval(tint);
  net = { code: null, hostToken: null, guestId: null, me: null, isHost: false, err: false, error: "", pollTimer: null, polling: false, creatingRoom: false, writes: Promise.resolve() };
  V = null; panelKey = "";
  say("#joinMsg", msg, "bad");
  go("join");
}

function leave() {
  clearTimeout(net.pollTimer);
  clearInterval(tint);
  if (net.code) {
    const request = net.isHost
      ? { action: "roomLeave", code: net.code, hostToken: net.hostToken }
      : { action: "roomLeave", code: net.code, guestId: net.guestId };
    databaseRequest(request).catch((error) => console.error("Couldn't close room connection:", error));
  }
  if (G) { clearTimeout(G.timer); G = null; }
  net = { code: null, hostToken: null, guestId: null, me: null, isHost: false, err: false, error: "", pollTimer: null, polling: false, creatingRoom: false, writes: Promise.resolve() };
  V = null; panelKey = "";
  history.replaceState(null, "", location.href.split("#")[0]);
  renderHome();
  go("home");
}

/* ===== rendering ===== */
function route(v) {
  V = v;
  if (v.phase === "lobby") { panelKey = ""; renderLobby(v); go("lobby"); }
  else if (v.phase === "end") { renderEnd(v); go("end"); }
  else { renderGame(v); go("game"); }
}

function renderLobby(v = net.isHost ? view() : V) {
  document.querySelectorAll("#lobby .hostonly").forEach((e) => (e.hidden = !net.isHost));
  $("#wait").hidden = net.isHost;
  $("#lobTitle").textContent = v.title;
  $("#lobSub").textContent = `${v.n} cards`;
  if (net.isHost) {
    document.querySelector(`input[name=gm][value=${v.mode}]`).checked = true;
    document.querySelectorAll("input[name=gm]").forEach((input) => (input.disabled = !!net.hostToken || net.creatingRoom));
    $("#secs").value = v.secs;
    $("#createLobby").hidden = v.mode === "solo" || !!net.hostToken;
    $("#createLobby").disabled = net.creatingRoom;
    $("#createLobby").textContent = net.creatingRoom ? "Creating lobby…" : "Create lobby";
    $("#lname").parentElement.hidden = v.mode === "solo";
    const inv = $("#invite");
    inv.hidden = v.mode === "solo" || !net.hostToken;
    $("#link").hidden = !net.code;
    $("#copy").hidden = !net.code;
    if (net.code) $("#link").value = inviteLink();
    $("#inviteMsg").textContent = net.error
      ? net.error
      : net.err
        ? "Online invites aren't available right now. You can still play on this device."
      : net.code
        ? `Share this link so players can join the lobby before you start. Room code: ${net.code}.` + (location.protocol === "file:" ? " Links only work once this page is hosted online." : "")
        : "Connecting to the invite server…";
  }
  $("#plist").replaceChildren(...v.players.slice(0, v.mode === "solo" ? 1 : 99).map((p) => h("li", {},
    h("span", { class: "pname", textContent: p.name + (p.local ? "" : " (online)") + (p.gone ? " (left)" : "") }),
    v.mode === "team" && h("button", {
      class: "chip t" + p.team, textContent: p.team ? "Blue" : "Red", disabled: !net.isHost,
      "aria-label": `${p.name} is on team ${p.team ? "Blue" : "Red"}`,
      onclick: () => { pl(p.id).team ^= 1; push(); },
    }),
    net.isHost && p.id !== "p0" && h("button", { class: "ghost x", textContent: "×", "aria-label": `Remove ${p.name}`, onclick: () => kick(p.id) }))));
}

function kick(id) {
  const p = pl(id);
  G.players = G.players.filter((x) => x !== p);
  push();
  if (p.peer && net.hostToken) {
    databaseRequest({ action: "roomKick", code: net.code, hostToken: net.hostToken, guestId: p.peer })
      .catch((error) => {
        net.error = error.message;
        if (G && G.phase === "lobby") renderLobby();
      });
  }
}

const canAct = (v) => (net.isHost ? v.active.local : v.active.id === net.me);
const act2 = (m) => (net.isHost ? act(V.active.id, m) : net.guestId && sendRelayAction(m));
const teamBox = (t, i, on) => h("div", { class: `team t${i % 2}${on ? " on" : ""}` },
  h("b", { textContent: t.name }), h("span", { class: "pts", textContent: t.score }), h("small", { textContent: t.members.join(", ") }));

function startTimer(v) {
  const end = Date.now() + v.cur.ms, total = v.cur.duration;
  const tick = () => {
    const left = Math.max(0, end - Date.now());
    $("#tbar").style.transform = `scaleX(${left / total})`;
    $("#tsec").textContent = Math.ceil(left / 1000);
  };
  clearInterval(tint); tick(); tint = setInterval(tick, 100);
}

function answerUI(v) {
  if (v.cur.opts) return [h("div", { class: "opts" }, ...v.cur.opts.map((o) => h("button", { class: "opt", textContent: o, onclick: () => act2({ t: "answer", text: o }) })))];
  const submit = () => act2({ t: "answer", text: i.value });
  const i = h("input", { placeholder: "Type your answer", autocomplete: "off", "aria-label": "Your answer", onkeydown: (e) => { if (e.key === "Enter") submit(); } });
  setTimeout(() => i.focus(), 60);
  return [h("div", { class: "inline" }, i, h("button", { class: "primary", textContent: "Answer", onclick: submit }))];
}

function renderGame(v) {
  const mine = canAct(v), a = v.active;
  $("#score").replaceChildren(...v.teams.map((t, i) => teamBox(t, i, i === v.turn)));
  $("#turn").textContent = v.phase === "pick"
    ? (mine ? `${a.name}, pick a card or go random.` : `${a.name} is picking a card…`)
    : v.phase === "answer" ? (mine ? `${a.name}, answer before time runs out.` : `${a.name} is answering…`) : "";
  $("#cards").replaceChildren(...v.res.map((r, i) => h("button", {
    class: "card" + (r ? " " + r : "") + (v.cur && v.cur.idx === i ? " open" : ""),
    disabled: !(mine && v.phase === "pick" && !r),
    "aria-label": `Card ${i + 1}` + (r ? (r === "ok" ? ", answered correctly" : ", missed") : ""),
    onclick: () => act2({ t: "pick", idx: i }),
  }, r === "ok" ? "✓" : r === "bad" ? "✗" : String(i + 1))));
  $("#rand").hidden = !(mine && v.phase === "pick");
  $("#skip").hidden = !(net.isHost && v.phase === "pick");
  $("#timer").hidden = v.phase !== "answer";
  $("#items").hidden = !(mine && v.phase === "answer");
  if (mine && v.phase === "answer") {
    $("#items").replaceChildren(
      h("button", { disabled: !v.items.time, onclick: () => act2({ t: "item", item: "time" }) },
        "Extra time", h("small", { textContent: v.items.time ? "+10 seconds" : "Used" })),
      h("button", { disabled: !v.items.double, onclick: () => act2({ t: "item", item: "double" }) },
        "Double points", h("small", { textContent: v.cur.double ? "Active for this answer" : v.items.double ? "Double this answer's score" : "Used" })),
      h("button", {
        disabled: !v.items.remove || !v.cur.opts || v.cur.opts.length < 4,
        onclick: () => act2({ t: "item", item: "remove" }),
      }, "Remove two choices", h("small", {
        textContent: !v.items.remove ? "Used" : !v.cur.opts ? "Multiple choice only"
          : v.cur.opts.length < 4 ? "Needs four choices" : "Hide two wrong answers",
      })),
    );
  } else $("#items").replaceChildren();
  $("#panel").hidden = v.phase === "pick";

  const key = [v.phase, v.cur ? v.cur.idx : "", v.cur && v.cur.opts, v.last ? v.last.idx : "", v.done].join(":");
  if (key === panelKey) {
    if (v.phase === "answer") startTimer(v);
    return;
  }
  panelKey = key;
  if (v.phase === "answer") startTimer(v);
  else clearInterval(tint);
  const p = $("#panel");
  p.replaceChildren();
  p.classList.remove("in"); void p.offsetWidth; p.classList.add("in");
  if (v.phase === "answer") {
    p.append(h("small", { textContent: `Card ${v.cur.idx + 1}` }), h("h2", { textContent: v.cur.q }),
      ...(mine ? answerUI(v) : [h("p", { class: "muted", textContent: "Waiting for an answer…" })]));
  } else if (v.phase === "reveal") {
    const l = v.last;
    p.append(h("small", { textContent: `Card ${l.idx + 1}` }), h("h2", { textContent: l.q }),
      h("p", { class: "res " + (l.ok ? "ok" : "bad"),
        textContent: l.given === null ? `${l.by}: time's up.` : l.ok ? `${l.by} got it! +${l.gain}` : `${l.by} answered "${l.given}".` }),
      h("p", { textContent: `Answer: ${l.answer}` }));
  }
}

function renderEnd(v) {
  clearInterval(tint);
  const r = v.teams.map((t, i) => ({ ...t, i })).sort((a, b) => b.score - a.score);
  const tie = r.length > 1 && r[0].score === r[1].score;
  $("#endTitle").textContent = r.length === 1 ? `Final score: ${r[0].score}` : tie ? "It's a draw!" : `${r[0].name} wins!`;
  $("#final").replaceChildren(...r.map((t) => teamBox(t, t.i, false)));
  $("#again").hidden = !net.isHost;
  $("#endWait").hidden = net.isHost;
}

/* ===== wiring ===== */
$("#logo").onclick = () => { if (!G && !net.code) { renderHome(); go("home"); } else if (confirm("Leave this game?")) leave(); };
$("#newSet").onclick = () => openEdit(null);
$("#browse").onclick = async () => {
  say("#homeMsg", "Loading shared sets…");
  try { const { sets: list } = await databaseRequest({ action: "list" }); renderShared(list); say("#homeMsg", ""); }
  catch (e) { say("#homeMsg", e.message, "bad"); }
};
$("#loadSet").onclick = () => fetchSet($("#setCode").value.trim());
const showJoin = (code) => { $("#gcode").value = code || ""; $("#gname").value = ls.get("ca_name", ""); say("#joinMsg", ""); go("join"); };
$("#joinBtn").onclick = () => showJoin($("#joinCode").value.trim());
$("#gjoin").onclick = () => {
  const name = $("#gname").value.trim(), code = normCode($("#gcode").value);
  if (!name || code.length < 4) return say("#joinMsg", "Enter your name and the room code.", "bad");
  ls.set("ca_name", name);
  joinGame(code, name);
};

$("#addRow").onclick = () => { edit.cards.push({ q: "", a: "" }); renderRows(); };
$("#bulkBtn").onclick = () => {
  let n = 0;
  $("#bulk").value.split("\n").forEach((line) => {
    const i = line.search(/\t|\|/);
    if (i < 1) return;
    const q = line.slice(0, i).trim(), a = line.slice(i + 1).trim();
    if (q && a) { edit.cards.push({ q, a }); n++; }
  });
  edit.cards = edit.cards.filter((c) => c.q || c.a);
  $("#bulk").value = "";
  renderRows();
  say("#editMsg", n ? `Added ${n} cards.` : "No lines found. Use: question | answer", n ? "ok" : "bad");
};
$("#saveLocal").onclick = () => { if (collect()) say("#editMsg", "Saved on this device.", "ok"); };
$("#saveSheet").onclick = async () => {
  const s = collect();
  if (!s) return;
  say("#editMsg", "Saving to database…");
  try {
    await databaseRequest({ action: "saveSet", ...s, author: ls.get("ca_name", "Anonymous"), public: $("#pub").checked });
    say("#editMsg", `Saved to database. Anyone can open it with the set code: ${s.id}`, "ok");
  } catch (e) { say("#editMsg", e.message, "bad"); }
};
$("#playSet").onclick = () => { const s = collect(); if (s) openLobby(s); };

document.querySelectorAll("input[name=gm]").forEach((r) => (r.onchange = () => { G.mode = r.value; push(); }));
$("#secs").onchange = () => { G.secs = +$("#secs").value; push(); };
$("#hname").oninput = () => { const n = $("#hname").value.trim() || "Player 1"; G.players[0].name = n; ls.set("ca_name", n); push(); };
$("#addLocal").onclick = () => {
  const n = $("#lname").value.trim();
  if (!n) return;
  G.players.push({ id: "l" + G.seq++, name: n.slice(0, 20), team: G.players.length % 2, peer: null });
  $("#lname").value = "";
  push();
};
$("#copy").onclick = async () => {
  try { await navigator.clipboard.writeText($("#link").value); $("#copy").textContent = "Copied"; }
  catch { $("#link").select(); }
  setTimeout(() => ($("#copy").textContent = "Copy link"), 1500);
};
$("#start").onclick = startGame;
$("#createLobby").onclick = startHostRoom;
$("#rand").onclick = () => act2({ t: "pick", idx: -1 });
$("#skip").onclick = () => act("p0", { t: "skip" });
$("#leave").onclick = () => { if (confirm("Leave this game?")) leave(); };
$("#leave2").onclick = leave;
$("#again").onclick = () => { G.players = G.players.filter((p) => !p.gone); G.phase = "lobby"; push(); };

/* ===== start ===== */
renderHome();
const m = location.hash.match(/join=([\w-]+)/);
if (m) showJoin(m[1]);
