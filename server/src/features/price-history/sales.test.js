import { test } from 'node:test';
import assert from 'node:assert/strict';
import { salesCalendar } from './sales.js';

test('each sale is over, on now or still to come', () => {
    const byName = Object.fromEntries(salesCalendar('2026-12-20').map((sale) => [sale.name, sale]));
    assert.equal(byName['Steam Black Friday'].status, 'past');
    assert.equal(byName['Steam Winter Sale'].status, 'now');
    assert.equal(byName['Steam Spring Sale'].status, 'upcoming');
});

test('an upcoming sale counts the days until it starts, and its last day still counts as on', () => {
    const calendar = salesCalendar('2026-12-08');
    assert.equal(calendar.find((sale) => sale.name === 'Steam Winter Sale').daysUntil, 9);
    assert.equal(salesCalendar('2027-01-04').find((sale) => sale.name === 'Steam Winter Sale').status, 'now');
});