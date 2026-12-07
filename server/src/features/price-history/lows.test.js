import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findNewLows } from './lows.js';

const NOW = Date.UTC(2026, 11, 7, 12);
const daysAgo = (days) => Math.floor((NOW - days * 86400000) / 1000);
const stores = new Map([['7', { name: 'GOG' }], ['1', { name: 'Steam' }]]);
const lookup = (ever, deals) => ({ info: { title: 'Game', steamAppID: '10', thumb: 't.jpg' }, cheapestPriceEver: ever, deals });

test('a game at its all-time low reached this week is in the feed', () => {
    const lows = findNewLows({ 612: lookup({ price: '7.99', date: daysAgo(1) }, [{ storeID: '1', price: '9.99', retailPrice: '39.99', savings: '75' }, { storeID: '7', price: '7.99', retailPrice: '39.99', savings: '80' }]) }, stores, 4.5, NOW);
    assert.equal(lows.length, 1);
    assert.deepEqual({ store: lows[0].store, price: lows[0].price, discount: lows[0].discount, reachedOn: lows[0].reachedOn }, { store: 'GOG', price: 35.96, discount: 80, reachedOn: '2026-12-06' });
});

test('a game above its low, or with an old low, is left out', () => {
    const lows = findNewLows(
        {
            1: lookup({ price: '5.00', date: daysAgo(1) }, [{ storeID: '7', price: '7.99', savings: '60' }]),
            2: lookup({ price: '3.00', date: daysAgo(40) }, [{ storeID: '7', price: '3.00', savings: '90' }]),
        },
        stores,
        4.5,
        NOW,
    );
    assert.equal(lows.length, 0);
});

test('newest lows come first', () => {
    const lows = findNewLows(
        {
            1: lookup({ price: '2', date: daysAgo(3) }, [{ storeID: '7', price: '2', savings: '50' }]),
            2: lookup({ price: '2', date: daysAgo(0) }, [{ storeID: '7', price: '2', savings: '50' }]),
        },
        stores,
        4.5,
        NOW,
    );
    assert.deepEqual(lows.map((low) => low.id), [2, 1]);
});