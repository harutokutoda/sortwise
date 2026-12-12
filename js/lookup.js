/* ==========================================================
   SortWise — Waste Lookup
   Searches data/waste-items.json by name and aliases, with
   light typo tolerance. Supports ?q= links from the homepage.
   Depends on js/app.js (window.SortWise).
   ========================================================== */

(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const MAX_RESULTS = 12;

  let ITEMS = [];
  let catById = {};
  let activeCat = "all";

  // ---------- Text helpers ----------
  function norm(s) {
    return s.toLowerCase()
      .replace(/aluminum/g, "aluminium")
      .replace(/[^a-z0-9\s-]/g, " ")
      .replace(/[-\s]+/g, " ")
      .trim();
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // Rough singular form: batteries → battery, boxes → box, cans → can
  function stem(w) {
    if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (w.length > 4 && /(ses|xes|ches|shes)$/.test(w)) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
    return w;
  }

  // Levenshtein distance, stopping early once it passes `max`
  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      let rowMin = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        rowMin = Math.min(rowMin, cur[j]);
      }
      if (rowMin > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  // ---------- Scoring ----------
  // Each item gets a list of searchable phrases: its name plus aliases.
  function scorePhrase(q, qTokens, phrase) {
    if (phrase === q) return 100;
    if (phrase.startsWith(q)) return 85;
    if (phrase.includes(q)) return 65;

    // Every query word must match some word in the phrase
    const words = phrase.split(" ");
    let total = 0;
    for (const t of qTokens) {
      let best = 0;
      for (const w of words) {
        if (w === t) best = Math.max(best, 30);
        else if (w.startsWith(t)) best = Math.max(best, 24);
        else if (t.length >= 4 && editDistance(t, w, 1) <= 1) best = Math.max(best, 18);
        else if (t.length >= 4 && stem(t) === stem(w)) best = Math.max(best, 22); // plurals
      }
      if (!best) return 0;
      total += best;
    }
    return Math.min(60, total / qTokens.length + 20);
  }

  function search(query) {
    const q = norm(query);
    if (!q) return [];
    const qTokens = q.split(" ").filter(Boolean);

    const scored = [];
    for (const item of ITEMS) {
      let best = 0, via = null;
      for (const phrase of item._phrases) {
        const s = scorePhrase(q, qTokens, phrase.text);
        // Prefer matches on the real name over aliases
        const adj = phrase.isName ? s : s - 3;
        if (adj > best) { best = adj; via = phrase; }
      }
      if (best > 0) scored.push({ item, score: best, via });
    }
    scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
    return scored;
  }

  // ---------- Rendering ----------
  function cardHtml(item, via) {
    const cat = catById[item.category];
    const matchNote = via && !via.isName && !norm(item.name).includes(via.text) ? `<p class="rc-match">Matched “${escapeHtml(via.raw)}”</p>` : "";
    return `
      <article class="result-card" style="--cat-color:${cat.color}">
        <div class="rc-head">
          <span class="rc-emoji" aria-hidden="true">${item.emoji}</span>
          <div>
            <h3 class="rc-name">${escapeHtml(item.name)}</h3>
            <span class="rc-bin"><span aria-hidden="true">${cat.emoji}</span> ${cat.name}</span>
          </div>
        </div>
        <p class="rc-why">${escapeHtml(item.why)}</p>
        <p class="rc-tip"><span aria-hidden="true">💡</span> ${escapeHtml(item.tip)}</p>
        ${item.varies ? `<p class="rc-varies">Rules for this item vary by area, so check what yours accepts.</p>` : ""}
        ${matchNote}
      </article>`;
  }

  function render() {
    const raw = $("lookup-q").value;
    const q = norm(raw);
    $("clear-btn").hidden = !raw;

    let list;
    if (q) {
      list = search(raw);
    } else {
      list = ITEMS.slice().sort((a, b) => a.name.localeCompare(b.name)).map(item => ({ item }));
    }
    if (activeCat !== "all") list = list.filter(r => r.item.category === activeCat);

    const showAll = !q;
    const shown = showAll ? list : list.slice(0, MAX_RESULTS);

    $("tricky").hidden = !!q || activeCat !== "all";
    $("no-match").hidden = !(q && !list.length);

    const catName = activeCat === "all" ? "" : ` in ${catById[activeCat].name}`;
    if (q) {
      $("result-meta").textContent = list.length
        ? `${list.length} result${list.length === 1 ? "" : "s"} for “${raw.trim()}”${catName}`
        : `No results for “${raw.trim()}”${catName}`;
    } else {
      $("result-meta").textContent = activeCat === "all"
        ? `Browse all ${ITEMS.length} items, or type to search`
        : `${list.length} items${catName}`;
    }

    $("results").innerHTML = shown.map(r => cardHtml(r.item, r.via)).join("");
  }

  function renderChips() {
    const cats = [{ id: "all", name: "All", emoji: "✨", color: "var(--forest)" }].concat(SortWise.CATEGORIES);
    $("cat-chips").innerHTML = cats.map(c => `
      <button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === activeCat}" style="--chip-color:${c.color}">
        <span aria-hidden="true">${c.emoji}</span> ${c.name}
      </button>`).join("");

    const tricky = ITEMS.filter(i => i.difficulty >= 3);
    $("tricky-chips").innerHTML = tricky.map(i => `
      <button type="button" class="chip" data-q="${escapeHtml(i.name)}">
        <span aria-hidden="true">${i.emoji}</span> ${escapeHtml(i.name)}
      </button>`).join("");
  }

  function syncUrl() {
    const q = $("lookup-q").value.trim();
    const url = new URL(location.href);
    if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
    try { history.replaceState(null, "", url); } catch (e) { /* ignore */ }
  }

  // ---------- Events ----------
  function bindEvents() {
    const input = $("lookup-q");
    let t;
    input.addEventListener("input", () => {
      render();
      clearTimeout(t);
      t = setTimeout(syncUrl, 400);
    });
    $("lookup-form").addEventListener("submit", e => { e.preventDefault(); input.blur(); syncUrl(); });

    $("clear-btn").addEventListener("click", () => {
      input.value = "";
      render(); syncUrl(); input.focus();
    });

    $("cat-chips").addEventListener("click", e => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      activeCat = chip.dataset.cat;
      $("cat-chips").querySelectorAll(".chip").forEach(c =>
        c.setAttribute("aria-pressed", String(c.dataset.cat === activeCat)));
      render();
    });

    $("tricky-chips").addEventListener("click", e => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      input.value = chip.dataset.q;
      render(); syncUrl();
    });
  }

  // ---------- Init ----------
  async function init() {
    catById = Object.fromEntries(SortWise.CATEGORIES.map(c => [c.id, c]));
    try {
      const res = await fetch("data/waste-items.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      ITEMS = data.items.filter(i => catById[i.category]);
    } catch (err) {
      const el = $("load-error");
      el.textContent = "Couldn't load the waste items. If you opened this file directly from your device, run it from a web server or GitHub Pages instead.";
      el.hidden = false;
      return;
    }

    ITEMS.forEach(item => {
      item._phrases = [{ text: norm(item.name), raw: item.name, isName: true }]
        .concat((item.aliases || []).map(a => ({ text: norm(a), raw: a, isName: false })));
    });

    renderChips();
    bindEvents();

    const q = new URLSearchParams(location.search).get("q");
    if (q) $("lookup-q").value = q;
    render();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
