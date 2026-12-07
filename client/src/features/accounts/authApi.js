// F3 – Accounts, wishlists and alerts · Bujor David Marian
// API client for account registration, verification and login
import { authHeaders, loadSession, saveSession } from './session.js';

export async function registerUser({ email, username, password }) {
    const res = await fetch('/api/accounts/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, username, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to create account');
    saveSession({ token: data.token, user: data.user });
    return data;
}

export async function verifyEmail(token) {
    const res = await fetch(`/api/accounts/verify/${encodeURIComponent(token)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Verification failed');
    return data;
}

export async function resendVerification(email) {
    const res = await fetch('/api/accounts/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to resend verification');
    return data;
}

export async function loginUser({ email, password }) {
    const res = await fetch('/api/accounts/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    saveSession({ token: data.token, user: data.user });
    return data;
}

export async function logoutUser() {
    if (!loadSession()) return;
    await fetch('/api/accounts/logout', { method: 'POST', headers: authHeaders() }).catch(() => { });
    saveSession(null);
}

export async function forgotPassword(email) {
    const res = await fetch('/api/accounts/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to request password reset');
    return data;
}

export async function resetPassword({ token, newPassword }) {
    const res = await fetch('/api/accounts/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to reset password');
    return data;
}

export async function updateProfile({ userId, username, email, currentPassword, newPassword }) {
    const res = await fetch('/api/accounts/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, username, email, currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update profile');
    return data;
}