/* Odd One Out (thinking: English + maths reasoning, ages 6–9).
 * Four tiles, three belong together, one does not. Explorer (6–7):
 * animals, food, colours, shapes. Challenger (8–9): even/odd,
 * multiples, vowels, rhyming words, polygon sides — the kind of
 * "what do these have in common?" thinking olympiads love.
 * Each puzzle: items as [icon, label], the odd label, a hint and
 * an explanation. Tiles are shuffled when played.
 */
(function () {
  "use strict";

  var EXPLORER = [
    { items: [["🐶", "dog"], ["🐱", "cat"], ["🐰", "rabbit"], ["🚗", "car"]], odd: "car",
      hint: "Three of them are alive…", why: "Dog, cat and rabbit are animals. A car is not!" },
    { items: [["🍎", "apple"], ["🍌", "banana"], ["🍇", "grapes"], ["🐶", "dog"]], odd: "dog",
      hint: "Three of them you can eat…", why: "Apple, banana and grapes are fruits. A dog is not food!" },
    { items: [["🔴", "red"], ["🔵", "blue"], ["🟢", "green"], ["⭐", "star"]], odd: "star",
      hint: "Three of them are colours…", why: "Red, blue and green are colours. A star is a shape!" },
    { items: [["⭕", "circle"], ["⬛", "square"], ["🔺", "triangle"], ["🍌", "banana"]], odd: "banana",
      hint: "Three of them are shapes…", why: "Circle, square and triangle are shapes. A banana is a fruit!" },
    { items: [["🐮", "cow"], ["🐷", "pig"], ["🐔", "hen"], ["🦁", "lion"]], odd: "lion",
      hint: "Three of them live on a farm…", why: "Cow, pig and hen are farm animals. A lion is wild!" },
    { items: [["✈️", "plane"], ["🚂", "train"], ["🚌", "bus"], ["🐴", "horse"]], odd: "horse",
      hint: "Three of them are machines…", why: "Plane, train and bus are vehicles. A horse is an animal!" },
    { items: [["👁️", "eye"], ["👂", "ear"], ["👃", "nose"], ["🎩", "hat"]], odd: "hat",
      hint: "Three of them are on your face…", why: "Eye, ear and nose are parts of your face. A hat is clothing!" },
    { items: [["☀️", "sun"], ["🌙", "moon"], ["⭐", "star"], ["🌳", "tree"]], odd: "tree",
      hint: "Three of them are up in the sky…", why: "Sun, moon and star are in the sky. A tree grows on the ground!" },
    { items: [["🐟", "fish"], ["🦈", "shark"], ["🐙", "octopus"], ["🦅", "eagle"]], odd: "eagle",
      hint: "Three of them swim…", why: "Fish, shark and octopus live in water. An eagle flies!" },
    { items: [["🧦", "socks"], ["👟", "shoes"], ["🧤", "gloves"], ["🍰", "cake"]], odd: "cake",
      hint: "Three of them you wear…", why: "Socks, shoes and gloves are clothes. Cake is food!" },
    { items: [["1️⃣", "one"], ["2️⃣", "two"], ["3️⃣", "three"], ["🅰️", "A"]], odd: "A",
      hint: "Three of them are numbers…", why: "One, two and three are numbers. A is a letter!" },
    { items: [["🍓", "strawberry"], ["🍒", "cherries"], ["🍎", "apple"], ["🥦", "broccoli"]], odd: "broccoli",
      hint: "Three of them are red fruits…", why: "Strawberry, cherries and apple are red fruits. Broccoli is a green vegetable!" }
  ];

  var CHALLENGER = [
    { items: [["🔢", "12"], ["🔢", "18"], ["🔢", "25"], ["🔢", "30"]], odd: "25",
      hint: "Think about even and odd numbers…", why: "12, 18 and 30 are even. 25 is odd!" },
    { items: [["🔢", "9"], ["🔢", "15"], ["🔢", "21"], ["🔢", "26"]], odd: "26",
      hint: "Try the 3 times table…", why: "9, 15 and 21 are in the 3 times table. 26 is not!" },
    { items: [["🔢", "10"], ["🔢", "25"], ["🔢", "40"], ["🔢", "33"]], odd: "33",
      hint: "Try counting in fives…", why: "10, 25 and 40 end in 0 or 5 — they are in the 5 times table. 33 is not!" },
    { items: [["🅰️", "A"], ["🅴", "E"], ["🅾️", "O"], ["🅱️", "B"]], odd: "B",
      hint: "Think about vowels: A, E, I, O, U…", why: "A, E and O are vowels. B is a consonant!" },
    { items: [["🐱", "cat"], ["🎩", "hat"], ["🦇", "bat"], ["🐶", "dog"]], odd: "dog",
      hint: "Say the words out loud. Which one sounds different?", why: "Cat, hat and bat rhyme. Dog does not!" },
    { items: [["🐝", "bee"], ["🌳", "tree"], ["🔑", "key"], ["🍰", "cake"]], odd: "cake",
      hint: "Listen to the ending sounds…", why: "Bee, tree and key all end with the “ee” sound. Cake does not!" },
    { items: [["🔺", "triangle · 3 sides"], ["⬛", "square · 4 sides"], ["⬠", "pentagon · 5 sides"], ["⭕", "circle · 0 sides"]], odd: "circle · 0 sides",
      hint: "Count the straight sides…", why: "Triangle, square and pentagon have straight sides. A circle has none!" },
    { items: [["📅", "January"], ["📅", "March"], ["📅", "July"], ["📅", "Monday"]], odd: "Monday",
      hint: "Months of the year, or days of the week?", why: "January, March and July are months. Monday is a day!" },
    { items: [["🔢", "7"], ["🔢", "11"], ["🔢", "13"], ["🔢", "15"]], odd: "15",
      hint: "Which numbers can only be divided by 1 and themselves?", why: "7, 11 and 13 are prime numbers. 15 = 3 × 5, so it is not prime!" },
    { items: [["🍕", "1/2"], ["🍕", "2/4"], ["🍕", "3/6"], ["🍕", "1/3"]], odd: "1/3",
      hint: "Which fractions are worth the same amount of pizza?", why: "1/2, 2/4 and 3/6 are all one half. 1/3 is smaller!" },
    { items: [["🐜", "ant"], ["🍎", "apple"], ["🥚", "egg"], ["🐶", "dog"]], odd: "dog",
      hint: "Listen to the first sound of each word…", why: "Ant, apple and egg start with a vowel sound. Dog starts with D!" },
    { items: [["🔢", "100"], ["🔢", "81"], ["🔢", "64"], ["🔢", "50"]], odd: "50",
      hint: "Think of numbers multiplied by themselves…", why: "100 = 10×10, 81 = 9×9 and 64 = 8×8 are square numbers. 50 is not!" }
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
      var pool = settings.level === "hard" ? CHALLENGER : EXPLORER;
      return KidsGame.sample(pool, Math.min(settings.count, pool.length)).map(function (p) {
        return {
          items: KidsGame.shuffle(p.items),
          odd: p.odd,
          hint: p.hint,
          explanation: p.why
        };
      });
    },
    reviewText: function (q) {
      return q.items.map(function (i) { return i[0]; }).join(" ") + " → odd: " + q.odd;
    },
    render: function (q, api, area) {
      var title = document.createElement("div");
      title.className = "prompt-question";
      title.textContent = "Which one is the odd one out? 🔍";

      var choices = document.createElement("div");
      choices.className = "choice-grid";
      q.items.forEach(function (item) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "choice-btn";
        var icon = document.createElement("span");
        icon.className = "choice-icon";
        icon.textContent = item[0];
        icon.setAttribute("aria-hidden", "true");
        b.append(icon, document.createTextNode(item[1]));
        b.addEventListener("click", function () {
          if (api.locked() || b.disabled) return;
          if (item[1] === q.odd) {
            b.classList.add("correct");
            api.correct("You found it! 🔍 " + q.explanation);
            return;
          }
          b.classList.add("wrong");
          b.disabled = true;
          var tries = api.wrong();
          if (tries >= 3) {
            Array.prototype.forEach.call(choices.children, function (btn) {
              if (btn.textContent.indexOf(q.odd) !== -1) btn.classList.add("correct");
            });
            api.reveal("Good thinking! The odd one out is " + q.odd + ". " + q.explanation);
          } else if (tries === 2) {
            api.feedback("Hint: " + q.hint, "hint");
          } else {
            api.feedback("That one belongs! What do three of them have in common? 💪", "bad");
          }
        });
        choices.appendChild(b);
      });

      area.append(title, choices);
    }
  });
})();
