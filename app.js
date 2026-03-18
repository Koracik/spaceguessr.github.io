const TOTAL_ROUNDS = 5;
const MAX_SCORE_PER_ROUND = 5000;
const BEST_SCORE_KEY_PREFIX = "space-guessr-best";
const DIFFICULTY_STORAGE_KEY = "space-guessr-difficulty";
const FALLBACK_IMAGE =
  "https://upload.wikimedia.org/wikipedia/commons/7/7f/Hubble_ultra_deep_field_high_rez_edit1.jpg";

const DIFFICULTY_CONFIG = {
  easy: { label: "Лёгкая", maxLevel: 1, scoreMultiplier: 0.9, timeLimitSec: null },
  normal: { label: "Нормальная", maxLevel: 2, scoreMultiplier: 1, timeLimitSec: null },
  hard: { label: "Сложная", maxLevel: 3, scoreMultiplier: 1.2, timeLimitSec: 30 },
};

const objects = [
  {
    id: "m42",
    name: "Туманность Ориона (M42)",
    type: "Туманность",
    hint: "Яркая область звездообразования в созвездии Ориона.",
    raDeg: 83.822,
    decDeg: -5.391,
    difficulty: 1,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/d/d3/Orion_Nebula_-_Hubble_2006_mosaic_18000.jpg",
    credit: "Фото: NASA / ESA / M. Robberto (STScI)",
  },
  {
    id: "m31",
    name: "Галактика Андромеды (M31)",
    type: "Галактика",
    hint: "Ближайшая к Млечному Пути крупная спиральная галактика.",
    raDeg: 10.6847,
    decDeg: 41.269,
    difficulty: 1,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/5/55/M31bobo.jpg",
    credit: "Фото: Adam Evans / Wikimedia Commons",
  },
  {
    id: "m45",
    name: "Плеяды (M45)",
    type: "Звёздное скопление",
    hint: "Рассеянное скопление, известное как Семь сестёр.",
    raDeg: 56.75,
    decDeg: 24.1167,
    difficulty: 1,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/4/4e/Pleiades_large.jpg",
    credit: "Фото: NASA / JPL-Caltech / STScI",
  },
  {
    id: "betelgeuse",
    name: "Бетельгейзе",
    type: "Звезда",
    hint: "Красный сверхгигант в созвездии Ориона.",
    raDeg: 88.7929,
    decDeg: 7.4071,
    difficulty: 1,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/5/51/Betelgeuse_star.jpg",
    credit: "Фото: ESO / P. Kervella",
  },
  {
    id: "m8",
    name: "Туманность Лагуна (M8)",
    type: "Туманность",
    hint: "Эмиссионная туманность в Стрельце.",
    raDeg: 270.925,
    decDeg: -24.375,
    difficulty: 1,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/8/88/Lagoon_Nebula.jpg",
    credit: "Фото: ESO",
  },
  {
    id: "m1",
    name: "Крабовидная туманность (M1)",
    type: "Остаток сверхновой",
    hint: "Остаток сверхновой, зафиксированной в 1054 году.",
    raDeg: 83.6331,
    decDeg: 22.0145,
    difficulty: 2,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/0/00/Crab_Nebula.jpg",
    credit: "Фото: NASA / ESA / J. Hester, A. Loll (ASU)",
  },
  {
    id: "m104",
    name: "Галактика Сомбреро (M104)",
    type: "Галактика",
    hint: "Галактика с ярким пылевым диском.",
    raDeg: 189.997,
    decDeg: -11.623,
    difficulty: 2,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/5/5e/Sombrero_Galaxy_%28with_halo%29.jpg",
    credit: "Фото: NASA / ESA / Hubble Heritage Team",
  },
  {
    id: "m57",
    name: "Планетарная туманность Кольцо (M57)",
    type: "Планетарная туманность",
    hint: "Классическая планетарная туманность в Лире.",
    raDeg: 283.396,
    decDeg: 33.028,
    difficulty: 2,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/3/3d/M57_The_Ring_Nebula.JPG",
    credit: "Фото: The Hubble Heritage Team",
  },
  {
    id: "ngc3372",
    name: "Туманность Киля (NGC 3372)",
    type: "Туманность",
    hint: "Одна из самых массивных и активных туманностей неба.",
    raDeg: 161.265,
    decDeg: -59.684,
    difficulty: 3,
    imageUrl:
      "https://upload.wikimedia.org/wikipedia/commons/6/68/Carina_Nebula.jpg",
    credit: "Фото: ESO / T. Preibisch",
  },
];

const state = {
  round: 0,
  score: 0,
  order: [],
  currentObject: null,
  guess: null,
  roundLocked: false,
  difficulty: "normal",
  timerId: null,
  remainingSec: null,
  aladin: null,
  mapReady: false,
  guessCatalog: null,
  answerCatalog: null,
  lastOrderSignature: "",
  imageRequestId: 0,
};

const objectTitle = document.getElementById("objectTitle");
const objectHint = document.getElementById("objectHint");
const objectImage = document.getElementById("objectImage");
const objectCredit = document.getElementById("objectCredit");
const imageStatus = document.getElementById("imageStatus");
const roundInfo = document.getElementById("roundInfo");
const roundProgressBar = document.getElementById("roundProgressBar");
const totalScore = document.getElementById("totalScore");
const bestScore = document.getElementById("bestScore");
const skyMap = document.getElementById("skyMap");
const answerOverlay = document.getElementById("answerOverlay");
const answerArc = document.getElementById("answerArc");
const feedback = document.getElementById("feedback");
const roundState = document.getElementById("roundState");
const timerInfo = document.getElementById("timerInfo");
const difficultySelect = document.getElementById("difficultySelect");
const confirmBtn = document.getElementById("confirmBtn");
const nextBtn = document.getElementById("nextBtn");
const restartBtn = document.getElementById("restartBtn");

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function normalizeRa(raDeg) {
  const value = raDeg % 360;
  return value < 0 ? value + 360 : value;
}

function toHours(raDeg) {
  return normalizeRa(raDeg) / 15;
}

function formatPosition(raDeg, decDeg) {
  return `RA ${toHours(raDeg).toFixed(2)}h, Dec ${decDeg.toFixed(2)}°`;
}

function setImageStatus(message = "") {
  imageStatus.textContent = message;
}

function setRoundResolvedUI(isResolved) {
  if (isResolved) {
    nextBtn.disabled = false;
    nextBtn.classList.add("is-active");
    roundState.textContent = "Раунд завершён. Перейдите к следующему раунду.";
    return;
  }
  nextBtn.disabled = true;
  nextBtn.classList.remove("is-active");
  roundState.textContent = "Сделайте выбор и подтвердите ответ.";
}

function raDecToCartesian(raDeg, decDeg) {
  const ra = toRadians(raDeg);
  const dec = toRadians(decDeg);
  const cosDec = Math.cos(dec);
  return {
    x: cosDec * Math.cos(ra),
    y: cosDec * Math.sin(ra),
    z: Math.sin(dec),
  };
}

function cartesianToRaDec(vec) {
  const norm = Math.hypot(vec.x, vec.y, vec.z) || 1;
  const x = vec.x / norm;
  const y = vec.y / norm;
  const z = vec.z / norm;
  const raDeg = normalizeRa((Math.atan2(y, x) * 180) / Math.PI);
  const decDeg = (Math.asin(z) * 180) / Math.PI;
  return { raDeg, decDeg };
}

function clearAnswerArc() {
  answerArc.setAttribute("d", "");
  answerArc.classList.remove("visible");
  answerArc.style.removeProperty("--arc-length");
  answerArc.style.strokeDasharray = "none";
  answerArc.style.strokeDashoffset = "0";
}

function drawAnswerArc(fromPoint, toPoint) {
  clearAnswerArc();
  if (!state.mapReady || !fromPoint || !toPoint) {
    return;
  }
  syncAnswerOverlaySize();

  const segments = 64;
  const start = raDecToCartesian(fromPoint.raDeg, fromPoint.decDeg);
  const end = raDecToCartesian(toPoint.raDeg, toPoint.decDeg);
  const dot = Math.min(1, Math.max(-1, start.x * end.x + start.y * end.y + start.z * end.z));
  const theta = Math.acos(dot);
  const sinTheta = Math.sin(theta);

  let path = "";
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    let vec;
    if (sinTheta < 1e-6) {
      vec = {
        x: start.x * (1 - t) + end.x * t,
        y: start.y * (1 - t) + end.y * t,
        z: start.z * (1 - t) + end.z * t,
      };
    } else {
      const scaleA = Math.sin((1 - t) * theta) / sinTheta;
      const scaleB = Math.sin(t * theta) / sinTheta;
      vec = {
        x: start.x * scaleA + end.x * scaleB,
        y: start.y * scaleA + end.y * scaleB,
        z: start.z * scaleA + end.z * scaleB,
      };
    }

    const point = cartesianToRaDec(vec);
    const pix = state.aladin.world2pix(point.raDeg, point.decDeg);
    if (!pix || !Number.isFinite(pix[0]) || !Number.isFinite(pix[1])) {
      continue;
    }
    path += `${path ? " L " : "M "}${pix[0].toFixed(2)} ${pix[1].toFixed(2)}`;
  }

  if (!path) {
    return;
  }

  answerArc.setAttribute("d", path);
  const length = answerArc.getTotalLength();
  answerArc.style.setProperty("--arc-length", `${length}`);
  answerArc.style.strokeDasharray = `${length}`;
  answerArc.style.strokeDashoffset = `${length}`;
  answerArc.classList.add("visible");
}

function syncAnswerOverlaySize() {
  const rect = skyMap.getBoundingClientRect();
  if (!rect.width || !rect.height) {
    return;
  }
  answerOverlay.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
}

function angularDistanceDeg(ra1Deg, dec1Deg, ra2Deg, dec2Deg) {
  const ra1 = toRadians(ra1Deg);
  const ra2 = toRadians(ra2Deg);
  const dec1 = toRadians(dec1Deg);
  const dec2 = toRadians(dec2Deg);

  const value =
    Math.sin(dec1) * Math.sin(dec2) +
    Math.cos(dec1) * Math.cos(dec2) * Math.cos(ra1 - ra2);
  const clamped = Math.min(1, Math.max(-1, value));
  return (Math.acos(clamped) * 180) / Math.PI;
}

function calcRoundScore(distanceDeg) {
  const normalized = Math.min(distanceDeg, 180) / 180;
  return Math.round(MAX_SCORE_PER_ROUND * (1 - normalized ** 0.65));
}

function randomInt(maxExclusive) {
  if (window.crypto && window.crypto.getRandomValues) {
    const values = new Uint32Array(1);
    window.crypto.getRandomValues(values);
    return values[0] % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function randomShuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function preloadImage(url) {
  if (!url) {
    return;
  }
  const img = new Image();
  img.src = url;
}

function preloadObjectImage(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(false);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

async function setObjectImage(obj) {
  state.imageRequestId += 1;
  const requestId = state.imageRequestId;
  setImageStatus("Проверяем изображение...");

  const ok = await preloadObjectImage(obj.imageUrl);
  if (requestId !== state.imageRequestId) {
    return;
  }

  objectImage.dataset.fallbackUsed = ok ? "0" : "1";
  objectImage.alt = obj.name;
  if (ok) {
    objectImage.src = obj.imageUrl;
    setImageStatus("");
  } else {
    objectImage.src = FALLBACK_IMAGE;
    setImageStatus("Оригинальное фото недоступно, показано резервное изображение.");
  }
}

function loadSavedDifficulty() {
  const saved = localStorage.getItem(DIFFICULTY_STORAGE_KEY);
  return saved && DIFFICULTY_CONFIG[saved] ? saved : "normal";
}

function saveDifficulty(value) {
  localStorage.setItem(DIFFICULTY_STORAGE_KEY, value);
}

function getBestScoreKey() {
  return `${BEST_SCORE_KEY_PREFIX}-${state.difficulty}`;
}

function getBestScore() {
  const parsed = Number(localStorage.getItem(getBestScoreKey()) || 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function updateBestScoreUI() {
  bestScore.textContent = `Рекорд: ${getBestScore()}`;
}

function saveBestScoreIfNeeded() {
  const best = getBestScore();
  if (state.score > best) {
    localStorage.setItem(getBestScoreKey(), String(state.score));
  }
  updateBestScoreUI();
}

function clearTimer() {
  if (state.timerId) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function updateTimerUI() {
  if (state.remainingSec === null) {
    timerInfo.textContent = "Таймер: --";
    return;
  }
  timerInfo.textContent = `Таймер: ${state.remainingSec}с`;
}

function startRoundTimer() {
  clearTimer();
  const limit = DIFFICULTY_CONFIG[state.difficulty].timeLimitSec;
  if (!limit) {
    state.remainingSec = null;
    updateTimerUI();
    return;
  }

  state.remainingSec = limit;
  updateTimerUI();

  state.timerId = setInterval(() => {
    if (state.roundLocked) {
      clearTimer();
      return;
    }
    state.remainingSec -= 1;
    updateTimerUI();
    if (state.remainingSec <= 0) {
      clearTimer();
      finishRound(true);
    }
  }, 1000);
}

function buildHint(obj) {
  if (state.difficulty === "hard") {
    return `Тип: ${obj.type}.`;
  }
  if (state.difficulty === "normal") {
    return `Тип: ${obj.type}. ${obj.hint}`;
  }
  return `Тип: ${obj.type}. ${obj.hint}`;
}

function resetMarkerLayers() {
  if (!state.mapReady) {
    return;
  }
  state.aladin.removeLayers();
  state.guessCatalog = A.catalog({
    name: "Guess",
    color: "#61d0ff",
    sourceSize: 16,
  });
  state.answerCatalog = A.catalog({
    name: "Answer",
    color: "#ff6b6b",
    sourceSize: 16,
  });
  state.aladin.addCatalog(state.guessCatalog);
  state.aladin.addCatalog(state.answerCatalog);
}

function placeGuessMarker() {
  if (!state.mapReady || !state.guess) {
    return;
  }
  state.guessCatalog.addSources([A.source(state.guess.raDeg, state.guess.decDeg)]);
}

function placeAnswerMarker() {
  if (!state.mapReady || !state.currentObject) {
    return;
  }
  state.answerCatalog.addSources([
    A.source(state.currentObject.raDeg, state.currentObject.decDeg),
  ]);
}

function pickCurrentObject() {
  state.currentObject = state.order[state.round];
}

function renderCurrentRound() {
  pickCurrentObject();
  const obj = state.currentObject;
  state.guess = null;
  state.roundLocked = false;

  objectTitle.textContent = obj.name;
  objectHint.textContent = buildHint(obj);
  setObjectImage(obj);
  objectCredit.textContent = obj.credit;

  roundInfo.textContent = `Раунд ${state.round + 1} / ${TOTAL_ROUNDS}`;
  if (roundProgressBar) {
    roundProgressBar.style.width = `${((state.round + 1) / TOTAL_ROUNDS) * 100}%`;
  }
  totalScore.textContent = `Очки: ${state.score}`;
  updateBestScoreUI();

  feedback.textContent = "Сделайте клик по реальной карте неба для выбора.";
  confirmBtn.disabled = true;
  setRoundResolvedUI(false);

  resetMarkerLayers();
  clearAnswerArc();
  startRoundTimer();

  const nextObject = state.order[state.round + 1];
  if (nextObject) {
    preloadImage(nextObject.imageUrl);
  }
}

function finishRound(isTimeout = false) {
  if (state.roundLocked) {
    return;
  }
  if (!state.guess && !isTimeout) {
    return;
  }

  state.roundLocked = true;
  clearTimer();
  resetMarkerLayers();
  clearAnswerArc();
  placeAnswerMarker();

  const obj = state.currentObject;
  if (!state.guess) {
    feedback.textContent = `Время вышло. +0 очков | Истинные координаты: ${formatPosition(
      obj.raDeg,
      obj.decDeg,
    )}`;
    confirmBtn.disabled = true;
    setRoundResolvedUI(true);
    return;
  }

  placeGuessMarker();
  drawAnswerArc(state.guess, { raDeg: obj.raDeg, decDeg: obj.decDeg });
  const distance = angularDistanceDeg(
    obj.raDeg,
    obj.decDeg,
    state.guess.raDeg,
    state.guess.decDeg,
  );

  const baseScore = calcRoundScore(distance);
  const multiplier = DIFFICULTY_CONFIG[state.difficulty].scoreMultiplier;
  const timeBonus =
    state.remainingSec && state.difficulty === "hard" ? state.remainingSec * 20 : 0;
  const points = Math.round(baseScore * multiplier + timeBonus);

  state.score += points;
  totalScore.textContent = `Очки: ${state.score}`;

  feedback.textContent =
    `Ошибка: ${distance.toFixed(2)}° | +${points} очков | ` +
    `Истина: ${formatPosition(obj.raDeg, obj.decDeg)}`;

  confirmBtn.disabled = true;
  setRoundResolvedUI(true);
}

function finishGame() {
  clearTimer();
  objectTitle.textContent = "Игра завершена";
  objectHint.textContent = "Нажмите «Начать заново», чтобы сыграть ещё раз.";
  objectImage.src = FALLBACK_IMAGE;
  objectImage.alt = "Космос";
  objectCredit.textContent = "Источник: Hubble Legacy Field";
  roundInfo.textContent = `Раунд ${TOTAL_ROUNDS} / ${TOTAL_ROUNDS}`;
  if (roundProgressBar) {
    roundProgressBar.style.width = "100%";
  }

  saveBestScoreIfNeeded();
  feedback.textContent = `Финальный счёт: ${state.score} из ${
    TOTAL_ROUNDS * MAX_SCORE_PER_ROUND
  } (${DIFFICULTY_CONFIG[state.difficulty].label})`;

  confirmBtn.disabled = true;
  setRoundResolvedUI(false);
  roundState.textContent = "Игра завершена. Можно начать новую игру.";
  resetMarkerLayers();
  clearAnswerArc();
}

function buildRoundPool() {
  const maxLevel = DIFFICULTY_CONFIG[state.difficulty].maxLevel;
  const filtered = objects.filter((obj) => obj.difficulty <= maxLevel);
  return filtered.length >= TOTAL_ROUNDS ? filtered : objects;
}

function startGame() {
  clearTimer();
  state.round = 0;
  state.score = 0;

  const pool = buildRoundPool();
  let nextOrder = [];
  let attempts = 0;
  do {
    nextOrder = randomShuffle(pool).slice(0, TOTAL_ROUNDS);
    attempts += 1;
  } while (
    pool.length > TOTAL_ROUNDS &&
    nextOrder.map((obj) => obj.id).join("|") === state.lastOrderSignature &&
    attempts < 4
  );
  state.order = nextOrder;
  state.lastOrderSignature = state.order.map((obj) => obj.id).join("|");
  renderCurrentRound();
}

function initMap() {
  if (!window.A) {
    feedback.textContent =
      "Не удалось загрузить Aladin Lite. Проверьте интернет и перезагрузите страницу.";
    return;
  }

  const setup = () => {
    state.aladin = A.aladin("#skyMap", {
      survey: "P/DSS2/color",
      fov: 360,
      target: "0 +0",
      projection: "AIT",
      cooFrame: "equatorial",
      showCooGrid: true,
      showReticle: false,
      showLayersControl: false,
      showGotoControl: false,
      showContextMenu: true,
    });

    state.mapReady = true;
    resetMarkerLayers();
    syncAnswerOverlaySize();
    feedback.textContent = "Карта неба загружена. Выберите точку.";
  };

  if (A.init && typeof A.init.then === "function") {
    A.init.then(setup).catch(() => {
      feedback.textContent =
        "Ошибка инициализации Aladin Lite. Проверьте доступ к сети и обновите страницу.";
    });
    return;
  }

  setup();
}

function onMapClick(event) {
  if (!state.mapReady || state.roundLocked || state.round >= TOTAL_ROUNDS) {
    return;
  }

  const rect = skyMap.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const raDec = state.aladin.pix2world(x, y);
  if (!raDec) {
    return;
  }

  const raDeg = normalizeRa(raDec[0]);
  const decDeg = raDec[1];

  state.guess = { raDeg, decDeg };
  resetMarkerLayers();
  placeGuessMarker();

  feedback.textContent = `Выбор: ${formatPosition(raDeg, decDeg)}`;
  confirmBtn.disabled = false;
}

difficultySelect.addEventListener("change", (event) => {
  const value = event.target.value;
  if (!DIFFICULTY_CONFIG[value]) {
    return;
  }
  state.difficulty = value;
  saveDifficulty(value);
  startGame();
});

confirmBtn.addEventListener("click", () => finishRound(false));

nextBtn.addEventListener("click", () => {
  if (!state.roundLocked) {
    return;
  }

  state.round += 1;
  if (state.round >= TOTAL_ROUNDS) {
    finishGame();
    return;
  }
  renderCurrentRound();
});

restartBtn.addEventListener("click", startGame);

skyMap.addEventListener("click", onMapClick);

window.addEventListener("resize", () => {
  syncAnswerOverlaySize();
  if (state.roundLocked && state.guess && state.currentObject) {
    drawAnswerArc(state.guess, {
      raDeg: state.currentObject.raDeg,
      decDeg: state.currentObject.decDeg,
    });
  }
});

objectImage.addEventListener("error", () => {
  if (objectImage.dataset.fallbackUsed === "1") {
    return;
  }
  objectImage.dataset.fallbackUsed = "1";
  objectImage.src = FALLBACK_IMAGE;
  setImageStatus("Оригинальное фото недоступно, показано резервное изображение.");
});

document.addEventListener("keydown", (event) => {
  const targetTag = (event.target && event.target.tagName) || "";
  if (targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT") {
    return;
  }

  if (event.key === "Enter") {
    if (!confirmBtn.disabled) {
      event.preventDefault();
      finishRound(false);
      return;
    }
    if (!nextBtn.disabled) {
      event.preventDefault();
      nextBtn.click();
    }
    return;
  }

  if (event.key.toLowerCase() === "r") {
    event.preventDefault();
    startGame();
  }
});

state.difficulty = loadSavedDifficulty();
difficultySelect.value = state.difficulty;
startGame();
initMap();
