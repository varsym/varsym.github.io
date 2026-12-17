/* Pattern Quest (maths reasoning, ages 7–10).
 * "What comes next?" — the classic first step towards maths olympiads:
 * spot the rule behind a sequence. Explorer (7–8): steady steps,
 * repeating shapes, doubling. Challenger (8–10): growing steps,
 * squares, two interleaved sequences, each term from the ones before.
 * Every question carries a hint and an explanation of its rule.
 */
(function () {
  "use strict";

  var R = KidsGame.randInt, pick = KidsGame.pick;

  function optionsFor(answer, distractors) {
    var opts = [answer];
    distractors.forEach(function (d) {
      if (opts.length < 4 && opts.indexOf(d) === -1 && d !== undefined && d !== null) opts.push(d);
    });
    var guard = 0;
    while (opts.length < 4 && guard++ < 40) {
      var d = typeof answer === "number" ? answer + pick([-3, -2, -1, 1, 2, 3, 5, 10]) : pick(["🔴", "🔵", "⭐", "🌙", "☀️", "🟢"]);
      if (opts.indexOf(d) === -1) opts.push(d);
    }
    return KidsGame.shuffle(opts);
  }

  function q(items, answer, distractors, hint, explanation) {
    return {
      items: items.map(String),
      answer: String(answer),
      options: optionsFor(answer, distractors).map(String),
      hint: hint,
      explanation: explanation
    };
  }

  /* ---------- Explorer templates ---------- */
  var EXPLORER = [
    function () { /* steady adding */
      var start = R(1, 15), step = R(2, 6);
      var seq = [0, 1, 2, 3, 4].map(function (i) { return start + i * step; });
      return q(seq, start + 5 * step, [start + 5 * step + step, start + 5 * step - 1, start + 4 * step],
        "Look at the jump from one number to the next. Is it always the same?",
        "Each step adds " + step + ", so next is " + seq[4] + " + " + step + " = " + (start + 5 * step) + ".");
    },
    function () { /* steady subtracting */
      var step = R(2, 5), start = R(30, 60);
      var seq = [0, 1, 2, 3, 4].map(function (i) { return start - i * step; });
      return q(seq, start - 5 * step, [start - 5 * step + step, start - 5 * step - 1, seq[4]],
        "The numbers are going down. By how much each time?",
        "Each step takes away " + step + ", so next is " + seq[4] + " − " + step + " = " + (start - 5 * step) + ".");
    },
    function () { /* doubling */
      var start = pick([1, 2, 3, 5]);
      var seq = [0, 1, 2, 3].map(function (i) { return start * Math.pow(2, i); });
      return q(seq, start * 16, [start * 16 + start, start * 12, start * 32],
        "Each number is much bigger than the one before. How many times bigger?",
        "Each step doubles: " + seq[3] + " × 2 = " + (start * 16) + ".");
    },
    function () { /* alternating shapes */
      var pair = pick([["🔴", "🔵"], ["⭐", "🌙"], ["🍎", "🍌"], ["🟢", "🟡"]]);
      var seq = [pair[0], pair[1], pair[0], pair[1], pair[0]];
      return q(seq, pair[1], [pair[0], "🟣", "❤️"],
        "Two pictures take turns. Whose turn is it?",
        "They take turns " + pair[0] + " " + pair[1] + " " + pair[0] + " " + pair[1] + "…, so next is " + pair[1] + ".");
    },
    function () { /* repeating three */
      var trio = pick([["⭐", "🌙", "☀️"], ["🔴", "🟢", "🔵"], ["🐶", "🐱", "🐭"]]);
      var seq = [trio[0], trio[1], trio[2], trio[0], trio[1]];
      return q(seq, trio[2], [trio[0], trio[1], "🟣"],
        "A group of three pictures repeats. Which one finishes the group?",
        "The group " + trio.join(" ") + " repeats, so next is " + trio[2] + ".");
    },
    function () { /* counting in tens / fives */
      var step = pick([5, 10]), start = step * R(1, 4);
      var seq = [0, 1, 2, 3, 4].map(function (i) { return start + i * step; });
      return q(seq, start + 5 * step, [start + 5 * step + 5, start + 5 * step - step, start + 6 * step],
        "Try counting out loud in " + step + "s.",
        "Counting in " + step + "s: after " + seq[4] + " comes " + (start + 5 * step) + ".");
    },
    function () { /* growing stars */
      var start = R(1, 3);
      var seq = [0, 1, 2, 3].map(function (i) { return "⭐".repeat(start + i); });
      return q(seq, "⭐".repeat(start + 4),
        ["⭐".repeat(start + 3), "⭐".repeat(start + 5), "⭐".repeat(start + 6)],
        "Count the stars each time. How many more appear?",
        "One more star each time, so next has " + (start + 4) + " stars.");
    }
  ];

  /* ---------- Challenger templates ---------- */
  var CHALLENGER = [
    function () { /* growing steps */
      var start = R(1, 9), first = R(1, 3);
      var seq = [start];
      for (var i = 0; i < 4; i++) seq.push(seq[i] + first + i);
      var answer = seq[4] + first + 4;
      return q(seq, answer, [seq[4] + first + 3, seq[4] + first + 5, answer + 2],
        "The jumps are growing! Write down each jump: +" + first + ", +" + (first + 1) + ", …",
        "The jumps grow by 1 each time (+" + first + ", +" + (first + 1) + ", +" + (first + 2) +
        ", +" + (first + 3) + "), so next jump is +" + (first + 4) + ": " + seq[4] + " + " + (first + 4) + " = " + answer + ".");
    },
    function () { /* squares */
      var start = R(1, 3);
      var seq = [0, 1, 2, 3].map(function (i) { var n = start + i; return n * n; });
      var answer = (start + 4) * (start + 4);
      return q(seq, answer, [answer - (start + 4), answer + (start + 4), seq[3] + 9],
        "Think of square numbers: 1, 4, 9, 16, 25…",
        "These are square numbers (" + (start + 3) + "×" + (start + 3) + " = " + seq[3] +
        "), so next is " + (start + 4) + "×" + (start + 4) + " = " + answer + ".");
    },
    function () { /* ×2 + 1 */
      var start = R(1, 5);
      var seq = [start];
      for (var i = 0; i < 3; i++) seq.push(seq[i] * 2 + 1);
      var answer = seq[3] * 2 + 1;
      return q(seq, answer, [seq[3] * 2, seq[3] * 2 + 2, answer + 4],
        "Each number is about double the one before — but not exactly.",
        "Double it and add 1: " + seq[3] + " × 2 + 1 = " + answer + ".");
    },
    function () { /* two interleaved sequences */
      var a = R(1, 9), b = R(10, 20), stepA = R(1, 3), stepB = R(2, 4);
      var seq = [a, b, a + stepA, b + stepB, a + 2 * stepA];
      var answer = b + 2 * stepB;
      return q(seq, answer, [a + 3 * stepA, b + 2 * stepB + stepB, answer - stepB],
        "Two patterns are hiding inside one! Look at every second number.",
        "Every second number is its own pattern: " + b + ", " + (b + stepB) + ", … adding " +
        stepB + " each time, so next is " + answer + ".");
    },
    function () { /* sum of previous two */
      var a = R(1, 4), b = R(2, 6);
      var seq = [a, b, a + b, a + 2 * b, 2 * a + 3 * b];
      var answer = seq[3] + seq[4];
      return q(seq, answer, [answer - b, answer + a, seq[4] + seq[4]],
        "How could " + seq[2] + " be made from " + a + " and " + b + "?",
        "Each number is the sum of the two before it: " + seq[3] + " + " + seq[4] + " = " + answer + ".");
    },
    function () { /* multiply by 3, or ×3 − something simple: tripling */
      var start = pick([1, 2, 3]);
      var seq = [0, 1, 2, 3].map(function (i) { return start * Math.pow(3, i); });
      return q(seq, start * 81, [start * 54, start * 81 + start, start * 27 + 10],
        "Each number is many times the one before. How many times?",
        "Each step triples: " + seq[3] + " × 3 = " + (start * 81) + ".");
    },
    function () { /* odd/even with growing step of 2 from a twist: +3, +5, +7 (odd jumps) */
      var start = R(2, 12);
      var seq = [start, start + 3, start + 8, start + 15];
      var answer = start + 24;
      return q(seq, answer, [start + 22, start + 26, answer + 3],
        "Write down the jumps: +3, +5, +7… what kind of numbers are those?",
        "The jumps are odd numbers (+3, +5, +7), so the next jump is +9: " +
        seq[3] + " + 9 = " + answer + ".");
    }
  ];

  KidsGame.chipGroup("difficultyChips");
  KidsGame.chipGroup("countChips");

  KidsGame.mount({
    readSettings: function () {
      return {
        level: KidsGame.pressedValue("difficultyChips", "level") || "easy",
        count: +(KidsGame.pressedValue("countChips", "count") || 10)
      };
    },
    makeQuestions: function (settings) {
      var templates = settings.level === "hard" ? CHALLENGER : EXPLORER;
      var list = [], seen = {}, guard = 0;
      while (list.length < settings.count && guard++ < 200) {
        var question = pick(templates)();
        var key = question.items.join(",");
        if (seen[key]) continue;
        seen[key] = true;
        list.push(question);
      }
      return list;
    },
    reviewText: function (question) {
      return question.items.join(", ") + ", " + question.answer;
    },
    render: function (question, api, area) {
      var title = document.createElement("div");
      title.className = "prompt-question";
      title.textContent = "What comes next? 🤔";

      var seqEl = document.createElement("div");
      seqEl.className = "sequence";
      question.items.forEach(function (item) {
        var d = document.createElement("div");
        d.className = "seq-item";
        d.textContent = item;
        seqEl.appendChild(d);
      });
      var unknown = document.createElement("div");
      unknown.className = "seq-item unknown";
      unknown.textContent = "?";
      seqEl.appendChild(unknown);

      var choices = document.createElement("div");
      choices.className = "choice-grid";
      question.options.forEach(function (option) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "choice-btn";
        b.textContent = option;
        b.addEventListener("click", function () {
          if (api.locked() || b.disabled) return;
          if (option === question.answer) {
            b.classList.add("correct");
            unknown.textContent = option;
            unknown.classList.remove("unknown");
            api.correct("You cracked the pattern! 🧩 " + question.explanation);
            return;
          }
          b.classList.add("wrong");
          b.disabled = true;
          var tries = api.wrong();
          if (tries >= 3) {
            unknown.textContent = question.answer;
            unknown.classList.remove("unknown");
            api.reveal("Good thinking! The answer is " + question.answer + ". " + question.explanation);
          } else if (tries === 2) {
            api.feedback("Hint: " + question.hint, "hint");
          } else {
            api.feedback("Not that one — look at how the pattern changes each step! 💪", "bad");
          }
        });
        choices.appendChild(b);
      });

      area.append(title, seqEl, choices);
    }
  });
})();
