
// ============================================
// Q-СОРТИРОВКА
// Логика тестирования, подсчёта и результатов
// ============================================

(function () {
    "use strict";

    const DATA = window.QSORT_DATA;

    if (!DATA) {
        console.error("Не найден файл qsort-data.js");
        return;
    }

    const STORAGE_KEY = "qsort_completed_results";
    const PROGRESS_KEY = "qsort_current_progress";

    let answers = {};
    let currentQuestion = 0;
    let container = null;
    let updateAssessmentStage = () => {};

    // ----------------------------------------
    // СОХРАНЕНИЕ ТЕКУЩЕГО ПРОХОЖДЕНИЯ
    // ----------------------------------------

    function saveProgress(stage = 'running') {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify({
                answers, currentQuestion, stage, savedAt: Date.now()
            }));
        } catch (error) {
            console.error("Не удалось сохранить черновик:", error);
        }
    }

    function getDraft() {
        const saved = readAssessmentDraft(PROGRESS_KEY);
        const allowed = new Set(DATA.options.map(option => option.value));
        const valid = Object.fromEntries(DATA.questions
            .filter(question => allowed.has(saved?.answers?.[question.id]))
            .map(question => [question.id, saved.answers[question.id]]));
        if (!saved?.savedAt && Object.keys(valid).length === 0) return null;
        const firstMissing = DATA.questions.findIndex(question => !valid[question.id]);
        const lastReachable = firstMissing === -1 ? DATA.questions.length - 1 : firstMissing;
        const savedIndex = Number.isInteger(saved.currentQuestion) ? saved.currentQuestion : 0;
        return {
            answers: valid,
            currentQuestion: Math.max(0, Math.min(savedIndex, lastReachable)),
            stage: firstMissing === -1 && (!saved.stage || saved.stage === 'review') ? 'review' : 'running',
            savedAt: saved.savedAt
        };
    }

    function discardProgress() {
        localStorage.removeItem(PROGRESS_KEY);
        answers = {};
        currentQuestion = 0;
        container?.replaceChildren();
    }

    // ----------------------------------------
    // ПОДСЧЁТ РЕЗУЛЬТАТОВ
    // ----------------------------------------

    function calculateResults() {
        const results = {};

        DATA.scales.forEach(scale => {
            const opposite = DATA.scales.find(
                item => item.id === scale.opposite
            );

            const yesOwn = scale.questions.filter(
                id => answers[id] === "yes"
            ).length;

            const noOpposite = opposite.questions.filter(
                id => answers[id] === "no"
            ).length;

            const doubts = scale.questions.filter(
                id => answers[id] === "doubt"
            ).length;

            results[scale.id] = {
                id: scale.id,
                name: scale.name,
                yesOwn,
                noOpposite,
                score: yesOwn + noOpposite,
                doubts
            };
        });

        return results;
    }

    // ----------------------------------------
    // ФОРМИРОВАНИЕ ЗАКЛЮЧЕНИЯ
    // ----------------------------------------

    function createConclusion(results) {
        const descriptions = [];

        DATA.pairs.forEach(pair => {
            const first = results[pair[0]];
            const second = results[pair[1]];

            if (first.score === second.score) {
                descriptions.push(
                    `По паре «${first.name} — ${second.name}» ` +
                    `получены равные показатели (${first.score} и ` +
                    `${second.score}). Согласно методике, равенство ` +
                    `может говорить о наличии внутреннего конфликта ` +
                    `между противоположными тенденциями.`
                );
            } else {
                const leading = first.score > second.score
                    ? first
                    : second;

                descriptions.push(
                    `По паре «${first.name} — ${second.name}» ` +
                    `показатель тенденции «${leading.name}» ` +
                    `выше (${leading.score} против ` +
                    `${leading.id === first.id ? second.score : first.score}).`
                );

                if (leading.score >= 18) {
                    descriptions.push(
                        `Показатель «${leading.name}» приближается ` +
                        `к 20, что согласно методике может говорить ` +
                        `об устойчивом преобладании данной тенденции.`
                    );
                }
            }
        });

        return descriptions;
    }

    function getDoubtConclusion(results) {
        const messages = [];

        DATA.scales.forEach(scale => {
            const count = results[scale.id].doubts;

            if (count >= 3 && count <= 4) {
                messages.push(
                    `По тенденции «${scale.name}» обнаружено ` +
                    `${count} ответа «Сомневаюсь». Методика ` +
                    `предлагает рассматривать 3–4 таких ответа ` +
                    `как признак, требующий дополнительного ` +
                    `внимания и анализа других личностных особенностей.`
                );
            } else if (count > 4) {
                messages.push(
                    `По тенденции «${scale.name}» обнаружено ` +
                    `${count} ответов «Сомневаюсь». Это количество ` +
                    `выходит за диапазон 3–4, описанный в методике, ` +
                    `поэтому автоматическая интерпретация не проводится.`
                );
            }
        });

        if (messages.length === 0) {
            messages.push(
                "По отдельным тенденциям не обнаружено 3–4 " +
                "ответов «Сомневаюсь»."
            );
        }

        return messages;
    }

    // ----------------------------------------
    // СОХРАНЕНИЕ ЗАВЕРШЁННОГО РЕЗУЛЬТАТА
    // ----------------------------------------

    function saveResult(results) {
        const completedResult = {
            id: "qsort-" + Date.now(),
            date: new Date().toISOString(),
            answers: { ...answers },
            results,
            conclusion: createConclusion(results),
            doubtsConclusion: getDoubtConclusion(results)
        };

        let history = [];

        try {
            history = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            if (!Array.isArray(history)) history = [];
        } catch (error) {
            history = [];
        }

        history.push(completedResult);

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(history)
        );

        localStorage.removeItem(PROGRESS_KEY);

        return completedResult;
    }

    // ----------------------------------------
    // ОТОБРАЖЕНИЕ ИНСТРУКЦИИ
    // ----------------------------------------

    function showStart() {
        updateAssessmentStage('intro');
        container.innerHTML = `
            <section class="qsort-start">
                <h2>${DATA.title}</h2>

                <p>${DATA.instruction.replace(/\n/g, "<br>")}</p>

                <p>
                    Всего в тесте 60 утверждений.
                    Выберите один ответ для каждого утверждения.
                </p>

                <button type="button" id="qsort-start-btn">
                    Начать тест
                </button>
            </section>
        `;

        container.querySelector("#qsort-start-btn")
            .addEventListener("click", () => {
                if (allAnswered()) showReview();
                else renderQuestion();
            });
    }

    // ----------------------------------------
    // ОТОБРАЖЕНИЕ ВОПРОСА
    // ----------------------------------------

    function renderQuestion() {
        updateAssessmentStage('running');
        saveProgress();
        const question = DATA.questions[currentQuestion];
        const selected = answers[question.id] || "";
        const complete = allAnswered();

        const progress = Math.round(
            (Object.keys(answers).length / 60) * 100
        );

        container.innerHTML = `
            <section class="qsort-test">

                <div class="qsort-progress">
                    <div class="qsort-progress-info">
                        <span>
                            Вопрос ${currentQuestion + 1} из 60
                        </span>
                        <span>${progress}%</span>
                    </div>

                    <div class="qsort-progress-track">
                        <div
                            class="qsort-progress-fill"
                            style="width: ${progress}%"
                        ></div>
                    </div>
                </div>

                <div class="qsort-question">
                    <h2 tabindex="-1">${question.text}</h2>
                    <p>Выберите один вариант ответа</p>
                </div>

                <div class="qsort-options">

                    ${DATA.options.map(option => `
                        <button
                            type="button"
                            class="qsort-option ${
                                selected === option.value ? "selected" : ""
                            }"
                            data-value="${option.value}"
                            aria-pressed="${
                                selected === option.value
                            }"
                        >
                            ${option.label}
                        </button>
                    `).join("")}

                </div>

                <div class="qsort-navigation">

                    <button
                        type="button"
                        id="qsort-back"
                        ${currentQuestion === 0 ? "disabled" : ""}
                    >
                        Назад
                    </button>

                    <button
                        type="button"
                        id="qsort-next"
                        ${!selected ? "disabled" : ""}
                    >
                        ${
                            currentQuestion === 59
                                ? "Проверить ответы"
                                : "Следующий вопрос"
                        }
                    </button>

                </div>

                ${complete && currentQuestion < 59 ? '<button type="button" class="swot-secondary assessment-review-return" id="qsort-review-return">К обзору ответов</button>' : ''}

            </section>
        `;

        container.querySelectorAll(".qsort-option")
            .forEach(button => {
                button.addEventListener("click", () => {
                    answers[question.id] = button.dataset.value;

                    renderQuestion();
                });
            });

        container.querySelector("#qsort-back")
            .addEventListener("click", () => {
                if (currentQuestion > 0) {
                    currentQuestion--;
                    renderQuestion();
                }
            });

        container.querySelector("#qsort-next")
            .addEventListener("click", () => {
                if (!answers[question.id]) return;

                if (currentQuestion < 59) {
                    currentQuestion++;
                    renderQuestion();
                } else {
                    showReview();
                }
            });
        container.querySelector("#qsort-review-return")?.addEventListener("click", showReview);
        container.querySelector(".qsort-question h2").focus();
    }

    // ----------------------------------------
    // ЗАВЕРШЕНИЕ ТЕСТА
    // ----------------------------------------

    function allAnswered() {
        return DATA.questions.every(question => Boolean(answers[question.id]));
    }

    function showReview() {
        if (!allAnswered()) {
            currentQuestion = DATA.questions.findIndex(question => !answers[question.id]);
            renderQuestion();
            return;
        }
        updateAssessmentStage('running');
        saveProgress('review');
        const labels = Object.fromEntries(DATA.options.map(option => [option.value, option.label]));
        renderAssessmentReview(container, DATA.questions.map(question => ({
            question: question.text,
            answer: labels[answers[question.id]]
        })), index => {
            currentQuestion = index;
            renderQuestion();
        }, finishTest);
    }

    function finishTest() {
        if (allAnswered()) showResults(saveResult(calculateResults()));
    }

    // ----------------------------------------
    // СТРАНИЦА РЕЗУЛЬТАТОВ
    // ----------------------------------------

    function showResults(result) {
        updateAssessmentStage('results');
        const results = result.results;

        container.innerHTML = `
            <section class="qsort-results">

                <h2>Результаты Q-сортировки</h2>

                <p>
                    Дата прохождения:
                    ${new Date(result.date).toLocaleString("ru-RU")}
                </p>

                <h3>Показатели шести тенденций</h3>

                <div class="qsort-results-list">

                    ${DATA.scales.map(scale => {
                        const item = results[scale.id];

                        return `
                            <div class="qsort-result-item">

                                <div class="qsort-result-heading">
                                    <strong>${scale.name}</strong>
                                    <span>${item.score} / 20</span>
                                </div>

                                <div class="qsort-result-track">
                                    <div
                                        class="qsort-result-fill"
                                        style="width: ${
                                            item.score * 5
                                        }%"
                                    ></div>
                                </div>

                                <p>
                                    Да по своей шкале:
                                    ${item.yesOwn};
                                    Нет по противоположной:
                                    ${item.noOpposite};
                                    Сомневаюсь:
                                    ${item.doubts}.
                                </p>

                            </div>
                        `;
                    }).join("")}

                </div>

                <h3>Сопоставление противоположных тенденций</h3>

                <div class="qsort-conclusion">
                    ${result.conclusion.map(text => `
                        <p>${text}</p>
                    `).join("")}
                </div>

                <h3>Ответы «Сомневаюсь»</h3>

                <div class="qsort-conclusion">
                    ${result.doubtsConclusion.map(text => `
                        <p>${text}</p>
                    `).join("")}
                </div>

                <div class="qsort-disclaimer">
                    Результаты отражают ответы участника
                    по данной методике и не являются диагнозом.
                    Интерпретация требует учёта контекста
                    и других личностных особенностей.
                </div>

                <div class="qsort-actions">
                    <button type="button" id="qsort-new-test">
                        Пройти повторно
                    </button>

                    <button type="button" id="qsort-export">
                        Скачать результаты (PDF)
                    </button>
                </div>

            </section>
        `;

        container.querySelector("#qsort-new-test")
            .addEventListener("click", () => {
                answers = {};
                currentQuestion = 0;
                showStart();
            });

        container.querySelector("#qsort-export")
            .addEventListener("click", event => {
                AssessmentPdf.run(event.currentTarget, () => exportResult(result));
            });
    }

    // ----------------------------------------
    // ВЫГРУЗКА РЕЗУЛЬТАТОВ В PDF
    // ----------------------------------------

    function exportResult(result) {
        const content = [
            { text: "Показатели шести тенденций", style: "section" },
            ...DATA.scales.map(({ id, name }) => {
                const { score, yesOwn, noOpposite, doubts } = result.results[id];
                return {
                    stack: [
                        { text: `${name} — ${score} из 20`, bold: true },
                        { text: `Да по своей шкале — ${yesOwn}. Нет по противоположной — ${noOpposite}. Сомневаюсь — ${doubts}.`, style: "detail" }
                    ]
                };
            }),
            { text: "Сопоставление противоположных тенденций", style: "section" },
            ...result.conclusion.map(text => ({ text, margin: [0, 0, 0, 8] })),
            { text: "Ответы «Сомневаюсь»", style: "section" },
            ...result.doubtsConclusion.map(text => ({ text, margin: [0, 0, 0, 8] })),
            { text: "Результаты отражают ответы участника по данной методике и не являются диагнозом.", style: "detail" }
        ];
        return AssessmentPdf.download("Результаты Q-сортировки", result.date, content, "qsort-results.pdf");
    }

    // ----------------------------------------
    // ЗАПУСК ТЕСТА
    // ----------------------------------------

    function init(containerId = "qsort-app", onStageChange = () => {}, draft) {
        container = document.getElementById(containerId);

        if (!container) {
            console.error(
                `Не найден HTML-элемент #${containerId}`
            );
            return;
        }

        updateAssessmentStage = onStageChange;
        const saved = draft || getDraft();
        answers = saved?.answers ?? {};
        currentQuestion = saved?.currentQuestion ?? 0;
        if (!draft) showStart();
        else if (draft.stage === 'review') showReview();
        else renderQuestion();
    }

    // ----------------------------------------
    // ПУБЛИЧНЫЕ ФУНКЦИИ
    // ----------------------------------------

    window.QSORT = {
        init,
        getDraft,
        discardProgress,

        calculateResults,

        getHistory: function () {
            try {
                return JSON.parse(
                    localStorage.getItem(STORAGE_KEY) || "[]"
                );
            } catch (error) {
                return [];
            }
        },

        getResultById: function (id) {
            return this.getHistory().find(item => item.id === id);
        }
    };

})();
