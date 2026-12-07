import { test } from 'node:test';
import assert from 'node:assert/strict';
import { biggestDrops, discountByStore } from './stats.js';

const NOW = Date.UTC(2026, 11, 8, 12);
const daysAgo = (days) => Math.floor((NOW - days * 86400000) / 1000);
const stores = new Map([['1', { name: 'Steam' }], ['7', { name: 'GOG' }]]);
const deal = (fields) => ({ gameID: '1', storeID: '1', title: 'Game', normalPrice: '20', salePrice: '10', savings: '50', lastChange: daysAgo(1), ...fields });

test('drops this week are ranked by how many RON they save', () => {
    const drops = biggestDrops(
        [
            deal({ gameID: '1', normalPrice: '20', salePrice: '10' }),
            deal({ gameID: '2', normalPrice: '60', salePrice: '15' }),
            deal({ gameID: '3', normalPrice: '90', salePrice: '9', lastChange: daysAgo(10) }),
        ],
        stores,
        4.5,
        NOW,
    );
    assert.deepEqual(drops.map((item) => [item.id, item.drop]), [[2, 202.5], [1, 45]]);
});

test('a game is counted once, at its biggest drop', () => {
    const drops = biggestDrops([deal({ storeID: '1', salePrice: '12' }), deal({ storeID: '7', salePrice: '8' })], stores, 4.5, NOW);
    assert.equal(drops.length, 1);
    assert.equal(drops[0].store, 'GOG');
});

test('average discount per store, highest first, skipping stores with few deals', () => {
    const deals = [
        deal({ storeID: '1', savings: '50' }),
        deal({ storeID: '1', savings: '70' }),
        deal({ storeID: '1', savings: '60' }),
        deal({ storeID: '7', savings: '90' }),
        deal({ storeID: '7', savings: '80' }),
        deal({ storeID: '7', savings: '85' }),
        deal({ storeID: '9', savings: '99' }),
    ];
    assert.deepEqual(discountByStore(deals, stores), [
        { id: 7, name: 'GOG', averageDiscount: 85, deals: 3 },
        { id: 1, name: 'Steam', averageDiscount: 60, deals: 3 },
    ]);
});