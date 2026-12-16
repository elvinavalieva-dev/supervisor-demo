(function () {
    const launch = document.getElementById('empathy-launch');
    const view = document.getElementById('empathy-view');
    const form = document.getElementById('empathy-form');
    const stepTitle = document.getElementById('empathy-step-title');
    const question = document.getElementById('empathy-question');
    const next = document.getElementById('empathy-next');
    const results = document.getElementById('empathy-results');
    const scaleNames = [
        'Рациональный канал',
        'Эмоциональный канал',
        'Интуитивный канал',
        'Установки',
        'Проникающая способность',
        'Идентификация'
    ];
    let answers;

    function renderQuestion() {
        const step = empathyStepsData[answers.length];
        form.reset();
        stepTitle.textContent = step.title;
        question.textContent = step.question.join(' ');
        next.textContent = answers.length === empathyStepsData.length - 1
            ? 'Завершить тест'
            : 'Следующий вопрос';
        stepTitle.focus();
    }

    function showResults() {
        const scores = keys.map(key => key.filter(([number, sign]) =>
            answers[number - 1] === (sign === 'plus' ? '1' : '0')
        ).length);
        const items = scores.map((score, index) => {
            const item = document.createElement('li');
            item.textContent = `${scaleNames[index]} — ${score} из ${keys[index].length}`;
            return item;
        });
        const total = scores.reduce((sum, score) => sum + score, 0);
        document.getElementById('empathy-scores').replaceChildren(...items);
        document.getElementById('empathy-total').textContent =
            `Общая эмпатия — ${total} из ${empathyStepsData.length}`;
        form.hidden = true;
        results.hidden = false;
        document.getElementById('empathy-results-title').focus();
    }

    launch.addEventListener('click', () => {
        answers = [];
        testsList.hidden = true;
        view.hidden = false;
        results.hidden = true;
        form.hidden = false;
        renderQuestion();
    });

    form.addEventListener('submit', event => {
        event.preventDefault();
        answers.push(new FormData(form).get('answer'));
        if (answers.length === empathyStepsData.length) showResults();
        else renderQuestion();
    });

    document.getElementById('empathy-return').addEventListener('click', () => {
        view.hidden = true;
        testsList.hidden = false;
        launch.focus();
    });
})();
