import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Every data file of this test lives in its own temporary folder.
const folder = mkdtempSync(join(tmpdir(), 'pricecrit-delete-'));
process.env.USERS_DB_FILE = join(folder, 'users.json');
process.env.WISHLISTS_DB_FILE = join(folder, 'wishlists.json');
process.env.SESSIONS_DB_FILE = join(folder, 'sessions.json');
process.env.NOTIFICATIONS_DB_FILE = join(folder, 'notifications.json');
process.env.PREFERENCES_DB_FILE = join(folder, 'preferences.json');
process.env.DB_FILE = join(folder, 'price-crit.db');

let modules;
before(async () => {
    modules = {
        ...(await import('./userDb.js')),
        ...(await import('./db.js')),
        ...(await import('./sessions.js')),
        ...(await import('./preferences.js')),
        ...(await import('./deleteAccount.js')),
    };
});

test('deleting an account removes it and its data, and keeps other accounts', () => {
    const { createUser, authenticateUser, getAllWishlists, createSession, getSessionUserId, savePreferences, getPreferences, deleteAccount } = modules;
    const gone = createUser({ email: 'gone@example.com', password: 'secret123' });
    const kept = createUser({ email: 'kept@example.com', password: 'secret123' });
    getAllWishlists(gone.id);
    getAllWishlists(kept.id);
    const token = createSession(gone.id);
    savePreferences(gone.id, { frequency: 'weekly' });

    deleteAccount(gone.id, 'secret123');

    assert.equal(authenticateUser('gone@example.com', 'secret123'), null);
    assert.equal(getSessionUserId(token), null);
    assert.equal(getPreferences(gone.id).frequency, 'instant');
    assert.equal(getAllWishlists(kept.id).length, 1);
    assert.ok(authenticateUser('kept@example.com', 'secret123'));
});

test('a wrong password deletes nothing', () => {
    const { createUser, authenticateUser, deleteAccount } = modules;
    const user = createUser({ email: 'safe@example.com', password: 'secret123' });
    assert.throws(() => deleteAccount(user.id, 'wrong-password'), /not correct/);
    assert.ok(authenticateUser('safe@example.com', 'secret123'));
});