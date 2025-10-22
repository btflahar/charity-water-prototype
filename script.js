let gameRunning = false;
let dropMaker = null;
let timerId = null;
let timeLeft = 30;
let score = 0;
let startTimestamp = 0;

let combo = 0;
const comboGoal = 20; // need 20 clean drops to trigger Mania
let inMania = false;
let maniaTimeout = null;

const startBtn = document.getElementById("start-btn");
const scoreEl = document.getElementById("score");
const timeEl = document.getElementById("time");
const msgEl = document.getElementById("message");
const gameEl = document.getElementById("game-container");

const WIN_MESSAGES = [
  "That's what I am talking about! 🙌",
  "Water legend status achieved! 💧🔥",
  "Clean water hero! 🌍",
  "Amazing work! Every drop counts! 🏆"
];
const LOSE_MESSAGES = [
  "So close—try again! 💪",
  "Winners never quit! This time for sure!",
  "You gave it your all! One more time?",
  "You’ve got this. One more round!"
];
const MILESTONES = [10, 20, 30];

startBtn.addEventListener("click", startGame);

//main game flow
function startGame() {
  if (gameRunning) return;

  gameRunning = true;
  score = 0;
  timeLeft = 60;
  combo = 0;
  inMania = false;
  startTimestamp = Date.now();

  scoreEl.textContent = score;
  timeEl.textContent = timeLeft;
  setMessage("Catch the good drops, avoid the bad ones!", "neutral");
  updateComboBar();
  clearAllDrops();

  startBtn.disabled = true;
  startBtn.textContent = "Running...";

  timerId = setInterval(() => {
    timeLeft -= 1;
    timeEl.textContent = timeLeft;
    if (timeLeft <= 0) endGame();
  }, 1000);

  scheduleNextSpawn();
}

function endGame() {
  if (!gameRunning) return;

  gameRunning = false;
  clearTimeout(dropMaker);
  clearInterval(timerId);
  dropMaker = null;
  timerId = null;

  const won = score >= 20;
  const msg = (won ? WIN_MESSAGES : LOSE_MESSAGES)[
    Math.floor(Math.random() * 4)
  ];
  setMessage(`Game Over — Score: ${score}. ${msg}`, won ? "" : "error");
  startBtn.disabled = false;
  startBtn.textContent = "Restart";
  clearAllDrops();
}

function setMessage(text, type = "") {
  msgEl.classList.remove("error", "neutral");
  if (type) msgEl.classList.add(type);
  msgEl.textContent = text;
}

function clearAllDrops() {
  gameEl
    .querySelectorAll(".water-drop, .celebration, .mania-banner")
    .forEach((el) => el.remove());
}

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function elapsedSeconds() {
  return Math.max(0, Math.floor((Date.now() - startTimestamp) / 1000));
}

function updateComboBar() {
  const fill = document.getElementById("combo-fill");
  const percent = Math.min((combo / comboGoal) * 100, 100); //combo bar on right side of game container
  fill.style.height = `${percent}%`;
}

function scheduleNextSpawn() {
  if (!gameRunning) return;

  const e = Math.min(30, elapsedSeconds());
  const spawnDelay = inMania ? 250 : Math.max(350, 900 - e * 20);

  dropMaker = setTimeout(() => {
    createDrop(e);
    scheduleNextSpawn();
  }, spawnDelay);
}

function createDrop(elapsed) {
  if (!gameRunning) return;

  const drop = document.createElement("div");
  drop.className = "water-drop";

  const isBad =
    !inMania && Math.random() < Math.min(0.35, 0.1 + elapsed * 0.012);
  if (isBad) drop.classList.add("bad-drop");

  const baseSize = 60;
  const size = baseSize * (Math.random() * 0.8 + 0.5);
  drop.style.width = drop.style.height = `${size}px`;

  const gameRect = gameEl.getBoundingClientRect();
  const x = randomBetween(0, gameRect.width - size);
  drop.style.left = `${x}px`;

  const fallDuration = inMania
    ? 1.4
    : Math.max(1.6, 4 - elapsed * 0.08);
  drop.style.animationDuration = `${fallDuration}s`;

  drop.addEventListener("click", () => handleDropClick(drop));
  drop.addEventListener("animationend", () => drop.remove());
  gameEl.appendChild(drop);
}

function handleDropClick(drop) {
  if (!gameRunning) return;

  if (drop.classList.contains("bad-drop")) {
    score = Math.max(0, score - 2);
    combo = 0;
    updateComboBar();  //mania functionality with combo bar
    scoreEl.textContent = score;
    setMessage("Polluted drop! −2", "error");
    setTimeout(() => gameRunning && setMessage(""), 400);
  } else {
    const gain = inMania ? 2 : 1;
    score += gain;
    combo += 1;
    updateComboBar();

    scoreEl.textContent = score;
    setMessage(inMania ? `+${gain}! 💥` : "Nice catch!", "");
    setTimeout(() => gameRunning && setMessage(""), 300);

    if (MILESTONES.includes(score))
      spawnCelebration(`Milestone: ${score}! 🎉`);

    if (combo >= comboGoal && !inMania) activateMania();
  }

  drop.remove();
}

// MANIA MODE
function activateMania() {
  inMania = true;
  combo = 0;
  updateComboBar();

  // rainbow combo bar
  document.getElementById("combo-fill").classList.add("mania-bar");

  // screen flash
  gameEl.classList.add("mania-flash");
  setTimeout(() => gameEl.classList.remove("mania-flash"), 600);

  // show rainbow MANIA! banner
  spawnManiaBanner();

  clearTimeout(maniaTimeout);
  maniaTimeout = setTimeout(() => {
    inMania = false;
    document.getElementById("combo-fill").classList.remove("mania-bar");
  }, 5000);
}

function spawnManiaBanner() {
  const el = document.createElement("div");
  el.className = "mania-banner";
  el.textContent = "MANIA!!!";

  const pad = 60;
  const rect = gameEl.getBoundingClientRect();
  const x = randomBetween(pad, rect.width - pad - 150);
  const y = randomBetween(pad, rect.height - pad - 60);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;

  setTimeout(() => el.remove(), 5000);
  gameEl.appendChild(el);
}

// pop ups with milestones
function spawnCelebration(text) {
  const el = document.createElement("div");
  el.className = "celebration";
  el.textContent = text;

  const pad = 32;
  const rect = gameEl.getBoundingClientRect();
  const x = randomBetween(pad, rect.width - pad - 160);
  const y = randomBetween(pad, rect.height - pad - 40);
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;

  el.addEventListener("animationend", () => el.remove());
  gameEl.appendChild(el);
}
