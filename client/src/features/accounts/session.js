// F3 – Accounts, wishlists and alerts
// Remembers who is signed in on this browser, so a page reload or a new page keeps the account.
const KEY = 'pricecrit-session';

export function loadSession() {
    try {
        return JSON.parse(localStorage.getItem(KEY)) ?? null;
    } catch {
        return null;
    }
}

export function saveSession(session) {
    try {
        if (session) localStorage.setItem(KEY, JSON.stringify(session));
        else localStorage.removeItem(KEY);
    } catch {
        // Private windows can block storage; the account then lasts until the page closes.
    }
}

export function authHeaders(headers = {}) {
    const token = loadSession()?.token;
    return token ? { ...headers, Authorization: `Bearer ${token}` } : headers;
}