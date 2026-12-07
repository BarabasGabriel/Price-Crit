import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyFilters, cheapestPerGame, readFilters } from './filters.js';

const deal = (fields) => ({ gameID: '1', storeID: '1', salePrice: '10', savings: '0', steamRatingPercent: '80', ...fields });

test('keeps the cheapest store of each game', () => {
    const games = cheapestPerGame([deal({ salePrice: '10', storeID: '1' }), deal({ salePrice: '6', storeID: '7' }), deal({ gameID: '2', salePrice: '3' })]);
    assert.equal(games.length, 2);
    assert.equal(games.find((game) => game.gameID === '1').storeID, '7');
});

test('filters by price in RON, discount and rating', () => {
    const deals = [
        deal({ gameID: '1', salePrice: '2', savings: '80', steamRatingPercent: '95' }),
        deal({ gameID: '2', salePrice: '20', savings: '80', steamRatingPercent: '95' }),
        deal({ gameID: '3', salePrice: '2', savings: '10', steamRatingPercent: '95' }),
        deal({ gameID: '4', salePrice: '2', savings: '80', steamRatingPercent: '60' }),
    ];
    const filters = readFilters({ maxPrice: '50', minDiscount: '50', minRating: '90' });
    // 1 USD = 4.6 RON: game 1 costs 9.20 RON, game 2 costs 92 RON.
    assert.deepEqual(applyFilters(deals, filters, 4.6).map((item) => item.gameID), ['1']);
});

test('ignores values that are not valid', () => {
    assert.deepEqual(readFilters({ genre: 'Cooking', store: 'abc', minPrice: '-5', maxPrice: 'x' }), {
        genre: null,
        store: null,
        minPrice: null,
        maxPrice: null,
        minDiscount: null,
        minRating: null,
    });
});