/* Renders the age-group filter and the game cards on the home page
   from window.KIDS_GAMES / window.KIDS_AGE_GROUPS (assets/js/games.js).
   Every card shows a big icon (for pre-readers), an age badge and a
   subject badge; tapping an age group filters to games that suit it. */
(function () {
  "use strict";

  var grid = document.getElementById("gameGrid");
  var filterBar = document.getElementById("ageFilter");
  if (!grid || !window.KIDS_GAMES) return;

  var groups = window.KIDS_AGE_GROUPS || [{ id: "all", label: "All ages", min: 0, max: 99 }];
  var active = groups[0];

  function suitsAge(game, group) {
    return game.minAge <= group.max && game.maxAge >= group.min;
  }

  function renderCards() {
    grid.innerHTML = "";
    var shown = 0;
    window.KIDS_GAMES.forEach(function (game) {
      if (!suitsAge(game, active)) return;
      shown++;

      var col = document.createElement("div");
      col.className = "col-12 col-sm-6 col-lg-4";

      var card = document.createElement(game.ready ? "a" : "div");
      card.className = "game-card" + (game.ready ? "" : " coming-soon");
      if (game.ready) {
        card.href = game.href;
        card.setAttribute("aria-label",
          "Play " + game.title + ", " + game.subject + ", ages " + game.minAge + " to " + game.maxAge);
      } else {
        card.setAttribute("aria-label", game.title + " — coming soon");
      }

      var icon = document.createElement("span");
      icon.className = "game-icon";
      icon.style.background = game.color;
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = game.icon;

      var title = document.createElement("h2");
      title.textContent = game.title;

      var blurb = document.createElement("p");
      blurb.textContent = game.blurb;

      var badges = document.createElement("div");
      badges.className = "card-badges";
      var age = document.createElement("span");
      age.className = "age-badge";
      age.textContent = "👧👦 Ages " + game.minAge + "–" + game.maxAge;
      var subject = document.createElement("span");
      subject.className = "subject-badge";
      subject.textContent = game.subjectIcon + " " + game.subject;
      badges.append(age, subject);

      var badge = document.createElement("span");
      badge.className = game.ready ? "play-badge" : "soon-badge";
      badge.textContent = game.ready ? "▶ Play" : "🔒 Coming soon";

      card.append(icon, title, blurb, badges, badge);
      col.appendChild(card);
      grid.appendChild(col);
    });

    if (!shown) {
      var empty = document.createElement("p");
      empty.className = "noscript-note";
      empty.textContent = "No games for this age yet — try “All ages”! 🌈";
      grid.appendChild(empty);
    }
  }

  if (filterBar) {
    groups.forEach(function (group) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip age-chip";
      b.textContent = group.label;
      b.setAttribute("aria-pressed", String(group === active));
      b.addEventListener("click", function () {
        active = group;
        Array.prototype.forEach.call(filterBar.children, function (chip) {
          chip.setAttribute("aria-pressed", String(chip === b));
        });
        renderCards();
      });
      filterBar.appendChild(b);
    });
  }

  renderCards();
})();
