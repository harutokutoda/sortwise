/* ==========================================================
   SortWise — Progress Dashboard
   Reads progress saved by game.js and learn.js from
   localStorage. Depends on js/app.js (window.SortWise).
   ========================================================== */

(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function getProgress() {
    return Object.assign(
      { totalAnswered: 0, totalCorrect: 0, points: 0, bestStreak: 0,
        rounds: [], checks: [], byCategory: {}, missed: {}, lessons: {} },
      SortWise.loadProgress() || {}
    );
  }

  // ---------- Sections ----------
  function renderBeforeAfter(p) {
    const body = $("ba-body");
    const checks = p.checks;

    if (!checks.length) {
      body.innerHTML = `
        <p class="dash-note">Take the Quick Check to set your baseline. After some practice, retake it to see how much you've improved.</p>
        <a href="game.html?mode=check" class="btn btn-primary btn-sm">Take the Quick Check</a>`;
      return;
    }

    const first = checks[0];
    const last = checks[checks.length - 1];
    const a = pct(first.correct, first.total);
    const b = pct(last.correct, last.total);

    if (checks.length === 1) {
      body.innerHTML = `
        <div class="ba-grid">
          <div class="ba-box"><span class="ba-label">Baseline</span><strong>${a}%</strong><span class="ba-sub">${first.correct}/${first.total} correct</span></div>
          <div class="ba-box"><span class="ba-label">Retake</span><strong>–</strong><span class="ba-sub">not yet</span></div>
        </div>
        <p class="dash-note">Play a few rounds and read the lessons, then retake the Quick Check.</p>
        <a href="learn.html" class="btn btn-ghost btn-sm">Go to lessons</a>`;
      return;
    }

    const diff = b - a;
    const text = diff > 0 ? `Up ${diff} percentage points since your baseline`
      : diff < 0 ? `Down ${Math.abs(diff)} percentage points since your baseline`
      : "Same as your baseline";
    const bars = checks.slice(-10).map((c, i, arr) => {
      const v = pct(c.correct, c.total);
      const cls = checks.length <= 10 && i === 0 ? "first" : i === arr.length - 1 ? "last" : "";
      return `<div class="trend-bar ${cls}" style="height:${Math.max(v, 4)}%" title="${v}%"><span>${v}</span></div>`;
    }).join("");

    body.innerHTML = `
      <div class="ba-grid">
        <div class="ba-box"><span class="ba-label">Baseline</span><strong>${a}%</strong><span class="ba-sub">${first.correct}/${first.total} correct</span></div>
        <div class="ba-box after"><span class="ba-label">Latest</span><strong>${b}%</strong><span class="ba-sub">${last.correct}/${last.total} correct</span></div>
      </div>
      <p class="ba-delta ${diff > 0 ? "up" : ""}">${text}</p>
      <div class="trend" role="img" aria-label="Quick Check scores over time">${bars}</div>
      <p class="trend-cap">Each bar is one Quick Check (${checks.length} so far).</p>
      <p class="ba-note">Each check uses different random items, and every check is six items, so small changes can be luck. More checks give a clearer picture.</p>`;
  }

  function renderStats(p, lessonTotal) {
    const done = Object.values(p.lessons).filter(l => l && l.done).length;
    const tiles = [
      [p.totalAnswered ? pct(p.totalCorrect, p.totalAnswered) + "%" : "–", "Round accuracy"],
      [p.points || 0, "Points"],
      [p.bestStreak || 0, "Best streak"],
      [done + "/" + (lessonTotal || 5), "Lessons done"]
    ];
    $("dash-stats").innerHTML = tiles.map(([v, l]) =>
      `<div class="dash-stat"><strong>${v}</strong><span>${l}</span></div>`).join("");
  }

  function renderCategories(p) {
    const rows = SortWise.CATEGORIES.map(c => {
      const s = p.byCategory[c.id];
      return { c, answered: s ? s.answered : 0, acc: s ? pct(s.correct, s.answered) : null };
    });
    const played = rows.filter(r => r.answered >= 3);
    let weakId = null;
    if (played.length > 1) {
      const worst = played.reduce((m, r) => (r.acc < m.acc ? r : m));
      if (worst.acc < 100) weakId = worst.c.id;
    }

    $("cat-bars").innerHTML = rows.map(r => `
      <div class="cat-row${r.acc === null ? " none" : ""}${r.c.id === weakId ? " weak" : ""}" style="--cat-color:${r.c.color}">
        <span class="cat-name"><span aria-hidden="true">${r.c.emoji}</span> ${r.c.name}</span>
        <span class="cat-track"><span class="cat-fill" style="display:block;width:${r.acc || 0}%"></span></span>
        <span class="cat-pct">${r.acc === null ? "–" : r.acc + "%"}</span>
      </div>`).join("");
  }

  function renderMissed(p, items) {
    const ids = Object.keys(p.missed).filter(id => items[id])
      .sort((a, b) => p.missed[b] - p.missed[a]).slice(0, 5);
    const catById = Object.fromEntries(SortWise.CATEGORIES.map(c => [c.id, c]));

    $("miss-body").innerHTML = ids.length
      ? `<ul class="miss-list">${ids.map(id => {
          const it = items[id], cat = catById[it.category];
          return `<li><span class="m-emoji" aria-hidden="true">${it.emoji}</span>
            <span class="m-name">${esc(it.name)}</span>
            <span class="m-cat">${cat.emoji} ${cat.name}</span></li>`;
        }).join("")}</ul>`
      : `<p class="dash-note">${p.totalAnswered ? "No missed items right now. Nice work!" : "Play a Sorting Round and the items you miss will show up here, so you can practise them."}</p>`;
  }

  function renderLessons(p, lessons) {
    $("les-body").innerHTML = lessons.length
      ? `<ul class="les-list">${lessons.map(l => {
          const d = p.lessons[l.id];
          return `<li class="${d && d.done ? "done" : ""}">
            <span class="l-emoji" aria-hidden="true">${l.emoji}</span>
            <a class="l-name" href="learn.html#${l.id}">${esc(l.title)}</a>
            <span class="l-state">${d && d.done ? `✓ ${d.best}/${d.total}` : "Not started"}</span></li>`;
        }).join("")}</ul>`
      : "";
  }

  function renderLocations(p, locations) {
    const stats = p.locations || {};
    const played = locations.filter(l => stats[l.id] && stats[l.id].plays);
    $("loc-card").hidden = !played.length;
    if (!played.length) return;
    $("loc-body").innerHTML = `<ul class="les-list">${played.map(l => {
      const s = stats[l.id];
      return `<li><span class="l-emoji" aria-hidden="true">${l.emoji}</span>
        <span class="l-name">${esc(l.name)}</span>
        <span class="l-state">${s.plays}× · ${s.bestScore} pts${s.bestSeconds ? " · " + Math.floor(s.bestSeconds / 60) + ":" + String(s.bestSeconds % 60).padStart(2, "0") : ""}</span></li>`;
    }).join("")}</ul>`;
  }

  // ---------- Actions ----------
  function exportData() {
    const p = getProgress();
    const blob = new Blob([JSON.stringify(p, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sortwise-results.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function resetData() {
    if (!confirm("Clear all your SortWise progress on this device? This can't be undone.")) return;
    try { localStorage.removeItem(SortWise.STORAGE_KEY); } catch (e) { /* ignore */ }
    location.reload();
  }

  // ---------- Init ----------
  async function init() {
    const p = getProgress();
    const hasData = p.totalAnswered || p.checks.length || Object.keys(p.lessons).length || Object.keys(p.locations || {}).length;

    $("dash-empty").hidden = !!hasData;
    $("dash-content").hidden = !hasData;
    if (!hasData) return;

    let items = {}, lessons = [], locations = [];
    try {
      const [ir, lr, cr] = await Promise.all([fetch("data/waste-items.json"), fetch("data/lessons.json"), fetch("data/locations.json")]);
      if (ir.ok) (await ir.json()).items.forEach(i => { items[i.id] = i; });
      if (lr.ok) lessons = (await lr.json()).lessons;
      if (cr.ok) locations = (await cr.json()).locations;
    } catch (e) { /* sections degrade gracefully */ }

    renderBeforeAfter(p);
    renderStats(p, lessons.length);
    renderCategories(p);
    renderMissed(p, items);
    renderLessons(p, lessons);
    renderLocations(p, locations);

    $("export-btn").addEventListener("click", exportData);
    $("reset-btn").addEventListener("click", resetData);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
