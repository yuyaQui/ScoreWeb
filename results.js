// results.js
let spaceCount = 0;

document.addEventListener('DOMContentLoaded', () => {
    const winnersJSON = localStorage.getItem('quizWinners');
    const resultsContainer = document.getElementById('results-container');

    if (winnersJSON) {
        const winners = JSON.parse(winnersJSON);

        winners.forEach((winner, index) => {
            const winnerCardHTML = `
                <div class="winner-card ">
                    <div class="winner-rank ${winner.color}">${winner.rank}</div>
                    <div class="winner-details">
                        <div class="winner-affiliation">${winner.school} ${winner.grade}</div>
                        <div class="winner-name">${winner.name}</div>
                    </div>
                </div>
            `;
            
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = winnerCardHTML;
            const cardElement = tempDiv.firstElementChild;
            
            cardElement.classList.add('hide');

            resultsContainer.appendChild(cardElement);

            setTimeout(() => {
                cardElement.classList.remove('hide');
                cardElement.classList.add('slide-in');
            }, index * 150);
        });

    } else {
        resultsContainer.innerHTML = '<p>結果データが見つかりませんでした。前のページから移動してください。</p>';
    }
});

// ページ全体でのクリックを検出する
document.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
        spaceCount++;
        if (spaceCount == 1){
            const allCards = document.querySelectorAll('.winner-card');

            // カードが画面にない場合は何もしない
            if (allCards.length === 0) return;
            
            allCards.forEach((card, index) => {
                // 1. 各カードに順番にslide-outクラスを追加してアニメーションを開始
                setTimeout(() => {
                    card.classList.add('slide-out');
                }, index * 150);

                // 2. もし、このカードがリストの「最後」のカードだったら...
                if (index === allCards.length - 1) {
                    // ...その最後のアニメーションが終わるのを待つ
                    card.addEventListener('animationend', () => {
                        // 3. 終わった瞬間に、画面上にある全てのカードを削除する
                        allCards.forEach(c => c.remove());
                    }, { once: true });
                }
            });
        }
        else if (spaceCount == 2) {
            const header = document.getElementById('header');
            header.remove();
        }
    }
});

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