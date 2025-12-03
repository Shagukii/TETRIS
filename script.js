// --- Variabel Global dan Konfigurasi Game ---
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const gameBoard = document.getElementById('gameBoard');
const scoreDisplay = document.getElementById('score');
const highScoreDisplay = document.getElementById('highScore');
const startButton = document.getElementById('startButton');
const mobileControls = document.getElementById('mobileControls');

let score = 0;
let highScore = 0;
let isPlaying = false;
let gameInterval;

// Posisi dan Balok Saat Ini
let currentRotation = 0;
let currentBlockIndex = 0;
let currentPosition = 4; // Posisi spawn awal
let currentBlock;
let nextBlockIndex;

// --- Definisi Tetrominoes (Bentuk Balok) ---
const theTetrominoes = [
    // T-Block (0)
    [[1, BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH + 2], [1, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, BOARD_WIDTH], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH * 2 + 1], [1, BOARD_WIDTH, BOARD_WIDTH * 2, BOARD_WIDTH + 1]],
    // I-Block (1)
    [[1, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 3 + 1], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH + 3], [1, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 3 + 1], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH + 3]],
    // O-Block (2)
    [[0, 1, BOARD_WIDTH, BOARD_WIDTH + 1], [0, 1, BOARD_WIDTH, BOARD_WIDTH + 1], [0, 1, BOARD_WIDTH, BOARD_WIDTH + 1], [0, 1, BOARD_WIDTH, BOARD_WIDTH + 1]],
    // L-Block (3)
    [[1, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, 2], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH * 2 + 2], [1, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 2], [BOARD_WIDTH, BOARD_WIDTH * 2, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 2 + 2]],
    // J-Block (4)
    [[1, 2, BOARD_WIDTH + 2, BOARD_WIDTH * 2 + 2], [BOARD_WIDTH, BOARD_WIDTH * 2, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 2 + 2], [1, BOARD_WIDTH + 1, BOARD_WIDTH * 2, BOARD_WIDTH * 2 + 1], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH * 2]],
    // S-Block (5)
    [[0, BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1], [BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH * 2, BOARD_WIDTH * 2 + 1], [0, BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1], [BOARD_WIDTH + 1, BOARD_WIDTH + 2, BOARD_WIDTH * 2, BOARD_WIDTH * 2 + 1]],
    // Z-Block (6)
    [[1, BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH * 2], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 2 + 2], [1, BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH * 2], [BOARD_WIDTH, BOARD_WIDTH + 1, BOARD_WIDTH * 2 + 1, BOARD_WIDTH * 2 + 2]]
];

// Kelas CSS untuk warna balok
const blockClasses = ['T', 'I', 'O', 'L', 'J', 'S', 'Z'];

// Inisialisasi Papan Game (Grid)
let grid = [];
for (let i = 0; i < BOARD_HEIGHT * BOARD_WIDTH; i++) {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    gameBoard.appendChild(cell);
    grid.push(cell);
}

// --- FUNGSI SKOR TERTINGGI DAN PENYIMPANAN ---
function loadHighScore() {
    const storedScore = localStorage.getItem('tetrisHighScore');
    if (storedScore) {
        highScore = parseInt(storedScore, 10);
    }
    highScoreDisplay.textContent = highScore;
}

function updateScore(linesCleared) {
    // Skor: 100/200/400/800 poin untuk 1/2/3/4 baris
    const points = [0, 100, 300, 700, 1500]; 
    score += points[linesCleared] || 0;
    scoreDisplay.textContent = score;

    // Cek High Score
    if (score > highScore) {
        highScore = score;
        highScoreDisplay.textContent = highScore;
        localStorage.setItem('tetrisHighScore', highScore);
    }
}

// --- FUNGSI EFEK GUNCANGAN (SHAKE) ---
function shakeBoard() {
    gameBoard.classList.add('shake');
    setTimeout(() => {
        gameBoard.classList.remove('shake');
    }, 300);
}

// --- FUNGSI MENGGAMBAR DAN MENGHAPUS BALOK ---
function drawBlock() {
    currentBlock.forEach(index => {
        const cellIndex = currentPosition + index;
        if (cellIndex >= 0 && cellIndex < grid.length) {
            grid[cellIndex].classList.add('block', blockClasses[currentBlockIndex]);
        }
    });
}

function undrawBlock() {
    currentBlock.forEach(index => {
        const cellIndex = currentPosition + index;
        if (cellIndex >= 0 && cellIndex < grid.length) {
            grid[cellIndex].classList.remove('block', blockClasses[currentBlockIndex]);
        }
    });
}

// --- FUNGSI DETEKSI TABRAKAN ---

function isAtLeftEdge(position) {
    return currentBlock.some(index => (position + index) % BOARD_WIDTH === 0);
}

function isAtRightEdge(position) {
    return currentBlock.some(index => (position + index) % BOARD_WIDTH === BOARD_WIDTH - 1);
}

function checkCollision(nextPosition) {
    return currentBlock.some(index => {
        const nextCellIndex = nextPosition + index;
        // Check Batas Bawah
        if (nextCellIndex >= grid.length) return true;
        // Check Balok Terkunci (jika sel memiliki class 'locked')
        if (nextCellIndex >= 0 && grid[nextCellIndex].classList.contains('locked')) {
            return true;
        }
        return false;
    });
}

// --- FUNGSI GERAKAN ---

function moveBlock(direction) {
    if (!isPlaying) return;
    undrawBlock();
    
    // Pengecekan Batas
    const isEdgeCollision = (direction === -1 && isAtLeftEdge(currentPosition)) || 
                            (direction === 1 && isAtRightEdge(currentPosition));

    if (!isEdgeCollision && !checkCollision(currentPosition + direction)) {
        currentPosition += direction;
    }
    drawBlock();
}

function rotateBlock() {
    if (!isPlaying) return;
    undrawBlock();
    
    const prevRotation = currentRotation;
    currentRotation = (currentRotation + 1) % 4;
    currentBlock = theTetrominoes[currentBlockIndex][currentRotation];

    // Jika terjadi tabrakan setelah rotasi, kembalikan rotasi
    if (checkCollision(currentPosition)) {
        currentRotation = prevRotation;
        currentBlock = theTetrominoes[currentBlockIndex][currentRotation];
    }
    
    drawBlock();
}

// --- FUNGSI LOCK DAN GAME OVER ---

function onBlockLocked() {
    // 1. Kunci Balok di Tempatnya
    currentBlock.forEach(index => {
        const cellIndex = currentPosition + index;
        if (cellIndex >= 0 && cellIndex < grid.length) {
            grid[cellIndex].classList.add('locked');
        }
    });
    
    shakeBoard(); // Panggil Guncangan saat balok terkunci

    // 2. Periksa Baris Penuh
    checkRows();
    
    // 3. Spawn Balok Baru
    currentBlockIndex = nextBlockIndex;
    spawnNewBlock();
}

function checkRows() {
    let linesCleared = 0;
    for (let i = 0; i < BOARD_HEIGHT; i++) {
        const startRow = i * BOARD_WIDTH;
        const row = grid.slice(startRow, startRow + BOARD_WIDTH);
        
        // Cek apakah semua sel di baris ini memiliki kelas 'locked'
        const isRowFull = row.every(cell => cell.classList.contains('locked'));

        if (isRowFull) {
            linesCleared++;
            // Hapus baris yang penuh
            row.forEach(cell => cell.classList.remove('locked', 'block', ...blockClasses));
            
            // Pindahkan baris di atas ke bawah
            const cellsRemoved = grid.splice(startRow, BOARD_WIDTH);
            grid = cellsRemoved.concat(grid);
            
            // Gambar ulang grid di papan
            grid.forEach(cell => gameBoard.appendChild(cell));
        }
    }
    if (linesCleared > 0) {
        updateScore(linesCleared);
    }
}

function spawnNewBlock() {
    // Pilih balok dan rotasi acak
    nextBlockIndex = Math.floor(Math.random() * theTetrominoes.length);
    currentBlockIndex = nextBlockIndex; 
    currentRotation = 0;
    currentPosition = 4;
    currentBlock = theTetrominoes[currentBlockIndex][currentRotation];
    
    // 🚨 GAME OVER CHECK: Cek apakah posisi spawn sudah terisi
    if (checkCollision(currentPosition)) {
        clearInterval(gameInterval);
        isPlaying = false;
        startButton.textContent = '💀 GAME OVER';
        return; 
    }
    
    drawBlock();
}

function moveBlockDown() {
    if (!isPlaying) return;
    undrawBlock();
    
    const nextPosition = currentPosition + BOARD_WIDTH;

    // Cek tabrakan ke bawah
    if (checkCollision(nextPosition)) {
        currentPosition += 0; // Tetap di tempat
        drawBlock();
        onBlockLocked();
    } else {
        currentPosition = nextPosition;
        drawBlock();
    }
}


// --- FUNGSI UTAMA GAME ---

function startGame() {
    if (isPlaying) return;
    
    // Reset status & papan
    score = 0;
    scoreDisplay.textContent = 0;
    isPlaying = true;
    startButton.textContent = '⏸️ JEDA';

    // Bersihkan papan dari sisa game sebelumnya
    grid.forEach(cell => cell.classList.remove('locked', 'block', ...blockClasses));
    
    // Mulai game
    spawnNewBlock();
    
    // Atur kecepatan (turun setiap 800ms)
    gameInterval = setInterval(moveBlockDown, 800);
}

// --- KONTROL EVENT LISTENERS ---

// Keyboard Control (untuk PC)
function handleKeyDown(e) {
    if (!isPlaying) return;
    switch (e.key) {
        case 'ArrowLeft': moveBlock(-1); break;
        case 'ArrowRight': moveBlock(1); break;
        case 'ArrowUp': rotateBlock(); break;
        case 'ArrowDown': moveBlockDown(); break; // Jatuhkan cepat
    }
}
document.addEventListener('keydown', handleKeyDown);


// Tombol Play/Start
startButton.addEventListener('click', () => {
    if (!isPlaying) {
        startGame();
    } else {
        // Logika Pause jika diperlukan
    }
});

// Event Listener untuk tombol Mobile (Touch Control)
document.getElementById('rotateBtn').addEventListener('touchstart', (e) => { e.preventDefault(); rotateBlock(); });
document.getElementById('leftBtn').addEventListener('touchstart', (e) => { e.preventDefault(); moveBlock(-1); });
document.getElementById('rightBtn').addEventListener('touchstart', (e) => { e.preventDefault(); moveBlock(1); });
document.getElementById('dropBtn').addEventListener('touchstart', (e) => { e.preventDefault(); moveBlockDown(); });


// Init: Panggil saat halaman dimuat
loadHighScore();
// Tambahkan event listener untuk mencegah scrolling di HP saat menyentuh tombol
mobileControls.addEventListener('touchstart', (e) => e.preventDefault());
