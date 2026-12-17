const AssessmentPdf = (() => {
    let library;

    function loadScript(source) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = source;
            script.onload = resolve;
            script.onerror = () => {
                script.remove();
                reject(new Error(`Не удалось загрузить ${source}`));
            };
            document.head.append(script);
        });
    }

    function loadLibrary() {
        if (!library) {
            library = (window.pdfMake ? Promise.resolve() : loadScript('js/vendor/pdfmake/pdfmake.min.js'))
                .then(() => loadScript('js/vendor/pdfmake/vfs_fonts.js'))
                .catch(error => {
                    library = undefined;
                    throw error;
                });
        }
        return library;
    }

    async function download(title, date, content, filename) {
        await loadLibrary();
        const pdf = window.pdfMake.createPdf({
            info: { title },
            pageSize: 'A4',
            pageMargins: [44, 44, 44, 48],
            defaultStyle: { fontSize: 11, lineHeight: 1.25, color: '#182b24' },
            styles: {
                title: { fontSize: 24, bold: true, color: '#285f53', margin: [0, 0, 0, 8] },
                section: { fontSize: 15, bold: true, margin: [0, 16, 0, 7] },
                detail: { fontSize: 10, color: '#486258', margin: [0, 0, 0, 8] }
            },
            footer: (page, pages) => ({
                text: `${page} / ${pages}`, alignment: 'center', color: '#486258', fontSize: 9
            }),
            content: [
                { text: title, style: 'title' },
                { text: `Дата прохождения — ${new Date(date).toLocaleString('ru-RU')}`, style: 'detail' },
                ...content
            ]
        });
        const url = URL.createObjectURL(await pdf.getBlob());
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function imageData(source) {
        return fetch(source).then(response => {
            if (!response.ok) throw new Error(`Не удалось загрузить карточку ${source}`);
            return response.blob();
        }).then(blob => new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        }));
    }

    async function run(button, createReport) {
        button.disabled = true;
        const label = button.textContent;
        button.textContent = 'Готовим PDF…';
        try {
            await createReport();
        } catch (error) {
            console.error(error);
            window.alert('Не удалось подготовить PDF. Попробуйте скачать результаты ещё раз.');
        } finally {
            button.textContent = label;
            button.disabled = false;
        }
    }

    return { download, imageData, run };
})();
