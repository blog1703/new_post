// Инициализация редактора EasyMDE
const easyMDE = new EasyMDE({
    element: document.getElementById('content'),
    spellChecker: false,
    placeholder: '## Введение\n\nКоротко опишите задачу и результат...\n\n> Совет: главный заголовок # писать не нужно — Astro подставит его из поля title.\n\n## Пошаговая инструкция\n\n1. Первый шаг\n2. Второй шаг\n\n```bash\necho "Пример команды"\n```\n',
    toolbar: [
        'bold', 'italic', 'heading', '|',
        'code', 'quote', 'unordered-list', 'ordered-list', 'table', '|',
        'link', 'image', '|',
        'preview', 'side-by-side', 'fullscreen'
    ],
    status: false,
    renderingConfig: {
        codeSyntaxHighlighting: false,
    },
    parsingConfig: {
        strikethrough: true,
    }
});

document.addEventListener('DOMContentLoaded', function () {
    // ===== ДАТА ПО УМОЛЧАНИЮ (МСК, YYYY-MM-DD) =====
    const pubDateInput = document.getElementById('pubDate');
    if (pubDateInput && !pubDateInput.value) {
        const now = new Date();
        const mskTime = new Date(now.getTime() + 3 * 60 * 60 * 1000);
        pubDateInput.value = mskTime.toISOString().slice(0, 10);
    }

    // ===== АВТОГЕНЕРАЦИЯ SLUG ИЗ ЗАГОЛОВКА =====
    const titleInput = document.getElementById('title');
    const slugInput = document.getElementById('slug');
    let slugManuallyEdited = false;

    if (slugInput) {
        slugInput.addEventListener('input', () => {
            slugManuallyEdited = slugInput.value.trim() !== '';
        });
    }

    if (titleInput && slugInput) {
        titleInput.addEventListener('input', () => {
            if (!slugManuallyEdited) {
                slugInput.value = transliterate(titleInput.value.trim());
            }
        });
    }

    // ===== ЛОГИКА КАТЕГОРИЙ =====
    const catButtons = document.querySelectorAll('.cat-btn');
    const categoryHidden = document.getElementById('categoryValue');
    const currentDisplaySpan = document.querySelector('#currentCategoryDisplay strong');

    function setActiveCategory(categoryName) {
        categoryHidden.value = categoryName;
        if (currentDisplaySpan) currentDisplaySpan.textContent = categoryName;

        catButtons.forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-cat') === categoryName);
        });
    }

    if (catButtons.length > 0) {
        catButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                setActiveCategory(btn.getAttribute('data-cat'));
            });
        });

        setActiveCategory('Гайды и кейсы');
    }

    // ===== ЛОГИКА ЧЕРНОВИКА (DRAFT) =====
    const draftBtns = document.querySelectorAll('.featured-btn');
    const draftHidden = document.getElementById('draftValue');

    function setActiveDraft(value) {
        draftHidden.value = value;
        draftBtns.forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-draft') === value);
        });
    }

    if (draftBtns.length > 0 && draftHidden) {
        draftBtns.forEach((btn) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                setActiveDraft(btn.getAttribute('data-draft'));
            });
        });

        setActiveDraft('false');
    }

    // ===== ПАРСИНГ ТЕГОВ =====
    function parseTags(tagsString) {
        if (!tagsString || tagsString.trim() === '') return [];
        const unique = new Set(
            tagsString
                .split(',')
                .map((tag) => tag.trim())
                .filter((tag) => tag !== '')
        );
        return Array.from(unique);
    }

    // ===== НОРМАЛИЗАЦИЯ ПУТИ К КАРТИНКЕ =====
    function normalizeImagePath(rawPath) {
        if (!rawPath) return '';
        if (rawPath.startsWith('/') || rawPath.startsWith('http://') || rawPath.startsWith('https://')) {
            return rawPath;
        }
        return '/images/' + rawPath.replace(/^\.?\//, '');
    }

    // ===== КНОПКА СКАЧИВАНИЯ =====
    const downloadBtn = document.getElementById('downloadBtn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', function () {
            const title = titleInput.value.trim();
            const rawSlug = slugInput.value.trim();
            const category = categoryHidden.value;
            const description = document.getElementById('description').value.trim();
            const pubDate = pubDateInput.value.trim();
            const image = normalizeImagePath(document.getElementById('image').value.trim());
            const imageAlt = document.getElementById('imageAlt').value.trim();
            const draft = draftHidden.value;
            const tags = parseTags(document.getElementById('tags').value);
            const content = easyMDE.value().trim();

            if (!title) {
                alert('❌ Введите заголовок статьи!');
                return;
            }
            if (!description) {
                alert('❌ Заполните краткое описание (поле обязательно в схеме Astro)!');
                return;
            }
            if (!/^\d{4}-\d{2}-\d{2}$/.test(pubDate)) {
                alert('❌ Укажите дату в формате ГГГГ-ММ-ДД (например, 2026-12-31)!');
                return;
            }
            if (!content) {
                alert('❌ Напишите текст статьи!');
                return;
            }

            const slug = transliterate(rawSlug || title);

            // Сборка frontmatter под src/content.config.ts
            let fileContent = '---\n';
            fileContent += `title: "${escapeYaml(title)}"\n`;
            fileContent += `description: "${escapeYaml(description)}"\n`;
            fileContent += `pubDate: ${pubDate}\n`;
            fileContent += `category: "${escapeYaml(category)}"\n`;

            if (image) {
                fileContent += `image: "${escapeYaml(image)}"\n`;
                if (imageAlt) {
                    fileContent += `imageAlt: "${escapeYaml(imageAlt)}"\n`;
                }
            }

            if (tags.length > 0) {
                fileContent += 'tags:\n';
                tags.forEach((tag) => {
                    fileContent += `  - "${escapeYaml(tag)}"\n`;
                });
            } else {
                fileContent += 'tags: []\n';
            }

            fileContent += `draft: ${draft}\n`;
            fileContent += '---\n\n';
            fileContent += content + '\n';

            try {
                const blob = new Blob([fileContent], { type: 'text/markdown;charset=utf-8' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = `${slug}.md`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);

                const statusText = draft === 'true' ? '📝 Черновик' : '✅ К публикации';
                const tagsText = tags.length > 0 ? `\n🏷️ Теги: ${tags.join(', ')}` : '';
                alert(
                    `✅ Статья "${title}" сохранена!\n` +
                    `📁 Файл: ${slug}.md\n` +
                    `📂 Рубрика: ${category}\n` +
                    `${statusText}${tagsText}`
                );
            } catch (error) {
                console.error('Ошибка при скачивании:', error);
                alert('❌ Ошибка при сохранении файла: ' + error.message);
            }
        });
    }
});

// Транслитерация в чистый URL slug
function transliterate(word) {
    if (!word) return 'post';
    const map = {
        'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i',
        'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
        'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '',
        'э': 'e', 'ю': 'yu', 'я': 'ya'
    };

    const lower = word.toLowerCase();
    let result = '';
    for (let i = 0; i < lower.length; i++) {
        result += map[lower[i]] !== undefined ? map[lower[i]] : lower[i];
    }

    return result
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '') || 'post';
}

// Экранирование кавычек и слэшей для YAML
function escapeYaml(str) {
    if (!str) return '';
    return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}
