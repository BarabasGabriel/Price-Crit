// F3 – Accounts, wishlists and alerts
// Account deletion (5.2): removes the account and everything kept about it.
import { deleteUser } from './userDb.js';
import { deleteWishlistsOf } from './db.js';
import { deleteSessionsOf } from './sessions.js';
import { deleteNotificationsOf } from './alerts.js';
import { deletePreferences } from './preferences.js';

// Throws if the password is wrong; then nothing is deleted.
export function deleteAccount(userId, password) {
    deleteUser(userId, password);
    deleteWishlistsOf(userId);
    deleteNotificationsOf(userId);
    deletePreferences(userId);
    deleteSessionsOf(userId);
}