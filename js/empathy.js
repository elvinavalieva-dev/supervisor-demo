(function () {
    const launch = document.getElementById('empathy-launch');
    const view = document.getElementById('empathy-view');
    const intro = document.getElementById('empathy-intro');
    const start = document.getElementById('empathy-start-btn');
    const test = document.getElementById('empathy-test');
    const stepTitle = document.getElementById('empathy-step-title');
    const question = document.getElementById('empathy-question');
    const options = test.querySelectorAll('.qsort-option');
    const percent = document.getElementById('empathy-percent');
    const progress = document.getElementById('empathy-progress');
    const progressFill = document.getElementById('empathy-progress-fill');
    const back = document.getElementById('empathy-back');
    const next = document.getElementById('empathy-next');
    const results = document.getElementById('empathy-results');
    const review = document.getElementById('empathy-review');
    const reviewReturn = document.getElementById('empathy-review-return');

    const storageKey = 'empathy_attempt';
    const questionCount = empathyStepsData.length;
    let answers = [];
    let currentQuestion = 0;
    let completedAt = '';
    let result;
    let lastCompleted = null;

    document.getElementById('empathy-instruction').textContent =
        `Всего в тесте ${questionCount} утверждений.`;

    function saveAttempt(stage = 'running') {
        try {
            localStorage.setItem(storageKey, JSON.stringify({
                answers, currentQuestion, completedAt, lastCompleted, stage, savedAt: Date.now()
            }));
        } catch {
            // The test can continue in memory when browser storage is unavailable.
        }
    }

    function validAttempt(saved) {
        return Array.isArray(saved?.answers) && saved.answers.length <= questionCount &&
            saved.answers.every(answer => answer === '1' || answer === '0');
    }

    function completedAttempt(saved) {
        return validAttempt(saved) && saved.answers.length === questionCount &&
            Number.isFinite(Date.parse(saved.completedAt));
    }

    function getDraft() {
        const saved = readAssessmentDraft(storageKey);
        if (!validAttempt(saved) || completedAttempt(saved) || saved.stage === 'intro' ||
            (!saved.savedAt && saved.answers.length === 0)) return null;
        return saved;
    }

    function restoreAttempt(saved) {
        if (!validAttempt(saved)) return;
        answers = saved.answers;
        currentQuestion = Number.isInteger(saved.currentQuestion)
            ? Math.max(0, Math.min(saved.currentQuestion, answers.length, questionCount - 1))
            : 0;
        completedAt = completedAttempt(saved) ? saved.completedAt : '';
        lastCompleted = completedAttempt(saved.lastCompleted) ? saved.lastCompleted : null;
    }

    function showIntro() {
        setAssessmentStage('intro');
        intro.hidden = false;
        test.hidden = true;
        results.hidden = true;
        review.hidden = true;
        start.textContent = answers.length ? 'Продолжить тест' : 'Начать тест';
        start.focus();
    }

    function renderQuestion() {
        setAssessmentStage('running');
        intro.hidden = true;
        test.hidden = false;
        results.hidden = true;
        review.hidden = true;
        saveAttempt();

        stepTitle.textContent = `Вопрос ${currentQuestion + 1} из ${questionCount}`;
        question.textContent = empathyStepsData[currentQuestion].question.join(' ');
        back.disabled = currentQuestion === 0;
        next.textContent = currentQuestion === questionCount - 1
            ? 'Проверить ответы'
            : 'Следующий вопрос';
        updateSelection();
        question.focus();
    }

    function updateSelection() {
        const selected = answers[currentQuestion];
        options.forEach(option => {
            const pressed = option.value === selected;
            option.classList.toggle('selected', pressed);
            option.setAttribute('aria-pressed', String(pressed));
        });
        next.disabled = selected === undefined;
        reviewReturn.hidden = answers.length !== questionCount || currentQuestion === questionCount - 1;

        const percentage = Math.round(answers.length / questionCount * 100);
        percent.textContent = `${percentage}%`;
        progressFill.style.width = `${percentage}%`;
        progress.setAttribute('aria-valuenow', String(percentage));
    }

    function scoreCard(name, score, maximum) {
        const card = document.createElement('div');
        card.className = 'qsort-result-item';
        const heading = document.createElement('div');
        heading.className = 'qsort-result-heading';
        const label = document.createElement('strong');
        label.textContent = name;
        const value = document.createElement('span');
        value.textContent = `${score} / ${maximum}`;
        heading.append(label, value);

        const track = document.createElement('div');
        track.className = 'qsort-result-track';
        track.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('div');
        fill.className = 'qsort-result-fill';
        fill.style.width = `${score / maximum * 100}%`;
        track.append(fill);
        card.append(heading, track);
        return card;
    }

    function showResults() {
        setAssessmentStage('results');
        const scores = keys.map((key, index) => ({
            name: empathyScaleNames[index],
            score: key.filter(([number, sign]) =>
                answers[number - 1] === (sign === 'plus' ? '1' : '0')
            ).length,
            maximum: key.length
        }));
        const total = scores.reduce((sum, scale) => sum + scale.score, 0);
        result = { date: completedAt, answers: [...answers], scores, total, maximum: questionCount };

        document.getElementById('empathy-date').textContent =
            `Дата прохождения — ${new Date(completedAt).toLocaleString('ru-RU')}`;
        document.getElementById('empathy-scores').replaceChildren(
            ...scores.map(({ name, score, maximum }) => scoreCard(name, score, maximum))
        );
        document.getElementById('empathy-total').replaceChildren(
            scoreCard('Итоговый балл', total, questionCount)
        );
        intro.hidden = true;
        test.hidden = true;
        review.hidden = true;
        results.hidden = false;
        document.getElementById('empathy-results-title').focus();
    }

    function showReview() {
        if (answers.length !== questionCount) {
            currentQuestion = answers.length;
            renderQuestion();
            return;
        }
        setAssessmentStage('running');
        saveAttempt('review');
        intro.hidden = true;
        test.hidden = true;
        results.hidden = true;
        review.hidden = false;
        renderAssessmentReview(review, empathyStepsData.map((step, index) => ({
            question: step.question.join(' '),
            answer: answers[index] === '1' ? 'Да' : 'Нет'
        })), index => {
            currentQuestion = index;
            renderQuestion();
        }, finishTest);
    }

    function finishTest() {
        if (answers.length !== questionCount) return;
        completedAt = new Date().toISOString();
        lastCompleted = null;
        saveAttempt('results');
        showResults();
    }

    function openEmpathy(draft) {
        if (draft) restoreAttempt(draft);
        openAssessment(launch, [view], discardAttempt);
        view.hidden = false;
        if (draft) {
            if (draft.stage === 'review') showReview();
            else renderQuestion();
        } else if (completedAt) showResults();
        else showIntro();
    }

    restoreAttempt(readAssessmentDraft(storageKey));
    launch.addEventListener('click', () => openEmpathy());
    registerAssessmentDraft({
        title: 'Эмпатия (В.В. Бойко)',
        getDraft,
        resume: openEmpathy,
        discard: discardAttempt
    });

    start.addEventListener('click', renderQuestion);
    reviewReturn.addEventListener('click', showReview);
    options.forEach(option => {
        option.addEventListener('click', () => {
            answers[currentQuestion] = option.value;
            saveAttempt();
            updateSelection();
        });
    });

    back.addEventListener('click', () => {
        currentQuestion--;
        renderQuestion();
    });

    next.addEventListener('click', () => {
        if (answers[currentQuestion] === undefined) return;
        if (currentQuestion < questionCount - 1) {
            currentQuestion++;
            renderQuestion();
        } else {
            showReview();
        }
    });

    document.getElementById('empathy-new-test').addEventListener('click', () => {
        lastCompleted = { answers, currentQuestion, completedAt };
        answers = [];
        currentQuestion = 0;
        completedAt = '';
        result = undefined;
        saveAttempt('intro');
        showIntro();
    });

    document.getElementById('empathy-export').addEventListener('click', event => {
        const content = [
            { text: 'Показатели шести шкал', style: 'section' },
            ...result.scores.map(({ name, score, maximum }) => ({
                text: `${name} — ${score} из ${maximum}`, margin: [0, 0, 0, 8]
            })),
            { text: `Общая эмпатия — ${result.total} из ${result.maximum}`, style: 'section' }
        ];
        AssessmentPdf.run(event.currentTarget, () =>
            AssessmentPdf.download('Результаты теста Бойко', result.date, content, 'empathy-results.pdf')
        );
    });

    function discardAttempt() {
        if (lastCompleted) {
            localStorage.setItem(storageKey, JSON.stringify(lastCompleted));
        } else {
            localStorage.removeItem(storageKey);
        }
        answers = lastCompleted?.answers ?? [];
        currentQuestion = lastCompleted?.currentQuestion ?? 0;
        completedAt = lastCompleted?.completedAt ?? '';
        lastCompleted = null;
        result = undefined;
        review.replaceChildren();
    }
})();
