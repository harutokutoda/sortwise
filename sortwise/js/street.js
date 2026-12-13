/* ==========================================================
   SortWise — Clean Up! (drag-and-drop scenes)
   Pick a location, then drag each piece of trash into a bin
   (pointer events: mouse + touch), or tap an item and then a bin.
   Wrong bins give hints. A stopwatch always runs; an optional
   timed challenge adds a countdown and a time bonus.
   Depends on js/app.js (window.SortWise) and js/scenes.js.
   ========================================================== */

(function () {
  "use strict";

  const TOTAL = 10;
  const POINTS = 10;
  const STREAK_BONUS = 5;
  const STREAK_MIN = 3;
  const DRAG_THRESHOLD = 6;
  const TOUCH_LIFT = 38;
  const HIT_PAD = 8;
  const MAX_HISTORY = 100;
  const PREFS_KEY = "sortwise.street.prefs";

  // ?limit=NN lets testers change the countdown length (5–600 s)
  const limitParam = parseInt(new URLSearchParams(location.search).get("limit"), 10);
  const TIME_LIMIT = limitParam >= 5 && limitParam <= 600 ? limitParam : 90;
  const LOW_TIME = 15;

  // Hints describe the right bin without naming it. After HINTS_BEFORE_REVEAL wrong tries, the answer is shown.
  const HINTS_BEFORE_REVEAL = 2;
  const HINTS = {
    organic: ["Was it once alive, or is it food or plants?", "It rots naturally and can be turned into compost."],
    paper: ["Is it made of paper or card, and is it clean and dry?", "Think newspapers, boxes and notebooks."],
    "plastic-metal": ["Is it a hard bottle, tub, tin or can that can be rinsed?", "It's a container made of plastic or metal."],
    glass: ["Is it a bottle or jar you can see through?", "Only glass containers go here, not cups or mirrors."],
    special: ["Does it have a battery, a plug, or chemicals or medicine?", "It can be harmful if it ends up in a normal bin."],
    general: ["Is it dirty, made of mixed materials, or hard to recycle?", "It looks recyclable, but it can't be sorted into the other bins."]
  };

  const SHORT = {
    organic: "Organic", paper: "Paper", "plastic-metal": "Plastic / Metal",
    glass: "Glass", special: "Special", general: "General"
  };

  const $ = id => document.getElementById(id);
  const stage = $("street");

  let ITEMS = {};          // id -> item
  let LOCATIONS = [];
  let CATS = [];
  let catById = {};
  let loc = null;          // current location
  let timed = false;

  const state = {
    queue: [], cleared: 0, score: 0, streak: 0, bestStreak: 0,
    results: [], selected: null, over: true, endMs: null
  };
  let drag = null;
  let toastTimer = null;
  let clock = { start: 0, pausedAt: 0, pausedTotal: 0, iv: null };

  // ---------- Helpers ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = sec => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0"); };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function loadPrefs() {
    try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch (e) { return {}; }
  }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ loc: loc && loc.id, timed })); } catch (e) { /* ignore */ }
  }

  function pickItems() {
    const pool = loc.items.map(id => ITEMS[id]).filter(Boolean);
    // One per bin (where the location has one) for variety, then random fill
    const chosen = CATS.map(c => {
      const p = pool.filter(i => i.category === c.id);
      return p.length ? p[Math.floor(Math.random() * p.length)] : null;
    }).filter(Boolean);
    const used = new Set(chosen.map(i => i.id));
    const rest = shuffle(pool.filter(i => !used.has(i.id)));
    while (chosen.length < TOTAL && rest.length) chosen.push(rest.pop());
    return shuffle(chosen);
  }

  function scatterSpots(n) {
    const cols = 4, rows = 3;
    const x0 = 11, x1 = 89, y0 = 36, y1 = 79;
    const cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([r, c]);
    return shuffle(cells).slice(0, n).map(([r, c]) => ({
      x: x0 + cw * (c + 0.5) + (Math.random() - 0.5) * cw * 0.15,
      y: y0 + ch * (r + 0.5) + (Math.random() - 0.5) * ch * 0.3
    }));
  }

  // ---------- Scene & location ----------
  function renderScene() {
    $("scene").innerHTML = (SortWiseScenes[loc.id] || SortWiseScenes.street) + SortWiseStation;
  }

  function renderBins() {
    $("bins").innerHTML = CATS.map(c => `
      <button type="button" class="bin" data-cat="${c.id}" style="--bin-color:${c.color}" aria-label="${esc(c.name)} bin">
        <span class="bin-shape" aria-hidden="true">${c.emoji}</span>
        <span class="bin-label">${SHORT[c.id] || esc(c.name)}</span>
      </button>`).join("");
  }

  function locationStats() {
    const p = SortWise.loadProgress();
    return (p && p.locations) || {};
  }

  function renderLocationPicker() {
    const stats = locationStats();
    $("loc-grid").innerHTML = LOCATIONS.map(l => {
      const best = stats[l.id] && stats[l.id].bestSeconds ? `<span class="loc-best">Best ${fmt(stats[l.id].bestSeconds)}</span>` : "";
      return `<button type="button" class="loc-btn" data-loc="${l.id}" aria-pressed="${loc && l.id === loc.id}" title="${esc(l.tagline)}">
        <span class="loc-emoji" aria-hidden="true">${l.emoji}</span>
        <span>${esc(l.name)}${best}</span></button>`;
    }).join("");
  }

  function setLocation(id) {
    loc = LOCATIONS.find(l => l.id === id) || LOCATIONS[0];
    document.querySelectorAll(".loc-btn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.loc === loc.id)));
    renderScene();
    savePrefs();
  }

  function updateModeNote() {
    $("mode-note").textContent = timed
      ? `Clear all ${TOTAL} items before the clock runs out. Finishing early earns a time bonus.`
      : "No time limit. A stopwatch shows how long you take.";
  }

  // ---------- Clock ----------
  const now = () => performance.now();
  const elapsedMs = () => (clock.pausedAt || now()) - clock.start - clock.pausedTotal;

  function startClock() {
    stopClock();
    clock = { start: now(), pausedAt: 0, pausedTotal: 0, iv: setInterval(tick, 250) };
    tick();
  }
  function stopClock() { if (clock.iv) clearInterval(clock.iv); clock.iv = null; }

  function tick() {
    if (state.over) return;
    const s = elapsedMs() / 1000;
    const pill = $("hud-time");
    if (timed) {
      const left = Math.max(0, TIME_LIMIT - s);
      pill.textContent = "⏱ " + fmt(Math.ceil(left));
      pill.classList.toggle("low", left <= LOW_TIME);
      if (left <= 0) finish(true);
    } else {
      pill.textContent = "⏱ " + fmt(Math.floor(s));
      pill.classList.remove("low");
    }
  }

  // Pause when the tab is hidden so switching apps isn't penalised
  document.addEventListener("visibilitychange", () => {
    if (state.over || !clock.iv) return;
    if (document.hidden) clock.pausedAt = now();
    else if (clock.pausedAt) { clock.pausedTotal += now() - clock.pausedAt; clock.pausedAt = 0; }
  });

  // ---------- Game setup ----------
  function newGame() {
    state.queue = pickItems();
    state.cleared = 0; state.score = 0; state.streak = 0; state.bestStreak = 0;
    state.results = []; state.selected = null; state.over = false; state.endMs = null;
    stage.classList.remove("has-selected");
    renderScene();

    const spots = scatterSpots(state.queue.length);
    const layer = $("items");
    layer.innerHTML = "";
    state.queue.forEach((item, i) => {
      const el = document.createElement("div");
      el.className = "trash";
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      el.setAttribute("aria-label", item.name + ". Drag to a bin, or press Enter to select it.");
      el.style.left = spots[i].x + "%";
      el.style.top = spots[i].y + "%";
      el.style.animationDelay = (i * 60) + "ms";
      el.innerHTML = `<span class="t-emoji" aria-hidden="true">${item.emoji}</span><span class="t-name">${esc(item.name)}</span>`;
      el._item = item;
      el._home = spots[i];
      el._tried = false;
      el._wrong = 0;
      layer.appendChild(el);
    });

    $("hud").hidden = false;
    hideToast();
    updateHud();
    startClock();
  }

  function updateHud() {
    const total = state.queue.length;
    const pct = Math.round((state.cleared / total) * 100);
    $("meter-fill").style.width = pct + "%";
    $("meter").setAttribute("aria-valuenow", pct);
    $("hud-score").textContent = "⭐ " + state.score;
    $("hud-left").textContent = "🗑 " + (total - state.cleared);
    $("haze").style.opacity = String(0.9 * (1 - state.cleared / total));
  }

  // ---------- Toast ----------
  function showToast(kind, title, body) {
    const t = $("toast");
    t.className = "toast " + kind;
    t.innerHTML = `<strong>${esc(title)}</strong>${esc(body)}`;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 4500);
  }
  function hideToast() { $("toast").hidden = true; }

  // ---------- Selecting (tap mode) ----------
  function select(el) {
    if (state.selected) state.selected.classList.remove("selected");
    state.selected = el;
    if (el) el.classList.add("selected");
    stage.classList.toggle("has-selected", !!el);
  }

  // ---------- Bin hit test ----------
  function binAt(x, y) {
    for (const b of document.querySelectorAll(".bin")) {
      const r = b.getBoundingClientRect();
      if (x >= r.left - HIT_PAD && x <= r.right + HIT_PAD && y >= r.top - HIT_PAD && y <= r.bottom + HIT_PAD) return b;
    }
    return null;
  }
  function setHover(bin) {
    document.querySelectorAll(".bin.hover").forEach(b => b !== bin && b.classList.remove("hover"));
    if (bin) bin.classList.add("hover");
  }

  // ---------- Dragging ----------
  function onDown(e) {
    const el = e.target.closest(".trash");
    if (!el || state.over || el.classList.contains("pop") || drag) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect();
    drag = {
      el, id: e.pointerId, moved: false,
      sx: e.clientX, sy: e.clientY,
      dx: e.clientX - (r.left + r.width / 2),
      dy: e.clientY - (r.top + r.height / 2),
      lift: e.pointerType === "touch" ? TOUCH_LIFT : 0
    };
    el.classList.remove("returning", "shake");
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < DRAG_THRESHOLD) return;
      d.moved = true;
      d.el.classList.add("dragging");
      if (state.selected && state.selected !== d.el) select(null);
    }
    const sr = stage.getBoundingClientRect();
    const cx = e.clientX - d.dx;
    const cy = e.clientY - d.dy - d.lift;
    d.el.style.left = (cx - sr.left) + "px";
    d.el.style.top = (cy - sr.top) + "px";
    setHover(binAt(cx, cy) || binAt(e.clientX, e.clientY));
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    setHover(null);
    d.el.classList.remove("dragging");

    if (!d.moved) { select(state.selected === d.el ? null : d.el); return; }
    const cx = e.clientX - d.dx, cy = e.clientY - d.dy - d.lift;
    const bin = binAt(cx, cy) || binAt(e.clientX, e.clientY);
    if (bin) resolve(d.el, bin.dataset.cat, bin);
    else sendHome(d.el);
  }

  function onCancel(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const el = drag.el;
    drag = null; setHover(null);
    el.classList.remove("dragging");
    sendHome(el);
  }

  function sendHome(el) {
    el.classList.add("returning");
    el.style.left = el._home.x + "%";
    el.style.top = el._home.y + "%";
  }

  // ---------- Answering ----------
  function resolve(el, catId, binEl) {
    if (state.over || el.classList.contains("pop")) return;
    const item = el._item;
    const correct = catId === item.category;
    const first = !el._tried;
    el._tried = true;
    if (state.selected === el) select(null);

    if (correct) {
      if (first) {
        state.streak++;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        const gain = POINTS + (state.streak >= STREAK_MIN ? STREAK_BONUS : 0);
        state.score += gain;
        floatText("+" + gain, binEl);
      }
      state.results.push({ item, firstTry: first });
      state.cleared++;
      bump(binEl);
      el.classList.add("pop");
      setTimeout(() => el.remove(), 360);
      const cat = catById[item.category];
      showToast("good", `${first ? "Correct!" : "There it goes."} ${item.name} → ${cat.name}`, item.why);
      updateHud();
      if (state.cleared >= state.queue.length) {
        state.endMs = elapsedMs();   // freeze the clock at the last drop
        stopClock();
        setTimeout(() => finish(false), 800);
      }
    } else {
      if (first) state.streak = 0;
      el._wrong++;
      const wrongName = catById[catId].name;
      if (el._wrong > HINTS_BEFORE_REVEAL) {
        const right = catById[item.category];
        showToast("bad", `Not ${wrongName}. It belongs in ${right.name}.`, item.why);
      } else {
        showToast("bad", `Not ${wrongName}. Try again!`, "Hint: " + HINTS[item.category][el._wrong - 1]);
      }
      sendHome(el);
      el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
      updateHud();
    }
  }

  function bump(bin) {
    if (!bin) return;
    bin.classList.remove("bump"); void bin.offsetWidth; bin.classList.add("bump");
  }

  function floatText(text, bin) {
    if (!bin) return;
    const sr = stage.getBoundingClientRect(), br = bin.getBoundingClientRect();
    const f = document.createElement("div");
    f.className = "float-pts";
    f.textContent = text;
    f.style.left = (br.left - sr.left + br.width / 2 - 14) + "px";
    f.style.top = (br.top - sr.top - 6) + "px";
    stage.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }

  // ---------- Finish & save ----------
  function saveProgress(seconds, completed) {
    const base = { totalAnswered: 0, totalCorrect: 0, points: 0, bestStreak: 0, rounds: [], checks: [], byCategory: {}, missed: {}, lessons: {}, locations: {} };
    const p = Object.assign(base, SortWise.loadProgress() || {});
    p.locations = p.locations || {};
    const correct = state.results.filter(r => r.firstTry).length;

    p.totalAnswered += state.results.length;
    p.totalCorrect += correct;
    p.points += state.score;
    p.bestStreak = Math.max(p.bestStreak, state.bestStreak);
    state.results.forEach(r => {
      const c = p.byCategory[r.item.category] || (p.byCategory[r.item.category] = { answered: 0, correct: 0 });
      c.answered++;
      if (r.firstTry) {
        c.correct++;
        if (p.missed[r.item.id]) { p.missed[r.item.id]--; if (p.missed[r.item.id] <= 0) delete p.missed[r.item.id]; }
      } else {
        p.missed[r.item.id] = (p.missed[r.item.id] || 0) + 1;
      }
    });
    p.rounds.push({ date: new Date().toISOString(), correct, total: state.results.length, points: state.score, mode: "street", location: loc.id, seconds, timed, completed });
    p.rounds = p.rounds.slice(-MAX_HISTORY);

    const l = p.locations[loc.id] || { plays: 0, bestScore: 0, bestSeconds: 0 };
    const prevBestSec = l.bestSeconds, prevBestScore = l.bestScore;
    l.plays++;
    l.bestScore = Math.max(l.bestScore, state.score);
    if (completed && (!l.bestSeconds || seconds < l.bestSeconds)) l.bestSeconds = seconds;
    p.locations[loc.id] = l;
    SortWise.saveProgress(p);
    return { newBestTime: completed && (!prevBestSec || seconds < prevBestSec) && l.plays > 1, newBestScore: l.plays > 1 && state.score > prevBestScore };
  }

  function finish(timeUp) {
    if (state.over && !state.endMs && !timeUp) return;
    if (state.finished) return;
    state.finished = true;
    state.over = true;
    stopClock();
    hideToast();
    if (drag) { sendHome(drag.el); drag = null; setHover(null); }

    const ms = state.endMs != null ? state.endMs : Math.min(elapsedMs(), timed ? TIME_LIMIT * 1000 : Infinity);
    const seconds = Math.round(ms / 1000);
    const completed = state.cleared >= state.queue.length;

    let bonus = 0;
    if (timed && completed) {
      bonus = Math.max(0, Math.floor((TIME_LIMIT - seconds) / 3));
      state.score += bonus;
    }
    const flags = saveProgress(seconds, completed);

    const placed = state.results.length;
    const correct = state.results.filter(r => r.firstTry).length;
    const acc = placed ? Math.round((correct / placed) * 100) : 0;
    $("end-title").textContent = timeUp && !completed ? "Time's up!"
      : acc === 100 ? "Spotless!" : acc >= 70 ? "All cleaned up!" : "Cleaned up, with lessons learned";
    $("end-acc").textContent = placed ? acc + "%" : "–";
    $("end-pts").textContent = state.score;
    $("end-time").textContent = fmt(seconds);

    const notes = [];
    if (timeUp && !completed) notes.push(`You cleared ${state.cleared} of ${state.queue.length} items.`);
    if (bonus) notes.push(`Time bonus +${bonus}.`);
    if (flags.newBestTime) notes.push("New best time here!");
    else if (flags.newBestScore) notes.push("New best score here!");
    const note = $("end-note");
    note.textContent = notes.join(" ");
    note.hidden = !notes.length;

    const misses = state.results.filter(r => !r.firstTry);
    $("end-miss").className = "end-miss";
    $("end-miss").innerHTML = misses.length ? `
      <h3>Worth remembering</h3>
      <ul>${misses.map(r => `<li><strong>${r.item.emoji} ${esc(r.item.name)} → ${catById[r.item.category].name}</strong>${esc(r.item.why)}</li>`).join("")}</ul>` : "";
    $("ov-end").hidden = false;
    $("again-btn").focus({ preventScroll: true });
  }

  // ---------- Events ----------
  function showStart() {
    state.over = true;
    stopClock();
    $("hud").hidden = true;
    $("items").innerHTML = "";
    hideToast();
    renderLocationPicker();
    setLocation(loc.id);
    $("ov-end").hidden = true;
    $("ov-start").hidden = false;
  }

  function start() {
    $("ov-start").hidden = true;
    state.finished = false;
    newGame();
  }

  function bindEvents() {
    const layer = $("items");
    layer.addEventListener("pointerdown", onDown);
    layer.addEventListener("pointermove", onMove);
    layer.addEventListener("pointerup", onUp);
    layer.addEventListener("pointercancel", onCancel);
    stage.addEventListener("contextmenu", e => e.preventDefault());

    layer.addEventListener("keydown", e => {
      const el = e.target.closest(".trash");
      if (el && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); select(state.selected === el ? null : el); }
    });

    $("bins").addEventListener("click", e => {
      const bin = e.target.closest(".bin");
      if (!bin || state.over) return;
      if (!state.selected) {
        showToast("neutral", "Pick a piece of trash first", "Tap an item, then tap the bin. Or drag it straight onto a bin.");
        return;
      }
      resolve(state.selected, bin.dataset.cat, bin);
    });

    $("loc-grid").addEventListener("click", e => {
      const b = e.target.closest(".loc-btn");
      if (b) setLocation(b.dataset.loc);
    });
    $("timed").addEventListener("change", e => { timed = e.target.checked; updateModeNote(); savePrefs(); });

    $("start-btn").addEventListener("click", start);
    $("again-btn").addEventListener("click", () => { $("ov-end").hidden = true; start(); });
    $("change-btn").addEventListener("click", showStart);
  }

  // ---------- Init ----------
  async function init() {
    CATS = SortWise.CATEGORIES;
    catById = Object.fromEntries(CATS.map(c => [c.id, c]));
    $("limit-label").textContent = TIME_LIMIT;
    renderBins();
    bindEvents();
    try {
      const [ir, lr] = await Promise.all([fetch("data/waste-items.json"), fetch("data/locations.json")]);
      if (!ir.ok || !lr.ok) throw new Error("HTTP error");
      (await ir.json()).items.filter(i => catById[i.category]).forEach(i => { ITEMS[i.id] = i; });
      LOCATIONS = (await lr.json()).locations.filter(l => SortWiseScenes[l.id]);
      if (!LOCATIONS.length || !Object.keys(ITEMS).length) throw new Error("No data");
    } catch (err) {
      const el = $("load-error");
      el.textContent = "Couldn't load the game data. If you opened this file directly from your device, run it from a web server or GitHub Pages instead.";
      el.hidden = false;
      return;
    }

    const prefs = loadPrefs();
    loc = LOCATIONS.find(l => l.id === prefs.loc) || LOCATIONS[0];
    timed = !!prefs.timed;
    $("timed").checked = timed;
    updateModeNote();
    renderLocationPicker();
    setLocation(loc.id);
    $("start-btn").disabled = false;
  }

  document.addEventListener("DOMContentLoaded", init);
})();
