// F3 – Accounts, wishlists and alerts · Bujor David Marian
// Every route here starts with /api/accounts.
import { Router } from 'express';
import {
    getAllWishlists,
    getWishlistById,
    createWishlist,
    renameWishlist,
    deleteWishlist,
    addGameToWishlist,
    updateGameInWishlist,
    removeGameFromWishlist,
    moveGameBetweenWishlists,
} from './db.js';
import {
    createUser,
    verifyUserEmail,
    authenticateUser,
    regenerateVerificationToken,
    getUserById,
    requestPasswordReset,
    resetPassword,
    updateUserProfile,
} from './userDb.js';
import { createSession, getSessionUserId, deleteSession } from './sessions.js';
import { checkAlerts, getNotifications, markNotificationsRead, startAlertTimer } from './alerts.js';
import { getPreferences, savePreferences } from './preferences.js';
import { readSteamWishlist } from './steamImport.js';
import { deleteAccount } from './deleteAccount.js';

const router = Router();

function tokenFrom(req) {
    const header = req.get('authorization') ?? '';
    return header.startsWith('Bearer ') ? header.slice(7) : null;
}

// Wishlist routes need a signed-in account; req.userId is who is asking.
function requireUser(req, res, next) {
    const userId = getSessionUserId(tokenFrom(req));
    if (!userId) return res.status(401).json({ error: 'Sign in to use wishlists.' });
    req.userId = userId;
    next();
}

// A wishlist is found only if it belongs to the account asking for it.
function ownWishlist(req, id) {
    const wishlist = getWishlistById(id);
    return wishlist && wishlist.ownerId === req.userId ? wishlist : null;
}

// ==================== USER ACCOUNTS & EMAIL VERIFICATION (5.1) ====================

// POST /api/accounts/register - Create an account & generate verification link
router.post('/register', (req, res) => {
    const { email, username, password } = req.body;

    if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!password || password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    try {
        const user = createUser({ email, username, password });

        // Construct fictional/local verification link
        const host = req.get('host') || 'localhost:5173';
        const protocol = req.protocol === 'https' ? 'https' : 'http';
        const verificationLink = `${protocol}://${host}/#verify=${user.verificationToken}`;

        res.status(201).json({
            message: 'Account created successfully. Please verify your email.',
            token: createSession(user.id),
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                isVerified: user.isVerified,
            },
            verificationToken: user.verificationToken,
            verificationLink,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/accounts/verify/:token - Verify email address with token
router.get('/verify/:token', (req, res) => {
    const { token } = req.params;
    if (!token) {
        return res.status(400).json({ error: 'Verification token is required.' });
    }

    try {
        const result = verifyUserEmail(token);
        res.json({
            message: 'Email address verified successfully!',
            user: result,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/accounts/resend-verification - Resend verification email link
router.post('/resend-verification', (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.status(400).json({ error: 'Email is required.' });
    }

    try {
        const result = regenerateVerificationToken(email);
        const host = req.get('host') || 'localhost:5173';
        const protocol = req.protocol === 'https' ? 'https' : 'http';
        const verificationLink = `${protocol}://${host}/#verify=${result.verificationToken}`;

        res.json({
            message: 'Verification link resent.',
            verificationToken: result.verificationToken,
            verificationLink,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/accounts/login - Login user with email & password
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = authenticateUser(email, password);
    if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
    }

    res.json({
        message: 'Login successful.',
        token: createSession(user.id),
        user,
    });
});

// POST /api/accounts/logout - End this sign-in
router.post('/logout', (req, res) => {
    const token = tokenFrom(req);
    if (token) deleteSession(token);
    res.json({ ok: true });
});

// ==================== PASSWORD RESET & PROFILE EDIT (5.2) ====================

// POST /api/accounts/forgot-password - Request a password reset link
router.post('/forgot-password', (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'A valid email address is required.' });
    }

    try {
        const result = requestPasswordReset(email);
        const host = req.get('host') || 'localhost:5173';
        const protocol = req.protocol === 'https' ? 'https' : 'http';
        const resetLink = `${protocol}://${host}/#reset-password=${result.resetToken}`;

        res.json({
            message: 'Password reset link generated.',
            resetToken: result.resetToken,
            resetLink,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// POST /api/accounts/reset-password - Reset password with token
router.post('/reset-password', (req, res) => {
    const { token, newPassword } = req.body;
    if (!token) {
        return res.status(400).json({ error: 'Reset token is required.' });
    }
    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    try {
        const user = resetPassword(token, newPassword);
        res.json({
            message: 'Password has been reset successfully. You can now sign in.',
            user,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// PATCH /api/accounts/profile - Edit user profile (username, email, or password)
router.patch('/profile', (req, res) => {
    const { userId, username, email, currentPassword, newPassword } = req.body;
    if (!userId) {
        return res.status(400).json({ error: 'User ID is required.' });
    }

    try {
        const user = updateUserProfile(userId, { username, email, currentPassword, newPassword });
        res.json({
            message: 'Profile updated successfully.',
            user,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// DELETE /api/accounts/account { "password": "…" } - Delete the signed-in account and all its data
router.delete('/account', requireUser, (req, res) => {
    try {
        deleteAccount(req.userId, req.body?.password);
        res.json({ ok: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// GET /api/accounts/profile/:id - Get user profile
router.get('/profile/:id', (req, res) => {
    const user = getUserById(req.params.id);
    if (!user) {
        return res.status(404).json({ error: 'User not found.' });
    }
    res.json(user);
});

// ==================== MULTIPLE WISHLISTS & GAME MANAGEMENT (5.3) ====================

router.use('/wishlists', requireUser);

// GET all wishlists of the signed-in account
router.get('/wishlists', (req, res) => {
    res.json(getAllWishlists(req.userId));
});

// POST create a new wishlist
router.post('/wishlists', (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Wishlist name is required' });
    }
    const created = createWishlist(name, req.userId);
    res.status(201).json(created);
});

// POST { "profile": "https://steamcommunity.com/id/name", "alertType": "discount" }
// → copies a public Steam wishlist into the signed-in account's "Steam wishlist" list (5.7)
const IMPORT_ERRORS = {
    profile: 'That Steam profile was not found. Paste the link to your Steam profile.',
    wishlist: "Steam didn't answer. Try again in a minute.",
    empty: 'That wishlist is empty or private. In Steam, set Game details to Public.',
};

router.post('/wishlists/import-steam', async (req, res) => {
    let result;
    try {
        result = await readSteamWishlist(req.body?.profile);
    } catch (error) {
        return res.status(400).json({ error: IMPORT_ERRORS[error.message] ?? IMPORT_ERRORS.wishlist });
    }

    const lists = getAllWishlists(req.userId);
    const list = lists.find((item) => item.name === 'Steam wishlist') ?? createWishlist('Steam wishlist', req.userId);
    const alertType = ['low', 'discount'].includes(req.body?.alertType) ? req.body.alertType : null;
    for (const game of result.games) {
        addGameToWishlist(list.id, { ...game, alertType: alertType ?? 'target', targetPrice: null });
    }
    checkAlerts();
    res.status(201).json({ listId: list.id, added: result.games.length, missing: result.missing, skipped: result.skipped });
});

// GET single wishlist
router.get('/wishlists/:id', (req, res) => {
    const wishlist = ownWishlist(req, req.params.id);
    if (!wishlist) {
        return res.status(404).json({ error: 'Wishlist not found' });
    }
    res.json(wishlist);
});

// PATCH rename wishlist
router.patch('/wishlists/:id', (req, res) => {
    const { name } = req.body;
    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Wishlist name is required' });
    }
    if (!ownWishlist(req, req.params.id)) {
        return res.status(404).json({ error: 'Wishlist not found' });
    }
    res.json(renameWishlist(req.params.id, name));
});

// DELETE wishlist
router.delete('/wishlists/:id', (req, res) => {
    if (!ownWishlist(req, req.params.id)) {
        return res.status(404).json({ error: 'Wishlist not found' });
    }
    deleteWishlist(req.params.id);
    res.json({ ok: true });
});

// POST add game to wishlist
router.post('/wishlists/:id/games', (req, res) => {
    const { title, image, currentPrice, regularPrice, targetPrice, alertType, lowestPrice, note, url, gameId } = req.body;
    if (!title) {
        return res.status(400).json({ error: 'Game title is required' });
    }
    if (!ownWishlist(req, req.params.id)) {
        return res.status(404).json({ error: 'Wishlist not found' });
    }
    const item = addGameToWishlist(req.params.id, {
        title,
        image,
        currentPrice,
        regularPrice,
        targetPrice,
        alertType,
        lowestPrice,
        note,
        url,
        gameId,
    });
    checkAlerts();
    res.status(201).json(item);
});

// PATCH update game in wishlist (targetPrice, alertType, note)
router.patch('/wishlists/:id/games/:itemId', (req, res) => {
    const { targetPrice, alertType, note, currentPrice } = req.body;
    const item = ownWishlist(req, req.params.id) && updateGameInWishlist(req.params.id, req.params.itemId, { targetPrice, alertType, note, currentPrice });
    if (!item) {
        return res.status(404).json({ error: 'Wishlist or game item not found' });
    }
    checkAlerts();
    res.json(item);
});

// DELETE remove game from wishlist
router.delete('/wishlists/:id/games/:itemId', (req, res) => {
    const success = ownWishlist(req, req.params.id) && removeGameFromWishlist(req.params.id, req.params.itemId);
    if (!success) {
        return res.status(404).json({ error: 'Wishlist or game item not found' });
    }
    res.json({ ok: true });
});

// POST move game to another wishlist
router.post('/wishlists/:id/games/:itemId/move', (req, res) => {
    const { targetWishlistId } = req.body;
    if (!targetWishlistId) {
        return res.status(400).json({ error: 'targetWishlistId is required' });
    }
    const item =
        ownWishlist(req, req.params.id) &&
        ownWishlist(req, targetWishlistId) &&
        moveGameBetweenWishlists(req.params.id, targetWishlistId, req.params.itemId);
    if (!item) {
        return res.status(404).json({ error: 'Failed to move game: check source/target list or item' });
    }
    res.json(item);
});

// ==================== PRICE ALERTS AND ON-SITE NOTIFICATIONS (5.4, 5.5) ====================

router.use('/notifications', requireUser);

// GET the signed-in account's notifications, newest first
router.get('/notifications', (req, res) => {
    res.json(getNotifications(req.userId));
});

// POST mark all of them as read
router.post('/notifications/read', (req, res) => {
    markNotificationsRead(req.userId);
    res.json({ ok: true });
});

// ==================== USER PREFERENCES (5.8) ====================

router.use('/preferences', requireUser);

// GET the signed-in account's preferred stores and alert frequency
router.get('/preferences', (req, res) => {
    res.json(getPreferences(req.userId));
});

// PUT { "stores": [1, 7], "frequency": "daily" } → save them
router.put('/preferences', (req, res) => {
    res.json(savePreferences(req.userId, req.body ?? {}));
});

// Wishlisted games are checked against their target prices while the API is running.
startAlertTimer();

export default router;