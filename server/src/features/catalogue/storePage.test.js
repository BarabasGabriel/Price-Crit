import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toStore, toStoreDeals } from './storePage.js';

test('a store keeps its id, name and full logo address', () => {
    assert.deepEqual(toStore({ storeID: '7', storeName: 'GOG', images: { logo: '/img/stores/logos/6.png' } }), {
        id: 7,
        name: 'GOG',
        logo: 'https://www.cheapshark.com/img/stores/logos/6.png',
    });
});

test('deals are shown in RON with their discount and Steam rating', () => {
    const [deal] = toStoreDeals([{ gameID: '612', title: 'The Witcher 3', salePrice: '7.99', normalPrice: '39.99', savings: '80.020005', steamRatingPercent: '96', steamAppID: '292030', thumb: 't.jpg' }], 4.5);
    assert.deepEqual(
        { id: deal.id, price: deal.price, regularPrice: deal.regularPrice, discount: deal.discount, rating: deal.rating },
        { id: 612, price: 35.96, regularPrice: 179.96, discount: 80, rating: 96 },
    );
});