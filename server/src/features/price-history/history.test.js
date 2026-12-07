import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDailyLows } from './history.js';

test('keeps the cheapest store of each day', () => {
    const { days } = toDailyLows([
        { date: '2026-12-07', price: 99.99, discount: 0, store: 'Steam' },
        { date: '2026-12-07', price: 74.5, discount: 25, store: 'GOG' },
        { date: '2026-12-08', price: 80, discount: 20, store: 'Steam' },
    ]);
    assert.deepEqual(days, [
        { date: '2026-12-07', price: 74.5, discount: 25, store: 'GOG' },
        { date: '2026-12-08', price: 80, discount: 20, store: 'Steam' },
    ]);
});

test('the lowest price is the first day it was reached', () => {
    const { lowest } = toDailyLows([
        { date: '2026-12-07', price: 50, discount: 50, store: 'GOG' },
        { date: '2026-12-08', price: 60, discount: 40, store: 'GOG' },
        { date: '2026-12-09', price: 50, discount: 50, store: 'Steam' },
    ]);
    assert.equal(lowest.date, '2026-12-07');
});

test('no saved prices gives no days and no lowest price', () => {
    assert.deepEqual(toDailyLows([]), { days: [], lowest: null });
});