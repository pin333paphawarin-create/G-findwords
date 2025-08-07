const gridSize = 8;
const allWords = ['CAT', 'DOG', 'FISH', 'BIRD', 'APPLE', 'HOUSE', 'TREE', 'CAR', 'BOAT', 'KITE', 'SUN', 'MOON', 'BOOK', 'DOOR', 'PHONE'];
const directions = [
  { dx: 1, dy: 0 },   // →
  { dx: -1, dy: 0 },  // ←
  { dx: 0, dy: 1 },   // ↓
  { dx: 0, dy: -1 }   // ↑
];

let wordsToFind = [];
let gridData = [];
let foundWords = new Set();
let selectedCells = [];
let isMouseDown = false;
let score = 0;
let time = 120;
let timerInterval = null;
let gameRunning = false;

const gridElement = document.getElementById('grid');
const wordsElement = document.getElementById('words');
const timerSpan = document.getElementById('timer');
const scoreSpan = document.getElementById('score');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const difficultySelect = document.getElementById('difficulty');
const winSound = document.getElementById('win-sound');

function getRandomWords(count) {
  const shuffled = [...allWords].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function placeWords() {
  gridData = Array.from({ length: gridSize }, () => Array(gridSize).fill(''));

  for (let i = 0; i < wordsToFind.length; i++) {
    const word = wordsToFind[i];
    let placed = false;

    while (!placed) {
      const dir = directions[Math.floor(Math.random() * directions.length)];
      const maxX = dir.dx === 1 ? gridSize - word.length : dir.dx === -1 ? word.length - 1 : gridSize - 1;
      const maxY = dir.dy === 1 ? gridSize - word.length : dir.dy === -1 ? word.length - 1 : gridSize - 1;

      const startX = Math.floor(Math.random() * (maxX + 1));
      const startY = Math.floor(Math.random() * (maxY + 1));

      let fits = true;
      for (let j = 0; j < word.length; j++) {
        const x = startX + dir.dx * j;
        const y = startY + dir.dy * j;
        if (x < 0 || x >= gridSize || y < 0 || y >= gridSize || (gridData[y][x] && gridData[y][x] !== word[j])) {
          fits = false;
          break;
        }
      }

      if (fits) {
        for (let j = 0; j < word.length; j++) {
          const x = startX + dir.dx * j;
          const y = startY + dir.dy * j;
          gridData[y][x] = word[j];
        }
        placed = true;
      }
    }
  }

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!gridData[y][x]) {
        gridData[y][x] = String.fromCharCode(65 + Math.floor(Math.random() * 26));
      }
    }
  }
}

function createCell(row, col, letter) {
  const td = document.createElement('td');
  td.textContent = letter;
  td.dataset.row = row;
  td.dataset.col = col;

  td.addEventListener('mousedown', () => {
    if (!gameRunning) return;
    isMouseDown = true;
    clearSelection();
    selectCell(td);
  });

  td.addEventListener('mouseover', () => {
    if (gameRunning && isMouseDown) selectCell(td);
  });

  td.addEventListener('mouseup', () => {
    if (!gameRunning) return;
    isMouseDown = false;
    checkWord();
  });

  return td;
}

function selectCell(td) {
  const row = parseInt(td.dataset.row);
  const col = parseInt(td.dataset.col);
  const letter = td.textContent;

  if (!selectedCells.find(c => c.row === row && c.col === col)) {
    td.classList.add('selected');
    selectedCells.push({ row, col, letter, element: td });
  }
}

function isStraightLine(cells) {
  if (cells.length < 2) return false;
  const dx = cells[1].col - cells[0].col;
  const dy = cells[1].row - cells[0].row;
  for (let i = 1; i < cells.length; i++) {
    if (cells[i].col - cells[i - 1].col !== dx || cells[i].row - cells[i - 1].row !== dy) {
      return false;
    }
  }
  return dx === 0 || dy === 0;
}

function playCorrectSound() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 880;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.2);
  osc.stop(ctx.currentTime + 0.2);
}

function playWrongSound() {
  const ctx = new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.value = 200;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
  osc.stop(ctx.currentTime + 0.4);
}

function checkWord() {
  if (!isStraightLine(selectedCells)) {
    clearSelection();
    playWrongSound();
    return;
  }

  const letters = selectedCells.map(c => c.letter);
  const word = letters.join('');
  const reversed = [...letters].reverse().join('');
  const matchedWord = wordsToFind.find(w => (w === word || w === reversed) && !foundWords.has(w));

  if (matchedWord) {
    foundWords.add(matchedWord);
    const wordIndex = wordsToFind.indexOf(matchedWord) + 1;
    const colorClass = `found-${wordIndex}`;
    selectedCells.forEach(cell => {
      cell.element.classList.remove('selected');
      cell.element.classList.add(colorClass);
      cell.element.classList.add('found-highlight');
    });
    playCorrectSound();
    score += 10;
    scoreSpan.textContent = score;
    updateWordList();

    if (foundWords.size === wordsToFind.length) {
      clearInterval(timerInterval);
      winSound.play();
      setTimeout(() => {
        alert(`🎉 ยินดีด้วย! คุณหาคำศัพท์ครบแล้ว! คะแนน: ${score}`);
        stopGame();
      }, 500);
    }
  } else {
    playWrongSound();
  }

  clearSelection();
}

function updateWordList() {
  wordsElement.innerHTML = wordsToFind.map(w =>
    foundWords.has(w) ? `<span class="found">✅ ${w}</span>` : `<span>${w}</span>`
  ).join('');
}

function clearSelection() {
  selectedCells = [];
  document.querySelectorAll('td.selected').forEach(td => td.classList.remove('selected'));
}

function buildGrid() {
  gridElement.innerHTML = '';
  for (let y = 0; y < gridSize; y++) {
    const tr = document.createElement('tr');
    for (let x = 0; x < gridSize; x++) {
      tr.appendChild(createCell(y, x, gridData[y][x]));
    }
    gridElement.appendChild(tr);
  }
}

function startTimer() {
  clearInterval(timerInterval);
  time = 120;
  timerSpan.textContent = time;
  timerInterval = setInterval(() => {
    time--;
    timerSpan.textContent = time;
    if (time <= 0) {
      clearInterval(timerInterval);
      alert(`⏰ หมดเวลา! คะแนนของคุณคือ ${score}`);
      stopGame();
    }
  }, 1000);
}

function startGame() {
  const difficulty = difficultySelect.value;
  wordsToFind = difficulty === 'easy' ? getRandomWords(5)
    : difficulty === 'medium' ? getRandomWords(8)
    : getRandomWords(10);

  gameRunning = true;
  foundWords.clear();
  score = 0;
  scoreSpan.textContent = score;
  updateWordList();
  placeWords();
  buildGrid();
  startTimer();
  startBtn.disabled = true;
  stopBtn.disabled = false;
}

function stopGame() {
  gameRunning = false;
  clearInterval(timerInterval);
  startBtn.disabled = false;
  stopBtn.disabled = true;
}

startBtn.addEventListener('click', startGame);
stopBtn.addEventListener('click', stopGame);
document.addEventListener('mouseup', () => isMouseDown = false);
document.addEventListener('contextmenu', e => e.preventDefault());
