/* KidsGame — a tiny shared shell for games in this collection.
 *
 * It owns the boring-but-important parts every game needs: screens
 * (settings -> play -> results), progress bar, stars/streak/time pills,
 * feedback, confetti, sound effects, results stats + review, and a
 * "practice tricky ones" replay. A game only supplies:
 *
 *   KidsGame.mount({
 *     readSettings: function () { return {...} or null },
 *     makeQuestions: function (settings) { return [question, ...] },
 *     render: function (question, api, area) { build the prompt DOM },
 *     reviewText: function (question) { return "🐱 CAT" }
 *   });
 *
 * Inside render(), call api.correct() when the kid gets it right,
 * api.wrong("hint…") for a wrong try (returns the attempt count, so the
 * game can escalate hints), and api.reveal("explanation…") to show the
 * answer and offer the Next button. Questions may carry `explanation`
 * (used by Skip) and any fields the game itself needs.
 *
 * The page must provide the standard element ids used below — copy any
 * existing game folder as a starting point.
 */
(function () {
  "use strict";

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function randInt(lo, hi) { return lo + Math.floor(Math.random() * (hi - lo + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sample(arr, n) { return shuffle(arr).slice(0, n); }
  function fmtTime(ms) {
    var s = Math.round(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }
  function speak(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US"; u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech is a bonus */ }
  }

  /* Single-choice chip group: clicking one presses it, unpresses others. */
  function chipGroup(id, onPick) {
    var chips = Array.prototype.slice.call(document.getElementById(id).querySelectorAll(".chip"));
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
        if (onPick) onPick(chip);
      });
    });
    return chips;
  }
  function pressedValue(id, attr) {
    var chip = document.getElementById(id).querySelector('.chip[aria-pressed="true"]');
    return chip ? chip.dataset[attr] : null;
  }

  function mount(config) {
    var $ = function (id) { return document.getElementById(id); };
    var els = {
      settings: $("settingsScreen"), game: $("gameScreen"), results: $("resultsScreen"),
      progressTrack: $("progressTrack"), progress: $("progressFill"),
      questionPill: $("questionPill"), starsPill: $("starsPill"),
      streakPill: $("streakPill"), elapsedPill: $("elapsedPill"),
      promptCard: $("promptCard"), promptArea: $("promptArea"),
      feedback: $("feedback"), nextBtn: $("nextBtn"), skipBtn: $("skipBtn")
    };

    var questions = [], index = 0, results = [];
    var streak = 0, bestStreak = 0, stars = 0;
    var attempts = 0, locked = false, questionStart = 0, tickId = null;
    var soundOn = true, audioCtx = null;

    var PRAISE = ["Brilliant! 🌟", "Yes! You got it! 🎉", "Super brain power! 🧠",
                  "Fantastic! 🚀", "Exactly right! ⭐", "Math-and-words hero! 🦸",
                  "Perfect! 🎈", "Wow! ⚡"];
    var NEXT_UP = ["Next one!", "Keep going! 🚀", "Here we go!", "You've got this!"];

    /* ---- sound + confetti ---- */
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
      } catch (e) {}
    }
    function confetti(count) {
      if (reducedMotion) return;
      var box = $("confetti");
      if (!box) return;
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
    var soundBtn = $("soundBtn");
    if (soundBtn) {
      soundBtn.addEventListener("click", function () {
        soundOn = !soundOn;
        soundBtn.textContent = soundOn ? "♪ Sound on" : "♪ Sound off";
        soundBtn.setAttribute("aria-pressed", String(soundOn));
        if (soundOn) tone(784, 0, .15);
      });
    }

    /* ---- screens / pills ---- */
    function show(screen) {
      [els.settings, els.game, els.results].forEach(function (s) { s.hidden = s !== screen; });
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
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
      var doneMs = results.reduce(function (sum, r) { return sum + r.timeMs; }, 0);
      var current = locked ? 0 : performance.now() - questionStart;
      els.elapsedPill.textContent = "⏱ " + fmtTime(doneMs + current);
    }
    function setFeedback(text, cls) {
      els.feedback.className = "feedback" + (cls ? " " + cls : "");
      els.feedback.textContent = text;
    }
    function restartAnimation(el, cls) {
      el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    }

    /* ---- flow ---- */
    function startGame(queue) {
      var settings = config.readSettings();
      if (!settings) { show(els.settings); return; }
      questions = queue && queue.length ? queue : config.makeQuestions(settings);
      index = 0; results = []; streak = 0; bestStreak = 0; stars = 0;
      show(els.game);
      nextQuestion();
    }

    function nextQuestion() {
      locked = false; attempts = 0;
      els.promptArea.innerHTML = "";
      els.nextBtn.hidden = true;
      if (els.skipBtn) els.skipBtn.hidden = false;
      setFeedback(index === 0 ? "You can do it!" : pick(NEXT_UP));
      restartAnimation(els.promptCard, "pop");
      updatePills(index);
      questionStart = performance.now();
      clearInterval(tickId);
      tickId = setInterval(tick, 250);
      tick();
      config.render(questions[index], api, els.promptArea);
    }

    function record(outcome) {
      var firstTry = outcome === "correct" && attempts === 0;
      if (firstTry) { stars++; streak++; bestStreak = Math.max(bestStreak, streak); }
      else streak = 0;
      results.push({
        question: questions[index],
        outcome: outcome,
        firstTry: firstTry,
        tries: outcome === "correct" ? attempts + 1 : attempts,
        timeMs: performance.now() - questionStart
      });
      updatePills(index + 1);
    }

    function disablePrompt() {
      Array.prototype.forEach.call(
        els.promptArea.querySelectorAll("button"),
        function (b) { b.disabled = true; });
    }

    var api = {
      attempts: function () { return attempts; },
      locked: function () { return locked; },
      feedback: setFeedback,
      correct: function (message) {
        if (locked) return;
        locked = true;
        record("correct");
        disablePrompt();
        if (els.skipBtn) els.skipBtn.hidden = true;
        setFeedback(message || (pick(PRAISE) + (streak >= 3 ? "  🔥 " + streak + " in a row!" : "")), "good");
        tone(659, 0, .16); tone(784, .09, .16); tone(1047, .18, .26);
        confetti(26);
        setTimeout(advance, 950);
      },
      wrong: function (message, cls) {
        if (locked) return attempts;
        attempts++;
        streak = 0;
        updatePills(index);
        restartAnimation(els.promptCard, "shake");
        tone(220, 0, .18, "triangle"); tone(185, .13, .22, "triangle");
        if (message) setFeedback(message, cls || "bad");
        return attempts;
      },
      reveal: function (message) {
        if (locked) return;
        locked = true;
        record("revealed");
        disablePrompt();
        if (els.skipBtn) els.skipBtn.hidden = true;
        setFeedback(message || questions[index].explanation || "Good trying!", "hint");
        tone(330, 0, .2, "triangle");
        els.nextBtn.hidden = false;
        els.nextBtn.textContent = index + 1 < questions.length ? "Next question →" : "See my results 🏆";
        els.nextBtn.focus();
      }
    };

    function advance() {
      index++;
      if (index < questions.length) nextQuestion();
      else showResults();
    }
    els.nextBtn.addEventListener("click", advance);
    if (els.skipBtn) {
      els.skipBtn.addEventListener("click", function () {
        if (locked) return;
        attempts = Math.max(attempts, 0);
        var q = questions[index];
        api.reveal("No worries! " + (q.explanation || ""));
        results[results.length - 1].outcome = "skipped";
      });
    }
    $("quitBtn").addEventListener("click", function () {
      clearInterval(tickId);
      show(els.settings);
    });

    /* ---- results ---- */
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
        pct >= 40 ? "Great work! 🎈" : "Good try, explorer! 💪";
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
        var detail = r.outcome === "skipped" ? "skipped" :
                     r.outcome === "revealed" ? "shown" :
                     r.firstTry ? (r.timeMs / 1000).toFixed(1) + "s" :
                     r.tries + " tries";
        var text = config.reviewText ? config.reviewText(r.question) : "";
        var span = document.createElement("span");
        span.textContent = text;
        return '<div class="review-item ' + kind + '"><span class="mark">' + mark + "</span>" +
          span.outerHTML +
          '<span class="detail">' + detail + "</span></div>";
      }).join("");

      var trickyBtn = $("trickyBtn");
      if (trickyBtn) {
        var tricky = results.filter(function (r) { return !r.firstTry; });
        trickyBtn.hidden = tricky.length === 0;
        trickyBtn.textContent = "Practice tricky ones (" + tricky.length + ") 🎯";
        trickyBtn.onclick = function () {
          startGame(tricky.map(function (r) {
            return Object.assign({}, r.question);
          }));
        };
      }

      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i * .13, .3); });
      confetti(90);
      setTimeout(function () { confetti(60); }, 450);
      $("againBtn").focus();
    }

    $("startBtn").addEventListener("click", function () { startGame(); });
    $("againBtn").addEventListener("click", function () { startGame(); });
    $("changeBtn").addEventListener("click", function () { show(els.settings); });
  }

  window.KidsGame = {
    mount: mount,
    chipGroup: chipGroup,
    pressedValue: pressedValue,
    randInt: randInt,
    pick: pick,
    shuffle: shuffle,
    sample: sample,
    speak: speak
  };
})();
