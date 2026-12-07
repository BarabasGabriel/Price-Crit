import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appIdsFrom, parseProfile } from './steamImport.js';

test('reads every kind of profile address', () => {
    assert.deepEqual(parseProfile('https://steamcommunity.com/profiles/76561197960287930/'), { steamId: '76561197960287930' });
    assert.deepEqual(parseProfile('76561197960287930'), { steamId: '76561197960287930' });
    assert.deepEqual(parseProfile('https://steamcommunity.com/id/gabelogannewell'), { vanity: 'gabelogannewell' });
    assert.deepEqual(parseProfile('gabelogannewell'), { vanity: 'gabelogannewell' });
    assert.equal(parseProfile('https://example.com/some page'), null);
    assert.equal(parseProfile(''), null);
});

test('lists the wishlist games most wanted first', () => {
    const answer = { response: { items: [{ appid: 30, priority: 2 }, { appid: 10, priority: 0 }, { appid: 20, priority: 1 }] } };
    assert.deepEqual(appIdsFrom(answer), [10, 20, 30]);
});

test('a private wishlist has no games', () => {
    assert.deepEqual(appIdsFrom({ response: {} }), []);
});