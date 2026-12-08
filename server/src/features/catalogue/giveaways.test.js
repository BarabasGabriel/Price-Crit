import { test } from 'node:test';
import assert from 'node:assert/strict';
import { endingSoon } from './giveaways.js';

const NOW = Date.UTC(2026, 11, 8, 12);
const giveaway = (fields) => ({ id: 1, title: 'Hades (Epic Games) Giveaway', worth: '$24.99', thumbnail: 't.jpg', platforms: 'PC, Epic Games Store', status: 'Active', end_date: '2026-12-10 16:00:00', open_giveaway_url: 'https://example.com', ...fields });

test('giveaways ending first come first, without ended or open-ended ones', () => {
    const list = endingSoon(
        [
            giveaway({ id: 1, end_date: '2026-12-14 16:00:00' }),
            giveaway({ id: 2, end_date: '2026-12-09 16:00:00' }),
            giveaway({ id: 3, end_date: 'N/A' }),
            giveaway({ id: 4, end_date: '2026-12-01 16:00:00' }),
            giveaway({ id: 5, status: 'Expired' }),
        ],
        4.5,
        NOW,
    );
    assert.deepEqual(list.map((item) => item.id), [2, 1]);
});

test('a giveaway shows its store, its usual price in RON and a clean title', () => {
    const [item] = endingSoon([giveaway()], 4.5, NOW);
    assert.deepEqual({ title: item.title, store: item.store, regularPrice: item.regularPrice }, { title: 'Hades', store: 'Epic Games Store', regularPrice: 112.46 });
});