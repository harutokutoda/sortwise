/* ==========================================================
   SortWise — Sort Game
   Two modes:
   - "round": 10 items, feedback + points after each answer
   - "check": 6 items (one per bin), no hints; used to measure
              learning (first check = baseline, later = retakes)
   Depends on js/app.js (window.SortWise).
   ========================================================== */

(function () {
  "use strict";

  const ROUND_SIZE = 10;
  const POINTS_CORRECT = 10;
  const POINTS_STREAK_BONUS = 5;   // added from the 3rd correct answer in a row
  const STREAK_MIN = 3;
  const MAX_HISTORY = 100;          // stored rounds/checks kept on device

  const $ = id => document.getElementById(id);

  let ITEMS = [];
  let CATS = [];
  let catById = {};

  const state = {
    mode: "round",
    queue: [],
    index: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    answers: [],     // { item, chosen, correct }
    locked: false
  };

  // ---------- Utilities ----------
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickOnePerCategory() {
    return CATS.map(c => {
      const pool = ITEMS.filter(i => i.category === c.id);
      return pool[Math.floor(Math.random() * pool.length)];
    }).filter(Boolean);
  }

  function emptyProgress() {
    return {
      totalAnswered: 0, totalCorrect: 0, points: 0, bestStreak: 0,
      rounds: [], checks: [], byCategory: {}, missed: {}
    };
  }

  function getProgress() {
    const p = SortWise.loadProgress();
    return Object.assign(emptyProgress(), p || {});
  }

  function show(screen) {
    ["start", "play", "results"].forEach(s => { $("screen-" + s).hidden = s !== screen; });
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  // ---------- Building a game ----------
  function buildQueue(mode) {
    if (mode === "check") return shuffle(pickOnePerCategory());

    // Round: one item per bin for variety, a missed item or two to revisit, then random fill
    const chosen = pickOnePerCategory();
    const used = new Set(chosen.map(i => i.id));

    const missed = getProgress().missed;
    const revisit = shuffle(ITEMS.filter(i => missed[i.id] && !used.has(i.id))).slice(0, 2);
    revisit.forEach(i => { chosen.push(i); used.add(i.id); });

    const rest = shuffle(ITEMS.filter(i => !used.has(i.id)));
    while (chosen.length < ROUND_SIZE && rest.length) chosen.push(rest.pop());
    return shuffle(chosen);
  }

  // ---------- Stopwatch (Sorting Round only; the Quick Check stays untimed) ----------
  const clock = { start: 0, pausedAt: 0, pausedTotal: 0, iv: null };
  const clockNow = () => performance.now();
  const elapsedSec = () => ((clock.pausedAt || clockNow()) - clock.start - clock.pausedTotal) / 1000;
  const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  function stopClock() { if (clock.iv) clearInterval(clock.iv); clock.iv = null; }
  function startClock() {
    stopClock();
    clock.start = clockNow(); clock.pausedAt = 0; clock.pausedTotal = 0;
    $("play-time").textContent = "⏱ 0:00";
    clock.iv = setInterval(() => { $("play-time").textContent = "⏱ " + fmtTime(Math.floor(elapsedSec())); }, 500);
  }
  document.addEventListener("visibilitychange", () => {
    if (!clock.iv) return;
    if (document.hidden) clock.pausedAt = clockNow();
    else if (clock.pausedAt) { clock.pausedTotal += clockNow() - clock.pausedAt; clock.pausedAt = 0; }
  });

  function startGame(mode) {
    state.mode = mode;
    state.queue = buildQueue(mode);
    state.index = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.answers = [];

    $("play-label").textContent = mode === "check" ? "Quick Check" : "Sorting Round";
    $("play-score").hidden = mode === "check";
    $("play-time").hidden = mode === "check";
    stopClock();
    if (mode === "round") startClock();
    document.body.classList.toggle("mode-check", mode === "check");
    show("play");
    renderItem();
  }

  // ---------- Rendering ----------
  function renderBins() {
    $("bin-grid").innerHTML = CATS.map((c, i) => `
      <button type="button" class="bin-btn" data-cat="${c.id}" style="--bin-color:${c.color}">
        <span class="bin-emoji" aria-hidden="true">${c.emoji}</span>
        <span>${c.name}</span>
        <span class="bin-key" aria-hidden="true">${i + 1}</span>
      </button>`).join("");
  }

  function renderItem() {
    const item = state.queue[state.index];
    const total = state.queue.length;
    state.locked = false;

    $("play-count").textContent = `${state.index + 1} / ${total}`;
    $("progress-fill").style.width = `${(state.index / total) * 100}%`;
    $("play-score").textContent = `${state.score} pts`;

    const card = $("item-card");
    card.className = "item-card";
    void card.offsetWidth; // restart pop-in animation
    $("item-emoji").textContent = item.emoji;
    $("item-name").textContent = item.name;

    $("feedback").hidden = true;
    updateStreak();

    document.querySelectorAll(".bin-btn").forEach(b => {
      b.disabled = false;
      b.classList.remove("was-correct", "was-wrong", "drop-hover");
      b.style.opacity = "";
    });
  }

  function updateStreak() {
    const el = $("streak");
    if (state.mode === "round" && state.streak >= STREAK_MIN) {
      el.textContent = `🔥 ${state.streak} in a row`;
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }

  // ---------- Answering ----------
  function choose(catId) {
    if (state.locked) return;
    state.locked = true;

    const item = state.queue[state.index];
    const correct = catId === item.category;
    state.answers.push({ item, chosen: catId, correct });

    if (correct) {
      state.streak++;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.score += POINTS_CORRECT + (state.streak >= STREAK_MIN ? POINTS_STREAK_BONUS : 0);
    } else {
      state.streak = 0;
    }

    const bins = document.querySelectorAll(".bin-btn");
    bins.forEach(b => { b.disabled = true; });

    if (state.mode === "check") {
      // No hints during the check: mark the choice neutrally and move on
      const picked = document.querySelector(`.bin-btn[data-cat="${catId}"]`);
      if (picked) picked.style.opacity = "1";
      setTimeout(next, 450);
      return;
    }

    // Round mode: show the right answer and explanation
    bins.forEach(b => {
      if (b.dataset.cat === item.category) b.classList.add("was-correct");
      else if (b.dataset.cat === catId) b.classList.add("was-wrong");
    });
    $("item-card").classList.add(correct ? "is-correct" : "is-wrong");
    $("play-score").textContent = `${state.score} pts`;
    updateStreak();
    showFeedback(item, correct);
  }

  function showFeedback(item, correct) {
    const cat = catById[item.category];
    const fb = $("feedback");
    fb.className = "feedback " + (correct ? "good" : "bad");
    $("fb-icon").textContent = correct ? "✓" : "✕";
    $("fb-title").textContent = correct ? pickPraise() : "Not quite";
    $("fb-answer").textContent = `${cat.emoji} ${cat.name}`;
    $("fb-why").textContent = item.why;
    $("fb-tip").textContent = item.tip;
    $("fb-varies").hidden = !item.varies;

    const last = state.index === state.queue.length - 1;
    $("next-btn").textContent = last ? "See results →" : "Next item →";
    fb.hidden = false;

    // Keep the explanation in view on small screens
    requestAnimationFrame(() => fb.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    $("next-btn").focus({ preventScroll: true });
  }

  function pickPraise() {
    const words = ["Correct!", "Spot on!", "Nice one!", "Exactly right!", "Well sorted!"];
    return words[Math.floor(Math.random() * words.length)];
  }

  function next() {
    state.index++;
    if (state.index >= state.queue.length) finish();
    else renderItem();
  }

  // ---------- Finishing & saving ----------
  function finish() {
    $("progress-fill").style.width = "100%";
    const seconds = state.mode === "round" ? Math.round(elapsedSec()) : 0;
    stopClock();
    const total = state.answers.length;
    const correct = state.answers.filter(a => a.correct).length;
    const accuracy = Math.round((correct / total) * 100);

    const p = getProgress();
    const date = new Date().toISOString();
    let compareText = "";

    if (state.mode === "round") {
      p.totalAnswered += total;
      p.totalCorrect += correct;
      p.points += state.score;
      p.bestStreak = Math.max(p.bestStreak, state.bestStreak);
      state.answers.forEach(a => {
        const c = p.byCategory[a.item.category] || (p.byCategory[a.item.category] = { answered: 0, correct: 0 });
        c.answered++;
        if (a.correct) c.correct++;
        if (a.correct) { if (p.missed[a.item.id]) p.missed[a.item.id]--; if (p.missed[a.item.id] <= 0) delete p.missed[a.item.id]; }
        else p.missed[a.item.id] = (p.missed[a.item.id] || 0) + 1;
      });
      p.rounds.push({ date, correct, total, points: state.score, seconds });
      p.rounds = p.rounds.slice(-MAX_HISTORY);
    } else {
      const first = p.checks[0];
      p.checks.push({ date, correct, total });
      p.checks = p.checks.slice(-MAX_HISTORY);
      if (!first) {
        compareText = "This is your baseline. Play a few rounds and read the lessons, then retake the Quick Check to see how much you've improved.";
      } else {
        const before = Math.round((first.correct / first.total) * 100);
        const diff = accuracy - before;
        const change = diff > 0 ? `up ${diff} points` : diff < 0 ? `down ${Math.abs(diff)} points` : "the same";
        compareText = `Your first check scored ${before}%. Today you scored ${accuracy}%, which is ${change}.`;
      }
    }
    SortWise.saveProgress(p);

    // Results screen
    $("results-eyebrow").textContent = state.mode === "check" ? "Quick Check complete" : "Round complete";
    $("results-title").textContent = resultHeadline(accuracy);
    $("res-correct").textContent = `${correct}/${total}`;
    $("res-accuracy").textContent = `${accuracy}%`;
    $("res-points").textContent = state.score;
    $("res-points-box").hidden = state.mode === "check";
    $("res-time-box").hidden = state.mode === "check";
    $("res-time").textContent = fmtTime(seconds);

    const cmp = $("res-compare");
    cmp.textContent = compareText;
    cmp.hidden = !compareText;

    $("review-title").textContent = state.mode === "check" ? "Answers and explanations" : "Review your answers";
    $("review-list").innerHTML = state.answers.map(a => {
      const right = catById[a.item.category];
      const picked = catById[a.chosen];
      const detail = a.correct
        ? `${right.name}`
        : `You chose ${picked.name} · belongs in <strong>${right.name}</strong>`;
      return `
        <li class="review-item ${a.correct ? "ok" : "miss"}">
          <span class="r-emoji" aria-hidden="true">${a.item.emoji}</span>
          <span class="r-name">${a.item.name}</span>
          <span class="r-detail">${detail}${a.correct ? "" : ". " + a.item.why}</span>
          <span class="r-mark" aria-label="${a.correct ? "Correct" : "Incorrect"}">${a.correct ? "✓" : "✕"}</span>
        </li>`;
    }).join("");

    $("again-btn").textContent = state.mode === "check" ? "Play a sorting round" : "Play again";
    show("results");
    updateCheckBadge();
  }

  function resultHeadline(acc) {
    if (acc === 100) return "Perfect sorting!";
    if (acc >= 80) return "Great sorting!";
    if (acc >= 50) return "Good effort!";
    return "Plenty to learn, and that's the point";
  }

  function updateCheckBadge() {
    const checks = getProgress().checks;
    const badge = $("check-badge");
    if (!checks.length) { badge.textContent = "Start here"; return; }
    const last = checks[checks.length - 1];
    badge.textContent = `Last: ${last.correct}/${last.total}`;
  }

  // ---------- Events ----------
  function bindEvents() {
    document.querySelectorAll(".mode-card").forEach(btn =>
      btn.addEventListener("click", () => startGame(btn.dataset.mode))
    );

    $("bin-grid").addEventListener("click", e => {
      const btn = e.target.closest(".bin-btn");
      if (btn && !btn.disabled) choose(btn.dataset.cat);
    });

    $("next-btn").addEventListener("click", next);
    $("again-btn").addEventListener("click", () => startGame("round"));
    $("menu-btn").addEventListener("click", () => show("start"));

    // Keyboard: 1–6 picks a bin, Enter continues
    document.addEventListener("keydown", e => {
      if ($("screen-play").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= CATS.length && !state.locked) {
        choose(CATS[n - 1].id);
      } else if (e.key === "Enter" && !$("feedback").hidden && document.activeElement !== $("next-btn")) {
        next();
      }
    });

    // Drag and drop (desktop). Tapping remains the main control.
    const card = $("item-card");
    card.addEventListener("dragstart", e => {
      if (state.locked) { e.preventDefault(); return; }
      e.dataTransfer.setData("text/plain", "item");
      e.dataTransfer.effectAllowed = "move";
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", () => card.classList.remove("dragging"));

    const grid = $("bin-grid");
    grid.addEventListener("dragover", e => {
      const btn = e.target.closest(".bin-btn");
      if (!btn || state.locked) return;
      e.preventDefault();
      grid.querySelectorAll(".drop-hover").forEach(b => b !== btn && b.classList.remove("drop-hover"));
      btn.classList.add("drop-hover");
    });
    grid.addEventListener("dragleave", e => {
      const btn = e.target.closest(".bin-btn");
      if (btn && !btn.contains(e.relatedTarget)) btn.classList.remove("drop-hover");
    });
    grid.addEventListener("drop", e => {
      const btn = e.target.closest(".bin-btn");
      if (!btn) return;
      e.preventDefault();
      btn.classList.remove("drop-hover");
      choose(btn.dataset.cat);
    });
  }

  // ---------- Init ----------
  async function init() {
    CATS = SortWise.CATEGORIES;
    catById = Object.fromEntries(CATS.map(c => [c.id, c]));
    renderBins();
    bindEvents();
    updateCheckBadge();

    const modeBtns = document.querySelectorAll(".mode-card");
    modeBtns.forEach(b => { b.disabled = true; });

    try {
      const res = await fetch("data/waste-items.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      ITEMS = data.items.filter(i => catById[i.category]);
      if (!ITEMS.length) throw new Error("No items");
    } catch (err) {
      const el = $("load-error");
      el.textContent = "Couldn't load the waste items. If you opened this file directly from your device, run it from a web server or GitHub Pages instead.";
      el.hidden = false;
      return;
    }

    modeBtns.forEach(b => { b.disabled = false; });

    // Allow deep links like game.html?mode=check
    const mode = new URLSearchParams(location.search).get("mode");
    if (mode === "check" || mode === "round") startGame(mode);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
