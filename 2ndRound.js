// script.js

// ===================================================
// 1. グローバル変数
// ===================================================
let finishRankCounter = 1;
let players = [];
let quizes = [];
let currentQuizIndex = 0;
let historyStack = []; // 操作履歴を保存する配列

// ===================================================
// 2. 画面を更新するための関数（命令）
// ===================================================

function getAttributesByRank(rankStr) {
    const rankNum = parseInt(rankStr);
    if (rankNum <= 4) return { color: 'rank-red', score: 3 };
    if (rankNum <= 12) return { color: 'rank-blue', score: 2 };
    if (rankNum <= 24) return { color: 'rank-yellow', score: 1 };
    return { color: 'rank-green', score: 0 };
}

function getOrdinalRank(n) {
    if (n > 10 && n < 14) return `${n}th`;
    const lastDigit = n % 10;
    switch (lastDigit) {
        case 1: return `${n}st`;
        case 2: return `${n}nd`;
        case 3: return `${n}rd`;
        default: return `${n}th`;
    }
}

function renderQuizHeader() {
    const quizHeader = document.querySelector('.quiz-header');
    if (!quizHeader || !quizes[currentQuizIndex]) return;
    quizHeader.innerHTML = `
        <div class="question">${quizes[currentQuizIndex].question}</div>
        <div class="answer">${quizes[currentQuizIndex].answer}</div>
    `;
}

function renderScoreboard() {
    const scoreboard = document.querySelector('.scoreboard');
    if (!scoreboard) return;
    scoreboard.innerHTML = '';
    players.forEach((player, index) => {
        const playerCard = document.createElement('div');
        playerCard.dataset.index = index;
        scoreboard.appendChild(playerCard);
        updateSingleCardVisuals(playerCard, index);
    });
    adjustPlayerNames();
}

function adjustPlayerNames() {
    document.querySelectorAll('.player-name').forEach(nameElement => {
        const playerNameText = nameElement.textContent.replace(/\s/g, '');
        if (playerNameText.length >= 6) {
            nameElement.style.fontSize = '1.8em';
        }
    });
}

// ===================================================
// 3. ページの読み込みとCSVデータの処理
// ===================================================
async function loadAndInitialize() {
    try {
        const [playerRes, quizRes] = await Promise.all([
            fetch('players.csv'),
            fetch('quizes.csv')
        ]);
        const playerCsvText = await playerRes.text();
        const quizCsvText = await quizRes.text();
        players = playerCsvText.trim().split('\n').map(line => {
            const [rank, school, grade, name] = line.split(',');
            const { color, score } = getAttributesByRank(rank);
            return { rank, school, grade, name: name.trim(), color, score, mistakes: 0, finishRank: null, isLost: false, isActive: false };
        });
        quizes = quizCsvText.trim().split('\n').map(line => {
            const [question, answer] = line.split(',');
            return { question, answer };
        });
        renderQuizHeader();
        renderScoreboard();
        setupEventListeners();
        setupKeyboardListeners();
    } catch (error) {
        console.error('CSVファイルの読み込みに失敗しました:', error);
        alert('CSVファイルの読み込みに失敗しました。ファイルが正しい場所にあるか確認してください。');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const styleTag = document.createElement('style');
    styleTag.innerHTML = `.player-card::before { height: var(--score-bar-height, 0); }`;
    document.head.appendChild(styleTag);
    loadAndInitialize();
});

// ===================================================
// 4. イベントリスナー (クリックなどの操作を待つ機能)
// ===================================================
function setupEventListeners() {
    const scoreboard = document.querySelector('.scoreboard');
    if (!scoreboard) return;

    scoreboard.addEventListener('click', (event) => {
        const clickedElement = event.target;
        const card = clickedElement.closest('.player-card');
        if (!card) return;

        const playerIndex = parseInt(card.dataset.index, 10);
        const player = players[playerIndex];

        if (player.score >= 5 || player.isLost) return;
        
        historyStack.push({
            players: JSON.parse(JSON.stringify(players)),
            finishRankCounter: finishRankCounter
        });

        if (clickedElement.classList.contains('player-score')) {
            const wasActive = player.isActive;
            
            players.forEach(p => p.isActive = false);

            if (wasActive) {
                player.score = Math.min(5, player.score + 2);
            } else {
                player.score += 1;
                player.isActive = true;
            }
        } else if (clickedElement.closest('.player-mistakes')) {
            if (player.mistakes < 2) player.mistakes += 1;
            
            // 誤答したら、それがアクティブなプレイヤーだった場合のみisActiveをfalseにする
            if (player.isActive) player.isActive = false;

            if (player.mistakes >= 2) {
                player.isLost = true;
                player.score = 0;
            }
        }

        document.querySelectorAll('.player-card').forEach((cardEl, idx) => {
            updateSingleCardVisuals(cardEl, idx);
        });
    });
}

function setupKeyboardListeners() {
    document.addEventListener('keydown', (event) => {
        if (event.key === ' ' || event.key === 'ArrowRight') {
            if (currentQuizIndex < quizes.length - 1) {
                currentQuizIndex++;
                renderQuizHeader();
            }
        } else if (event.key === 'ArrowLeft') {
            if (currentQuizIndex > 0) {
                currentQuizIndex--;
                renderQuizHeader();
            }
        } else if (event.key === 'Backspace') {
            if (historyStack.length > 0) {
                const lastState = historyStack.pop();
                players = lastState.players;
                finishRankCounter = lastState.finishRankCounter;
                renderScoreboard();
            }
        }
    });
}

function updateSingleCardVisuals(card, playerIndex) {
    const player = players[playerIndex];
    
    // HTML構造を更新
    const scoreDisplay = player.isLost ? 'Lose' : (player.score >= 5 ? getOrdinalRank(player.finishRank) : player.score);
    card.innerHTML = `
        <div class="rank-tag">${player.rank}</div>
        <div class="player-info">
            <p class="player-school">${player.school}</p>
            <p class="player-grade">${player.grade}</p>
            <h2 class="player-name">${player.name}</h2>
        </div>
        <div class="player-score">${scoreDisplay}</div>
        <div class="player-mistakes">
            ${'<span>×</span>'.repeat(player.mistakes)}
            ${'<span>・</span>'.repeat(2 - player.mistakes)}
        </div>
    `;
    adjustPlayerNames(); // 毎回フォントサイズをチェック

    // クラスの状態をデータに基づいて更新
    card.className = `player-card ${player.color}`;
    if (player.isLost) {
        card.classList.add('is-lost');
    } else if (player.score >= 5) {
        if (!player.finishRank) {
            player.finishRank = finishRankCounter;
            finishRankCounter++;
        }
        if (player.isActive) player.isActive = false;
        // スコア表示を順位に更新
        card.querySelector('.player-score').textContent = getOrdinalRank(player.finishRank);
        card.classList.add('is-max-score');
    }
    
    if (player.isActive) {
        card.classList.add('is-card-active');
        card.querySelector('.player-score').classList.add('is-active-score');
    }

    // スコアバーの高さを更新
    const cardHeight = card.offsetHeight;
    const maxScore = 5;
    const scoreBarHeight = (cardHeight / maxScore) * player.score;
    card.style.setProperty('--score-bar-height', `${scoreBarHeight}px`);

    // 勝ち抜けリンクの表示/非表示をチェック
    const winners = players.filter(p => p.score >= 5);
    const nextRoundLink = document.querySelector('#next-round-link');
    if (winners.length >= 5) {
        winners.sort((a, b) => a.finishRank - b.finishRank);
        localStorage.setItem('quizWinners', JSON.stringify(winners.slice(0, 5)));
        nextRoundLink.classList.remove('hidden');
    } else {
        nextRoundLink.classList.add('hidden');
    }
}