// === ELEMEN UMUM & NAVIGASI LAYAR ===
const starsContainer = document.getElementById("stars-container");
const bgm = document.getElementById("bgm");

const screenMenu = document.getElementById("screen-menu");
const screenIntro = document.getElementById("screen-intro");
const screenTutorial = document.getElementById("screen-tutorial");
const screenGame = document.getElementById("screen-game");
const screenResult = document.getElementById("screen-result");

const introBoard = document.getElementById("intro-board");
const tutorialBoard = document.getElementById("tutorial-board");
const resultBoard = document.getElementById("result-board");

const btnPlay = document.getElementById("btn-play");
const btnToTutorial = document.getElementById("btn-to-tutorial");
const btnStartGame = document.getElementById("btn-start-game");
const btnReplay = document.getElementById("btn-replay");
const btnMenu = document.getElementById("btn-menu");

// === ELEMEN KONTROL POJOK KIRI ATAS (MAIN MENU) ===
const btnFullscreen = document.getElementById("btn-fullscreen");
const iconFullscreen = document.getElementById("icon-fullscreen");
const btnMusic = document.getElementById("btn-music");
const iconMusic = document.getElementById("icon-music");

// === ELEMEN AREA PERMAINAN ===
const questTextEl = document.getElementById("quest-text");
const shelfStage = document.getElementById("shelf-stage");
const booksRowEl = document.getElementById("books-row");
const actionButtonsEl = document.getElementById("action-buttons");

const btnSwap = document.getElementById("btn-swap");
const btnStay = document.getElementById("btn-stay");
const btnLagi = document.getElementById("btn-lagi");
const btnCek = document.getElementById("btn-cek");
const btnUndo = document.getElementById("btn-undo");
const iconUndo = document.getElementById("icon-undo");

// === ELEMEN HASIL AKHIR ===
const resultBodyEl = document.getElementById("result-body");
const totalScoreEl = document.getElementById("total-score");
const finalRankEl = document.getElementById("final-rank");

// === DATA 5 BUKU (Sesuaikan nilai jika nama file book1-book5 berbeda) ===
const masterBooks = [
  { id: 1, img: "assets/book1.png", imgH: "assets/book1_h.png", angka: 1, warna: 5, tinggi: 1, tebal: 4, pola: 5, heightRatio: 1 },
  { id: 2, img: "assets/book2.png", imgH: "assets/book2_h.png", angka: 2, warna: 3, tinggi: 2, tebal: 5, pola: 1, heightRatio: 1 },
  { id: 3, img: "assets/book3.png", imgH: "assets/book3_h.png", angka: 3, warna: 4, tinggi: 5, tebal: 1, pola: 4, heightRatio: 1 },
  { id: 4, img: "assets/book4.png", imgH: "assets/book4_h.png", angka: 4, warna: 1, tinggi: 3, tebal: 3, pola: 3, heightRatio: 1 },
  { id: 5, img: "assets/book5.png", imgH: "assets/book5_h.png", angka: 5, warna: 2, tinggi: 4, tebal: 2, pola: 2, heightRatio: 1 }
];

// === DAFTAR 5 QUEST ===
const quests = [
  { key: "angka",  title: "Angka",      text: "Urutkan sesuai nomor dari yang terkecil" },
  { key: "warna",  title: "Warna",      text: "Urutkan sesuai warna pelangi (Merah ke Ungu)" },
  { key: "tinggi", title: "Ketinggian", text: "Urutkan dari buku terpendek ke tertinggi" },
  { key: "tebal",  title: "Ketebalan",  text: "Urutkan dari buku tertipis ke tertebal" },
  { key: "pola",   title: "Pola",       text: "Urutkan sesuai sambungan pola garis" }
];

const starAssets = ["assets/star1.png", "assets/star2.png"];

// === STATE PERMAINAN ===
let isTransitioning = false;
let audioUnlockBound = false;
let currentQuestIndex = 0;
let currentBooks = [];
let pairIndex = -1;
let canAct = false;
let wrongSwap = 0;
let wrongSubmit = 0;
let questStartTime = 0;
let gameResults = [];
let lastState = null; // Menyimpan 1 langkah terakhir untuk Undo

// ==========================================
// 1. MUSIK LATAR (LOOP SEPANJANG PERMAINAN)
// ==========================================
bgm.volume = 0.5;

function tryPlayMusic() {
  if (!bgm.paused || bgm.muted) return;

  bgm.play().catch(() => {
    if (audioUnlockBound) return;
    audioUnlockBound = true;

    const unlockAudio = () => {
      if (!bgm.muted) {
        bgm.play().catch(() => {});
      }
      document.removeEventListener("click", unlockAudio);
      document.removeEventListener("keydown", unlockAudio);
      audioUnlockBound = false;
    };
    document.addEventListener("click", unlockAudio);
    document.addEventListener("keydown", unlockAudio);
  });
}

// ==========================================
// 2. HUJAN BINTANG ACAK
// ==========================================
function createStar(startRandomHeight = false) {
  const star = document.createElement("img");
  star.src = starAssets[Math.floor(Math.random() * starAssets.length)];
  star.className = "falling-star";

  const sizes = [24, 32, 40, 48, 56];
  const size = sizes[Math.floor(Math.random() * sizes.length)];
  star.style.width = `${size}px`;
  star.style.height = "auto";
  star.style.left = `${Math.random() * 95}vw`;

  const duration = 3.5 + Math.random() * 4;
  star.style.animationDuration = `${duration}s`;
  star.style.opacity = (0.55 + Math.random() * 0.45).toFixed(2);

  if (startRandomHeight) {
    star.style.animationDelay = `-${Math.random() * duration}s`;
  }

  star.addEventListener("animationend", () => star.remove());
  starsContainer.appendChild(star);
}

function startStarRain() {
  for (let i = 0; i < 12; i++) {
    createStar(true);
  }
  setInterval(() => createStar(false), 450);
}

// ==========================================
// 3. PRELOAD ASET & UKUR RASIO TINGGI BUKU
// ==========================================
const assetsReady = (function preloadBookAssets() {
  const promises = masterBooks.map(book => {
    const preloadH = new Image();
    preloadH.src = book.imgH;

    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve({ book, height: img.naturalHeight });
      img.onerror = () => resolve({ book, height: 100 });
      img.src = book.img;
    });
  });

  [
    "assets/swap_btn.png",
    "assets/stay_btn.png",
    "assets/lagi_btn.png",
    "assets/cek_btn.png",
    "assets/undo_btn.png",
    "assets/no_undo_btn.png",
    "assets/full_on.png",
    "assets/full_off.png",
    "assets/music_on.png",
    "assets/music_off.png"
  ].forEach(src => {
    const i = new Image();
    i.src = src;
  });

  return Promise.all(promises).then(loaded => {
    const maxHeight = Math.max(...loaded.map(item => item.height));
    loaded.forEach(item => {
      item.book.heightRatio = item.height / maxHeight;
    });
  });
})();

// Jalankan hujan bintang & coba putar musik saat halaman dibuka
startStarRain();
tryPlayMusic();

// ==========================================
// 4. TRANSISI ANTAR LAYAR
// ==========================================

// Main Menu -> Penjelasan Bubble Sort
btnPlay.addEventListener("click", () => {
  if (isTransitioning) return;
  isTransitioning = true;
  tryPlayMusic();

  setTimeout(() => {
    screenMenu.classList.add("menu-exit");

    setTimeout(() => {
      screenMenu.classList.add("hidden");
      screenMenu.classList.remove("menu-exit");
      screenIntro.classList.remove("hidden");
      isTransitioning = false;
    }, 750);
  }, 120);
});

// Penjelasan Bubble Sort -> Tutorial Game
btnToTutorial.addEventListener("click", () => {
  if (isTransitioning) return;
  isTransitioning = true;

  introBoard.classList.add("board-exit");

  setTimeout(() => {
    screenIntro.classList.add("hidden");
    introBoard.classList.remove("board-exit");
    screenTutorial.classList.remove("hidden");
    isTransitioning = false;
  }, 680);
});

// Tutorial Game -> Area Permainan
btnStartGame.addEventListener("click", () => {
  if (isTransitioning) return;
  isTransitioning = true;

  tutorialBoard.classList.add("board-exit");

  setTimeout(() => {
    screenTutorial.classList.add("hidden");
    tutorialBoard.classList.remove("board-exit");
    screenGame.classList.remove("hidden");
    isTransitioning = false;
    initGameSession();
  }, 680);
});

// Hasil Akhir -> Main Lagi
btnReplay.addEventListener("click", () => {
  if (isTransitioning) return;
  isTransitioning = true;

  resultBoard.classList.add("board-exit");

  setTimeout(() => {
    screenResult.classList.add("hidden");
    resultBoard.classList.remove("board-exit");
    screenGame.classList.remove("hidden");
    isTransitioning = false;
    initGameSession();
  }, 680);
});

// Hasil Akhir -> Menu Utama
btnMenu.addEventListener("click", () => {
  if (isTransitioning) return;
  isTransitioning = true;

  resultBoard.classList.add("board-exit");

  setTimeout(() => {
    screenResult.classList.add("hidden");
    resultBoard.classList.remove("board-exit");
    screenMenu.classList.remove("hidden");
    isTransitioning = false;
  }, 680);
});

// ==========================================
// 5. LOGIKA PERMAINAN BUBBLE SORT
// ==========================================
async function initGameSession() {
  await assetsReady;

  currentQuestIndex = 0;
  gameResults = [];
  canAct = false;
  lastState = null;
  updateUndoButton();

  // Reset animasi panggung, tombol, dan teks quest
  shelfStage.classList.remove("stage-enter", "stage-exit");
  actionButtonsEl.classList.remove("buttons-enter");
  questTextEl.className = "quest-text";
  questTextEl.textContent = "";

  const firstQuest = quests[currentQuestIndex];
  currentBooks = shuffleUnsorted([...masterBooks], firstQuest.key);
  pairIndex = -1;
  showSwapStayButtons();
  renderBooks();

  // 1. Rak & 5 buku masuk geser dari kiri
  void shelfStage.offsetWidth;
  shelfStage.classList.add("stage-enter");

  // 2. Tombol SWAP, UNDO, & STAY muncul
  setTimeout(() => {
    actionButtonsEl.classList.add("buttons-enter");
  }, 750);

  // 3. Quest pertama turun dari atas
  setTimeout(() => {
    showQuestText(firstQuest.text);
  }, 1150);

  // 4. Highlight buku 1 & 2, aktifkan tombol, mulai timer
  setTimeout(() => {
    wrongSwap = 0;
    wrongSubmit = 0;
    questStartTime = performance.now();
    pairIndex = 0;
    renderBooks();
    canAct = true;
  }, 1700);
}

function renderBooks() {
  booksRowEl.innerHTML = "";
  currentBooks.forEach((book, idx) => {
    const isHighlighted = pairIndex >= 0 && (idx === pairIndex || idx === pairIndex + 1);
    const img = document.createElement("img");
    img.src = isHighlighted ? book.imgH : book.img;
    img.alt = `Buku ${book.id}`;
    img.className = "book-sprite pixel-art" + (isHighlighted ? " highlighted" : "");
    img.style.height = `${book.heightRatio * 100}%`;
    booksRowEl.appendChild(img);
  });
}

function showSwapStayButtons() {
  btnSwap.classList.remove("hidden");
  btnStay.classList.remove("hidden");
  btnLagi.classList.add("hidden");
  btnCek.classList.add("hidden");
}

function showLagiCekButtons() {
  btnSwap.classList.add("hidden");
  btnStay.classList.add("hidden");
  btnLagi.classList.remove("hidden");
  btnCek.classList.remove("hidden");
}

function updateUndoButton() {
  const canUndo = lastState !== null;
  btnUndo.disabled = !canUndo;
  iconUndo.src = canUndo ? "assets/undo_btn.png" : "assets/no_undo_btn.png";
}

function showQuestText(text) {
  questTextEl.className = "quest-text";
  questTextEl.textContent = text;
  void questTextEl.offsetWidth;
  questTextEl.classList.add("quest-enter");
}

// Tombol SWAP dengan animasi tukar posisi (FLIP)
btnSwap.addEventListener("click", () => {
  if (!canAct || pairIndex < 0) return;

  canAct = false;

  // Simpan kondisi sebelum swap untuk Undo
  lastState = {
    books: [...currentBooks],
    pairIndex,
    wrongSwap
  };

  const key = quests[currentQuestIndex].key;
  const leftBook = currentBooks[pairIndex];
  const rightBook = currentBooks[pairIndex + 1];

  // Salah swap jika urutan pasangan sebenarnya sudah benar (kiri <= kanan)
  if (leftBook[key] <= rightBook[key]) {
    wrongSwap++;
  }

  const leftEl = booksRowEl.children[pairIndex];
  const rightEl = booksRowEl.children[pairIndex + 1];

  // 1. FIRST: catat koordinat X kedua buku sebelum ditukar
  const firstLeft = leftEl.getBoundingClientRect().left;
  const firstRight = rightEl.getBoundingClientRect().left;

  // 2. Tukar posisi di data array dan di DOM secara langsung
  [currentBooks[pairIndex], currentBooks[pairIndex + 1]] = [rightBook, leftBook];
  booksRowEl.insertBefore(rightEl, leftEl);

  // 3. LAST: catat koordinat X setelah berpindah tempat
  const lastLeft = leftEl.getBoundingClientRect().left;
  const lastRight = rightEl.getBoundingClientRect().left;

  // 4. INVERT: tahan tampilan visual di posisi lama secara instan
  const deltaLeft = firstLeft - lastLeft;
  const deltaRight = firstRight - lastRight;

  leftEl.style.transition = "none";
  rightEl.style.transition = "none";
  leftEl.style.transform = `translate(${deltaLeft}px, -6px)`;
  rightEl.style.transform = `translate(${deltaRight}px, -6px)`;
  leftEl.style.zIndex = "5";
  rightEl.style.zIndex = "4";

  void booksRowEl.offsetWidth;

  // 5. PLAY: luncurkan kedua buku ke posisi barunya
  const swapTransition = "transform 0.32s cubic-bezier(0.34, 1.25, 0.64, 1)";
  leftEl.style.transition = swapTransition;
  rightEl.style.transition = swapTransition;
  leftEl.style.transform = "translate(0, -6px)";
  rightEl.style.transform = "translate(0, -6px)";

  // 6. Setelah mendarat, pindah ke pasangan berikutnya dan buka kembali tombol
  setTimeout(() => {
    advancePair();
    canAct = true;
  }, 380);
});

// Tombol STAY
btnStay.addEventListener("click", () => {
  if (!canAct || pairIndex < 0) return;

  // Simpan kondisi sebelum stay untuk Undo
  lastState = {
    books: [...currentBooks],
    pairIndex,
    wrongSwap
  };

  const key = quests[currentQuestIndex].key;
  const leftBook = currentBooks[pairIndex];
  const rightBook = currentBooks[pairIndex + 1];

  // Salah stay jika urutan pasangan seharusnya ditukar (kiri > kanan)
  if (leftBook[key] > rightBook[key]) {
    wrongSwap++;
  }

  advancePair();
});

// Tombol UNDO: kembali ke 1 langkah sebelumnya
btnUndo.addEventListener("click", () => {
  if (!canAct || !lastState) return;

  currentBooks = [...lastState.books];
  pairIndex = lastState.pairIndex;
  wrongSwap = lastState.wrongSwap;

  lastState = null;
  updateUndoButton();

  if (questTextEl.classList.contains("quest-error")) {
    questTextEl.className = "quest-text quest-visible";
    questTextEl.textContent = quests[currentQuestIndex].text;
  }

  showSwapStayButtons();
  renderBooks();
});

function advancePair() {
  pairIndex++;

  if (pairIndex < currentBooks.length - 1) {
    renderBooks();
  } else {
    // 1 putaran selesai: matikan highlight, tampilkan LAGI & CEK
    pairIndex = -1;
    renderBooks();
    showLagiCekButtons();
  }

  updateUndoButton();
}

// Tombol LAGI (Ulangi pengecekan dari pasangan buku 1 & 2)
btnLagi.addEventListener("click", () => {
  if (!canAct) return;

  lastState = null;
  updateUndoButton();

  if (questTextEl.classList.contains("quest-error")) {
    questTextEl.className = "quest-text quest-visible";
    questTextEl.textContent = quests[currentQuestIndex].text;
  }

  showSwapStayButtons();
  pairIndex = 0;
  renderBooks();
});

// Tombol CEK (Periksa apakah seluruh 5 buku sudah urut)
btnCek.addEventListener("click", () => {
  if (!canAct) return;

  const quest = quests[currentQuestIndex];
  const isSorted = currentBooks.every((book, i) =>
    i === 0 || currentBooks[i - 1][quest.key] <= book[quest.key]
  );

  if (!isSorted) {
    wrongSubmit++;
    questTextEl.className = "quest-text";
    questTextEl.textContent = "URUTAN BELUM BENAR, COBA LAGI";
    void questTextEl.offsetWidth;
    questTextEl.classList.add("quest-error");
    return;
  }

  // Jawaban benar: hitung waktu & skor quest ini
  canAct = false;
  lastState = null;
  updateUndoButton();

  const elapsedSeconds = Number(((performance.now() - questStartTime) / 1000).toFixed(1));
  const score = Math.max(
    100,
    Math.round(1000 - (elapsedSeconds * 5) - (wrongSwap * 40) - (wrongSubmit * 100))
  );

  gameResults.push({
    title: quest.title,
    seconds: elapsedSeconds,
    wrongSwap,
    wrongSubmit,
    score
  });

  // Quest berubah jadi hijau lalu naik keluar
  questTextEl.className = "quest-text quest-correct";
  questTextEl.textContent = quest.text;

  setTimeout(() => {
    questTextEl.classList.add("quest-exit");
  }, 600);

  setTimeout(() => {
    currentQuestIndex++;
    if (currentQuestIndex < quests.length) {
      loadNextQuest();
    } else {
      finishGameAndShowResults();
    }
  }, 1150);
});

function loadNextQuest() {
  const nextQuest = quests[currentQuestIndex];

  lastState = null;
  updateUndoButton();

  currentBooks = shuffleUnsorted([...masterBooks], nextQuest.key);
  pairIndex = -1;
  showSwapStayButtons();
  renderBooks();

  showQuestText(nextQuest.text);

  setTimeout(() => {
    wrongSwap = 0;
    wrongSubmit = 0;
    questStartTime = performance.now();
    pairIndex = 0;
    renderBooks();
    canAct = true;
  }, 650);
}

// ==========================================
// 6. LAYAR HASIL AKHIR (REKAP SKOR & RANK)
// ==========================================
function finishGameAndShowResults() {
  shelfStage.classList.remove("stage-enter");
  shelfStage.classList.add("stage-exit");

  setTimeout(() => {
    renderResults();
    screenGame.classList.add("hidden");
    shelfStage.classList.remove("stage-exit");
    screenResult.classList.remove("hidden");
  }, 680);
}

function getRank(totalScore) {
  if (totalScore >= 4500) return { label: "SEMPURNA", className: "rank-sempurna" };
  if (totalScore >= 3700) return { label: "BAIK",     className: "rank-baik" };
  if (totalScore >= 2700) return { label: "CUKUP",    className: "rank-cukup" };
  if (totalScore >= 1700) return { label: "KURANG",   className: "rank-kurang" };
  return { label: "BURUK", className: "rank-buruk" };
}

function renderResults() {
  resultBodyEl.innerHTML = "";
  let total = 0;

  gameResults.forEach(item => {
    total += item.score;
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.title}</td>
      <td>${item.seconds} dtk</td>
      <td>${item.wrongSwap}</td>
      <td>${item.wrongSubmit}</td>
      <td><strong>${item.score}</strong></td>
    `;
    resultBodyEl.appendChild(row);
  });

  totalScoreEl.textContent = `TOTAL SKOR: ${total}`;

  const rank = getRank(total);
  finalRankEl.textContent = rank.label;
  finalRankEl.className = `rank-badge ${rank.className}`;
}

// Acak 5 buku dan pastikan susunan awalnya tidak langsung benar
function shuffleUnsorted(arr, key) {
  let isAlreadySorted = true;
  while (isAlreadySorted) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    isAlreadySorted = arr.every((b, i) => i === 0 || arr[i - 1][key] <= b[key]);
  }
  return arr;
}

// ==========================================
// 7. TOMBOL FULLSCREEN & MUSIK (POJOK KIRI ATAS)
// ==========================================
function isFullscreenActive() {
  return Boolean(
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement
  );
}

function updateFullscreenIcon() {
  iconFullscreen.src = isFullscreenActive() ? "assets/full_off.png" : "assets/full_on.png";
}

btnFullscreen.addEventListener("click", async () => {
  const docEl = document.documentElement;

  if (!isFullscreenActive()) {
    try {
      if (docEl.requestFullscreen) {
        await docEl.requestFullscreen();
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        screen.orientation.lock("landscape").catch(() => {});
      }
    } catch (e) {}
  } else {
    try {
      // Lepas kunci landscape terlebih dahulu sebelum keluar fullscreen
      if (screen.orientation && screen.orientation.unlock) {
        screen.orientation.unlock();
      }
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.webkitCancelFullScreen) {
        document.webkitCancelFullScreen();
      }
    } catch (e) {}
  }

  updateFullscreenIcon();
});

document.addEventListener("fullscreenchange", updateFullscreenIcon);
document.addEventListener("webkitfullscreenchange", updateFullscreenIcon);

btnMusic.addEventListener("click", () => {
  bgm.muted = !bgm.muted;
  iconMusic.src = bgm.muted ? "assets/music_off.png" : "assets/music_on.png";

  if (!bgm.muted && bgm.paused) {
    bgm.play().catch(() => {});
  }
});
