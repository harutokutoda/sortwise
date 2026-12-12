/* ==========================================================
   SortWise — Learn Center
   Lessons from data/lessons.json, quizzes built from
   data/waste-items.json. Hash routing: learn.html#lesson-id
   Depends on js/app.js (window.SortWise).
   ========================================================== */

(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  let LESSONS = [];
  let ITEMS = {};
  let CATS = [];
  let catById = {};

  const quiz = { lesson: null, index: 0, correct: 0, locked: false };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function getProgress() {
    return Object.assign({ lessons: {} }, SortWise.loadProgress() || {});
  }

  function markDone(lessonId, correct, total) {
    const p = getProgress();
    const prev = p.lessons[lessonId];
    p.lessons[lessonId] = {
      done: true,
      best: Math.max(correct, prev ? prev.best : 0),
      total,
      date: new Date().toISOString()
    };
    SortWise.saveProgress(p);
  }

  // ---------- List view ----------
  function renderList() {
    const done = getProgress().lessons;
    const count = LESSONS.filter(l => done[l.id] && done[l.id].done).length;
    $("learn-progress").textContent = count ? `${count} of ${LESSONS.length} lessons complete` : "";

    $("lesson-list").innerHTML = LESSONS.map(l => {
      const isDone = done[l.id] && done[l.id].done;
      return `
        <li>
          <a class="lesson-card${isDone ? " done" : ""}" href="#${l.id}">
            <span class="lesson-icon" aria-hidden="true">${l.emoji}</span>
            <span class="lesson-name">${esc(l.title)}</span>
            <span class="lesson-status">${isDone ? "✓ Done" : l.minutes + " min"}</span>
            <span class="lesson-sum">${esc(l.summary)}</span>
          </a>
        </li>`;
    }).join("");
  }

  // ---------- Lesson view ----------
  function renderLesson(lesson) {
    $("lesson-body").innerHTML = `
      <header class="lesson-head">
        <h1>${lesson.emoji} ${esc(lesson.title)}</h1>
        <p class="lesson-meta">${lesson.minutes} min read</p>
      </header>
      ${lesson.sections.map(s => `
        <section class="lesson-section">
          <h2>${esc(s.heading)}</h2>
          <p>${esc(s.body)}</p>
        </section>`).join("")}
      <aside class="key-points">
        <h2>Key points</h2>
        <ul>${lesson.keyPoints.map(k => `<li>${esc(k)}</li>`).join("")}</ul>
      </aside>`;
    startQuiz(lesson);
  }

  // ---------- Quiz ----------
  function startQuiz(lesson) {
    quiz.lesson = lesson;
    quiz.index = 0;
    quiz.correct = 0;
    quiz.items = lesson.quiz.map(id => ITEMS[id]).filter(Boolean);
    renderQuestion();
  }

  function renderQuestion() {
    const item = quiz.items[quiz.index];
    const total = quiz.items.length;
    quiz.locked = false;
    $("quiz-fill").style.width = `${(quiz.index / total) * 100}%`;
    $("quiz-stage").innerHTML = `
      <p class="q-count">Question ${quiz.index + 1} of ${total}</p>
      <div class="q-item">
        <span class="q-emoji" aria-hidden="true">${item.emoji}</span>
        <span class="q-name">${esc(item.name)}</span>
      </div>
      <div class="bin-grid" role="group" aria-label="Choose a bin">
        ${CATS.map(c => `
          <button type="button" class="bin-btn" data-cat="${c.id}" style="--bin-color:${c.color}">
            <span aria-hidden="true">${c.emoji}</span> ${c.name}
          </button>`).join("")}
      </div>
      <div id="q-fb" aria-live="polite"></div>`;
  }

  function answer(catId) {
    if (quiz.locked) return;
    quiz.locked = true;
    const item = quiz.items[quiz.index];
    const ok = catId === item.category;
    if (ok) quiz.correct++;

    document.querySelectorAll("#quiz-stage .bin-btn").forEach(b => {
      b.disabled = true;
      if (b.dataset.cat === item.category) b.classList.add("was-correct");
      else if (b.dataset.cat === catId) b.classList.add("was-wrong");
    });

    const last = quiz.index === quiz.items.length - 1;
    const cat = catById[item.category];
    $("q-fb").innerHTML = `
      <div class="q-feedback ${ok ? "good" : "bad"}">
        <strong>${ok ? "Correct!" : "Not quite."} ${cat.emoji} ${cat.name}</strong>
        <p>${esc(item.why)}</p>
        <button type="button" class="btn btn-primary" id="q-next">${last ? "See result" : "Next question"}</button>
      </div>`;
    $("q-next").focus({ preventScroll: true });
    $("q-fb").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function nextQuestion() {
    quiz.index++;
    if (quiz.index >= quiz.items.length) finishQuiz();
    else renderQuestion();
  }

  function finishQuiz() {
    const total = quiz.items.length;
    $("quiz-fill").style.width = "100%";
    markDone(quiz.lesson.id, quiz.correct, total);

    const idx = LESSONS.findIndex(l => l.id === quiz.lesson.id);
    const nextLesson = LESSONS[idx + 1];
    $("quiz-stage").innerHTML = `
      <div class="quiz-done">
        <p class="big">${quiz.correct}/${total}</p>
        <p>${quiz.correct === total ? "Perfect! Lesson complete." : "Lesson complete. Review the key points and try again any time."}</p>
        <div class="done-actions">
          ${nextLesson
            ? `<a class="btn btn-primary" href="#${nextLesson.id}">Next lesson →</a>`
            : `<a class="btn btn-primary" href="game.html?mode=check">Retake the Quick Check</a>`}
          <button type="button" class="btn btn-ghost" id="q-retry">Retry quiz</button>
          <a class="btn btn-ghost" href="game.html">Play a round</a>
          <a class="btn btn-ghost" href="#">All lessons</a>
        </div>
      </div>`;
  }

  // ---------- Routing ----------
  function route() {
    const id = location.hash.slice(1);
    const lesson = LESSONS.find(l => l.id === id);
    $("view-list").hidden = !!lesson;
    $("view-lesson").hidden = !lesson;
    if (lesson) renderLesson(lesson);
    else renderList();
    window.scrollTo(0, 0);
  }

  function bindEvents() {
    window.addEventListener("hashchange", route);
    $("quiz-stage").addEventListener("click", e => {
      const bin = e.target.closest(".bin-btn");
      if (bin && !bin.disabled) return answer(bin.dataset.cat);
      if (e.target.closest("#q-next")) return nextQuestion();
      if (e.target.closest("#q-retry")) return startQuiz(quiz.lesson);
    });
  }

  async function init() {
    CATS = SortWise.CATEGORIES;
    catById = Object.fromEntries(CATS.map(c => [c.id, c]));
    try {
      const [lr, ir] = await Promise.all([fetch("data/lessons.json"), fetch("data/waste-items.json")]);
      if (!lr.ok || !ir.ok) throw new Error("HTTP error");
      LESSONS = (await lr.json()).lessons;
      (await ir.json()).items.forEach(i => { ITEMS[i.id] = i; });
    } catch (err) {
      const el = $("load-error");
      el.textContent = "Couldn't load the lessons. If you opened this file directly from your device, run it from a web server or GitHub Pages instead.";
      el.hidden = false;
      return;
    }
    // Drop quiz ids that don't exist, so a typo can't break a lesson
    LESSONS.forEach(l => { l.quiz = l.quiz.filter(id => ITEMS[id]); });
    bindEvents();
    route();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
