// F3 – Accounts, wishlists and alerts · Bujor David Marian
// API client for wishlists. Every request carries the signed-in account's token.
import { authHeaders } from './session.js';

export async function fetchWishlists() {
    const res = await fetch('/api/accounts/wishlists', { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to load wishlists');
    return res.json();
}

export async function createWishlistApi(name) {
    const res = await fetch('/api/accounts/wishlists', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ name }),
    });
    if (!res.ok) throw new Error('Failed to create wishlist');
    return res.json();
}

export async function renameWishlistApi(id, name) {
    const res = await fetch(`/api/accounts/wishlists/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ name }),
    });
    if (!res.ok) throw new Error('Failed to rename wishlist');
    return res.json();
}

export async function deleteWishlistApi(id) {
    const res = await fetch(`/api/accounts/wishlists/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to delete wishlist');
    return res.json();
}

export async function addGameToWishlistApi(listId, game) {
    const res = await fetch(`/api/accounts/wishlists/${encodeURIComponent(listId)}/games`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(game),
    });
    if (!res.ok) throw new Error('Failed to add game to wishlist');
    return res.json();
}

export async function updateGameInWishlistApi(listId, itemId, updates) {
    const res = await fetch(`/api/accounts/wishlists/${encodeURIComponent(listId)}/games/${encodeURIComponent(itemId)}`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error('Failed to update game');
    return res.json();
}

export async function removeGameFromWishlistApi(listId, itemId) {
    const res = await fetch(`/api/accounts/wishlists/${encodeURIComponent(listId)}/games/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
        headers: authHeaders(),
    });
    if (!res.ok) throw new Error('Failed to remove game');
    return res.json();
}

export async function moveGameBetweenWishlistsApi(sourceListId, targetWishlistId, itemId) {
    const res = await fetch(`/api/accounts/wishlists/${encodeURIComponent(sourceListId)}/games/${encodeURIComponent(itemId)}/move`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ targetWishlistId }),
    });
    if (!res.ok) throw new Error('Failed to move game');
    return res.json();
}

export async function fetchNotifications() {
    const res = await fetch('/api/accounts/notifications', { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to load notifications');
    return res.json();
}

export async function markNotificationsReadApi() {
    const res = await fetch('/api/accounts/notifications/read', { method: 'POST', headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to mark notifications as read');
    return res.json();
}


export async function fetchPreferences() {
    const res = await fetch('/api/accounts/preferences', { headers: authHeaders() });
    if (!res.ok) throw new Error('Failed to load preferences');
    return res.json();
}

export async function savePreferencesApi(preferences) {
    const res = await fetch('/api/accounts/preferences', {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(preferences),
    });
    if (!res.ok) throw new Error('Failed to save preferences');
    return res.json();
}

export async function importSteamWishlistApi(profile, alertType) {
    const res = await fetch('/api/accounts/wishlists/import-steam', {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ profile, alertType }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Steam didn't answer. Try again in a minute.");
    return data;
}

export async function deleteAccountApi(password) {
    const res = await fetch('/api/accounts/account', {
        method: 'DELETE',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Your account couldn't be deleted. Try again in a minute.");
    return data;
}