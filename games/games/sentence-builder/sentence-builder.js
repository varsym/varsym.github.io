/* Sentence Builder (English grammar, ages 7–10).
 * Words of a sentence are shuffled as tiles; tap them in order.
 * "Hear it" reads the sentence aloud — listening first, then building,
 * is the exercise. Wrong tries escalate: capital-letter reminder,
 * a who/what hint, then the sentence is shown.
 */
(function () {
  "use strict";

  /* [emoji, sentence without final punctuation, punctuation, hint] */
  var SENTENCES = {
    easy: [
      ["🐱💤", "The cat is sleeping", ".", "Who is sleeping?"],
      ["🍎", "I like apples", ".", "Start with “I”."],
      ["☀️", "The sun is hot", ".", "What is hot?"],
      ["🔴", "She has a red ball", ".", "Who has the ball?"],
      ["🌳", "We play in the park", ".", "Where do we play?"],
      ["🐶", "The dog runs fast", ".", "Who runs fast?"],
      ["📖", "I read a book", ".", "What do I read?"],
      ["🐸", "The frog can jump", ".", "Who can jump?"],
      ["🥛", "He drinks cold milk", ".", "What does he drink?"],
      ["🚲", "My bike is blue", ".", "What colour is the bike?"]
    ],
    medium: [
      ["🐦🌳", "The little bird sings in the tree", ".", "Where does the bird sing?"],
      ["🚲🏫", "My brother rides his bike to school", ".", "Who rides to school?"],
      ["👟", "Can you help me find my shoes", "?", "Questions often start with “Can”."],
      ["🐸💧", "The frog jumps into the pond", ".", "Where does the frog jump?"],
      ["🌙📖", "We read a story before bed", ".", "When do we read?"],
      ["🐘", "The elephant has a very long trunk", ".", "What does the elephant have?"],
      ["🍰", "Mum baked a cake for my birthday", ".", "Why did Mum bake a cake?"],
      ["🌧️☂️", "It is raining so take an umbrella", ".", "“So” joins the two parts."],
      ["⚽", "Our team scored three goals today", ".", "How many goals?"],
      ["🦋", "A butterfly landed on the yellow flower", ".", "Where did it land?"]
    ],
    hard: [
      ["🌧️", "Although it was raining, we played outside all afternoon", ".", "“Although” starts the sentence."],
      ["🔬", "The scientist carefully mixed the blue liquid in the glass", ".", "Who mixed the liquid?"],
      ["🏅", "If you practice every day, your maths will get stronger", ".", "“If” starts the sentence."],
      ["🐘💦", "The elephant used its long trunk to spray water everywhere", ".", "What did the elephant use?"],
      ["⭐🌙", "Why do stars shine at night but disappear in the morning", "?", "Questions often start with “Why”."],
      ["🚀", "The rocket flew higher and higher until it reached the stars", ".", "“Until” joins the two parts."],
      ["🐢🐰", "The slow tortoise won the race because the rabbit fell asleep", ".", "“Because” explains why."],
      ["📚", "Before the test, she revised all her notes very carefully", ".", "“Before” starts the sentence."],
      ["🌈", "After the storm ended, a bright rainbow appeared over the hills", ".", "What appeared after the storm?"],
      ["🧩", "Solving puzzles every day makes your brain stronger and faster", ".", "What makes your brain stronger?"]
    ]
  };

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
      return KidsGame.sample(SENTENCES[settings.level], settings.count).map(function (s) {
        return {
          emoji: s[0],
          words: s[1].split(" "),
          punct: s[2],
          hint: s[3],
          sentence: s[1] + s[2],
          explanation: "The sentence is: “" + s[1] + s[2] + "”"
        };
      });
    },
    reviewText: function (q) { return q.emoji + " " + q.sentence; },
    render: function (q, api, area) {
      var placed = []; /* indexes into tileWords, in tap order */

      var emoji = document.createElement("div");
      emoji.className = "prompt-emoji";
      emoji.textContent = q.emoji;
      emoji.setAttribute("aria-hidden", "true");

      var say = document.createElement("button");
      say.type = "button";
      say.className = "say-btn";
      say.textContent = "🔊 Hear it";
      say.addEventListener("click", function () { KidsGame.speak(q.sentence); });

      var slotsEl = document.createElement("div");
      slotsEl.className = "slots";
      slotsEl.setAttribute("aria-label", "Your sentence");
      var punctEl = document.createElement("span");
      punctEl.className = "slot-punct";
      punctEl.textContent = q.punct;

      var tilesEl = document.createElement("div");
      tilesEl.className = "tiles";
      tilesEl.setAttribute("aria-label", "Words");

      var actions = document.createElement("div");
      actions.className = "tile-actions";
      var clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "clear-btn";
      clearBtn.textContent = "Clear";
      var checkBtn = document.createElement("button");
      checkBtn.type = "button";
      checkBtn.className = "check-btn";
      checkBtn.textContent = "Check ✓";
      checkBtn.disabled = true;
      actions.append(clearBtn, checkBtn);

      var tileWords = KidsGame.shuffle(q.words);
      var guard = 0;
      while (tileWords.join(" ") === q.words.join(" ") && guard++ < 12) {
        tileWords = KidsGame.shuffle(q.words);
      }

      var tileBtns = tileWords.map(function (word, ti) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "tile-btn word-tile";
        b.textContent = word;
        b.addEventListener("click", function () {
          if (api.locked() || placed.indexOf(ti) !== -1) return;
          placed.push(ti);
          b.classList.add("used");
          refresh();
        });
        tilesEl.appendChild(b);
        return b;
      });

      function refresh() {
        slotsEl.innerHTML = "";
        if (!placed.length) {
          var empty = document.createElement("span");
          empty.className = "prompt-sub";
          empty.textContent = "Tap the words in order…";
          slotsEl.appendChild(empty);
        }
        placed.forEach(function (ti, pos) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "slot word-slot filled";
          b.textContent = tileWords[ti];
          b.setAttribute("aria-label", "Remove " + tileWords[ti]);
          b.addEventListener("click", function () {
            if (api.locked()) return;
            placed.splice(pos, 1);
            tileBtns[ti].classList.remove("used");
            refresh();
          });
          slotsEl.appendChild(b);
        });
        slotsEl.appendChild(punctEl);
        checkBtn.disabled = placed.length !== q.words.length;
      }
      clearBtn.addEventListener("click", function () {
        if (api.locked()) return;
        placed = [];
        tileBtns.forEach(function (b) { b.classList.remove("used"); });
        refresh();
      });

      checkBtn.addEventListener("click", function () {
        if (api.locked()) return;
        var built = placed.map(function (ti) { return tileWords[ti]; }).join(" ");
        if (built === q.words.join(" ")) {
          KidsGame.speak(q.sentence);
          api.correct("Perfect sentence! 💬 “" + q.sentence + "”");
          return;
        }
        var tries = api.wrong();
        if (tries >= 3) {
          api.reveal("Good trying! The sentence is: “" + q.sentence + "”");
        } else if (tries === 2) {
          api.feedback("Hint: " + q.hint + " 🔊 Tap “Hear it” and listen!", "hint");
        } else {
          api.feedback("Not quite! Remember, a sentence starts with a capital letter. Try again! 💪", "bad");
        }
      });

      area.append(emoji, say, slotsEl, tilesEl, actions);
      refresh();
    }
  });
})();
