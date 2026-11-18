// Обрав Vue 3, оскільки він підтримує реактивний стан та властивості для автоматичного обчислення
// результату конвертації без додаткової кнопки.
console.log('script.js підключено')
// Назва, версія та назва сховища даних
const DB_NAME = 'CurrencyConverterDB';
const DB_VERSION = 1;
const STORE_NAME = 'history';
const { createApp } = Vue;
// Функцію renderRates() видалено.
// Відображення курсів валют тепер виконується через директиву v-for.
// Компонент форми конвертації
const ConverterForm = {
    props: ['rates'],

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

            this.$emit('convert', {
                amount: this.amount,
                from: this.fromUnit,
                to: this.toUnit,
                result: this.result
            });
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
    props: ['rates', 'selectedId'],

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

createApp({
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
            db: null
        };
    },

    computed: {
        historyCount() {
            return this.history.length;
        }
    },

    methods: {
        async initializeHistory() {
            try {
                this.db = await openDB();

                await migrateData(this.db);

                await this.refreshHistory();

                this.storageError = '';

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
        },

        async loadData() {
            this.loading = true;
            this.error = '';

            try {
                const urls = [
                    'https://api.frankfurter.dev/v2/rate/usd/uah',
                    'https://api.frankfurter.dev/v2/rate/eur/uah'
                ];

                const responses = await Promise.all(
                    urls.map(url => fetch(url))
                );

                for (const response of responses) {
                    if (response.status === 422) {
                        throw new Error('Перевірте код валюти');
                    }

                    if (!response.ok) {
                        throw new Error(
                            'Помилка HTTP: ' + response.status
                        );
                    }
                }

                const data = await Promise.all(
                    responses.map(response => response.json())
                );

                this.rates = {
                    USD: 1,
                    UAH: data[0].rate,
                    EUR: data[0].rate / data[1].rate
                };

            } catch (error) {
                console.error('Помилка завантаження:', error);

                this.error = error.message === 'Перевірте код валюти'
                    ? 'Перевірте код валюти.'
                    : 'Не вдалося завантажити курси валют.';
            } finally {
                this.loading = false;
            }
        }
    },

    mounted() {
        this.initializeHistory();
        this.loadData();
    },

}).mount('#app');

