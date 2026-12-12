/* ==========================================================
   SortWise — Clean the Street
   A fixed scene with trash on the pavement. Drag each item
   into a bin (pointer events: mouse + touch), or tap an item
   and then tap a bin. A wrong bin sends the item back.
   Depends on js/app.js (window.SortWise).
   ========================================================== */

(function () {
  "use strict";

  const TOTAL = 10;
  const POINTS = 10;
  const STREAK_BONUS = 5;
  const STREAK_MIN = 3;
  const DRAG_THRESHOLD = 6;     // px before a press becomes a drag
  const TOUCH_LIFT = 38;        // px item floats above a finger
  const HIT_PAD = 8;            // forgiving drop area around bins
  const MAX_HISTORY = 100;

  const SHORT = {
    organic: "Organic", paper: "Paper", "plastic-metal": "Plastic / Metal",
    glass: "Glass", special: "Special", general: "General"
  };

  const $ = id => document.getElementById(id);
  const stage = $("street");

  let ITEMS = [];
  let CATS = [];
  let catById = {};

  const state = {
    queue: [], cleared: 0, score: 0, streak: 0, bestStreak: 0,
    results: [],        // one entry per item: { item, firstTry }
    selected: null, over: true
  };
  let drag = null;
  let toastTimer = null;

  // ---------- Helpers ----------
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickItems() {
    // One per bin for variety, then random fill
    const chosen = CATS.map(c => {
      const pool = ITEMS.filter(i => i.category === c.id);
      return pool[Math.floor(Math.random() * pool.length)];
    }).filter(Boolean);
    const used = new Set(chosen.map(i => i.id));
    const rest = shuffle(ITEMS.filter(i => !used.has(i.id)));
    while (chosen.length < TOTAL && rest.length) chosen.push(rest.pop());
    return shuffle(chosen);
  }

  // Scatter items over a jittered grid so they don't overlap
  function scatterSpots(n) {
    const cols = 4, rows = 3;
    const x0 = 11, x1 = 89, y0 = 30, y1 = 77;
    const cw = (x1 - x0) / cols, ch = (y1 - y0) / rows;
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([r, c]);
    return shuffle(cells).slice(0, n).map(([r, c]) => ({
      x: x0 + cw * (c + 0.5) + (Math.random() - 0.5) * cw * 0.15,
      y: y0 + ch * (r + 0.5) + (Math.random() - 0.5) * ch * 0.3
    }));
  }

  // ---------- Setup ----------
  function renderBins() {
    $("bins").innerHTML = CATS.map(c => `
      <button type="button" class="bin" data-cat="${c.id}" style="--bin-color:${c.color}" aria-label="${esc(c.name)} bin">
        <span class="bin-shape" aria-hidden="true">${c.emoji}</span>
        <span class="bin-label">${SHORT[c.id] || esc(c.name)}</span>
      </button>`).join("");
  }

  function newGame() {
    state.queue = pickItems();
    state.cleared = 0; state.score = 0; state.streak = 0; state.bestStreak = 0;
    state.results = []; state.selected = null; state.over = false;
    stage.classList.remove("has-selected");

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
      layer.appendChild(el);
    });

    $("hud").hidden = false;
    hideToast();
    updateHud();
  }

  function updateHud() {
    const total = state.queue.length;
    const pct = Math.round((state.cleared / total) * 100);
    $("meter-fill").style.width = pct + "%";
    $("meter").setAttribute("aria-valuenow", pct);
    $("hud-score").textContent = "⭐ " + state.score;
    $("hud-left").textContent = (total - state.cleared) + " left";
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

    if (!d.moved) {                       // a tap: select / unselect
      select(state.selected === d.el ? null : d.el);
      return;
    }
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
      if (state.cleared >= state.queue.length) setTimeout(finish, 800);
    } else {
      if (first) state.streak = 0;
      const right = catById[item.category];
      showToast("bad", `Not ${catById[catId].name}. ${item.name} belongs in ${right.name}.`, item.why);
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
  function saveProgress() {
    const base = { totalAnswered: 0, totalCorrect: 0, points: 0, bestStreak: 0, rounds: [], checks: [], byCategory: {}, missed: {}, lessons: {} };
    const p = Object.assign(base, SortWise.loadProgress() || {});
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
    p.rounds.push({ date: new Date().toISOString(), correct, total: state.results.length, points: state.score, mode: "street" });
    p.rounds = p.rounds.slice(-MAX_HISTORY);
    SortWise.saveProgress(p);
  }

  function finish() {
    state.over = true;
    hideToast();
    saveProgress();

    const total = state.results.length;
    const correct = state.results.filter(r => r.firstTry).length;
    const acc = Math.round((correct / total) * 100);
    $("end-title").textContent = acc === 100 ? "Spotless street!" : acc >= 70 ? "Street cleaned!" : "Cleaned up, with lessons learned";
    $("end-acc").textContent = acc + "%";
    $("end-pts").textContent = state.score;

    const misses = state.results.filter(r => !r.firstTry);
    $("end-miss").className = "end-miss";
    $("end-miss").innerHTML = misses.length ? `
      <h3>Worth remembering</h3>
      <ul>${misses.map(r => `<li><strong>${r.item.emoji} ${esc(r.item.name)} → ${catById[r.item.category].name}</strong>${esc(r.item.why)}</li>`).join("")}</ul>` : "";
    $("ov-end").hidden = false;
    $("again-btn").focus({ preventScroll: true });
  }

  // ---------- Events ----------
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

    $("start-btn").addEventListener("click", () => { $("ov-start").hidden = true; newGame(); });
    $("again-btn").addEventListener("click", () => { $("ov-end").hidden = true; newGame(); });
  }

  // ---------- Init ----------
  async function init() {
    CATS = SortWise.CATEGORIES;
    catById = Object.fromEntries(CATS.map(c => [c.id, c]));
    renderBins();
    bindEvents();
    try {
      const res = await fetch("data/waste-items.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      ITEMS = (await res.json()).items.filter(i => catById[i.category]);
      if (!ITEMS.length) throw new Error("No items");
      $("start-btn").disabled = false;
    } catch (err) {
      const el = $("load-error");
      el.textContent = "Couldn't load the waste items. If you opened this file directly from your device, run it from a web server or GitHub Pages instead.";
      el.hidden = false;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
