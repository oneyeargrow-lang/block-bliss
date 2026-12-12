
const $ = id => document.getElementById(id);

const SIZE = 10;

const shapes = [
  [[0,0]], 
  [[0,0],[0,1]],
  [[0,0],[0,1],[0,2]],
  [[0,0],[1,0],[1,1]],
  [[0,0],[0,1],[1,0],[1,1]],
  [[0,0],[1,0],[2,0],[2,1]],
  [[0,0],[0,1],[0,2],[1,1]],
  [[0,0],[0,1],[0,2],[0,3]],
  [[0,0],[1,0],[2,0],[3,0]],
  [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],
  [[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]],
  [[0,0],[0,1],[0,2],[1,0],[2,0]],
  [[0,0],[1,0],[1,1],[1,2]],
  [[0,0],[1,0],[1,1],[2,1]],
  [[0,0],[0,1],[1,1],[1,2]]
];

const colors = [
  "pink", "blue", "green",
  "yellow", "orange", "purple"
];

let currentLevel = 1;
let unlockedLevel = 1;
let score = 0;
let bestScore = 0;
let moves = 0;
let board = [];
let pieces = [];
let dragging = null;
let dragMoved = false;
let gameFinished = false;
let isVictory = false;

try {
  bestScore = Number(localStorage.getItem("blockBlissBest")) || 0;
  unlockedLevel = Number(localStorage.getItem("blockBlissUnlocked")) || 1;
} catch (error) {
  bestScore = 0;
  unlockedLevel = 1;
}

// SCREEN NAVIGATION

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.add("hidden");
  });

  $(screenId).classList.remove("hidden");
  $("resultModal").classList.add("hidden");
}

function startGame(level = currentLevel) {
  currentLevel = level;
  score = 0;
  moves = 0;
  gameFinished = false;
  board = Array.from({ length: SIZE }, () =>
    Array(SIZE).fill(null)
  );

  pieces = [];
  showScreen("gameScreen");

  $("levelTitle").textContent = "LEVEL " + currentLevel;
  $("targetScore").textContent = getTarget();
  $("difficulty").textContent =
    currentLevel <= 10 ? "VERY EASY" :
    currentLevel <= 50 ? "EASY" :
    currentLevel <= 100 ? "MEDIUM" : "HARD";

  $("message").textContent = "Drag a block onto the board!";

  updateStats();
  createNewPieces();
  renderBoard();
}

function getTarget() {
  return 100 + (currentLevel - 1) * 25;
}

// HOME AND LEVELS

function updateHome() {
  $("homeProgress").textContent =
    unlockedLevel + "/200";

  $("homeBest").textContent = bestScore;
  $("homeStars").textContent =
    Math.max(0, unlockedLevel - 1);

  $("levelProgressText").textContent =
    unlockedLevel + " / 200 UNLOCKED";

  $("levelProgressBar").style.width =
    (unlockedLevel / 200 * 100) + "%";
}

function renderLevels() {
  const grid = $("levelGrid");
  grid.innerHTML = "";

  for (let i = 1; i <= 200; i++) {
    const button = document.createElement("button");
    button.className = "level-btn";

    if (i > unlockedLevel) {
      button.classList.add("locked");
      button.textContent = "🔒";
      button.disabled = true;
    } else {
      button.textContent = i;

      if (i === currentLevel) {
        button.classList.add("current");
      }

      button.addEventListener("click", () => {
        startGame(i);
      });
    }

    grid.appendChild(button);
  }
}

// GAME BOARD

function renderBoard(preview = null) {
  const boardElement = $("board");
  boardElement.innerHTML = "";

  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      const cell = document.createElement("div");
      cell.className = "board-cell";

      if (board[row][col]) {
        cell.classList.add("filled", board[row][col]);
      }

      if (
        preview &&
        preview.cells.some(([r, c]) => r === row && c === col)
      ) {
        cell.classList.add("preview");
      }

      boardElement.appendChild(cell);
    }
  }
}

function createNewPieces() {
  pieces = Array.from({ length: 3 }, () => {
    return {
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      color: colors[Math.floor(Math.random() * colors.length)],
      used: false
    };
  });

  renderTray();
  checkGameOver();
}

// BLOCK TRAY

function renderTray() {
  const tray = $("tray");
  tray.innerHTML = "";

  pieces.forEach((piece, index) => {
    const button = document.createElement("button");
    button.className = "piece-option";

    if (piece.used) {
      button.classList.add("used");
    }

    const preview = document.createElement("div");
    preview.className = "piece-preview";

    const height =
      Math.max(...piece.shape.map(cell => cell[0])) + 1;

    const width =
      Math.max(...piece.shape.map(cell => cell[1])) + 1;

    preview.style.gridTemplateColumns =
      `repeat(${width}, 19px)`;

    preview.style.gridTemplateRows =
      `repeat(${height}, 19px)`;

    piece.shape.forEach(() => {
      // Empty cells are created below using grid positions.
    });

    for (let r = 0; r < height; r++) {
      for (let c = 0; c < width; c++) {
        const block = document.createElement("span");

        if (piece.shape.some(([sr, sc]) => sr === r && sc === c)) {
          block.className = "piece-block " + piece.color;
        }

        preview.appendChild(block);
      }
    }

    button.appendChild(preview);

    if (!piece.used && !gameFinished) {
      button.addEventListener("pointerdown", event => {
        beginDrag(event, index, button);
      });
    }

    tray.appendChild(button);
  });
}

// DRAG AND DROP

function beginDrag(event, index, button) {
  if (gameFinished || pieces[index].used) return;

  event.preventDefault();

  const piece = pieces[index];

  dragging = {
    index,
    piece,
    startX: event.clientX,
    startY: event.clientY
  };

  dragMoved = false;

  const ghost = document.createElement("div");
  ghost.id = "dragGhost";
  ghost.className = "piece-preview drag-ghost";

  const height =
    Math.max(...piece.shape.map(cell => cell[0])) + 1;

  const width =
    Math.max(...piece.shape.map(cell => cell[1])) + 1;

  ghost.style.gridTemplateColumns = `repeat(${width}, 19px)`;
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const block = document.createElement("span");

      if (piece.shape.some(([sr, sc]) => sr === r && sc === c)) {
        block.className = "piece-block " + piece.color;
      }

      ghost.appendChild(block);
    }
  }

  document.body.appendChild(ghost);
  button.classList.add("dragging");
}

document.addEventListener("pointermove", event => {
  if (!dragging) return;

  if (
    Math.abs(event.clientX - dragging.startX) > 7 ||
    Math.abs(event.clientY - dragging.startY) > 7
  ) {
    dragMoved = true;
  }

  const ghost = $("dragGhost");

  if (ghost) {
    ghost.style.left = event.clientX + "px";
    ghost.style.top = event.clientY + "px";
  }
});

document.addEventListener("pointerup", event => {
  if (!dragging) return;

  const current = dragging;
  const ghost = $("dragGhost");

  if (ghost) ghost.remove();

  document.querySelectorAll(".piece-option").forEach(button => {
    button.classList.remove("dragging");
  });

  if (!dragMoved) {
    dragging = null;
    return;
  }

  const rect = $("board").getBoundingClientRect();

  if (
    event.clientX >= rect.left &&
    event.clientX <= rect.right &&
    event.clientY >= rect.top &&
    event.clientY <= rect.bottom
  ) {
    const row = Math.floor(
      (event.clientY - rect.top) / (rect.height / SIZE)
    );

    const col = Math.floor(
      (event.clientX - rect.left) / (rect.width / SIZE)
    );

    const height =
      Math.max(...current.piece.shape.map(cell => cell[0])) + 1;

    const width =
      Math.max(...current.piece.shape.map(cell => cell[1])) + 1;

    const startRow = row - Math.floor(height / 2);
    const startCol = col - Math.floor(width / 2);

    placePiece(current.index, startRow, startCol);
  }

  dragging = null;
});

document.addEventListener("pointercancel", () => {
  if (!dragging) return;

  const ghost = $("dragGhost");
  if (ghost) ghost.remove();

  dragging = null;
});

// PLACING BLOCKS

function canPlace(shape, startRow, startCol) {
  return shape.every(([r, c]) => {
    const row = startRow + r;
    const col = startCol + c;

    return (
      row >= 0 &&
      row < SIZE &&
      col >= 0 &&
      col < SIZE &&
      !board[row][col]
    );
  });
}

function placePiece(index, startRow, startCol) {
  const piece = pieces[index];

  if (
    !piece ||
    piece.used ||
    !canPlace(piece.shape, startRow, startCol)
  ) {
    $("message").textContent = "That position is not available!";
    return;
  }

  piece.shape.forEach(([r, c]) => {
    board[startRow + r][startCol + c] = piece.color;
  });

  piece.used = true;
  moves++;

 score += piece.shape.length;

clearLines();
updateStats();
renderBoard();

if (pieces.every(piece => piece.used)) {
  createNewPieces();
} else {
  renderTray();
  checkGameOver();
}
}
 
// SPECIAL CLEAR SOUND

function playClearSound() {
  try {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    const audio = new AudioContextClass();

    if (audio.state === "suspended") {
      audio.resume();
    }

    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;

      const start = audio.currentTime + index * 0.07;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start(start);
      oscillator.stop(start + 0.22);
    });

    setTimeout(() => audio.close(), 1200);
  } catch (error) {
    console.log("Sound unavailable:", error);
  }
}

// COLORFUL PARTICLE BURST

function createClearParticles(rows, cols) {
  const particleColors = [
    "#ff8acb",
    "#75d5ff",
    "#8affb0",
    "#fff18a",
    "#ffc080",
    "#d6a0ff",
    "#ffffff"
  ];

  const boardElement = $("board");
  const cells = boardElement.children;

  const clearedCells = new Set();

  rows.forEach(r => {
    for (let c = 0; c < SIZE; c++) {
      clearedCells.add(r * SIZE + c);
    }
  });

  cols.forEach(c => {
    for (let r = 0; r < SIZE; r++) {
      clearedCells.add(r * SIZE + c);
    }
  });

  clearedCells.forEach(index => {
    const cell = cells[index];
    if (!cell) return;

    cell.classList.add("clearing");

    const rect = cell.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    for (let i = 0; i < 3; i++) {
      const particle = document.createElement("span");

      particle.className = "clear-particle";
      particle.style.left = centerX + "px";
      particle.style.top = centerY + "px";
      particle.style.background =
        particleColors[Math.floor(Math.random() * particleColors.length)];

      particle.style.setProperty(
        "--move-x",
        (Math.random() - 0.5) * 110 + "px"
      );

      particle.style.setProperty(
        "--move-y",
        (Math.random() - 0.5) * 110 + "px"
      );

      document.body.appendChild(particle);

      particle.addEventListener("animationend", () => {
        particle.remove();
      });
    }
  });
}

// UPDATED LINE CLEARING

function clearLines() {
  const fullRows = [];
  const fullCols = [];

  for (let r = 0; r < SIZE; r++) {
    if (board[r].every(cell => cell !== null)) {
      fullRows.push(r);
    }
  }

  for (let c = 0; c < SIZE; c++) {
    if (board.every(row => row[c] !== null)) {
      fullCols.push(c);
    }
  }

  if (fullRows.length === 0 && fullCols.length === 0) {
    return;
  }

  // Play sound and show particles
  createClearParticles(fullRows, fullCols);
  playClearSound();

  // Clear completed rows
  fullRows.forEach(r => {
    for (let c = 0; c < SIZE; c++) {
      board[r][c] = null;
    }
  });

  // Clear completed columns
  fullCols.forEach(c => {
    for (let r = 0; r < SIZE; r++) {
      board[r][c] = null;
    }
  });

  const cleared = fullRows.length + fullCols.length;

  score += cleared * 10;

  $("message").textContent =
    "✨ AMAZING! " + cleared + " LINE(S) CLEARED! ✨";
}




// SCORE AND GAME STATUS

function updateStats() {
  $("score").textContent = score;
  $("best").textContent = bestScore;
  $("moves").textContent = moves;

  updateHome();
}

function checkGameOver() {
  if (gameFinished) return;

  const availablePieces = pieces.filter(piece => !piece.used);

  if (availablePieces.length === 0) return;

  const hasMove = availablePieces.some(piece => {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (canPlace(piece.shape, r, c)) {
          return true;
        }
      }
    }

    return false;
  });

  if (!hasMove) {
    showResult(false);
  }
}

// RESULTS

function showResult(victory) {
  gameFinished = true;
  isVictory = victory;

  $("resultModal").classList.remove("hidden");

  if (victory) {
    $("resultIcon").textContent = "🏆";
    $("resultTitle").textContent = "LEVEL COMPLETE!";
    $("resultText").textContent =
      "Amazing! You reached " + score + " points!";

    if (currentLevel < 200) {
      unlockedLevel = Math.max(unlockedLevel, currentLevel + 1);

      try {
        localStorage.setItem("blockBlissUnlocked", unlockedLevel);
      } catch (error) {}

      $("resultAction").textContent = "NEXT LEVEL";
    } else {
      $("resultAction").textContent = "PLAY AGAIN";
    }
  } else {
    $("resultIcon").textContent = "🎮";
    $("resultTitle").textContent = "GAME OVER";
    $("resultText").textContent =
      "No more available moves. Try again!";
    $("resultAction").textContent = "TRY AGAIN";
  }

  updateHome();
}

function closeResult() {
  $("resultModal").classList.add("hidden");

  if (isVictory && currentLevel < 200) {
    startGame(currentLevel + 1);
  } else {
    startGame(currentLevel);
  }
}

// BUTTON CONNECTIONS

$("startBtn").onclick = function () {
  document.getElementById("homeScreen").classList.add("hidden");
  document.getElementById("gameScreen").classList.remove("hidden");
  startGame(currentLevel);
};

$("levelsBtn").addEventListener("click", () => {
  renderLevels();
  showScreen("levelsScreen");
});

$("levelsBack").addEventListener("click", () => {
  showScreen("homeScreen");
});

$("gameBack").addEventListener("click", () => {
  showScreen("homeScreen");
});

$("restartBtn").addEventListener("click", () => {
  startGame(currentLevel);
});

$("resultAction").addEventListener("click", () => {
  closeResult();
});

$("resultHome").addEventListener("click", () => {
  $("resultModal").classList.add("hidden");
  showScreen("homeScreen");
});

// INITIAL SETUP

updateHome();
renderLevels();
showScreen("homeScreen");


if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => console.log("BLOCK BLISS is ready!"))
      .catch(error => console.log("Service Worker error:", error));
  });
}
