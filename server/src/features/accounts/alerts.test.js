import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyPrices } from './alerts.js';

function wishlist(item) {
    return [{ id: 'list-1', ownerId: 'user-a', name: 'My Wishlist', items: [{ id: 'item-1', gameId: 612, title: 'The Witcher 3', url: '/game/612', currentPrice: 90, alertedPrice: null, ...item }] }];
}

test('alerts when the price reaches the target', () => {
    const lists = wishlist({ targetPrice: 50 });
    const alerts = applyPrices(lists, new Map([[612, { price: 44.96, store: 'GOG' }]]));
    assert.equal(alerts.length, 1);
    assert.deepEqual(
        { userId: alerts[0].userId, price: alerts[0].price, store: alerts[0].store },
        { userId: 'user-a', price: 44.96, store: 'GOG' },
    );
    assert.equal(lists[0].items[0].currentPrice, 44.96);
});

test('no alert while the price is above the target', () => {
    const alerts = applyPrices(wishlist({ targetPrice: 40 }), new Map([[612, { price: 44.96, store: 'GOG' }]]));
    assert.equal(alerts.length, 0);
});

test('the same price alerts only once, a lower one alerts again', () => {
    const lists = wishlist({ targetPrice: 50 });
    applyPrices(lists, new Map([[612, { price: 44.96, store: 'GOG' }]]));
    assert.equal(applyPrices(lists, new Map([[612, { price: 44.96, store: 'GOG' }]])).length, 0);
    assert.equal(applyPrices(lists, new Map([[612, { price: 30, store: 'Steam' }]])).length, 1);
});

test('uses the price saved with the game when no daily price exists yet', () => {
    const alerts = applyPrices(wishlist({ currentPrice: 35, targetPrice: 40 }), new Map());
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].price, 35);
});

test('a new all-time low alerts, a higher price does not', () => {
    const lists = wishlist({ alertType: 'low', lowestSeen: 40 });
    assert.equal(applyPrices(lists, new Map([[612, { price: 44.96, discount: 75, store: 'GOG' }]])).length, 0);
    assert.equal(applyPrices(lists, new Map([[612, { price: 35, discount: 80, store: 'GOG' }]])).length, 1);
    assert.equal(lists[0].items[0].lowestSeen, 35);
});

test('any discount alerts once per sale', () => {
    const lists = wishlist({ alertType: 'discount' });
    assert.equal(applyPrices(lists, new Map([[612, { price: 90, discount: 0, store: 'Steam' }]])).length, 0);
    assert.equal(applyPrices(lists, new Map([[612, { price: 60, discount: 33, store: 'Steam' }]])).length, 1);
    assert.equal(applyPrices(lists, new Map([[612, { price: 60, discount: 33, store: 'Steam' }]])).length, 0);
});