// =========================================================
//  GAME DATA
// =========================================================
const data = {
    numbers:   Array.from({ length: 30 }, (_, i) => i + 1),
    letters:   Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)),
    shapes:    ['circle', 'square', 'triangle', 'rectangle', 'diamond',
                'semicircle', 'oval', 'heart', 'star', 'trapezoid', 'parallelogram'],
    animals:   ['🐘', '🦁', '🐻', '🐸', '🐱', '🐶', '🐰', '🦊', '🐼', '🐮'],
    cars:      ['🚗', '🚙', '🚓', '🚕', '🚐', '🚚', '🚜', '🏎️', '🚑', '🚒'],
    airplanes: ['✈️', '🛩️', '🛫', '🛬', '🚀', '🛸', '🚁', '🪂', '🛶', '⛵'],
    fruits:    ['🍎', '🍌', '🍇', '🍓', '🍉', '🍊', '🍍', '🥝', '🍒', '🥭'],
    toys:      ['🪀', '🧸', '🎲', '🏀', '⚽', '🎸', '🎮', '🩰', '🪁', '🎡']
};

// Human-readable category names
const categoryNames = {
    numbers:   'Numbers',
    letters:   'Letters',
    shapes:    'Shapes',
    animals:   'Animals',
    cars:      'Vehicles',
    airplanes: 'Aircraft',
    fruits:    'Fruits',
    toys:      'Toys'
};

// =========================================================
//  STATE
// =========================================================
let scoreCount  = 0;
let roundCount  = 1;
let isAnimating = false;   // guard – ignores taps during feedback

// =========================================================
//  DOM REFERENCES
// =========================================================
const target         = document.getElementById('target');
const optionElements = document.querySelectorAll('.option');
const bgMusic        = document.getElementById('bgMusic');
const scoreEl        = document.getElementById('score');
const roundEl        = document.getElementById('round');
const categoryLabel  = document.getElementById('category-label');
const feedbackOverlay = document.getElementById('message');
const feedbackIcon   = document.getElementById('feedback-icon');
const feedbackText   = document.getElementById('feedback-text');

// =========================================================
//  HELPERS
// =========================================================
function getRandomItem(array) {
    return array[Math.floor(Math.random() * array.length)];
}

/** Briefly scale-bounces a stat number to draw attention. */
function bumpStat(el) {
    el.classList.remove('bump');
    // Force reflow so the class re-triggers
    void el.offsetWidth;
    el.classList.add('bump');
    setTimeout(() => el.classList.remove('bump'), 300);
}

// =========================================================
//  FEEDBACK
// =========================================================
function showFeedback(type) {
    isAnimating = true;

    // Lock all options
    optionElements.forEach(o => o.classList.add('disabled'));

    const isCorrect = type === 'correct';

    feedbackIcon.textContent = isCorrect ? '⭐' : '💪';
    feedbackText.textContent = isCorrect ? 'Great Job!'  : 'Try Again!';

    feedbackOverlay.classList.remove('correct', 'wrong');
    feedbackOverlay.classList.add(isCorrect ? 'correct' : 'wrong');

    // Trigger visible state on next frame so CSS transition fires
    requestAnimationFrame(() => {
        feedbackOverlay.classList.add('visible');
    });

    // Haptic feedback (supported on iOS 13+ in PWA mode)
    if (navigator.vibrate) {
        navigator.vibrate(isCorrect ? [50, 30, 50] : 100);
    }

    setTimeout(() => {
        feedbackOverlay.classList.remove('visible');

        if (isCorrect) {
            // Wait for overlay to fade out, then start next round
            setTimeout(startRound, 250);
        } else {
            // Re-enable options so the player can try again
            optionElements.forEach(o => o.classList.remove('disabled'));
            isAnimating = false;
        }
    }, 1800);
}

// =========================================================
//  ROUND SETUP
// =========================================================
function startRound() {
    isAnimating = false;

    const categories   = Object.keys(data);
    const category     = getRandomItem(categories);
    const correctAnswer = getRandomItem(data[category]);

    // Update header displays
    categoryLabel.textContent = categoryNames[category] || category;
    roundEl.textContent       = roundCount;

    // Build three options: 1 correct + 2 unique distractors from same category
    let options = [correctAnswer];
    while (options.length < 3) {
        const pick = getRandomItem(data[category]);
        if (!options.includes(pick)) options.push(pick);
    }
    options = options.sort(() => Math.random() - 0.5);

    // Populate target
    target.textContent       = correctAnswer;
    target.dataset.category  = category;
    applyShapeStyle(target, correctAnswer);

    // Populate option cards
    optionElements.forEach((opt, i) => {
        opt.textContent      = options[i];
        opt.dataset.category = category;
        opt.classList.remove('disabled', 'new-round');
        applyShapeStyle(opt, options[i]);
    });

    // Slide-in animation on the new content
    requestAnimationFrame(() => {
        target.classList.add('new-round');
        optionElements.forEach(o => o.classList.add('new-round'));
    });
}

function applyShapeStyle(element, value) {
    // Reset to base class, then add shape modifier if needed
    element.className = element.id === 'target' ? 'target-area' : 'option';
    if (element.dataset.category === 'shapes') {
        element.classList.add(value);
    }
}

// =========================================================
//  SELECTION HANDLER
// =========================================================
function handleSelection(selectedItem) {
    if (isAnimating) return;

    if (selectedItem === target.textContent) {
        scoreCount++;
        roundCount++;
        scoreEl.textContent = scoreCount;
        bumpStat(scoreEl);
        showFeedback('correct');
    } else {
        showFeedback('wrong');
    }
}

// =========================================================
//  DRAG  (desktop)
// =========================================================
optionElements.forEach(opt => {
    opt.addEventListener('dragstart', e => {
        if (isAnimating) { e.preventDefault(); return; }
        e.dataTransfer.setData('text', e.target.textContent);
    });
});

target.addEventListener('dragover', e => e.preventDefault());

target.addEventListener('drop', e => {
    e.preventDefault();
    if (isAnimating) return;
    handleSelection(e.dataTransfer.getData('text'));
});

// =========================================================
//  TAP / CLICK  (mobile + desktop)
// =========================================================
optionElements.forEach(opt => {
    opt.addEventListener('click', () => {
        if (isAnimating || opt.classList.contains('disabled')) return;
        handleSelection(opt.textContent);
    });
});

// =========================================================
//  BACKGROUND MUSIC
// =========================================================
bgMusic.volume = 0.5;
bgMusic.play().catch(() => {
    // Browsers block autoplay – start on first user interaction instead
    document.addEventListener('click', () => bgMusic.play().catch(() => {}), { once: true });
});

// =========================================================
//  START
// =========================================================
startRound();
