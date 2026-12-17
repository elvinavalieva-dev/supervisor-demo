(function () {
    const specialists = {
        anna: {
            name: 'Анна Петрова',
            empathyDate: '2026-12-08',
            empathy: [5, 6, 4, 5, 5, 4],
            qsortDate: '2026-12-10',
            qsort: { dependence: 7, independence: 11, sociability: 15, unsociability: 4, struggle: 6, avoidance: 11 },
            summary: 'В тесте Бойко самый высокий балл у эмоционального канала (6 из 6). В Q-сортировке общительность выше необщительности (15 и 4 балла).'
        },
        irina: {
            name: 'Ирина Соколова',
            empathyDate: '2026-12-09',
            empathy: [6, 4, 4, 4, 5, 4],
            qsortDate: '2026-12-12',
            qsort: { dependence: 5, independence: 14, sociability: 9, unsociability: 8, struggle: 12, avoidance: 7 },
            summary: 'В тесте Бойко самый высокий балл у рационального канала (6 из 6). В Q-сортировке независимость выше зависимости (14 и 5 баллов), а показатели общительности близки (9 и 8 баллов).'
        },
        maria: {
            name: 'Мария Волкова',
            empathyDate: '2026-12-11',
            empathy: [5, 6, 5, 5, 6, 5],
            qsortDate: '2026-12-14',
            qsort: { dependence: 11, independence: 7, sociability: 16, unsociability: 3, struggle: 5, avoidance: 12 },
            summary: 'В тесте Бойко эмоциональный канал и проникающая способность получили по 6 из 6. В Q-сортировке общительность выше необщительности (16 и 3 балла), а избегание «борьбы» выше её принятия (12 и 5 баллов).'
        }
    };

    const select = document.getElementById('supervisor-specialist');
    const summary = document.getElementById('supervisor-report-summary');
    const empathyScores = document.getElementById('supervisor-empathy-scores');
    const qsortScores = document.getElementById('supervisor-qsort-scores');
    const dateFormat = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC' });

    for (const [id, specialist] of Object.entries(specialists)) {
        select.add(new Option(specialist.name, id));
    }

    function renderScores(body, testName, date, scores) {
        const group = document.createElement('tr');
        group.className = 'supervisor-score-group';
        const heading = document.createElement('th');
        heading.scope = 'rowgroup';
        heading.colSpan = 2;
        const time = document.createElement('time');
        time.dateTime = date;
        time.textContent = dateFormat.format(new Date(date));
        heading.append(testName, ' ', time);
        group.append(heading);

        const rows = scores.map(({ name, score, maximum, total }) => {
            const row = document.createElement('tr');
            row.classList.toggle('supervisor-score-total', Boolean(total));
            const label = document.createElement('th');
            label.scope = 'row';
            label.textContent = name;
            const value = document.createElement('td');
            value.textContent = `${score} из ${maximum}`;
            row.append(label, value);
            return row;
        });
        body.replaceChildren(group, ...rows);
    }

    function updateReport() {
        const specialist = specialists[select.value];
        const empathy = empathyScaleNames.map((name, index) => ({
            name, score: specialist.empathy[index], maximum: keys[index].length
        }));
        empathy.push({
            name: 'Общая эмпатия',
            score: specialist.empathy.reduce((sum, score) => sum + score, 0),
            maximum: empathyStepsData.length,
            total: true
        });
        const qsort = window.QSORT_DATA.scales.map(({ id, name }) => ({
            name, score: specialist.qsort[id], maximum: 20
        }));
        renderScores(empathyScores, 'Эмпатия (В.В. Бойко)', specialist.empathyDate, empathy);
        renderScores(qsortScores, 'Q-сортировка', specialist.qsortDate, qsort);
        summary.textContent = specialist.summary;
    }

    select.addEventListener('change', updateReport);
    updateReport();
})();
