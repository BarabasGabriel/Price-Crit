// F3 – Accounts, wishlists and alerts
// User preferences (5.8): which stores to watch for alerts and how often alerts are delivered.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export const FREQUENCIES = ['instant', 'daily', 'weekly'];
const DEFAULTS = { stores: [], frequency: 'instant' };

function getDbFile() {
    const file = process.env.PREFERENCES_DB_FILE ?? join(here, '../../../../data/preferences.json');
    mkdirSync(dirname(file), { recursive: true });
    return file;
}

function loadAll() {
    const file = getDbFile();
    if (!existsSync(file)) return {};
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return {};
    }
}

export function getPreferences(userId) {
    return { ...DEFAULTS, ...loadAll()[userId] };
}

// Keeps only valid values: store ids are CheapShark's, an empty list means every store.
export function savePreferences(userId, { stores, frequency }) {
    const all = loadAll();
    const current = { ...DEFAULTS, ...all[userId] };
    const next = {
        stores: Array.isArray(stores) ? [...new Set(stores.map(Number).filter((id) => Number.isInteger(id) && id > 0))] : current.stores,
        frequency: FREQUENCIES.includes(frequency) ? frequency : current.frequency,
    };
    all[userId] = next;
    writeFileSync(getDbFile(), JSON.stringify(all, null, 2), 'utf8');
    return next;
}

// When an alert created now should show up: right away, the next morning at 9, or next Monday at 9.
export function deliveryTime(frequency, now = new Date()) {
    if (frequency === 'instant') return now;
    const next = new Date(now);
    next.setHours(9, 0, 0, 0);
    if (frequency === 'daily') {
        if (next <= now) next.setDate(next.getDate() + 1);
        return next;
    }
    // Weekly: the next Monday at 9 (getDay: Sunday 0, Monday 1).
    const daysToMonday = (8 - next.getDay()) % 7 || 7;
    if (!(next.getDay() === 1 && next > now)) next.setDate(next.getDate() + daysToMonday);
    return next;
}


// Removes an account's preferences, used when it is deleted.
export function deletePreferences(userId) {
    const all = loadAll();
    if (!(userId in all)) return;
    delete all[userId];
    writeFileSync(getDbFile(), JSON.stringify(all, null, 2), 'utf8');
}