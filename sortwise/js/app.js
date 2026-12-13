/* ==========================================================
   SortWise — shared app shell
   Loaded on every page. Renders header/footer, shared data
   (categories) and small helpers used by other scripts.
   ========================================================== */

(function () {
  "use strict";

  // ---------- Shared data ----------
  // Region-neutral categories. Local systems may merge or split these.
  const CATEGORIES = [
    { id: "organic",       name: "Organic",        emoji: "🍃", color: "var(--c-organic)",       blurb: "Food scraps, peels, garden waste" },
    { id: "paper",         name: "Paper & Card",   emoji: "📄", color: "var(--c-paper)",         blurb: "Clean, dry paper and cardboard" },
    { id: "plastic-metal", name: "Plastic & Metal",emoji: "♻️", color: "var(--c-plastic-metal)", blurb: "Rinsed bottles, tins and cans" },
    { id: "glass",         name: "Glass",          emoji: "🫙", color: "var(--c-glass)",         blurb: "Bottles and jars, lids off" },
    { id: "special",       name: "Special Waste",  emoji: "⚠️", color: "var(--c-special)",       blurb: "Batteries, e-waste, medicines" },
    { id: "general",       name: "General",        emoji: "🗑️", color: "var(--c-general)",       blurb: "What can't be recycled or composted" }
  ];

  const NAV = [
    { href: "index.html",     label: "Home",      page: "home" },
    { href: "game.html",      label: "Play",      page: "game" },
    { href: "street.html",    label: "Clean Up",  page: "street" },
    { href: "learn.html",     label: "Learn",     page: "learn" },
    { href: "lookup.html",    label: "Lookup",    page: "lookup" },
    { href: "dashboard.html", label: "Progress",  page: "dashboard" }
  ];

  const STORAGE_KEY = "sortwise.progress.v1";

  // ---------- Storage helpers (safe in private mode) ----------
  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveProgress(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- Header & footer ----------
  function renderHeader() {
    const mount = document.getElementById("site-header");
    if (!mount) return;
    const current = document.body.dataset.page;

    const links = NAV.map(n =>
      `<li><a href="${n.href}"${n.page === current ? ' aria-current="page"' : ""}>${n.label}</a></li>`
    ).join("");

    mount.outerHTML = `
      <header class="site-header" id="header">
        <div class="container header-inner">
          <a href="index.html" class="brand">
            <img src="assets/icons/logo.svg" alt="" width="34" height="34">
            <span>SortWise</span>
          </a>
          <button class="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
            <span class="nav-toggle-bars"></span>
          </button>
          <nav class="site-nav" id="site-nav" aria-label="Main">
            <ul>${links}</ul>
          </nav>
        </div>
      </header>`;

    const header = document.getElementById("header");
    const toggle = header.querySelector(".nav-toggle");
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    // Close menu after picking a link or pressing Escape
    header.querySelectorAll(".site-nav a").forEach(a =>
      a.addEventListener("click", () => header.classList.remove("nav-open"))
    );
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && header.classList.contains("nav-open")) {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  function renderFooter() {
    const mount = document.getElementById("site-footer");
    if (!mount) return;
    const year = new Date().getFullYear();
    mount.outerHTML = `
      <footer class="site-footer">
        <div class="container footer-inner">
          <p><strong>SortWise</strong> · Learn it. Sort it. Make a difference. · © ${year}</p>
          <p class="footer-note">General guidance. Always check your local rules.</p>
          <ul class="footer-links">
            <li><a href="learn.html">Learn</a></li>
            <li><a href="lookup.html">Lookup</a></li>
            <li><a href="dashboard.html">Progress</a></li>
          </ul>
        </div>
      </footer>`;
  }

  // ---------- Home page pieces ----------
  function renderCategories() {
    const grid = document.getElementById("category-grid");
    if (!grid) return;
    grid.innerHTML = CATEGORIES.map(c => `
      <div class="cat-card" style="--cat-color:${c.color}">
        <div class="cat-emoji" aria-hidden="true">${c.emoji}</div>
        <h3>${c.name}</h3>
        <p>${c.blurb}</p>
      </div>`).join("");
  }

  function renderProgressTeaser() {
    const box = document.getElementById("progress-teaser");
    if (!box) return;
    const p = loadProgress();
    if (!p || !p.totalAnswered) return; // keep default empty-state text

    const accuracy = Math.round((p.totalCorrect / p.totalAnswered) * 100);
    box.innerHTML = `
      <div class="stat-row">
        <div class="stat"><strong>${accuracy}%</strong><span>Accuracy</span></div>
        <div class="stat"><strong>${p.points || 0}</strong><span>Points</span></div>
      </div>`;
  }

  // ---------- Public API for other scripts ----------
  window.SortWise = { CATEGORIES, loadProgress, saveProgress, STORAGE_KEY };

  document.addEventListener("DOMContentLoaded", () => {
    renderHeader();
    renderFooter();
    renderCategories();
    renderProgressTeaser();
  });
})();
