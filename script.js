// Обрав Vue 3, оскільки він підтримує реактивний стан та властивості для автоматичного обчислення
// результату конвертації без додаткової кнопки.
console.log('script.js підключено')
const homeTemplate = document.getElementById('page-content').innerHTML;

let homeApp = null;
let homeVm = null;
// Назва, версія та назва сховища даних
const DB_NAME = 'CurrencyConverterDB';
const DB_VERSION = 1;
const STORE_NAME = 'history';
const { createApp } = Vue;
// Функцію renderRates() видалено.
// Відображення курсів валют тепер виконується через директиву v-for.
// Компонент форми конвертації
const ConverterForm = {
    props: ['rates', 'saveConversion'],

    data() {
        return {
            amount: 100,
            fromUnit: 'USD',
            toUnit: 'EUR'
        };
    },
    emits: ['convert'],
    // Автоматичне обчислення результату
    computed: {
        result() {
            if (
                !Number.isFinite(this.amount) ||
                this.amount <= 0
            ) {
                return 0;
            }

            const rate =
                this.rates[this.toUnit] /
                this.rates[this.fromUnit];

            return this.amount * rate;
        }
    },
    methods: {
        swapUnits() {
            const temp = this.fromUnit;
            this.fromUnit = this.toUnit;
            this.toUnit = temp;
        },
        submitConversion() {
            if (
                !Number.isFinite(this.amount) ||
                this.amount <= 0
            ) {
                return;
            }

            const conversion = {
                amount: this.amount,
                from: this.fromUnit,
                to: this.toUnit,
                result: this.result
            };

            this.$emit('convert', conversion);

        }
    },

    template: `
        <div>
            <h3>Конвертер валют</h3>

            <label>Сума:</label>
            <input
                type="number"
                v-model.number="amount"
                min="0.01"
                step="any"
            >

            <label>З:</label>
            <select v-model="fromUnit">
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="UAH">UAH</option>
            </select>
            
            <label>У:</label>
            <select v-model="toUnit">
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="UAH">UAH</option>
            </select>
            <label></label>
            <button type="button" @click="swapUnits">
                Поміняти місцями
            </button>
            <p>
                Результат:
                {{ result.toFixed(2) }} {{ toUnit }}
            </p>

            <button type="button" @click="submitConversion">
                Конвертація
            </button>
        </div>
    `
};
const RatesList = {
    props: ['rates', 'selectedId', 'saveConversion'],

    emits: ['select'],

    computed: {
        rateItems() {
            return [
                {
                    id: 1,
                    base: 'USD',
                    quote: 'EUR',
                    rate: this.rates.EUR / this.rates.USD
                },
                {
                    id: 2,
                    base: 'USD',
                    quote: 'UAH',
                    rate: this.rates.UAH / this.rates.USD
                },
                {
                    id: 3,
                    base: 'EUR',
                    quote: 'UAH',
                    rate: this.rates.UAH / this.rates.EUR
                }
            ];
        }
    },

    template: `
        <ul>
            <li
                v-for="item in rateItems"
                :key="item.id"
                @click="$emit('select', item.id)"
                :class="{ 'big-rate': item.id === selectedId }"
                style="cursor: pointer"
            >
                {{ item.base }} → {{ item.quote }}:
                {{ item.rate.toFixed(2) }}
            </li>
        </ul>
    `
};

const HomePage = {
    components: {
        ConverterForm,
        RatesList
    },

    props: ['parent'],

    data() {
        return {
            amount: 100
        };
    },

    computed: {
        rates() {
            return this.parent.rates;
        },
        history() {
            return this.parent.history;
        },
        selectedRateId() {
            return this.parent.selectedRateId;
        },
        loading() {
            return this.parent.loading;
        },
        error() {
            return this.parent.error;
        },
        storageError() {
            return this.parent.storageError;
        },
        historyCount() {
            return this.parent.historyCount;
        }
    },

    methods: {
        addConversion(conversion) {
            this.parent.addConversion(conversion);
        },
        editConversion(item) {
            this.parent.editConversion(item);
        },
        removeConversion(id) {
            this.parent.removeConversion(id);
        },
        animateHistoryChart() {
            this.parent.animateHistoryChart();
        },
        stopHistoryChart() {
            this.parent.stopHistoryChart();
        },
        loadData() {
            this.parent.loadData();
        },
        selectRate(id) {
            this.parent.selectRate(id);
        }
    },

    template: homeTemplate
};
// Таблиця маршрутів
const routes = [
    {
        path: '/',
        view: 'renderConverter'
    },
    {
        path: '/history',
        view: 'renderHistory'
    },
    {
        path: '/history/:id',
        view: 'renderHistoryDetails'
    }
];

function matchRoute(path) {
    for (const route of routes) {
        const routeParts = route.path.split('/');
        const pathParts = path.split('/');
        if (routeParts.length !== pathParts.length) {
            continue;
        }
        const params = {};
        let matched = true;
        for (let i = 0; i < routeParts.length; i++) {
            if (routeParts[i].startsWith(':')) {
                const paramName = routeParts[i].slice(1);
                params[paramName] = pathParts[i];
            } else if (routeParts[i] !== pathParts[i]) {
                matched = false;
                break;
            }
        }
        if (matched) {
            return {
                route,
                params
            };
        }
    }
    return null;
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-link]');

    if (!link) return;

    event.preventDefault();

    window.location.hash = link.getAttribute('href').substring(1);
});

// Обробка зміни маршруту
window.addEventListener('hashchange', () => {
    vm.renderPage();
});

const STORAGE_KEY = 'conversionHistory';

function saveToLocalStorage(items) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(items)
        );
    } catch (error) {
        console.error(
            'Помилка збереження localStorage:',
            error
        );
    }
}

function loadFromLocalStorage() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);

        return data ? JSON.parse(data) : [];

    } catch (error) {
        console.error(
            'Помилка читання localStorage:',
            error
        );

        return [];
    }
}
// Відкриття бази даних
function openDB() {
    return new Promise((resolve, reject) => {

        const request = indexedDB.open(
            DB_NAME,
            DB_VERSION
        );

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            if (!db.objectStoreNames.contains('history')) {
                db.createObjectStore('history', {
                    keyPath: 'id',
                    autoIncrement: true
                });
            }
        };

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };

    });
}
// Додавання нового запису
function addItem(db, item) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            STORE_NAME,
            'readwrite'
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.add(item);

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}
// Редагування запису
function updateItem(db, item) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            STORE_NAME,
            'readwrite'
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.put(item);

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}
// Отримання всіх записів
function getAllItems(db) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            STORE_NAME,
            'readonly'
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.getAll();

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}
// Видалення запису
function deleteItem(db, id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(
            STORE_NAME,
            'readwrite'
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.delete(id);

        request.onsuccess = () => {
            resolve();
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}
// Міграція з localStorage в IndexedDB
const MIGRATION_KEY = 'indexedDBMigrationDone';
async function migrateData(db) {

    if (localStorage.getItem(MIGRATION_KEY) === 'true') {
        return;
    }

    const existingItems = await getAllItems(db);

    if (existingItems.length === 0) {

        const oldItems = loadFromLocalStorage();

        for (const item of oldItems) {

            const { id, ...newItem } = item;

            await addItem(db, newItem);
        }
    }

    localStorage.setItem(MIGRATION_KEY, 'true');

    console.log('Міграцію завершено');
}

const appInstance = createApp({
    components: {
        ConverterForm,
        RatesList
    },

    data() {
        return {
            rates: {
                USD: 1,
                EUR: 0.92,
                UAH: 41.5
            },

            history: [],
            selectedRateId: null,
            loading: false,
            error: '',
            storageError: '',
            db: null,
            canvas: null,
            ctx: null,
            animationFrameId: null,
            homeHTML: '',
        };
    },

    computed: {
        historyCount() {
            return this.history.length;
        }
    },

    methods: {
        async renderPage() {
            const path = window.location.hash.slice(1) || '/';
            const matched = matchRoute(path);

            const app = document.getElementById('page-content');

            if (!matched) {
                app.innerHTML = `
            <h2>Сторінку не знайдено</h2>
            <a href="#/" data-link class="back-home">Повернутися на головну</a>
        `;
                return;
            }

            if (matched.route.view === 'renderConverter') {
                this.renderConverter();
                return;
            }
            // Тепер використовує textContent
            if (matched.route.view === 'renderHistory') {
                if (!this.db) {
                    app.textContent = 'База даних ще завантажується.';
                    return;
                }

                if (homeApp) {
                    homeApp.unmount();
                    homeApp = null;
                }

                const items = await getAllItems(this.db);

                app.replaceChildren();

                const heading = document.createElement('h2');
                heading.textContent = 'Історія конвертацій';
                app.appendChild(heading);

                const list = document.createElement('ul');

                items.forEach(item => {
                    const li = document.createElement('li');

                    const conversionText = document.createElement('span');

                    conversionText.textContent =
                        `${item.amount} ${item.from} → ` +
                        `${Number(item.result).toFixed(2)} ${item.to} `;

                    li.appendChild(conversionText);

                    const link = document.createElement('a');

                    link.href = `#/history/${Number(item.id)}`;
                    link.dataset.link = '';
                    link.className = 'back-home';
                    link.textContent = 'Детальніше';

                    li.appendChild(link);
                    list.appendChild(li);
                });

                app.appendChild(list);

                const backLink = document.createElement('a');

                backLink.href = '#/';
                backLink.dataset.link = '';
                backLink.className = 'back-home';
                backLink.textContent = 'Повернутися на головну';

                app.appendChild(backLink);

                return;
            }

            if (matched.route.view === 'renderHistoryDetails') {
                if (homeApp) {
                    homeApp.unmount();
                    homeApp = null;
                }

                if (!this.db) {
                    app.innerHTML = '<p>База даних ще завантажується.</p>';
                    return;
                }

                await this.showHistoryDetails(matched.params.id);
            }
        },

        renderConverter() {
            const container = document.getElementById('page-content');

            if (homeApp) {
                homeApp.unmount();
                homeApp = null;
            }

            container.innerHTML = homeTemplate;

            homeApp = createApp(HomePage, {
                parent: this
            });

            homeVm = homeApp.mount(container);

            this.canvas = container.querySelector('#history-chart');

            this.ctx = this.canvas
                ? this.canvas.getContext('2d')
                : null;

            this.refreshHistory();
        },




        // Анімація графіка
        animateHistoryChart() {
            if (this.animationFrameId !== null) {
                cancelAnimationFrame(this.animationFrameId);
            }
            const duration = 700;
            const startTime = performance.now();
            const animate = (currentTime) => {
                const elapsed = currentTime - startTime;

                const progress = Math.min(elapsed / duration, 1);

                const easedProgress =
                    1 - Math.pow(1 - progress, 3);

                this.drawHistoryChart(easedProgress);

                if (progress < 1) {
                    this.animationFrameId =
                        requestAnimationFrame(animate);
                } else {
                    this.animationFrameId = null;
                }
            };
            this.animationFrameId =
                requestAnimationFrame(animate);
        },

        async initializeHistory() {
            try {
                this.db = await openDB();

                await migrateData(this.db);

                await this.refreshHistory();

                this.storageError = '';

                this.renderPage();

            } catch (error) {
                console.error('Помилка IndexedDB:', error);

                this.storageError =
                    'Не вдалося відкрити базу даних.';

                this.history = loadFromLocalStorage()
                    .sort((a, b) => b.timestamp - a.timestamp)
                    .slice(0, 10);
            }
        },
        selectRate(id) {
            this.selectedRateId = id;
        },

        async addConversion(conversion) {
            try {
                if (!this.db) {
                    throw new Error('База даних недоступна');
                }

                const newItem = {
                    from: conversion.from,
                    to: conversion.to,
                    amount: conversion.amount,
                    result: conversion.result,
                    timestamp: Date.now()
                };

                await addItem(this.db, newItem);

                await this.refreshHistory();

            } catch (error) {
                console.error('Помилка додавання:', error);

                this.storageError =
                    'Не вдалося зберегти конвертацію.';
            }
        },
        // Тепер використовує textContent
        async showHistoryDetails(id) {
            const items = await getAllItems(this.db);
            const item = items.find(
                record => record.id === Number(id)
            );
            const app = document.getElementById('page-content');
            app.replaceChildren();
            if (!item) {
                const heading = document.createElement('h2');
                heading.textContent = 'Операцію не знайдено';
                app.appendChild(heading);
                return;
            }
            const heading = document.createElement('h2');
            heading.textContent = 'Деталі конвертації';
            const from = document.createElement('p');
            from.textContent = `Звідки: ${item.from}`;
            const to = document.createElement('p');
            to.textContent = `Куди: ${item.to}`;
            const amount = document.createElement('p');
            amount.textContent = `Сума: ${item.amount}`;
            const result = document.createElement('p');
            result.textContent = `Результат: ${Number(item.result).toFixed(2)}`;
            const date = document.createElement('p');
            date.textContent = `Дата: ${new Date(item.timestamp).toLocaleString()}`;
            const backLink = document.createElement('a');
            backLink.href = '#/history';
            backLink.dataset.link = '';
            backLink.className = 'back-home';
            backLink.textContent = 'Назад до історії';
            app.append(heading, from, to, amount, result, date, backLink);
        },
        async editConversion(item) {
            const newAmount = Number(
                prompt('Введіть нову суму:', item.amount)
            );

            if (!Number.isFinite(newAmount) || newAmount <= 0) {
                alert('Введіть правильну суму!');
                return;
            }

            const newFrom = prompt(
                'Введіть початкову валюту (USD, EUR, UAH):',
                item.from
            );

            const newTo = prompt(
                'Введіть кінцеву валюту (USD, EUR, UAH):',
                item.to
            );

            const allowedCurrencies = ['USD', 'EUR', 'UAH'];

            if (
                !allowedCurrencies.includes(newFrom) ||
                !allowedCurrencies.includes(newTo)
            ) {
                alert('Неправильний код валюти!');
                return;
            }

            const newResult =
                newAmount * (this.rates[newTo] / this.rates[newFrom]);

            const updatedItem = {
                ...item,
                amount: newAmount,
                from: newFrom,
                to: newTo,
                result: newResult
            };

            try {
                await updateItem(this.db, updatedItem);

                await this.refreshHistory();

                alert('Запис успішно відредаговано!');

            } catch (error) {
                console.error('Помилка редагування:', error);
                alert('Не вдалося відредагувати запис.');
            }
        },

        async removeConversion(id) {
            await deleteItem(this.db, id);

            await this.refreshHistory();
        },

        async refreshHistory() {
            const items = await getAllItems(this.db);
            items.sort((a, b) => b.timestamp - a.timestamp);
            this.history = items.slice(0, 10);
            this.animateHistoryChart();
        },
        // Побудова графіка
        drawHistoryChart(progress = 1) {
            if (!this.canvas || !this.ctx) {
                return;
            }

            const ctx = this.ctx;

            const width = this.canvas.width;
            const height = this.canvas.height;

            ctx.clearRect(0, 0, width, height);

            const items = this.history
                .slice(0, 7)
                .reverse();

            if (items.length === 0) {
                ctx.fillStyle = '#64748b';
                ctx.font = '16px Arial';
                ctx.textAlign = 'center';

                ctx.fillText(
                    'Історія конвертацій порожня',
                    width / 2,
                    height / 2
                );

                return;
            }

            const padding = 50;

            const chartWidth = width - padding * 2;
            const chartHeight = height - padding * 2;

            const values = items.map(item => item.result);

            const maxValue = Math.max(...values, 0);
            const minValue = Math.min(...values, 0);

            const range = maxValue - minValue || 1;

            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1;

            for (let i = 0; i <= 4; i++) {
                const y = padding + (chartHeight / 4) * i;

                ctx.beginPath();
                ctx.moveTo(padding, y);
                ctx.lineTo(width - padding, y);
                ctx.stroke();
            }

            const points = items.map((item, index) => {
                const x = items.length === 1
                    ? width / 2
                    : padding +
                    (index / (items.length - 1)) * chartWidth;

                const y = height - padding -
                    ((item.result - minValue) / range) * chartHeight;

                return {
                    x,
                    y,
                    value: item.result,
                    currency: item.to
                };
            });

            ctx.beginPath();

            ctx.strokeStyle = '#176b4d';
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            ctx.lineCap = 'round';

            const visibleSegments = (points.length - 1) * progress;

            points.forEach((point, index) => {
                if (index === 0) {
                    ctx.moveTo(point.x, point.y);
                } else if (index <= Math.ceil(visibleSegments)) {
                    const previous = points[index - 1];

                    if (index <= Math.floor(visibleSegments)) {
                        ctx.lineTo(point.x, point.y);
                    } else {
                        const partial =
                            visibleSegments - Math.floor(visibleSegments);

                        ctx.lineTo(
                            previous.x +
                            (point.x - previous.x) * partial,

                            previous.y +
                            (point.y - previous.y) * partial
                        );
                    }
                }
            });

            ctx.stroke();

            points.forEach((point, index) => {
                const visible = index === 0 ||
                    index <= visibleSegments;

                if (!visible) return;

                ctx.beginPath();

                ctx.arc(
                    point.x,
                    point.y,
                    5,
                    0,
                    Math.PI * 2
                );

                ctx.fillStyle = '#176b4d';
                ctx.fill();

                ctx.fillStyle = '#172033';
                ctx.font = '12px Arial';
                ctx.textAlign = 'center';

                ctx.fillText(
                    point.value.toFixed(2) + ' ' + point.currency,
                    point.x,
                    point.y - 12
                );

                ctx.fillStyle = '#64748b';

                ctx.fillText(
                    String(index + 1),
                    point.x,
                    height - 20
                );
            });
        },
        // Зупинка анімації
        stopHistoryChart() {
            if (this.animationFrameId !== null) {
                cancelAnimationFrame(this.animationFrameId);
                this.animationFrameId = null;
            }
            this.drawHistoryChart(1);
        },

        async loadData() {
            this.loading = true;
            this.error = '';

            try {
                const response = await fetch('/api/rates');

                if (!response.ok) {
                    throw new Error('Помилка отримання курсів');
                }

                const data = await response.json();

                this.rates = {
                    USD: data.USD,
                    EUR: data.EUR,
                    UAH: data.UAH
                };

            } catch (error) {
                console.error('Помилка завантаження:', error);

                this.error =
                    'Не вдалося завантажити курси валют.';
            } finally {
                this.loading = false;
            }
        }

    },

    mounted() {
        this.homeHTML = document.getElementById('app').innerHTML;

        this.canvas = document.getElementById('history-chart');

        if (this.canvas) {
            this.ctx = this.canvas.getContext('2d');
        }

        this.initializeHistory();
        this.loadData();
    },

    beforeUnmount() {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    },

});

const vm = appInstance.mount('#app');

vm.renderPage();

