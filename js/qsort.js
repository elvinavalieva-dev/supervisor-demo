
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

    // ----------------------------------------
    // СОХРАНЕНИЕ ТЕКУЩЕГО ПРОХОЖДЕНИЯ
    // ----------------------------------------

    function saveProgress() {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify({
            answers,
            currentQuestion
        }));
    }

    function loadProgress() {
        try {
            const saved = localStorage.getItem(PROGRESS_KEY);

            if (saved) {
                const parsed = JSON.parse(saved);

                if (
                    parsed.answers &&
                    typeof parsed.answers === "object"
                ) {
                    answers = parsed.answers;
                    currentQuestion = Math.min(
                        Math.max(0, parsed.currentQuestion || 0),
                        DATA.questions.length - 1
                    );
                }
            }
        } catch (error) {
            console.error("Ошибка загрузки прохождения:", error);
        }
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
                if (Object.keys(answers).length === 60) {
                    currentQuestion = 0;
                    showResults(saveResult(calculateResults()));
                    return;
                }

                renderQuestion();
            });
    }

    // ----------------------------------------
    // ОТОБРАЖЕНИЕ ВОПРОСА
    // ----------------------------------------

    function renderQuestion() {
        const question = DATA.questions[currentQuestion];
        const selected = answers[question.id] || "";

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
                    <h2>${question.text}</h2>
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
                                ? "Завершить тест"
                                : "Следующий вопрос"
                        }
                    </button>

                </div>

                <p class="qsort-warning" id="qsort-warning"></p>

            </section>
        `;

        container.querySelectorAll(".qsort-option")
            .forEach(button => {
                button.addEventListener("click", () => {
                    answers[question.id] = button.dataset.value;

                    saveProgress();
                    renderQuestion();
                });
            });

        container.querySelector("#qsort-back")
            .addEventListener("click", () => {
                if (currentQuestion > 0) {
                    currentQuestion--;
                    saveProgress();
                    renderQuestion();
                }
            });

        container.querySelector("#qsort-next")
            .addEventListener("click", () => {
                if (!answers[question.id]) return;

                if (currentQuestion < 59) {
                    currentQuestion++;
                    saveProgress();
                    renderQuestion();
                } else {
                    finishTest();
                }
            });
    }

    // ----------------------------------------
    // ЗАВЕРШЕНИЕ ТЕСТА
    // ----------------------------------------

    function finishTest() {
        const unanswered = DATA.questions.filter(
            question => !answers[question.id]
        );

        if (unanswered.length > 0) {
            const warning = container.querySelector("#qsort-warning");

            if (warning) {
                warning.textContent =
                    "Вы ответили не на все утверждения.";
            }

            return;
        }

        const results = calculateResults();
        const completedResult = saveResult(results);

        showResults(completedResult);
    }

    // ----------------------------------------
    // СТРАНИЦА РЕЗУЛЬТАТОВ
    // ----------------------------------------

    function showResults(result) {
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
                        Скачать результаты
                    </button>
                </div>

            </section>
        `;

        container.querySelector("#qsort-new-test")
            .addEventListener("click", () => {
                answers = {};
                currentQuestion = 0;
                saveProgress();
                showStart();
            });

        container.querySelector("#qsort-export")
            .addEventListener("click", () => {
                exportResult(result);
            });
    }

    // ----------------------------------------
    // ВЫГРУЗКА РЕЗУЛЬТАТОВ В JSON
    // ----------------------------------------

    function exportResult(result) {
        const blob = new Blob(
            [JSON.stringify(result, null, 2)],
            { type: "application/json;charset=utf-8" }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "qsort-results.json";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);
    }

    // ----------------------------------------
    // ЗАПУСК ТЕСТА
    // ----------------------------------------

    function init(containerId = "qsort-app") {
        container = document.getElementById(containerId);

        if (!container) {
            console.error(
                `Не найден HTML-элемент #${containerId}`
            );
            return;
        }

        loadProgress();

        if (Object.keys(answers).length === 60) {
            showStart();
        } else {
            showStart();
        }
    }

    // ----------------------------------------
    // ПУБЛИЧНЫЕ ФУНКЦИИ
    // ----------------------------------------

    window.QSORT = {
        init,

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
