
const ROWS = 9;
const COLS = 9;
const TOTAL_MINES = 10;

const boardElement = document.getElementById("minesweeper-board");
const mineCounter = document.getElementById("mine-counter");
const timerElement = document.getElementById("timer");
const resetButton = document.getElementById("reset-button");
const gameMessage = document.getElementById("game-message");

let board = [];
let gameStarted = false;
let gameOver = false;
let flagsPlaced = 0;
let revealedCount = 0;
let seconds = 0;
let timerInterval = null;

function createEmptyBoard() {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0
    }))
  );
}

function startNewGame() {
  clearInterval(timerInterval);

  board = createEmptyBoard();
  gameStarted = false;
  gameOver = false;
  flagsPlaced = 0;
  revealedCount = 0;
  seconds = 0;

  timerElement.textContent = "000";
  mineCounter.textContent = "010";
  resetButton.textContent = "🙂";
  gameMessage.textContent = "Click a tile to start playing!";

  renderBoard();
}

function placeMines(safeRow, safeCol) {
  let placed = 0;

  while (placed < TOTAL_MINES) {
    const row = Math.floor(Math.random() * ROWS);
    const col = Math.floor(Math.random() * COLS);

    // Keep the first clicked tile safe.
    if (
      board[row][col].mine ||
      (row === safeRow && col === safeCol)
    ) {
      continue;
    }

    board[row][col].mine = true;
    placed++;
  }

  calculateAdjacentNumbers();
}

function calculateAdjacentNumbers() {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (board[row][col].mine) continue;

      let count = 0;

      for (let r = row - 1; r <= row + 1; r++) {
        for (let c = col - 1; c <= col + 1; c++) {
          if (
            r >= 0 && r < ROWS &&
            c >= 0 && c < COLS &&
            board[r][c].mine
          ) {
            count++;
          }
        }
      }

      board[row][col].adjacent = count;
    }
  }
}

function renderBoard() {
  boardElement.innerHTML = "";

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row][col];
      const tile = document.createElement("button");

      tile.type = "button";
      tile.className = "tile";
      tile.setAttribute("role", "gridcell");

      if (cell.revealed) {
        tile.classList.add("revealed");

        if (cell.mine) {
          tile.classList.add("mine");
          tile.textContent = "💣";
        } else if (cell.adjacent > 0) {
          tile.textContent = cell.adjacent;
          tile.dataset.number = cell.adjacent;
        }
      } else if (cell.flagged) {
        tile.classList.add("flagged");
        tile.textContent = "🚩";
      }

      tile.setAttribute(
        "aria-label",
        cell.revealed
          ? (cell.mine ? "Mine" : `Revealed tile ${cell.adjacent}`)
          : cell.flagged ? "Flagged tile" : "Hidden tile"
      );

      tile.addEventListener("click", () => {
        revealTile(row, col);
      });

      tile.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        toggleFlag(row, col);
      });

      boardElement.appendChild(tile);
    }
  }
}

function startTimer() {
  if (timerInterval) return;

  timerInterval = setInterval(() => {
    seconds++;
    timerElement.textContent = String(
      Math.min(seconds, 999)
    ).padStart(3, "0");
  }, 1000);
}

function revealTile(row, col) {
  if (gameOver) return;

  const cell = board[row][col];

  if (cell.revealed || cell.flagged) return;

  if (!gameStarted) {
    gameStarted = true;
    placeMines(row, col);
    startTimer();
  }

  if (cell.mine) {
    cell.revealed = true;
    loseGame(row, col);
    return;
  }

  revealSafeArea(row, col);
  renderBoard();
  checkWin();
}

function revealSafeArea(row, col) {
  const cell = board[row][col];

  if (
    row < 0 || row >= ROWS ||
    col < 0 || col >= COLS ||
    cell.revealed ||
    cell.flagged ||
    cell.mine
  ) {
    return;
  }

  cell.revealed = true;
  revealedCount++;

  // Automatically reveal nearby empty tiles.
  if (cell.adjacent === 0) {
    for (let r = row - 1; r <= row + 1; r++) {
      for (let c = col - 1; c <= col + 1; c++) {
        if (r !== row || c !== col) {
          revealSafeArea(r, c);
        }
      }
    }
  }
}

function toggleFlag(row, col) {
  if (gameOver) return;

  const cell = board[row][col];

  if (cell.revealed) return;

  if (!cell.flagged && flagsPlaced >= TOTAL_MINES) {
    gameMessage.textContent = "You have used all your flags!";
    return;
  }

  cell.flagged = !cell.flagged;
  flagsPlaced += cell.flagged ? 1 : -1;

  updateMineCounter();
  renderBoard();
}

function updateMineCounter() {
  const remaining = TOTAL_MINES - flagsPlaced;

  mineCounter.textContent = String(remaining)
    .padStart(3, "0");
}

function loseGame(explodedRow, explodedCol) {
  gameOver = true;
  clearInterval(timerInterval);

  resetButton.textContent = "😵";
  gameMessage.textContent = "Game over! You found a mine. Try again!";

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cell = board[row][col];

      if (cell.mine) {
        cell.revealed = true;
      }

      if (cell.flagged && !cell.mine) {
        cell.wrongFlag = true;
      }
    }
  }

  renderBoard();

  const tiles = boardElement.children;
  const explodedIndex = explodedRow * COLS + explodedCol;

  if (tiles[explodedIndex]) {
    tiles[explodedIndex].classList.add("exploded");
  }
}

function checkWin() {
  const safeTiles = ROWS * COLS - TOTAL_MINES;

  if (revealedCount === safeTiles) {
    gameOver = true;
    clearInterval(timerInterval);

    resetButton.textContent = "😎";
    gameMessage.textContent = "You win! Great job!";
    
    // Automatically flag all remaining mines.
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        if (board[row][col].mine && !board[row][col].flagged) {
          board[row][col].flagged = true;
        }
      }
    }

    flagsPlaced = TOTAL_MINES;
    updateMineCounter();
    renderBoard();
  }
}

resetButton.addEventListener("click", startNewGame);

startNewGame();
