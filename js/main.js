const studentNavigation = document.getElementById('student-navigation');
const supervisorNavigation = document.getElementById('supervisor-navigation');
const accountButtons = document.querySelectorAll('[data-account]');
let studentScreen = 'home';

function showScreen(targetId) {
    if (targetId !== 'supervisor') studentScreen = targetId;
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.toggle('active', screen.id === targetId);
    });
    document.querySelectorAll('nav button[data-go]').forEach(button => {
        button.classList.toggle('active', button.dataset.go === targetId);
    });
    if (targetId === 'tests' && !activeAssessment) refreshAssessmentList(true);
}

document.querySelectorAll('[data-go]').forEach(button => {
    button.addEventListener('click', () => showScreen(button.dataset.go));
});

accountButtons.forEach(button => {
    button.addEventListener('click', () => {
        if (button.getAttribute('aria-pressed') === 'true') return;
        const supervisor = button.dataset.account === 'supervisor';
        accountButtons.forEach(option => {
            option.setAttribute('aria-pressed', String(option === button));
        });
        studentNavigation.hidden = supervisor;
        supervisorNavigation.hidden = !supervisor;
        showScreen(supervisor ? 'supervisor' : studentScreen);
        if (supervisor && activeAssessment && assessmentStage === 'running') {
            studentScreen = 'tests';
            if (unfinishedAssessments().length) closeAssessment();
        }
        window.scrollTo(0, 0);
    });
});

const swotView = document.getElementById('swot-interactive-view');
const testsList = document.getElementById('tests-list-view');
const assessmentExit = document.getElementById('assessment-exit');
const assessmentExitConfirm = document.getElementById('assessment-exit-confirm');
const assessmentIntroReturn = document.getElementById('assessment-intro-return');
const assessmentRecovery = document.getElementById('assessment-recovery');
const recoveryTitle = document.getElementById('assessment-recovery-title');
const recoveryTest = document.getElementById('assessment-recovery-test');
const qsortView = document.getElementById('qsort-view');
const qsortLaunch = document.getElementById('qsort-launch');
let activeAssessment;
let assessmentStage;
const assessmentDrafts = [];

function readAssessmentDraft(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function registerAssessmentDraft(assessment) {
    assessmentDrafts.push(assessment);
}

function unfinishedAssessments() {
    return assessmentDrafts.map(assessment => ({ assessment, draft: assessment.getDraft() }))
        .filter(({ draft }) => draft)
        .sort((a, b) => (b.draft.savedAt || 0) - (a.draft.savedAt || 0));
}

function refreshAssessmentList(focus = false) {
    const pending = unfinishedAssessments()[0];
    assessmentRecovery.hidden = !pending;
    testsList.hidden = Boolean(pending);
    if (pending) {
        recoveryTest.textContent = pending.assessment.title;
        if (focus) recoveryTitle.focus();
    }
}

document.getElementById('assessment-resume').addEventListener('click', () => {
    const pending = unfinishedAssessments()[0];
    if (pending) pending.assessment.resume(pending.draft);
    else refreshAssessmentList();
});

document.getElementById('assessment-reset').addEventListener('click', () => {
    try {
        unfinishedAssessments().forEach(({ assessment }) => assessment.discard());
        refreshAssessmentList();
        testsList.querySelector('button').focus();
    } catch (error) {
        console.error(error);
        window.alert('Не удалось удалить черновик. Попробуйте ещё раз.');
        refreshAssessmentList(true);
    }
});

function openAssessment(launch, views, discard) {
    activeAssessment = { launch, views, discard };
    testsList.hidden = true;
    assessmentRecovery.hidden = true;
    setAssessmentStage('intro');
}

function setAssessmentStage(stage) {
    assessmentStage = stage;
    const completed = stage === 'results';
    assessmentIntroReturn.hidden = stage !== 'intro';
    assessmentExit.hidden = stage === 'intro';
    assessmentExit.textContent = completed ? 'Закрыть результаты' : 'Досрочно завершить тест';
    assessmentExit.classList.toggle('is-complete', completed);
}

function closeAssessment() {
    const { launch, views } = activeAssessment;
    views.forEach(view => { view.hidden = true; });
    activeAssessment = undefined;
    assessmentExit.hidden = true;
    assessmentIntroReturn.hidden = true;
    refreshAssessmentList(true);
    if (!testsList.hidden) launch.focus();
}

assessmentIntroReturn.addEventListener('click', closeAssessment);
assessmentExit.addEventListener('click', () => {
    if (assessmentStage === 'results') {
        closeAssessment();
    } else if (assessmentStage === 'running') {
        assessmentExitConfirm.returnValue = '';
        assessmentExitConfirm.showModal();
    }
});

assessmentExitConfirm.addEventListener('close', () => {
    if (assessmentExitConfirm.returnValue !== 'discard') return;
    try {
        activeAssessment.discard();
        closeAssessment();
    } catch (error) {
        console.error(error);
        window.alert('Не удалось удалить черновик. Попробуйте завершить тест ещё раз.');
    }
});

function openQsort(draft) {
    openAssessment(qsortLaunch, [qsortView], window.QSORT.discardProgress);
    qsortView.hidden = false;
    window.QSORT.init('qsort-app', setAssessmentStage, draft);
    if (!draft) document.getElementById('qsort-start-btn').focus();
}

qsortLaunch.addEventListener('click', () => openQsort());
registerAssessmentDraft({
    title: 'Q-сортировка',
    getDraft: window.QSORT.getDraft,
    resume: openQsort,
    discard: window.QSORT.discardProgress
});

function renderAssessmentReview(container, entries, edit, finish) {
    const section = document.createElement('section');
    section.className = 'qsort-results assessment-review';
    const title = document.createElement('h2');
    title.textContent = 'Проверьте ответы';
    title.tabIndex = -1;
    const instructions = document.createElement('p');
    instructions.textContent = 'Проверьте свои ответы. Если нужно, вернитесь к вопросу и измените выбор.';
    const list = document.createElement('ol');
    entries.forEach(({ question, answer }, index) => {
        const row = document.createElement('li');
        const item = document.createElement('div');
        item.className = 'assessment-review-item';
        const description = document.createElement('div');
        const text = document.createElement('p');
        text.textContent = question;
        const selection = document.createElement('strong');
        selection.textContent = answer;
        description.append(text, selection);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'swot-secondary';
        button.textContent = 'Изменить ответ';
        button.setAttribute('aria-label', `Изменить ответ на вопрос ${index + 1}`);
        button.addEventListener('click', () => edit(index));
        item.append(description, button);
        row.append(item);
        list.append(row);
    });
    const submit = document.createElement('button');
    submit.type = 'button';
    submit.className = 'primary';
    submit.textContent = 'Завершить тест';
    submit.addEventListener('click', finish);
    section.append(title, instructions, list, submit);
    container.replaceChildren(section);
    title.focus();
}

const swotTitle = document.getElementById('swot-step-title');
const swotCardTask = document.getElementById('swot-card-task');
const swotProgress = document.getElementById('swot-progress');
const swotGallery = document.getElementById('swot-gallery');
const swotTrack = document.getElementById('swot-track');
const swotPick = document.getElementById('swot-pick');
const swotKeepCard = document.getElementById('swot-keep-card');
const swotArrows = swotGallery.querySelectorAll('.swot-arrow');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const swotForm = document.getElementById('swot-answers');
const swotSelectedImage = document.getElementById('swot-selected-card');
const swotQuestions = document.getElementById('swot-step-questions');
const swotNext = document.getElementById('swot-next');
const swotReview = document.getElementById('swot-review');
const swotReviewTopics = document.getElementById('swot-review-topics');
const swotReviewGuide = document.getElementById('swot-review-guide');
const swotFinish = document.getElementById('swot-finish');
const swotBack = document.getElementById('swot-back');
const swotReturnReview = document.getElementById('swot-return-review');
const swotConfirm = document.getElementById('swot-confirm');
const swotExport = document.getElementById('swot-export');
const swotIntro = document.getElementById('swot-intro');
const swotLaunch = document.getElementById('swot-launch');
const swotStart = document.getElementById('swot-start-btn');
const swotDone = document.getElementById('swot-done');
const profileGender = document.getElementById('profile-gender');

const reviewScreen = swotStepsData.length * 2;
const swotDraftKey = 'swot_current_progress';
let swotResponses;
let swotScreen;
let hasReachedReview;
let swotGender;
let swotCards;
let activeCardIndex;
let carouselHint;
let swotCompletedAt;

function openSwot(draft) {
    openAssessment(swotLaunch, [swotIntro, swotView], discardSwotProgress);
    if (draft) startSwotTest(draft);
    else {
        swotIntro.hidden = false;
        swotStart.focus();
    }
}

swotLaunch.addEventListener('click', () => openSwot());
registerAssessmentDraft({
    title: 'SWOT-анализ с метафорическими картами',
    getDraft: getSwotDraft,
    resume: openSwot,
    discard: discardSwotProgress
});

function discardSwotProgress() {
    localStorage.removeItem(swotDraftKey);
    clearTimeout(carouselHint);
    swotScreen = undefined;
    swotResponses = undefined;
    swotCards = [];
    swotTrack.replaceChildren();
    swotSelectedImage.removeAttribute('src');
    swotQuestions.replaceChildren();
    swotReviewTopics.replaceChildren();
}

function swotCardCodes(gender) {
    return Array.from({ length: 12 }, (_, index) => {
        const general = `K-${index + 1}`;
        return index < 10 ? [general, `${gender}-${index + 1}`] : [general];
    }).flat();
}

function swotResponsesFrom(saved, gender) {
    const available = new Set(swotCardCodes(gender));
    return Object.fromEntries(swotStepsData.map(step => {
        const response = saved?.[step.id];
        const card = available.delete(response?.card) ? response.card : null;
        const answers = step.questions.map((question, index) => {
            const answer = response?.answers?.[index]?.answer;
            return { question, answer: typeof answer === 'string' ? answer : '' };
        });
        return [step.id, { card, answers }];
    }));
}

function getSwotDraft() {
    const saved = readAssessmentDraft(swotDraftKey);
    if (!saved?.responses || !Number.isInteger(saved.screen) ||
        !['F', 'M'].includes(saved.gender)) return null;
    const responses = swotResponsesFrom(saved.responses, saved.gender);
    const firstUnchosen = swotStepsData.findIndex(step => !responses[step.id].card);
    const lastReachable = firstUnchosen === -1 ? reviewScreen : firstUnchosen * 2;
    return {
        responses,
        gender: saved.gender,
        screen: Math.max(0, Math.min(saved.screen, lastReachable)),
        reachedReview: firstUnchosen === -1 && Boolean(saved.reachedReview),
        savedAt: saved.savedAt
    };
}

function saveSwotDraft(screen = swotScreen) {
    try {
        localStorage.setItem(swotDraftKey, JSON.stringify({
            responses: swotResponses, gender: swotGender, screen,
            reachedReview: hasReachedReview, savedAt: Date.now()
        }));
    } catch (error) {
        console.error('Не удалось сохранить черновик SWOT:', error);
    }
}

function startSwotTest(draft) {
    setAssessmentStage('running');
    swotGender = draft?.gender ?? profileGender.value;
    swotResponses = draft?.responses ?? swotResponsesFrom(null, swotGender);
    hasReachedReview = draft?.reachedReview ?? false;
    swotCompletedAt = '';
    swotIntro.hidden = true;
    swotView.hidden = false;
    swotDone.hidden = true;
    swotExport.hidden = true;
    swotReviewGuide.hidden = false;
    swotFinish.hidden = false;
    showSwotScreen(draft?.screen ?? 0);
}

swotStart.addEventListener('click', () => startSwotTest());

function currentSwotResponse() {
    return swotResponses[swotStepsData[Math.floor(swotScreen / 2)].id];
}

function showSwotScreen(screen) {
    clearTimeout(carouselHint);
    swotScreen = screen;
    const reviewing = screen === reviewScreen;
    const choosingCard = !reviewing && screen % 2 === 0;
    swotCardTask.hidden = !choosingCard;
    swotTitle.classList.toggle('swot-card-theme', choosingCard);
    swotGallery.hidden = !choosingCard;
    swotForm.hidden = reviewing || choosingCard;
    swotReview.hidden = !reviewing;
    swotBack.hidden = screen === 0;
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

    saveSwotDraft();
    swotTitle.focus();
}

function renderSwotCards(response) {
    swotGallery.classList.remove('swot-enter');
    swotPick.disabled = false;
    swotKeepCard.disabled = false;
    swotArrows.forEach(arrow => { arrow.disabled = false; });
    const usedCards = new Set(Object.values(swotResponses)
        .filter(topic => topic !== response)
        .map(topic => topic.card));
    const codes = swotCardCodes(swotGender).filter(code => !usedCards.has(code));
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
    swotKeepCard.hidden = !savedCard || showingSavedCard;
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
    swotKeepCard.disabled = true;
    swotArrows.forEach(arrow => { arrow.disabled = true; });
    response.card = card.dataset.code;
    saveSwotDraft(screen + 1);

    if (!reducedMotion.matches) {
        await card.animate([
            { filter: 'brightness(1)' },
            { filter: 'brightness(1.3) drop-shadow(0 0 16px #2dd4bf)' },
            { filter: 'brightness(1)' }
        ], { duration: 230 }).finished;
    }

    if (screen !== swotScreen || swotView.hidden || !card.isConnected) return;
    const from = card.getBoundingClientRect();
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
        field.addEventListener('input', () => {
            entry.answer = field.value;
            saveSwotDraft();
        });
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
        }

        const answers = document.createElement('dl');
        for (const entry of response.answers) {
            const question = document.createElement('dt');
            question.textContent = entry.question;
            const answer = document.createElement('dd');
            const hasAnswer = entry.answer.trim().length > 0;
            answer.textContent = hasAnswer ? entry.answer : 'Без ответа';
            answer.classList.toggle('swot-missing-answer', !hasAnswer);
            if (!hasAnswer) topic.classList.add('swot-incomplete-topic');
            answers.append(question, answer);
        }

        const edit = document.createElement('button');
        edit.className = 'swot-secondary';
        edit.type = 'button';
        edit.textContent = 'Вернуться к теме';
        edit.setAttribute('aria-label', `Вернуться к теме «${step.title}»`);
        edit.addEventListener('click', () => showSwotScreen(index * 2));
        topic.append(answers);
        if (!swotCompletedAt) topic.append(edit);
        return topic;
    });

    swotReviewTopics.replaceChildren(...topics);
}

swotKeepCard.addEventListener('click', () => {
    if (currentSwotResponse().card) showSwotScreen(swotScreen + 1);
});
swotBack.addEventListener('click', () => showSwotScreen(swotScreen - 1));
swotReturnReview.addEventListener('click', () => showSwotScreen(reviewScreen));
swotForm.addEventListener('submit', event => {
    event.preventDefault();
    showSwotScreen(swotScreen + 1);
});

function completeSwotTest() {
    try {
        localStorage.removeItem(swotDraftKey);
    } catch (error) {
        console.error('Не удалось очистить черновик SWOT:', error);
    }
    swotCompletedAt = new Date().toISOString();
    swotReviewGuide.hidden = true;
    swotFinish.hidden = true;
    swotBack.hidden = true;
    swotTitle.textContent = 'SWOT-анализ завершён';
    swotExport.hidden = false;
    swotDone.hidden = false;
    setAssessmentStage('results');
    renderSwotReview();
    swotTitle.focus();
}

function firstUnanswered() {
    for (const [stepIndex, step] of swotStepsData.entries()) {
        const answerIndex = swotResponses[step.id].answers.findIndex(entry => !entry.answer.trim());
        if (answerIndex !== -1) return { stepIndex, answerIndex };
    }
    return null;
}

swotFinish.addEventListener('click', () => {
    if (firstUnanswered()) {
        swotConfirm.returnValue = '';
        swotConfirm.showModal();
    } else {
        completeSwotTest();
    }
});

swotConfirm.addEventListener('close', () => {
    if (swotConfirm.returnValue === 'finish') {
        completeSwotTest();
    } else if (swotConfirm.returnValue === 'resume') {
        const { stepIndex, answerIndex } = firstUnanswered();
        showSwotScreen(stepIndex * 2 + 1);
        document.getElementById(`swot-answer-${answerIndex}`).focus();
    }
});

swotExport.addEventListener('click', () => {
    const date = swotCompletedAt;
    AssessmentPdf.run(swotExport, async () => {
        if (window.location.protocol === 'file:') {
            await printLocalSwotReport();
            return;
        }

        const topics = await Promise.all(swotStepsData.map(async step => {
            const response = swotResponses[step.id];
            const image = await AssessmentPdf.imageData(`img/${response.card}.jpg`);
            return [
                {
                    unbreakable: true,
                    stack: [
                        { text: step.title, style: 'section' },
                        { image, fit: [260, 200], margin: [0, 0, 0, 12] }
                    ]
                },
                ...response.answers.map(({ question, answer }) => ({
                    unbreakable: answer.length < 400 && answer.split('\n').length < 6,
                    stack: [
                        { text: question, bold: true, margin: [0, 0, 0, 3] },
                        { text: answer.trim() ? answer : 'Без ответа', margin: [0, 0, 0, 12] }
                    ]
                }))
            ];
        }));
        await AssessmentPdf.download('Результаты SWOT-анализа', date, topics.flat(), 'swot-results.pdf');
    });
});

async function printLocalSwotReport() {
    const report = document.createElement('article');
    report.className = 'swot-print-report';
    const title = document.createElement('h1');
    title.textContent = 'Результаты SWOT-анализа';
    const date = document.createElement('p');
    date.textContent = `Дата прохождения — ${new Date(swotCompletedAt).toLocaleString('ru-RU')}`;
    const topics = swotReviewTopics.cloneNode(true);
    topics.removeAttribute('id');
    report.append(title, date, topics);
    document.body.append(report);
    try {
        await Promise.all(Array.from(report.querySelectorAll('img'), image => image.decode()));
        document.body.classList.add('swot-printing');
        window.addEventListener('afterprint', () => {
            document.body.classList.remove('swot-printing');
            report.remove();
        }, { once: true });
        window.print();
    } catch (error) {
        document.body.classList.remove('swot-printing');
        report.remove();
        throw error;
    }
}

swotDone.addEventListener('click', closeAssessment);
