// Инициализация редактора
const easyMDE = new EasyMDE({
    element: document.getElementById('content'),
    spellChecker: false,
    placeholder: '## 1. Введение\n\nВведите текст вашей статьи...\n\n> 💡 Совет: Используйте заголовки для структуры\n\n## 2. Основная часть\n\n- Первый пункт\n- Второй пункт\n- Третий пункт\n\n## 3. Пример таблицы\n\n| Параметр | Значение |\n|----------|----------|\n| Пример 1 | Текст    |\n| Пример 2 | Текст    |',
    toolbar: [
        'bold', 'italic', 'heading', '|',
        'unordered-list', 'ordered-list', '|',
        'quote', 'link', 'image', '|',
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

// Ждём полной загрузки DOM
document.addEventListener('DOMContentLoaded', function() {
    
    // ===== ЛОГИКА КАТЕГОРИЙ =====
    const catButtons = document.querySelectorAll('.cat-btn');
    const customInput = document.getElementById('customCategoryInput');
    const setCustomBtn = document.getElementById('setCustomCategoryBtn');
    const categoryHidden = document.getElementById('categoryValue');
    const currentDisplaySpan = document.querySelector('#currentCategoryDisplay strong');
    
    if (catButtons.length > 0) {
        function setActiveCategory(categoryName) {
            categoryHidden.value = categoryName;
            currentDisplaySpan.textContent = categoryName;
            
            catButtons.forEach(btn => btn.classList.remove('active'));
            
            let found = false;
            catButtons.forEach(btn => {
                if (btn.getAttribute('data-cat') === categoryName) {
                    btn.classList.add('active');
                    found = true;
                }
            });
            
            customInput.value = '';
        }
        
        catButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                setActiveCategory(btn.getAttribute('data-cat'));
            });
        });
        
        if (setCustomBtn) {
            setCustomBtn.addEventListener('click', () => {
                let customCat = customInput.value.trim();
                if (customCat === "") {
                    alert("Введите название своей категории!");
                    return;
                }
                setActiveCategory(customCat);
            });
        }
        
        if (customInput) {
            customInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    setCustomBtn.click();
                }
            });
        }
        
        // Устанавливаем категорию по умолчанию
        const defaultBtn = document.querySelector('.cat-btn[data-cat="Статьи"]');
        if (defaultBtn) defaultBtn.click();
    }
    
    // ===== ЛОГИКА FEATURED =====
    const featuredBtns = document.querySelectorAll('.featured-btn');
    const featuredHidden = document.getElementById('featuredValue');
    
    if (featuredBtns.length > 0 && featuredHidden) {
        function setActiveFeatured(value) {
            featuredHidden.value = value;
            featuredBtns.forEach(btn => {
                if (btn.getAttribute('data-featured') === value) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
            console.log('Featured set to:', value); // Для отладки
        }
        
        featuredBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const value = btn.getAttribute('data-featured');
                setActiveFeatured(value);
            });
        });
        
        // Устанавливаем featured по умолчанию (false)
        setActiveFeatured('false');
    } else {
        console.log('Featured buttons not found!');
    }
    
    // ===== КНОПКА СКАЧИВАНИЯ =====
    const downloadBtn = document.getElementById('downloadBtn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', function() {
            const title = document.getElementById('title').value.trim();
            const category = document.getElementById('categoryValue').value;
            const description = document.getElementById('description').value.trim();
            const image = document.getElementById('image').value.trim();
            const featured = document.getElementById('featuredValue').value;
            const content = easyMDE.value();
            
            if (!title) { alert('❌ Введите заголовок!'); return; }
            if (!content) { alert('❌ Напишите текст!'); return; }
            
            // Московское время
            const now = new Date();
            const mskTime = new Date(now.getTime() + (3 * 60 * 60 * 1000));
            const dateTime = mskTime.toISOString().replace(/\.\d{3}Z$/, '+03:00');
            
            const slug = transliterate(title);
            const keywords = generateKeywords(title, category);
            const readingTime = Math.max(1, Math.ceil(content.split(/\s+/).length / 200));
            
            // Сборка файла
            let fileContent = '';
            
            fileContent += '---\n';
            fileContent += 'title: "' + escapeJson(title) + '"\n';
            fileContent += 'date: "' + dateTime + '"\n';
            fileContent += 'category: "' + escapeJson(category) + '"\n';
            fileContent += 'description: "' + escapeJson(description) + '"\n';
            if (image) {
                fileContent += 'image: "/images/' + escapeJson(image) + '"\n';
            }
            fileContent += 'featured: ' + featured + '\n';
            fileContent += 'layout: layout.njk\n';
            fileContent += 'keywords: "' + keywords + '"\n';
            fileContent += 'author: "Угол Дома"\n';
            fileContent += 'robots: "index, follow"\n';
            fileContent += 'readingTime: "' + readingTime + '"\n';
            fileContent += '---\n\n';
            
            fileContent += content + '\n';
            
            // Скачивание
            try {
                const blob = new Blob([fileContent], { type: 'text/markdown' });
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = slug + '.md';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(link.href);
                
                const featuredText = featured === 'true' ? '⭐ Рекомендуемая' : '📄 Обычная';
                alert('✅ Статья "' + title + '" сохранена!\n📁 Файл: ' + slug + '.md\n📂 Категория: ' + category + '\n' + featuredText);
            } catch (error) {
                console.error('Ошибка при скачивании:', error);
                alert('❌ Ошибка при сохранении файла: ' + error.message);
            }
        });
    } else {
        console.log('Download button not found!');
    }
});

// Транслитерация
function transliterate(word) {
    if (!word) return 'statya';
    const map = {
        'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','з':'z','и':'i',
        'й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t',
        'у':'u','ф':'f','х':'h','ц':'ts','ч':'ch','ш':'sh','щ':'sch','ъ':'','ы':'y','ь':'',
        'э':'e','ю':'yu','я':'ya','А':'A','Б':'B','В':'V','Г':'G','Д':'D','Е':'E','Ё':'E',
        'Ж':'Zh','З':'Z','И':'I','Й':'Y','К':'K','Л':'L','М':'M','Н':'N','О':'O','П':'P',
        'Р':'R','С':'S','Т':'T','У':'U','Ф':'F','Х':'H','Ц':'Ts','Ч':'Ch','Ш':'Sh','Щ':'Sch',
        'Ъ':'','Ы':'Y','Ь':'','Э':'E','Ю':'Yu','Я':'Ya'
    };
    let result = '';
    for (let i = 0; i < word.length; i++) {
        result += map[word[i]] || word[i];
    }
    result = result.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    return result || 'statya';
}

// Генерация ключевых слов
function generateKeywords(title, category) {
    const words = title.split(' ');
    const keywords = [...words, category, 'статья', 'руководство', 'обучение', 'туториал'];
    const unique = [];
    for (let i = 0; i < keywords.length; i++) {
        if (unique.indexOf(keywords[i]) === -1 && keywords[i].length > 2) {
            unique.push(keywords[i]);
        }
    }
    return unique.slice(0, 8).join(', ');
}

// Экранирование для JSON
function escapeJson(str) {
    if (!str) return '';
    return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}
