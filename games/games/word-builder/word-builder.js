/* Word Builder (English spelling, ages 6–8).
 * A picture is shown with its letters shuffled as tiles. Tap tiles to
 * spell the word in the slots. "Say it" reads the word aloud.
 * Wrong tries escalate: letters in the right place turn green, then a
 * first/last-letter hint, then the word is shown.
 */
(function () {
  "use strict";

  var WORDS = {
    easy: [
      ["CAT", "🐱"], ["DOG", "🐶"], ["PIG", "🐷"], ["COW", "🐮"], ["HEN", "🐔"],
      ["EGG", "🥚"], ["SUN", "☀️"], ["BUS", "🚌"], ["CUP", "☕"], ["HAT", "🎩"],
      ["BEE", "🐝"], ["FOX", "🦊"], ["ANT", "🐜"], ["BED", "🛏️"], ["MAP", "🗺️"],
      ["KEY", "🔑"], ["BAT", "🦇"], ["FAN", "🪭"]
    ],
    medium: [
      ["FISH", "🐟"], ["BIRD", "🐦"], ["FROG", "🐸"], ["CAKE", "🍰"], ["BOOK", "📖"],
      ["TREE", "🌳"], ["STAR", "⭐"], ["MOON", "🌙"], ["APPLE", "🍎"], ["HORSE", "🐴"],
      ["SNAKE", "🐍"], ["HOUSE", "🏠"], ["WATER", "💧"], ["TIGER", "🐯"], ["LEMON", "🍋"],
      ["PIZZA", "🍕"], ["TRAIN", "🚂"], ["CLOUD", "☁️"]
    ],
    hard: [
      ["BANANA", "🍌"], ["ORANGE", "🍊"], ["ROCKET", "🚀"], ["RAINBOW", "🌈"],
      ["ELEPHANT", "🐘"], ["BUTTERFLY", "🦋"], ["PENGUIN", "🐧"], ["GIRAFFE", "🦒"],
      ["DOLPHIN", "🐬"], ["CUPCAKE", "🧁"], ["OCTOPUS", "🐙"], ["KANGAROO", "🦘"],
      ["MOUNTAIN", "⛰️"], ["SNOWMAN", "⛄"], ["BICYCLE", "🚲"], ["FLOWER", "🌸"]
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
      return KidsGame.sample(WORDS[settings.level], settings.count).map(function (pair) {
        return {
          word: pair[0],
          emoji: pair[1],
          explanation: "The word is " + pair[0] + " " + pair[1] + "."
        };
      });
    },
    reviewText: function (q) { return q.emoji + " " + q.word; },
    render: function (q, api, area) {
      var letters = q.word.split("");
      var placed = letters.map(function () { return null; }); // tile index per slot

      var emoji = document.createElement("div");
      emoji.className = "prompt-emoji";
      emoji.textContent = q.emoji;
      emoji.setAttribute("aria-hidden", "true");

      var say = document.createElement("button");
      say.type = "button";
      say.className = "say-btn";
      say.textContent = "🔊 Say it";
      say.addEventListener("click", function () { KidsGame.speak(q.word.toLowerCase()); });

      var slotsEl = document.createElement("div");
      slotsEl.className = "slots";
      slotsEl.setAttribute("aria-label", "Your spelling");

      var tilesEl = document.createElement("div");
      tilesEl.className = "tiles";
      tilesEl.setAttribute("aria-label", "Letters");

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

      /* shuffled tiles; try not to hand them over already in order */
      var tileLetters = KidsGame.shuffle(letters);
      var guard = 0;
      while (tileLetters.join("") === q.word && guard++ < 12) {
        tileLetters = KidsGame.shuffle(letters);
      }

      var slotBtns = letters.map(function (_, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "slot";
        b.textContent = "·";
        b.setAttribute("aria-label", "Letter " + (i + 1));
        b.addEventListener("click", function () {
          if (api.locked() || placed[i] === null) return;
          tileBtns[placed[i]].classList.remove("used");
          placed[i] = null;
          refresh();
        });
        slotsEl.appendChild(b);
        return b;
      });

      var tileBtns = tileLetters.map(function (letter, ti) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "tile-btn";
        b.textContent = letter;
        b.setAttribute("aria-label", "Letter " + letter);
        b.addEventListener("click", function () {
          if (api.locked()) return;
          var slot = placed.indexOf(null);
          if (slot === -1) return;
          placed[slot] = ti;
          b.classList.add("used");
          refresh();
        });
        tilesEl.appendChild(b);
        return b;
      });

      function currentWord() {
        return placed.map(function (ti) { return ti === null ? "" : tileLetters[ti]; }).join("");
      }
      function refresh() {
        placed.forEach(function (ti, i) {
          slotBtns[i].textContent = ti === null ? "·" : tileLetters[ti];
          slotBtns[i].className = "slot" + (ti === null ? "" : " filled");
        });
        checkBtn.disabled = placed.indexOf(null) !== -1;
      }
      clearBtn.addEventListener("click", function () {
        if (api.locked()) return;
        placed = letters.map(function () { return null; });
        tileBtns.forEach(function (b) { b.classList.remove("used"); });
        refresh();
      });

      checkBtn.addEventListener("click", function () {
        if (api.locked()) return;
        if (currentWord() === q.word) {
          slotBtns.forEach(function (b) { b.className = "slot right-place"; });
          KidsGame.speak(q.word.toLowerCase());
          api.correct("Yes! " + q.emoji + " is " + q.word + "! 🎉");
          return;
        }
        var tries = api.wrong();
        /* show which letters are already in the right place */
        placed.forEach(function (ti, i) {
          var right = ti !== null && tileLetters[ti] === letters[i];
          slotBtns[i].className = "slot " + (right ? "right-place" : "wrong-place");
        });
        if (tries >= 3) {
          slotBtns.forEach(function (b, i) {
            b.textContent = letters[i];
            b.className = "slot right-place";
          });
          api.reveal("Good trying! The word is " + q.word + " " + q.emoji + ".");
        } else if (tries === 2) {
          api.feedback("Hint: it starts with " + letters[0] +
            " and ends with " + letters[letters.length - 1] + ". 🔊 Tap “Say it” and listen!", "hint");
        } else {
          api.feedback("Not quite! Green letters are in the right place. Try again! 💪", "bad");
        }
      });

      area.append(emoji, say, slotsEl, tilesEl, actions);
      refresh();
    }
  });
})();
