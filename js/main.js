// 1. Логика переключения между экранами сайта
document.querySelectorAll('[data-go]').forEach(button => {
    button.addEventListener('click', () => {
        const targetId = button.dataset.go;
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.toggle('active', screen.id === targetId);
        });
        document.querySelectorAll('nav button').forEach(navBtn => {
            navBtn.classList.toggle('active', navBtn.dataset.go === targetId);
        });
    });
});

const swotView = document.getElementById('swot-interactive-view');
const testsList = document.getElementById('tests-list-view');
const qsortView = document.getElementById('qsort-view');
const qsortLaunch = document.getElementById('qsort-launch');

qsortLaunch.addEventListener('click', () => {
    testsList.hidden = true;
    qsortView.hidden = false;
    window.QSORT.init('qsort-app');
    document.getElementById('qsort-start-btn').focus();
});

document.getElementById('qsort-return').addEventListener('click', () => {
    qsortView.hidden = true;
    testsList.hidden = false;
    qsortLaunch.focus();
});

const swotTitle = document.getElementById('swot-step-title');
const swotProgress = document.getElementById('swot-progress');
const swotGallery = document.getElementById('swot-gallery');
const swotTrack = document.getElementById('swot-track');
const swotPick = document.getElementById('swot-pick');
const swotSkipCard = document.getElementById('swot-skip-card');
const swotArrows = swotGallery.querySelectorAll('.swot-arrow');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const swotForm = document.getElementById('swot-answers');
const swotSelectedImage = document.getElementById('swot-selected-card');
const swotQuestions = document.getElementById('swot-step-questions');
const swotNext = document.getElementById('swot-next');
const swotReview = document.getElementById('swot-review');
const swotReviewTopics = document.getElementById('swot-review-topics');
const swotFinish = document.getElementById('swot-finish');
const swotBack = document.getElementById('swot-back');
const swotReturnReview = document.getElementById('swot-return-review');
const swotCardNote = document.getElementById('swot-card-note');
const swotDone = document.getElementById('swot-done');
const profileGender = document.getElementById('profile-gender');

const reviewScreen = swotStepsData.length * 2;
let swotResponses;
let swotScreen;
let hasReachedReview;
let swotGender;
let swotCards;
let activeCardIndex;
let carouselHint;

function startSwotTest() {
    swotResponses = Object.fromEntries(swotStepsData.map(step => [step.id, {
        card: null,
        answers: step.questions.map(question => ({ question, answer: '' }))
    }]));
    hasReachedReview = false;
    swotGender = profileGender.value;
    testsList.hidden = true;
    swotView.hidden = false;
    swotDone.hidden = true;
    showSwotScreen(0);
}

function currentSwotResponse() {
    return swotResponses[swotStepsData[Math.floor(swotScreen / 2)].id];
}

function showSwotScreen(screen) {
    clearTimeout(carouselHint);
    swotScreen = screen;
    const reviewing = screen === reviewScreen;
    const choosingCard = !reviewing && screen % 2 === 0;
    swotGallery.hidden = !choosingCard;
    swotForm.hidden = reviewing || choosingCard;
    swotReview.hidden = !reviewing;
    swotBack.hidden = screen === 0;
    swotCardNote.hidden = reviewing;
    swotReturnReview.hidden = reviewing || !hasReachedReview;

    if (reviewing) {
        hasReachedReview = true;
        swotProgress.textContent = '';
        swotTitle.textContent = 'Обзор SWOT-анализа';
        renderSwotReview();
    } else {
        const stepIndex = Math.floor(screen / 2);
        const block = choosingCard ? 'Выбор карточки' : 'Вопросы';
        swotProgress.textContent = `Тема ${stepIndex + 1} из ${swotStepsData.length} · ${block}`;
        swotTitle.textContent = swotStepsData[stepIndex].title;
        const response = currentSwotResponse();
        if (choosingCard) renderSwotCards(response);
        else renderSwotQuestions(response);
    }

    swotTitle.focus();
}

function renderSwotCards(response) {
    swotGallery.classList.remove('swot-enter');
    swotPick.disabled = false;
    swotSkipCard.disabled = false;
    swotArrows.forEach(arrow => { arrow.disabled = false; });
    const usedCards = new Set(Object.values(swotResponses)
        .filter(topic => topic !== response)
        .map(topic => topic.card));
    const codes = Array.from({ length: 12 }, (_, index) => {
        const number = index + 1;
        const pair = [`K-${number}`];
        if (number <= 10) pair.push(`${swotGender}-${number}`);
        return pair;
    }).flat().filter(code => !usedCards.has(code));
    activeCardIndex = Math.max(0, codes.indexOf(response.card));
    swotCards = codes.map(code => {
        const image = document.createElement('img');
        image.className = 'swot-slide';
        image.dataset.code = code;
        image.src = `img/${code}.jpg`;
        image.alt = '';
        return image;
    });

    swotTrack.replaceChildren(...swotCards);
    positionSwotCards();
    swotGallery.getBoundingClientRect();
    swotGallery.classList.add('swot-enter');

    if (!response.card && !reducedMotion.matches) {
        carouselHint = setTimeout(() => {
            if (swotGallery.getClientRects().length) moveSwotCarousel(1);
        }, 500);
    }
}

function positionSwotCards() {
    const count = swotCards.length;
    const half = Math.floor(count / 2);
    swotCards.forEach((card, index) => {
        const offset = (index - activeCardIndex + count + half) % count - half;
        card.style.setProperty('--offset', Math.max(-2, Math.min(2, offset)));
        card.classList.toggle('swot-slide-active', offset === 0);
        card.classList.toggle('swot-slide-side', Math.abs(offset) === 1);
    });

    const savedCard = currentSwotResponse().card;
    const showingSavedCard = savedCard === swotCards[activeCardIndex].dataset.code;
    swotPick.textContent = showingSavedCard ? 'К вопросам' : savedCard ? 'Заменить карточку' : 'Выбрать карточку';
    swotSkipCard.hidden = showingSavedCard;
    swotSkipCard.textContent = savedCard ? 'Оставить прежнюю карточку' : 'Пропустить карточку';
}

function moveSwotCarousel(direction) {
    clearTimeout(carouselHint);
    if (swotPick.disabled) return;
    activeCardIndex = (activeCardIndex + direction + swotCards.length) % swotCards.length;
    positionSwotCards();
}

swotArrows[0].addEventListener('click', () => moveSwotCarousel(-1));
swotArrows[1].addEventListener('click', () => moveSwotCarousel(1));
swotGallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        moveSwotCarousel(event.key === 'ArrowRight' ? 1 : -1);
    }
});

swotPick.addEventListener('click', async () => {
    clearTimeout(carouselHint);
    const screen = swotScreen;
    const card = swotCards[activeCardIndex];
    const response = currentSwotResponse();
    if (response.card === card.dataset.code) {
        showSwotScreen(screen + 1);
        return;
    }

    swotPick.disabled = true;
    swotSkipCard.disabled = true;
    swotArrows.forEach(arrow => { arrow.disabled = true; });

    if (!reducedMotion.matches) {
        await card.animate([
            { filter: 'brightness(1)' },
            { filter: 'brightness(1.3) drop-shadow(0 0 16px #2dd4bf)' },
            { filter: 'brightness(1)' }
        ], { duration: 230 }).finished;
    }

    if (screen !== swotScreen || !card.isConnected) return;
    const from = card.getBoundingClientRect();
    response.card = card.dataset.code;
    showSwotScreen(screen + 1);

    const image = swotSelectedImage;
    image.style.aspectRatio = card.naturalHeight
        ? `${card.naturalWidth} / ${card.naturalHeight}`
        : '3 / 4';
    const to = image.getBoundingClientRect();
    if (!reducedMotion.matches && from.width && to.width && to.height) {
        image.animate([
            { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})` },
            { transform: 'none' }
        ], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
        swotQuestions.animate([{ opacity: 0 }, { opacity: 1 }],
            { duration: 320, delay: 140, fill: 'backwards' });
    }
});

function renderSwotQuestions(response) {
    swotSelectedImage.getAnimations().forEach(animation => animation.cancel());
    swotQuestions.getAnimations().forEach(animation => animation.cancel());
    swotSelectedImage.parentElement.hidden = !response.card;
    swotSelectedImage.style.aspectRatio = '';
    if (response.card) swotSelectedImage.src = `img/${response.card}.jpg`;

    swotQuestions.replaceChildren();
    response.answers.forEach((entry, index) => {
        const row = document.createElement('div');
        row.className = 'swot-question';
        const field = document.createElement('textarea');
        field.id = `swot-answer-${index}`;
        field.rows = 3;
        field.value = entry.answer;
        field.addEventListener('input', () => { entry.answer = field.value; });
        const label = document.createElement('label');
        label.htmlFor = field.id;
        label.textContent = entry.question;
        row.append(label, field);
        swotQuestions.append(row);
    });

    swotNext.textContent = swotScreen + 1 === reviewScreen ? 'Проверить ответы' : 'Следующая тема';
}

function renderSwotReview() {
    const topics = swotStepsData.map((step, index) => {
        const response = swotResponses[step.id];
        const topic = document.createElement('section');
        topic.className = 'card swot-review-topic';
        const title = document.createElement('h3');
        title.textContent = step.title;
        topic.append(title);

        if (response.card) {
            const image = document.createElement('img');
            image.src = `img/${response.card}.jpg`;
            image.alt = 'Выбранная метафорическая карточка';
            topic.append(image);
        } else {
            const missingCard = document.createElement('p');
            missingCard.className = 'muted';
            missingCard.textContent = 'Карточка не выбрана.';
            topic.append(missingCard);
        }

        const answers = document.createElement('dl');
        for (const entry of response.answers) {
            const question = document.createElement('dt');
            question.textContent = entry.question;
            const answer = document.createElement('dd');
            const hasAnswer = entry.answer.trim().length > 0;
            answer.textContent = hasAnswer ? entry.answer : 'Без ответа';
            answer.classList.toggle('muted', !hasAnswer);
            answers.append(question, answer);
        }

        const edit = document.createElement('button');
        edit.className = 'swot-secondary';
        edit.type = 'button';
        edit.textContent = 'Вернуться к теме';
        edit.setAttribute('aria-label', `Вернуться к теме «${step.title}»`);
        edit.addEventListener('click', () => showSwotScreen(index * 2));
        topic.append(answers, edit);
        return topic;
    });

    swotReviewTopics.replaceChildren(...topics);
}

swotSkipCard.addEventListener('click', () => showSwotScreen(swotScreen + 1));
swotBack.addEventListener('click', () => showSwotScreen(swotScreen - 1));
swotReturnReview.addEventListener('click', () => showSwotScreen(reviewScreen));
swotForm.addEventListener('submit', event => {
    event.preventDefault();
    showSwotScreen(swotScreen + 1);
});

swotFinish.addEventListener('click', () => {
    swotReview.hidden = true;
    swotBack.hidden = true;
    swotTitle.textContent = 'SWOT-анализ завершён';
    swotDone.hidden = false;
    swotTitle.focus();
});

swotDone.addEventListener('click', () => {
    swotView.hidden = true;
    testsList.hidden = false;
    testsList.querySelector('button').focus();
});
