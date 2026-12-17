/* The list of games shown on the home page.
 *
 * Each game declares the ages it suits (minAge–maxAge) and its subject,
 * so the home page can badge every card and filter by age group.
 * The collection is geared towards English and maths skills — the
 * foundations for maths olympiads later on: arithmetic fluency,
 * patterns, reasoning, vocabulary and sentence sense.
 *
 * To add a new game:
 *   1. Create its folder, e.g. games/counting-stars/index.html
 *      (copy an existing game; assets/js/game-shell.js does the
 *      screens/stats/results work for you).
 *   2. Add one entry below with a big, friendly icon — some kids
 *      can't read yet, so the picture is the main label.
 *   3. Set `ready: true` when it can be played.
 */
window.KIDS_GAMES = [
  {
    title: "Mental Arithmetic",
    blurb: "Add, subtract, multiply, divide!",
    icon: "🧮",
    color: "linear-gradient(145deg, #ff9f43, #ff5d8f)",
    href: "games/mental-arithmetic/index.html",
    subject: "Maths",
    subjectIcon: "🏅",
    minAge: 6, maxAge: 10,
    ready: true
  },
  {
    title: "Word Builder",
    blurb: "Spell the word from the picture!",
    icon: "🔤",
    color: "linear-gradient(145deg, #4d96ff, #7b61ff)",
    href: "games/word-builder/index.html",
    subject: "English",
    subjectIcon: "📚",
    minAge: 6, maxAge: 8,
    ready: true
  },
  {
    title: "Sentence Builder",
    blurb: "Put the mixed-up words in order!",
    icon: "💬",
    color: "linear-gradient(145deg, #2ec4b6, #35c759)",
    href: "games/sentence-builder/index.html",
    subject: "English",
    subjectIcon: "📚",
    minAge: 7, maxAge: 10,
    ready: true
  },
  {
    title: "Pattern Quest",
    blurb: "Spot the secret rule. What comes next?",
    icon: "🧩",
    color: "linear-gradient(145deg, #b983ff, #7b61ff)",
    href: "games/pattern-quest/index.html",
    subject: "Maths",
    subjectIcon: "🏅",
    minAge: 7, maxAge: 10,
    ready: true
  },
  {
    title: "Odd One Out",
    blurb: "Three belong together. Find the odd one!",
    icon: "🔍",
    color: "linear-gradient(145deg, #ffd93d, #ff9f43)",
    href: "games/odd-one-out/index.html",
    subject: "Thinking",
    subjectIcon: "🧠",
    minAge: 6, maxAge: 9,
    ready: true
  }
];

/* Age groups offered as filters on the home page. A game shows in a
   group when its age range overlaps the group's range. */
window.KIDS_AGE_GROUPS = [
  { id: "all", label: "🌈 All ages", min: 0, max: 99 },
  { id: "5-6", label: "🐣 Ages 5–6", min: 5, max: 6 },
  { id: "7-8", label: "🚀 Ages 7–8", min: 7, max: 8 },
  { id: "9-10", label: "🏅 Ages 9–10", min: 9, max: 10 }
];
