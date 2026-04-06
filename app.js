// ===== 나무위키 스피드런 - Game Logic =====

// DOM Elements
const startScreen    = document.getElementById('start-screen');
const gameScreen     = document.getElementById('game-screen');
const btnStart       = document.getElementById('btn-start');
const btnRefresh     = document.getElementById('btn-refresh');
const btnBack        = document.getElementById('btn-back');
const btnRecord      = document.getElementById('btn-record');
const btnClearAll    = document.getElementById('btn-clear-all');
const timerDisplay   = document.getElementById('timer');
const startWord      = document.getElementById('start-word');
const endWord        = document.getElementById('end-word');
const startLink      = document.getElementById('start-link');
const endLink        = document.getElementById('end-link');
const bestRecordEl   = document.getElementById('best-record');
const bestRecordTime = document.getElementById('best-record-time');
const recordsSection = document.getElementById('records-section');
const recordsList    = document.getElementById('records-list');
const stepItems      = document.querySelectorAll('.step-guide-item');

// Timer State
let timerInterval = null;
let startTime     = 0;
let elapsed       = 0;

// Records State
let records = [];

// ===== Utility =====
function namuUrl(word) {
  return `https://namu.wiki/w/${encodeURIComponent(word)}`;
}

function getRandomPair() {
  const pool = [...WORDS]; // copy
  const idx1 = Math.floor(Math.random() * pool.length);
  const word1 = pool.splice(idx1, 1)[0];
  const idx2 = Math.floor(Math.random() * pool.length);
  const word2 = pool[idx2];
  return [word1, word2];
}

function formatTime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  const centiseconds = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
  return `${minutes}:${seconds}:${centiseconds}`;
}

// ===== Timer =====
function startTimer() {
  stopTimer();
  startTime = Date.now();
  elapsed = 0;
  timerDisplay.textContent = '00:00:00';

  timerInterval = setInterval(() => {
    elapsed = Date.now() - startTime;
    timerDisplay.textContent = formatTime(elapsed);
  }, 10);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function resetTimer() {
  stopTimer();
  elapsed = 0;
  timerDisplay.textContent = '00:00:00';
}

// ===== Word Display =====
function displayWords() {
  const [start, end] = getRandomPair();

  startWord.textContent = start;
  endWord.textContent   = end;

  startLink.href = namuUrl(start);
  endLink.href   = namuUrl(end);

  // Re-trigger card animation
  document.querySelectorAll('.word-card').forEach(card => {
    card.style.animation = 'none';
    card.offsetHeight; // force reflow
    card.style.animation = 'fadeSlideIn 0.4s ease forwards';
  });
}

// ===== Screen transitions =====
function showScreen(screen) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  screen.classList.add('active');
  // Re-trigger animation
  screen.style.animation = 'none';
  screen.offsetHeight;
  screen.style.animation = 'fadeSlideIn 0.5s ease forwards';
}

// ===== Records =====
function getBestTime() {
  if (records.length === 0) return null;
  return Math.min(...records.map(r => r.ms));
}

function updateBestRecord() {
  const best = getBestTime();
  if (best !== null) {
    bestRecordEl.style.display = 'flex';
    bestRecordTime.textContent = formatTime(best);
  } else {
    bestRecordEl.style.display = 'none';
    bestRecordTime.textContent = '—';
  }
}

function renderRecords() {
  recordsList.innerHTML = '';

  if (records.length === 0) {
    recordsSection.style.display = 'none';
    updateBestRecord();
    return;
  }

  recordsSection.style.display = 'block';
  const bestMs = getBestTime();

  records.forEach((record, index) => {
    const li = document.createElement('li');
    const isBest = record.ms === bestMs;
    li.className = `record-item${isBest ? ' best' : ''}`;

    li.innerHTML = `
      <span class="record-rank">#${index + 1}</span>
      <div class="record-words">
        <span class="record-route">${record.start} → ${record.end}</span>
      </div>
      <span class="record-time">${formatTime(record.ms)}</span>
      <button class="record-delete" data-index="${index}" title="기록 삭제">×</button>
    `;

    recordsList.appendChild(li);
  });

  // Attach delete listeners
  recordsList.querySelectorAll('.record-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.index);
      deleteRecord(idx);
    });
  });

  updateBestRecord();
}

let gameRunning = false;

function addRecord() {
  if (elapsed === 0 || !gameRunning) return;

  const record = {
    start: startWord.textContent,
    end: endWord.textContent,
    ms: elapsed,
  };

  records.push(record);
  renderRecords();

  // Stop timer — freeze the time
  stopTimer();
  gameRunning = false;

  // Stop record pulse
  btnRecord.classList.remove('pulse-record');

  // Switch button to restart mode
  btnRecord.textContent = '🚀 다시 시작';
  btnRecord.classList.add('restart-mode');

  // Steps complete
  setActiveStep(0); // all done

  // Auto-scroll to records
  recordsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function restartGame() {
  resetTimer();
  displayWords();
  startTimer();
  gameRunning = true;

  // Switch button back to record mode
  btnRecord.textContent = '🏆 도착 기록';
  btnRecord.classList.remove('restart-mode');
  btnRecord.classList.remove('pulse-record');

  // Reset pulse: start link gets attention again
  startLink.classList.add('pulse-attention');

  // Scroll back to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Reset step guide
  setActiveStep(1);
}

function handleRecordBtn() {
  if (gameRunning) {
    addRecord();
  } else {
    restartGame();
  }
}

function deleteRecord(index) {
  records.splice(index, 1);
  renderRecords();
}

function clearAllRecords() {
  records = [];
  renderRecords();
}

// ===== Game Actions =====
function startGame() {
  showScreen(gameScreen);
  displayWords();
  startTimer();
  gameRunning = true;
  btnRecord.textContent = '🏆 도착 기록';
  btnRecord.classList.remove('restart-mode');
  btnRecord.classList.remove('pulse-record');

  // Start link gets red pulse attention
  startLink.classList.add('pulse-attention');

  setActiveStep(1);
  renderRecords();
}

function refreshWords() {
  resetTimer();
  displayWords();
  startTimer();
  setActiveStep(1);

  // Reset pulse animations
  startLink.classList.add('pulse-attention');
  btnRecord.classList.remove('pulse-record');
}

function goBack() {
  stopTimer();
  resetTimer();
  showScreen(startScreen);
}

// ===== Event Listeners =====
btnStart.addEventListener('click', startGame);
btnRefresh.addEventListener('click', refreshWords);
btnBack.addEventListener('click', goBack);
btnRecord.addEventListener('click', handleRecordBtn);
btnClearAll.addEventListener('click', clearAllRecords);

// When user clicks the start link, advance step guide + swap pulse
startLink.addEventListener('click', () => {
  // Stop start link pulse, activate record button pulse
  startLink.classList.remove('pulse-attention');
  btnRecord.classList.add('pulse-record');

  setActiveStep(2);
  setTimeout(() => setActiveStep(3), 1500);
});

// ===== Step Guide =====
function setActiveStep(num) {
  stepItems.forEach(item => {
    const step = parseInt(item.dataset.step);
    item.classList.remove('active', 'done');
    if (num === 0) {
      // All done
      item.classList.add('done');
    } else if (step === num) {
      item.classList.add('active');
    } else if (step < num) {
      item.classList.add('done');
    }
  });
}

// ===== Decorative floating particles =====
function createParticles() {
  const count = 12;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.classList.add('particle');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.animationDelay = Math.random() * 6 + 's';
    p.style.animationDuration = (4 + Math.random() * 4) + 's';
    p.style.width = p.style.height = (2 + Math.random() * 4) + 'px';
    document.body.appendChild(p);
  }
}

createParticles();
