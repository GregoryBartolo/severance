/* ================================
   SEVERANCE MDR INTERFACE
   Macrodata Refinement Terminal
   Game Logic
   ================================ */

// Game State
const GameState = {
    numbers: [],
    selectedNumber: null,
    highlightedNumber: null,
    highlightInterval: null,
    bins: [],  // Will be initialized with random percentages
    overallProgress: 0,
    isComplete: false,
    gridCols: 22,
    gridRows: 14,
    gridCellWidth: 0,
    gridCellHeight: 0
};

// File names for the game
const FILE_NAMES = [
    'Cold Harbor', 'Tumwater', 'Cairns', 'Culpepper',
    'Dranesville', 'Siena', 'Lexington', 'Branford',
    'Allentown', 'Meridian', 'Westbrook', 'Ashford'
];

// Nordic Runes (Elder Futhark)
const NORDIC_RUNES = [
    'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ',
    'ᛁ', 'ᛃ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ',
    'ᛚ', 'ᛜ', 'ᛟ', 'ᛞ'
];

// Generate random starting percentages for bins
function generateRandomBinPercentages() {
    return [
        { id: 1, percentage: Math.floor(Math.random() * 85) },
        { id: 2, percentage: Math.floor(Math.random() * 85) },
        { id: 3, percentage: Math.floor(Math.random() * 85) },
        { id: 4, percentage: Math.floor(Math.random() * 85) },
        { id: 5, percentage: Math.floor(Math.random() * 85) }
    ];
}

// Number class
class DataNumber {
    constructor(value, x, y) {
        this.id = 'num_' + Math.random().toString(36).substr(2, 9);
        this.value = value;
        this.x = x;
        this.y = y;
        this.isScary = Math.random() < 0.15;
        this.runeSymbol = NORDIC_RUNES[Math.floor(Math.random() * NORDIC_RUNES.length)];
        this.element = null;
    }
}

// ================================
// INITIALIZATION
// ================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize bins with random starting percentages
    GameState.bins = generateRandomBinPercentages();

    generateNumberGrid();
    updateAllProgress();
    startAmbientAnimations();
});

// ================================
// NUMBER GRID GENERATION
// ================================

function generateNumberGrid() {
    const grid = document.getElementById('number-grid');
    const gridRect = grid.getBoundingClientRect();
    const gridWidth = gridRect.width;
    const gridHeight = gridRect.height;

    // Clear existing
    grid.innerHTML = '';
    GameState.numbers = [];

    // Grid parameters
    const cols = GameState.gridCols;
    const rows = GameState.gridRows;
    const cellWidth = gridWidth / cols;
    const cellHeight = gridHeight / rows;

    // Store grid dimensions
    GameState.gridCellWidth = cellWidth;
    GameState.gridCellHeight = cellHeight;

    // Generate numbers on a regular grid
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const value = Math.floor(Math.random() * 10);
            const x = col * cellWidth + cellWidth / 2 + (Math.random() - 0.5) * 4;
            const y = row * cellHeight + cellHeight / 2 + (Math.random() - 0.5) * 4;

            const num = new DataNumber(value, x, y);
            GameState.numbers.push(num);
            createNumberElement(num, grid);
        }
    }

    // Initialize mouse lens effect
    initMouseLensEffect(grid);
}

function createNumberElement(numberObj, container) {
    const span = document.createElement('span');
    span.className = 'number';
    if (numberObj.isScary) {
        span.classList.add('scary');
    }
    span.textContent = numberObj.runeSymbol;
    span.style.left = `${numberObj.x}px`;
    span.style.top = `${numberObj.y}px`;
    span.dataset.id = numberObj.id;
    span.style.fontSize = '18px';
    span.style.opacity = 0.85 + Math.random() * 0.15;

    span.addEventListener('click', (e) => {
        e.stopPropagation();
        if (numberObj === GameState.highlightedNumber &&
            numberObj.element &&
            numberObj.element.classList.contains('highlighted')) {
            selectNumberAndSort(numberObj);
        }
    });

    container.appendChild(span);
    numberObj.element = span;
}

function spawnNewNumberAt(x, y) {
    const grid = document.getElementById('number-grid');
    if (!grid) return;

    // Random value 0-9
    const value = Math.floor(Math.random() * 10);

    // Create and add new number at exact position
    const num = new DataNumber(value, x, y);
    GameState.numbers.push(num);
    createNumberElement(num, grid);
}

// ================================
// MOUSE LENS EFFECT
// ================================

function initMouseLensEffect(grid) {
    const lensRadius = 200;
    const maxScale = 4;

    grid.addEventListener('mousemove', (e) => {
        const gridRect = grid.getBoundingClientRect();
        const mouseX = e.clientX - gridRect.left;
        const mouseY = e.clientY - gridRect.top;

        GameState.numbers.forEach(num => {
            if (!num.element || num.element.classList.contains('highlighted')) return;

            const dx = num.x - mouseX;
            const dy = num.y - mouseY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < lensRadius) {
                const normalizedDist = distance / lensRadius;
                const scale = 1 + (maxScale - 1) * (1 - normalizedDist) * (1 - normalizedDist);

                num.element.style.transform = `scale(${scale})`;
                num.element.style.zIndex = Math.round(scale * 10);

                const brightness = 1 + (1 - normalizedDist) * 0.5;
                num.element.style.filter = `brightness(${brightness})`;
            } else {
                num.element.style.transform = 'scale(1)';
                num.element.style.zIndex = '1';
                num.element.style.filter = 'brightness(1)';
            }
        });
    });

    grid.addEventListener('mouseleave', () => {
        GameState.numbers.forEach(num => {
            if (!num.element || num.element.classList.contains('highlighted')) return;
            num.element.style.transform = 'scale(1)';
            num.element.style.zIndex = '1';
            num.element.style.filter = 'brightness(1)';
        });
    });
}

// ================================
// HIGHLIGHT SYSTEM
// ================================

function highlightRandomNumber() {
    // Remove previous highlight
    if (GameState.highlightedNumber && GameState.highlightedNumber.element) {
        GameState.highlightedNumber.element.classList.remove('highlighted');
    }

    // Check if any numbers available
    if (GameState.numbers.length === 0) {
        GameState.highlightedNumber = null;
        return;
    }

    // Randomly select one number
    const randomIndex = Math.floor(Math.random() * GameState.numbers.length);
    const selectedNumber = GameState.numbers[randomIndex];

    // Add highlight class
    if (selectedNumber && selectedNumber.element) {
        selectedNumber.element.classList.add('highlighted');
        GameState.highlightedNumber = selectedNumber;
    }
}

function selectNumberAndSort(numberObj) {
    if (GameState.isComplete) return;

    const availableBins = GameState.bins.filter(b => b.percentage < 100);
    if (availableBins.length === 0) return;

    if (numberObj.element) {
        numberObj.element.classList.remove('highlighted');
    }
    GameState.highlightedNumber = null;

    const randomBin = availableBins[Math.floor(Math.random() * availableBins.length)];
    const binId = randomBin.id;

    GameState.selectedNumber = numberObj;
    sortToBin(binId);
}

// ================================
// BINS & SORTING
// ================================

function sortToBin(binId) {
    if (!GameState.selectedNumber || GameState.isComplete) return;

    const number = GameState.selectedNumber;
    const bin = GameState.bins.find(b => b.id === binId);
    const binElement = document.querySelector(`[data-bin="${binId}"]`);

    if (bin.percentage >= 100) return;

    if (number.element && number.element.classList.contains('highlighted')) {
        number.element.classList.remove('highlighted');
    }

    const respawnX = number.x;
    const respawnY = number.y;

    binElement.classList.add('receiving');

    // Animate number to bin
    animateNumberToBin(number, binElement, () => {
        bin.percentage = Math.min(100, bin.percentage + number.value);

        number.element.remove();
        GameState.numbers = GameState.numbers.filter(n => n.id !== number.id);

        GameState.selectedNumber = null;
        GameState.highlightedNumber = null;

        binElement.classList.remove('receiving');
        updateAllProgress();
        checkWinCondition();

        if (!GameState.isComplete) {
            const respawnDelay = 2000 + Math.random() * 1000;
            setTimeout(() => {
                if (!GameState.isComplete) {
                    spawnNewNumberAt(respawnX, respawnY);
                }
            }, respawnDelay);
        }
    });
}

function animateNumberToBin(number, binElement, callback) {
    const numRect = number.element.getBoundingClientRect();
    const binRect = binElement.getBoundingClientRect();
    const gridRect = document.getElementById('number-grid').getBoundingClientRect();

    const targetX = binRect.left + binRect.width / 2 - gridRect.left;
    const targetY = binRect.top + binRect.height / 2 - gridRect.top;

    number.element.classList.add('flying');
    number.element.classList.remove('selected');

    number.element.style.left = `${targetX}px`;
    number.element.style.top = `${targetY}px`;
    number.element.style.opacity = '0';
    number.element.style.transform = 'scale(0.1) rotate(360deg)';

    setTimeout(callback, 400);
}

// ================================
// PROGRESS TRACKING
// ================================

function updateAllProgress() {
    // Update individual bins
    GameState.bins.forEach(bin => {
        const fillEl = document.getElementById(`bin-${bin.id}-fill`);
        const percentEl = document.querySelector(`[data-bin="${bin.id}"] .bin-percent`);

        fillEl.style.width = `${bin.percentage}%`;
        percentEl.textContent = `${Math.round(bin.percentage)}%`;
    });

    // Calculate overall progress (average of all bins)
    const totalPercentage = GameState.bins.reduce((sum, bin) => sum + bin.percentage, 0);
    GameState.overallProgress = totalPercentage / 5;

    // Update main progress bar
    const mainFill = document.getElementById('main-progress');
    const mainPercent = document.getElementById('progress-percent');

    const progress = GameState.overallProgress;
    mainFill.style.clipPath = `inset(0 ${100 - progress}% 0 0)`;
    mainPercent.textContent = `${Math.round(GameState.overallProgress)}% Complete`;
}

// ================================
// WIN CONDITION
// ================================

function checkWinCondition() {
    const allBinsFull = GameState.bins.every(bin => bin.percentage >= 100);

    if (allBinsFull && !GameState.isComplete) {
        GameState.isComplete = true;
        showCompletionScreen();
    }
}

function showCompletionScreen() {
    const overlay = document.createElement('div');
    overlay.className = 'completion-overlay';
    overlay.innerHTML = `
        <div class="completion-message">
            <h2>FILE COMPLETE</h2>
            <p>${document.querySelector('.file-name').textContent} - 100%</p>
            <p class="lumon-message">
                Please enjoy each day's refreshments,<br>
                as they are selected to be compatible<br>
                with that day's work.
            </p>
            <button onclick="startNewFile()">NEXT FILE</button>
        </div>
    `;

    document.getElementById('crt-screen').appendChild(overlay);
}

function startNewFile() {
    // Reset state
    GameState.selectedNumber = null;
    GameState.highlightedNumber = null;

    // Generate new random percentages for bins
    GameState.bins = generateRandomBinPercentages();
    GameState.overallProgress = 0;
    GameState.isComplete = false;

    // New file name
    const currentName = document.querySelector('.file-name').textContent;
    let newName;
    do {
        newName = FILE_NAMES[Math.floor(Math.random() * FILE_NAMES.length)];
    } while (newName === currentName);

    document.querySelector('.file-name').textContent = newName;

    // Remove overlay
    document.querySelector('.completion-overlay')?.remove();

    // Regenerate
    generateNumberGrid();
    updateAllProgress();
}

// ================================
// AMBIENT ANIMATIONS
// ================================

function startAmbientAnimations() {
    // Highlight system - one symbol every 3 seconds
    GameState.highlightInterval = setInterval(() => {
        highlightRandomNumber();
    }, 3000);

    // Start first highlight after 1 second
    setTimeout(() => highlightRandomNumber(), 1000);

    // Subtle floating movement
    setInterval(() => {
        GameState.numbers.forEach(num => {
            if (num.element && !num.element.classList.contains('highlighted')) {
                const offsetX = (Math.random() - 0.5) * 1.5;
                const offsetY = (Math.random() - 0.5) * 1.5;

                const currentLeft = parseFloat(num.element.style.left);
                const currentTop = parseFloat(num.element.style.top);

                const newLeft = num.x + (currentLeft - num.x + offsetX) * 0.95;
                const newTop = num.y + (currentTop - num.y + offsetY) * 0.95;

                num.element.style.left = `${newLeft}px`;
                num.element.style.top = `${newTop}px`;
            }
        });
    }, 150);

    // Update coordinates
    setInterval(() => {
        const coord1 = document.getElementById('coord-1');
        const coord2 = document.getElementById('coord-2');

        coord1.textContent = '0x' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0').toUpperCase();
        coord2.textContent = '0x' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0').toUpperCase();
    }, 2000);

    // Size fluctuation for scary numbers
    setInterval(() => {
        document.querySelectorAll('.number.scary:not(.highlighted)').forEach(el => {
            const baseSize = 16;
            const variation = baseSize * (0.9 + Math.random() * 0.3);
            el.style.fontSize = `${variation}px`;
        });
    }, 400);
}
