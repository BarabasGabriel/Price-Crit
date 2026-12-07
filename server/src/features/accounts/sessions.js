// F3 – Accounts, wishlists and alerts
// Keeps who is signed in: each sign-in gets a random token that the browser sends with every request.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

function getDbFile() {
    const file = process.env.SESSIONS_DB_FILE ?? join(here, '../../../../data/sessions.json');
    mkdirSync(dirname(file), { recursive: true });
    return file;
}

function loadSessions() {
    const file = getDbFile();
    if (!existsSync(file)) return {};
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return {};
    }
}

function saveSessions(sessions) {
    writeFileSync(getDbFile(), JSON.stringify(sessions, null, 2), 'utf8');
}

export function createSession(userId) {
    const sessions = loadSessions();
    const token = randomBytes(32).toString('hex');
    sessions[token] = { userId, expiresAt: new Date(Date.now() + THIRTY_DAYS).toISOString() };
    saveSessions(sessions);
    return token;
}

export function getSessionUserId(token) {
    if (!token) return null;
    const session = loadSessions()[token];
    if (!session || new Date(session.expiresAt) < new Date()) return null;
    return session.userId;
}

export function deleteSession(token) {
    const sessions = loadSessions();
    if (!sessions[token]) return;
    delete sessions[token];
    saveSessions(sessions);
}


// Signs the account out everywhere, used when it is deleted.
export function deleteSessionsOf(userId) {
    const sessions = loadSessions();
    for (const [token, session] of Object.entries(sessions)) {
        if (session.userId === userId) delete sessions[token];
    }
    saveSessions(sessions);
}