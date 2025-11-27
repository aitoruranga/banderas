const API_URL = 'https://restcountries.com/v3.1/all';
const MAX_QUESTIONS = 20;
const TIME_PER_QUESTION = 10;
const COOKIE_NAME = 'flag_quiz_ranking';

// DOM Elements
const screens = {
    start: document.getElementById('start-screen'),
    game: document.getElementById('game-screen'),
    end: document.getElementById('end-screen')
};

const ui = {
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    flagImg: document.getElementById('flag-img'),
    optionsContainer: document.getElementById('options-container'),
    timerText: document.getElementById('timer-text'),
    timerProgress: document.querySelector('.timer-progress'),
    score: document.getElementById('score'),
    questionCounter: document.getElementById('question-counter'),
    finalScore: document.getElementById('final-score'),
    rankingListPreview: document.getElementById('ranking-list-preview'),
    rankingListFinal: document.getElementById('ranking-list-final'),
    rankingInputSection: document.getElementById('ranking-input-section'),
    playerNameInput: document.getElementById('player-name'),
    saveScoreBtn: document.getElementById('save-score-btn')
};

// Game State
let state = {
    countries: [],
    questions: [],
    currentQuestionIndex: 0,
    score: 0,
    timer: null,
    timeLeft: TIME_PER_QUESTION,
    isGameOver: false,
    canAnswer: false
};

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadRanking();
    loadCountries();

    ui.startBtn.addEventListener('click', startGame);
    ui.restartBtn.addEventListener('click', resetGame);
    ui.saveScoreBtn.addEventListener('click', saveScore);
});

function loadCountries() {
    try {
        if (window.allCountries && window.allCountries.length > 0) {
            const data = window.allCountries;
            // We use translations.spa.common for Spanish names
            state.countries = data.filter(c => c.flags && c.flags.svg && c.translations && c.translations.spa && c.translations.spa.common);
            console.log(`Loaded ${state.countries.length} countries from local file.`);
            document.getElementById('total-flags').textContent = state.countries.length;
        } else {
            throw new Error("Local data not found or empty");
        }
    } catch (error) {
        console.error('Error loading countries:', error);
        // Fallback for extreme cases
        console.log('Using fallback data...');
        state.countries = [
            { translations: { spa: { common: 'España' } }, flags: { svg: 'https://flagcdn.com/es.svg' } },
            { translations: { spa: { common: 'Francia' } }, flags: { svg: 'https://flagcdn.com/fr.svg' } },
            { translations: { spa: { common: 'Alemania' } }, flags: { svg: 'https://flagcdn.com/de.svg' } },
            { translations: { spa: { common: 'Italia' } }, flags: { svg: 'https://flagcdn.com/it.svg' } },
            { translations: { spa: { common: 'Portugal' } }, flags: { svg: 'https://flagcdn.com/pt.svg' } },
            { translations: { spa: { common: 'Reino Unido' } }, flags: { svg: 'https://flagcdn.com/gb.svg' } },
            { translations: { spa: { common: 'Estados Unidos' } }, flags: { svg: 'https://flagcdn.com/us.svg' } },
            { translations: { spa: { common: 'Canadá' } }, flags: { svg: 'https://flagcdn.com/ca.svg' } },
            { translations: { spa: { common: 'Brasil' } }, flags: { svg: 'https://flagcdn.com/br.svg' } },
            { translations: { spa: { common: 'Japón' } }, flags: { svg: 'https://flagcdn.com/jp.svg' } },
            { translations: { spa: { common: 'China' } }, flags: { svg: 'https://flagcdn.com/cn.svg' } },
            { translations: { spa: { common: 'Australia' } }, flags: { svg: 'https://flagcdn.com/au.svg' } },
            { translations: { spa: { common: 'India' } }, flags: { svg: 'https://flagcdn.com/in.svg' } },
            { translations: { spa: { common: 'Rusia' } }, flags: { svg: 'https://flagcdn.com/ru.svg' } },
            { translations: { spa: { common: 'México' } }, flags: { svg: 'https://flagcdn.com/mx.svg' } },
            { translations: { spa: { common: 'Argentina' } }, flags: { svg: 'https://flagcdn.com/ar.svg' } },
            { translations: { spa: { common: 'Sudáfrica' } }, flags: { svg: 'https://flagcdn.com/za.svg' } },
            { translations: { spa: { common: 'Egipto' } }, flags: { svg: 'https://flagcdn.com/eg.svg' } },
            { translations: { spa: { common: 'Suecia' } }, flags: { svg: 'https://flagcdn.com/se.svg' } },
            { translations: { spa: { common: 'Noruega' } }, flags: { svg: 'https://flagcdn.com/no.svg' } }
        ];
        document.getElementById('total-flags').textContent = state.countries.length;
        alert('Error cargando datos locales. Usando respaldo limitado.');
    }
}

function startGame() {
    if (state.countries.length === 0) {
        alert('Cargando datos... espera un momento.');
        return;
    }

    state.score = 0;
    state.currentQuestionIndex = 0;
    state.isGameOver = false;
    state.questions = generateQuestions();

    updateUI();
    switchScreen('game');
    loadQuestion();
}

function generateQuestions() {
    // Shuffle countries and pick MAX_QUESTIONS
    const shuffled = [...state.countries].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, MAX_QUESTIONS).map(country => {
        const countryName = country.translations.spa.common;
        // Generate 3 wrong options
        const wrongOptions = [];
        while (wrongOptions.length < 3) {
            const randomCountry = state.countries[Math.floor(Math.random() * state.countries.length)];
            const randomName = randomCountry.translations.spa.common;
            if (randomName !== countryName && !wrongOptions.includes(randomName)) {
                wrongOptions.push(randomName);
            }
        }

        // Combine and shuffle options
        const options = [...wrongOptions, countryName].sort(() => 0.5 - Math.random());

        return {
            flag: country.flags.svg,
            correctAnswer: countryName,
            options: options
        };
    });
}

function loadQuestion() {
    if (state.currentQuestionIndex >= MAX_QUESTIONS) {
        endGame();
        return;
    }

    const question = state.questions[state.currentQuestionIndex];

    // Reset UI for new question
    ui.flagImg.src = question.flag;
    ui.optionsContainer.innerHTML = '';
    ui.timerText.textContent = TIME_PER_QUESTION;
    ui.timerProgress.style.strokeDashoffset = 0;
    ui.questionCounter.textContent = `${state.currentQuestionIndex + 1} / ${MAX_QUESTIONS}`;

    state.timeLeft = TIME_PER_QUESTION;
    state.canAnswer = true;

    // Create buttons
    question.options.forEach(option => {
        const btn = document.createElement('button');
        btn.classList.add('option-btn');
        btn.textContent = option;
        btn.addEventListener('click', () => handleAnswer(option, btn));
        ui.optionsContainer.appendChild(btn);
    });

    startTimer();
}

function startTimer() {
    clearInterval(state.timer);
    const totalDash = 283; // 2 * PI * r (r=45)

    state.timer = setInterval(() => {
        state.timeLeft -= 0.1;

        // Update visual timer
        const progress = state.timeLeft / TIME_PER_QUESTION;
        const dashOffset = totalDash * (1 - progress);
        ui.timerProgress.style.strokeDashoffset = dashOffset;
        ui.timerText.textContent = Math.ceil(state.timeLeft);

        if (state.timeLeft <= 0) {
            clearInterval(state.timer);
            handleTimeout();
        }
    }, 100);
}

function handleAnswer(selectedOption, btnElement) {
    if (!state.canAnswer) return;
    state.canAnswer = false;
    clearInterval(state.timer);

    const currentQuestion = state.questions[state.currentQuestionIndex];
    const isCorrect = selectedOption === currentQuestion.correctAnswer;

    if (isCorrect) {
        btnElement.classList.add('correct');
        // Calculate score: Base 100 + (Time Left * 10)
        const points = 100 + Math.floor(state.timeLeft * 10);
        state.score += points;
        ui.score.textContent = state.score;
    } else {
        btnElement.classList.add('wrong');
        // Highlight correct answer
        const buttons = ui.optionsContainer.querySelectorAll('.option-btn');
        buttons.forEach(b => {
            if (b.textContent === currentQuestion.correctAnswer) {
                b.classList.add('correct');
            }
        });
    }

    setTimeout(() => {
        state.currentQuestionIndex++;
        loadQuestion();
    }, 1500);
}

function handleTimeout() {
    state.canAnswer = false;
    const currentQuestion = state.questions[state.currentQuestionIndex];

    // Highlight correct answer
    const buttons = ui.optionsContainer.querySelectorAll('.option-btn');
    buttons.forEach(b => {
        if (b.textContent === currentQuestion.correctAnswer) {
            b.classList.add('correct');
        }
    });

    setTimeout(() => {
        state.currentQuestionIndex++;
        loadQuestion();
    }, 1500);
}

function endGame() {
    state.isGameOver = true;
    ui.finalScore.textContent = state.score;
    switchScreen('end');

    const ranking = getRanking();
    const isTop10 = ranking.length < 10 || state.score > ranking[ranking.length - 1].score;

    if (isTop10) {
        ui.rankingInputSection.style.display = 'flex';
        ui.playerNameInput.value = '';
        ui.playerNameInput.focus();
    } else {
        ui.rankingInputSection.style.display = 'none';
    }

    renderRanking(ui.rankingListFinal);
}

function saveScore() {
    const name = ui.playerNameInput.value.trim().toUpperCase();
    if (name.length !== 3) {
        alert('Por favor introduce 3 letras.');
        return;
    }

    const ranking = getRanking();
    ranking.push({ name, score: state.score });
    ranking.sort((a, b) => b.score - a.score);
    const newRanking = ranking.slice(0, 10);

    saveRankingToCookie(newRanking);
    renderRanking(ui.rankingListFinal);
    ui.rankingInputSection.style.display = 'none';
}

function resetGame() {
    switchScreen('start');
    loadRanking();
}

function switchScreen(screenName) {
    Object.values(screens).forEach(s => {
        s.classList.add('hidden');
        s.classList.remove('active');
    });
    screens[screenName].classList.remove('hidden');
    screens[screenName].classList.add('active');
}

function updateUI() {
    ui.score.textContent = state.score;
}

// Ranking Logic (Cookies)
function getRanking() {
    const cookies = document.cookie.split(';');
    const rankingCookie = cookies.find(c => c.trim().startsWith(COOKIE_NAME + '='));
    if (rankingCookie) {
        try {
            return JSON.parse(rankingCookie.split('=')[1]);
        } catch (e) {
            return [];
        }
    }
    return [];
}

function saveRankingToCookie(ranking) {
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 1 year
    document.cookie = `${COOKIE_NAME}=${JSON.stringify(ranking)}; expires=${expiryDate.toUTCString()}; path=/`;
}

function loadRanking() {
    const ranking = getRanking();
    renderRanking(ui.rankingListPreview, ranking);
}

function renderRanking(container, rankingData = null) {
    const ranking = rankingData || getRanking();
    container.innerHTML = '';

    if (ranking.length === 0) {
        container.innerHTML = '<li class="ranking-item" style="justify-content:center; color:var(--text-muted)">Sin puntuaciones aún</li>';
        return;
    }

    ranking.forEach((item, index) => {
        const li = document.createElement('li');
        li.classList.add('ranking-item');
        li.innerHTML = `
            <span class="rank-pos">#${index + 1}</span>
            <span class="rank-name">${item.name}</span>
            <span class="rank-score">${item.score}</span>
        `;
        container.appendChild(li);
    });
}
