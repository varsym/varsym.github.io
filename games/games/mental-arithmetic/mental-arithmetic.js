/* Mental Arithmetic — game logic.
 *
 * Flow: settings -> questions one at a time -> results.
 * A correct answer celebrates and moves on. A wrong answer stays on the
 * question: first a bigger/smaller nudge, then a worked hint, and after
 * three tries the answer is shown with an explanation. Stats (stars,
 * streak, time, tries) are tracked live and summarised at the end,
 * with a "practice tricky ones" replay of anything not nailed first try.
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    settings: $("settingsScreen"), game: $("gameScreen"), results: $("resultsScreen"),
    min: $("minInput"), max: $("maxInput"), belowZero: $("belowZeroToggle"),
    error: $("settingsError"),
    progressTrack: $("progressTrack"), progress: $("progressFill"),
    questionPill: $("questionPill"), starsPill: $("starsPill"),
    streakPill: $("streakPill"), elapsedPill: $("elapsedPill"),
    timerTrack: $("timerTrack"), timerFill: $("timerFill"), timerText: $("timerText"),
    numA: $("numA"), opSign: $("opSign"), numB: $("numB"),
    input: $("answerInput"), feedback: $("feedback"), equationBox: $("equationBox"),
    keypad: $("keypad"), checkBtn: $("checkBtn"), skipBtn: $("skipBtn"),
    nextBtn: $("nextBtn"), pauseOverlay: $("pauseOverlay")
  };

  var settings = { min: 1, max: 10, ops: ["+", "-"], count: 10, timer: 10, belowZero: false };
  var questions = [], index = 0, results = [];
  var streak = 0, bestStreak = 0, stars = 0;
  var questionStart = 0, deadline = 0, tickId = null;
  var locked = false, paused = false, pausedAt = 0;
  var soundOn = true, audioCtx = null;
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarsePointer = window.matchMedia("(pointer: coarse)").matches;

  var PRAISE = ["Brilliant! 🌟", "Yes! You got it! 🎉", "Super brain power! 🧠",
                "Fantastic! 🚀", "Exactly right! ⭐", "Wow, speedy! ⚡",
                "Math hero! 🦸", "Perfect! 🎈"];
  var NEXT_UP = ["Next one!", "Keep flying! 🚀", "Here we go!", "You've got this!"];

  /* ---------- helpers ---------- */
  function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmtTime(ms) {
    var s = Math.round(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function sign(op) { return op === "-" ? "−" : op; }
  function show(screen) {
    [els.settings, els.game, els.results].forEach(function (s) { s.hidden = s !== screen; });
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
  }
  function restartAnimation(el, cls) {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }

  /* ---------- sound (Web Audio, no audio files) ---------- */
  function tone(freq, delay, dur, type) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t = audioCtx.currentTime + delay;
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = type || "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + dur + 0.05);
    } catch (e) { /* sound is a bonus; never break the game */ }
  }
  function soundCorrect() { tone(659, 0, .16); tone(784, .09, .16); tone(1047, .18, .26); }
  function soundWrong() { tone(220, 0, .18, "triangle"); tone(185, .13, .22, "triangle"); }
  function soundFinish() { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i * .13, .3); }); }

  $("soundBtn").addEventListener("click", function (e) {
    soundOn = !soundOn;
    e.currentTarget.textContent = soundOn ? "♪ Sound on" : "♪ Sound off";
    e.currentTarget.setAttribute("aria-pressed", String(soundOn));
    if (soundOn) tone(784, 0, .15);
  });

  /* ---------- confetti ---------- */
  function confetti(count) {
    if (reducedMotion) return;
    var box = $("confetti");
    var colors = ["#ff5d8f", "#ff9f43", "#ffd93d", "#2ec4b6", "#4d96ff", "#7b61ff"];
    for (var i = 0; i < count; i++) {
      var p = document.createElement("div");
      p.className = "confetti-piece";
      var size = randInt(7, 13);
      p.style.cssText =
        "left:" + randInt(0, 100) + "vw;width:" + size + "px;height:" + (size * 1.5) + "px;" +
        "background:" + pick(colors) + ";--drift:" + randInt(-140, 140) + "px;" +
        "--spin:" + randInt(360, 900) + "deg;--dur:" + (1.6 + Math.random() * 1.4) + "s;" +
        "animation-delay:" + (Math.random() * .35) + "s";
      box.appendChild(p);
      (function (piece) { setTimeout(function () { piece.remove(); }, 3800); })(p);
    }
  }

  /* ---------- settings UI ---------- */
  function chipGroup(id, onPick) {
    var chips = Array.prototype.slice.call($(id).querySelectorAll(".chip"));
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        onPick(chip);
      });
    });
    return chips;
  }
  var presetChips = chipGroup("presetChips", function (chip) {
    els.min.value = chip.dataset.min; els.max.value = chip.dataset.max;
  });
  function syncPresets() {
    presetChips.forEach(function (c) {
      c.setAttribute("aria-pressed",
        String(+c.dataset.min === +els.min.value && +c.dataset.max === +els.max.value));
    });
  }
  els.min.addEventListener("input", syncPresets);
  els.max.addEventListener("input", syncPresets);

  Array.prototype.forEach.call($("opChips").querySelectorAll(".chip"), function (chip) {
    chip.addEventListener("click", function () {
      chip.setAttribute("aria-pressed",
        String(chip.getAttribute("aria-pressed") !== "true"));
      els.error.textContent = "";
    });
  });
  var countChips = chipGroup("countChips", function (chip) { settings.count = +chip.dataset.count; });
  var timerChips = chipGroup("timerChips", function (chip) { settings.timer = +chip.dataset.timer; });

  function readSettings() {
    var min = Math.max(0, Math.min(999, parseInt(els.min.value, 10) || 0));
    var max = Math.max(0, Math.min(999, parseInt(els.max.value, 10) || 0));
    if (min > max) { var tmp = min; min = max; max = tmp; }
    els.min.value = min; els.max.value = max; syncPresets();
    var ops = Array.prototype.slice
      .call($("opChips").querySelectorAll('.chip[aria-pressed="true"]'))
      .map(function (c) { return c.dataset.op; });
    if (!ops.length) {
      els.error.textContent = "Pick at least one operation to play!";
      return null;
    }
    els.error.textContent = "";
    settings = {
      min: min, max: max, ops: ops,
      count: settings.count, timer: settings.timer,
      belowZero: els.belowZero.checked
    };
    try { localStorage.setItem("kidsGames.mentalArithmetic", JSON.stringify(settings)); } catch (e) {}
    return settings;
  }

  function restoreSettings() {
    try {
      var saved = JSON.parse(localStorage.getItem("kidsGames.mentalArithmetic"));
      if (!saved) return;
      settings = Object.assign(settings, saved);
      els.min.value = settings.min; els.max.value = settings.max; syncPresets();
      els.belowZero.checked = !!settings.belowZero;
      Array.prototype.forEach.call($("opChips").querySelectorAll(".chip"), function (c) {
        c.setAttribute("aria-pressed", String(settings.ops.indexOf(c.dataset.op) !== -1));
      });
      countChips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(+c.dataset.count === settings.count));
      });
      timerChips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(+c.dataset.timer === settings.timer));
      });
    } catch (e) {}
  }

  /* ---------- question generation ---------- */
  function makeQuestion() {
    var op = pick(settings.ops), a, b, answer;
    if (op === "+") {
      a = randInt(settings.min, settings.max);
      b = randInt(settings.min, settings.max);
      answer = a + b;
    } else if (op === "-") {
      var x = randInt(settings.min, settings.max);
      var y = randInt(settings.min, settings.max);
      if (settings.belowZero) { a = x; b = y; }
      else { a = Math.max(x, y); b = Math.min(x, y); }
      answer = a - b;
    } else if (op === "×") {
      a = randInt(settings.min, settings.max);
      b = randInt(settings.min, settings.max);
      answer = a * b;
    } else { /* ÷ built backwards, so the answer is always whole */
      b = randInt(Math.max(1, settings.min), Math.max(1, settings.max));
      answer = randInt(Math.max(1, settings.min), Math.max(1, settings.max));
      a = b * answer;
    }
    return { a: a, op: op, b: b, answer: answer, attempts: 0 };
  }

  function makeQuestions() {
    var list = [], seen = {}, guard = 0;
    while (list.length < settings.count && guard++ < settings.count * 60) {
      var q = makeQuestion(), key = q.a + q.op + q.b;
      if (seen[key]) continue; /* avoid repeats when the range allows */
      seen[key] = true; list.push(q);
    }
    while (list.length < settings.count) list.push(makeQuestion());
    return list;
  }

  function explanation(q) {
    if (q.op === "+") return "Start at " + q.a + " and count " + q.b + " more: you land on " + q.answer + ".";
    if (q.op === "-") return "Start at " + q.a + " and count back " + q.b + ": you land on " + q.answer + ".";
    if (q.op === "×") return q.a + " groups of " + q.b + " make " + q.answer + ".";
    return q.b + " fits into " + q.a + " exactly " + q.answer + (q.answer === 1 ? " time." : " times.");
  }

  function hint(q) {
    if (q.op === "+") return "Start at " + q.a + " and count " + q.b + " more. Where do you land?";
    if (q.op === "-") return "Start at " + q.a + " and count back " + q.b + ". Where do you land?";
    if (q.op === "×") return "Think of " + q.a + " groups of " + q.b + ". How many is that altogether?";
    return "How many " + q.b + "s fit into " + q.a + "?";
  }

  /* ---------- game flow ---------- */
  function startGame(queue) {
    if (!readSettings()) { show(els.settings); return; }
    questions = queue && queue.length ? queue : makeQuestions();
    index = 0; results = []; streak = 0; bestStreak = 0; stars = 0;
    paused = false; els.pauseOverlay.hidden = true;
    show(els.game);
    nextQuestion();
  }

  function nextQuestion() {
    locked = false;
    var q = questions[index];
    els.numA.textContent = q.a;
    els.opSign.textContent = sign(q.op);
    els.numB.textContent = q.b;
    els.input.value = "";
    els.input.className = "";
    els.input.disabled = false;
    els.feedback.className = "feedback";
    els.feedback.textContent = index === 0 ? "You can do it!" : pick(NEXT_UP);
    els.nextBtn.hidden = true;
    els.keypad.hidden = false;
    els.skipBtn.hidden = false;
    restartAnimation(els.equationBox, "pop");
    updatePills(index);

    questionStart = performance.now();
    if (settings.timer > 0) {
      deadline = questionStart + settings.timer * 1000;
      els.timerTrack.hidden = false;
    } else {
      deadline = 0;
      els.timerTrack.hidden = true;
      els.timerText.className = "timer-text";
      els.timerText.textContent = "No timer — take your time! 🐢";
    }
    clearInterval(tickId);
    tickId = setInterval(tick, 100);
    tick();
    if (!coarsePointer) els.input.focus();
  }

  function updatePills(doneCount) {
    els.questionPill.textContent = "Question " + (index + 1) + " of " + questions.length;
    els.starsPill.textContent = "⭐ " + stars;
    els.streakPill.textContent = "🔥 Streak " + streak;
    var pct = Math.round(doneCount / questions.length * 100);
    els.progress.style.width = pct + "%";
    els.progressTrack.setAttribute("aria-valuenow", String(pct));
  }

  function tick() {
    var now = paused ? pausedAt : performance.now();
    var doneMs = results.reduce(function (sum, r) { return sum + r.timeMs; }, 0);
    els.elapsedPill.textContent = "⏱ " + fmtTime(doneMs + (locked ? 0 : now - questionStart));
    if (!deadline || locked || paused) return;
    var left = Math.max(0, deadline - now);
    var frac = left / (settings.timer * 1000);
    els.timerFill.style.width = (frac * 100) + "%";
    els.timerFill.className = "timer-fill" + (frac <= .25 ? " danger" : frac <= .5 ? " warn" : "");
    var secs = Math.ceil(left / 1000);
    els.timerText.textContent = "⏰ " + secs + (secs === 1 ? " second" : " seconds") + " left!";
    els.timerText.className = "timer-text" + (secs <= 3 ? " danger" : "");
    if (left <= 0) finishQuestion("timeout");
  }

  function finishQuestion(outcome) {
    if (locked) return;
    locked = true;
    var q = questions[index];
    var firstTry = outcome === "correct" && q.attempts === 0;
    if (firstTry) { stars++; streak++; bestStreak = Math.max(bestStreak, streak); }
    else streak = 0;
    results.push({
      a: q.a, op: q.op, b: q.b, answer: q.answer,
      outcome: outcome, firstTry: firstTry,
      tries: outcome === "correct" ? q.attempts + 1 : q.attempts,
      timeMs: performance.now() - questionStart
    });
    updatePills(index + 1);
    els.input.disabled = true;

    if (outcome === "correct") {
      els.input.className = "correct";
      els.feedback.className = "feedback good";
      els.feedback.textContent = pick(PRAISE) + (streak >= 3 ? "  🔥 " + streak + " in a row!" : "");
      soundCorrect();
      confetti(26);
      setTimeout(advance, 900);
    } else {
      els.input.value = q.answer;
      els.input.className = "wrong";
      els.feedback.className = "feedback bad";
      var lead = outcome === "timeout" ? "Time's up! ⏰ " :
                 outcome === "skipped" ? "No worries! " : "Good trying! ";
      els.feedback.textContent = lead + q.a + " " + sign(q.op) + " " + q.b + " = " + q.answer + ". " + explanation(q);
      soundWrong();
      els.keypad.hidden = true;
      els.skipBtn.hidden = true;
      els.nextBtn.hidden = false;
      els.nextBtn.textContent = index + 1 < questions.length ? "Next question →" : "See my results 🏆";
      els.nextBtn.focus();
    }
  }

  function advance() {
    index++;
    if (index < questions.length) nextQuestion();
    else showResults();
  }
  els.nextBtn.addEventListener("click", advance);

  $("answerForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (locked || paused) return;
    var q = questions[index];
    var raw = els.input.value.trim();
    if (raw === "" || raw === "-") {
      els.feedback.className = "feedback hint";
      els.feedback.textContent = "Type an answer first! ✏️";
      restartAnimation(els.equationBox, "shake");
      return;
    }
    var guess = parseInt(raw, 10);
    if (guess === q.answer) { finishQuestion("correct"); return; }

    q.attempts++;
    streak = 0;
    updatePills(index);
    els.input.className = "wrong";
    restartAnimation(els.equationBox, "shake");
    soundWrong();

    if (q.attempts >= 3) { finishQuestion("revealed"); return; }
    if (q.attempts === 2) {
      els.feedback.className = "feedback hint";
      els.feedback.textContent = "Hint: " + hint(q);
    } else {
      els.feedback.className = "feedback bad";
      els.feedback.textContent = guess < q.answer
        ? "Not quite — the answer is a little bit bigger! 💪"
        : "Not quite — the answer is a little bit smaller! 💪";
    }
    els.input.select();
  });

  els.input.addEventListener("input", function () {
    var v = els.input.value.replace(/[^0-9-]/g, "");
    if (v.indexOf("-") > 0) v = v.replace(/-/g, "");
    els.input.value = v.slice(0, 8);
    if (els.input.className === "wrong") els.input.className = "";
  });

  /* on-screen number pad */
  els.keypad.addEventListener("click", function (e) {
    var key = e.target.closest("[data-key]");
    if (!key || locked || paused) return;
    var k = key.dataset.key, v = els.input.value;
    if (k === "back") els.input.value = v.slice(0, -1);
    else if (k === "sign") els.input.value = v.charAt(0) === "-" ? v.slice(1) : "-" + v;
    else if (v.replace("-", "").length < 7) els.input.value = v + k;
    if (els.input.className === "wrong") els.input.className = "";
    tone(880, 0, .05);
  });

  els.skipBtn.addEventListener("click", function () { if (!paused) finishQuestion("skipped"); });
  $("quitBtn").addEventListener("click", function () {
    clearInterval(tickId);
    paused = false; els.pauseOverlay.hidden = true;
    show(els.settings);
  });

  /* ---------- pause ---------- */
  function pauseGame() {
    if (paused || locked || els.game.hidden) return;
    paused = true;
    pausedAt = performance.now();
    els.pauseOverlay.hidden = false;
    $("resumeBtn").focus();
  }
  function resumeGame() {
    if (!paused) return;
    var pausedFor = performance.now() - pausedAt;
    questionStart += pausedFor;
    if (deadline) deadline += pausedFor;
    paused = false;
    els.pauseOverlay.hidden = true;
    if (!coarsePointer) els.input.focus();
  }
  $("pauseBtn").addEventListener("click", pauseGame);
  $("resumeBtn").addEventListener("click", resumeGame);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) pauseGame();
  });

  /* ---------- results ---------- */
  function showResults() {
    clearInterval(tickId);
    show(els.results);
    var total = results.length;
    var firstTry = results.filter(function (r) { return r.firstTry; }).length;
    var totalMs = results.reduce(function (s, r) { return s + r.timeMs; }, 0);
    var totalTries = results.reduce(function (s, r) { return s + r.tries; }, 0);
    var pct = Math.round(firstTry / total * 100);

    var starCount = pct >= 90 ? 3 : pct >= 70 ? 2 : 1;
    $("resultStars").innerHTML = [1, 2, 3].map(function (i) {
      return '<span class="' + (i <= starCount ? "lit" : "") + '">★</span>';
    }).join("");
    $("resultStars").setAttribute("role", "img");
    $("resultStars").setAttribute("aria-label", starCount + " of 3 stars earned");

    $("resultTitle").textContent =
      pct >= 90 ? "Superstar! 🌟" :
      pct >= 70 ? "Mission complete! 🚀" :
      pct >= 40 ? "Great flying! 🎈" : "Good try, explorer! 💪";
    $("resultMessage").textContent =
      "You got " + firstTry + " of " + total + " right on the first try" +
      (bestStreak >= 3 ? ", with a streak of " + bestStreak + " in a row!" : ".");

    $("statScore").textContent = firstTry + " / " + total;
    $("statAccuracy").textContent = pct + "%";
    $("statTime").textContent = fmtTime(totalMs);
    $("statAvg").textContent = (totalMs / total / 1000).toFixed(1) + "s";
    $("statStreak").textContent = bestStreak;
    $("statTries").textContent = totalTries;

    $("reviewList").innerHTML = results.map(function (r) {
      var kind = r.firstTry ? "first" : r.outcome === "correct" ? "eventual" : "missed";
      var mark = r.outcome === "correct" ? "✓" : "✕";
      var detail = r.outcome === "timeout" ? "time up" :
                   r.outcome === "skipped" ? "skipped" :
                   r.outcome === "revealed" ? "shown" :
                   r.firstTry ? (r.timeMs / 1000).toFixed(1) + "s" :
                   r.tries + " tries";
      return '<div class="review-item ' + kind + '"><span class="mark">' + mark + "</span>" +
        "<span>" + r.a + " " + sign(r.op) + " " + r.b + " = " + r.answer + "</span>" +
        '<span class="detail">' + detail + "</span></div>";
    }).join("");

    var tricky = results.filter(function (r) { return !r.firstTry; });
    $("trickyBtn").hidden = tricky.length === 0;
    $("trickyBtn").textContent = "Practice tricky ones (" + tricky.length + ") 🎯";
    $("trickyBtn").onclick = function () {
      startGame(tricky.map(function (r) {
        return { a: r.a, op: r.op, b: r.b, answer: r.answer, attempts: 0 };
      }));
    };

    soundFinish();
    confetti(90);
    setTimeout(function () { confetti(60); }, 450);
    $("againBtn").focus();
  }

  $("startBtn").addEventListener("click", function () { startGame(); });
  $("againBtn").addEventListener("click", function () { startGame(); });
  $("changeBtn").addEventListener("click", function () { show(els.settings); });

  /* On touch screens the number pad is enough — don't pop up the keyboard. */
  if (coarsePointer) els.input.readOnly = true;

  restoreSettings();
})();
