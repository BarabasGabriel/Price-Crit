// F3 – Accounts, wishlists and alerts
// Price alerts: when a wishlisted game drops to its target price, hits a new all-time low or goes on sale, its owner gets a notification.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import priceDb from '../price-history/db.js';
import { changeAllWishlists } from './db.js';
import { deliveryTime, getPreferences } from './preferences.js';

const here = dirname(fileURLToPath(import.meta.url));
const TEN_MINUTES = 10 * 60 * 1000;

function getDbFile() {
    const file = process.env.NOTIFICATIONS_DB_FILE ?? join(here, '../../../../data/notifications.json');
    mkdirSync(dirname(file), { recursive: true });
    return file;
}

function loadNotifications() {
    const file = getDbFile();
    if (!existsSync(file)) return [];
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return [];
    }
}

function saveNotifications(notifications) {
    writeFileSync(getDbFile(), JSON.stringify(notifications, null, 2), 'utf8');
}

// Is this price worth an alert, for the kind of alert the owner chose?
function isAlertPrice(item, price, discount) {
    if (item.alertType === 'low') return item.lowestSeen !== null && item.lowestSeen !== undefined && price < item.lowestSeen;
    if (item.alertType === 'discount') return discount > 0;
    return item.targetPrice !== null && item.targetPrice !== undefined && price <= item.targetPrice;
}

// The cheapest of today's store prices, counting only the stores the owner chose (none chosen: every store).
function cheapestIn(storePrices, preferredStores) {
    if (!storePrices) return null;
    const allowed = preferredStores.length === 0 ? storePrices : storePrices.filter((entry) => preferredStores.includes(entry.storeId));
    return allowed.reduce((best, entry) => (best === null || entry.price < best.price ? entry : best), null);
}

// Updates each wishlisted game's price and returns the alerts to send.
// A game alerts once when it qualifies, and again only if it gets even cheaper.
// latestPrices: game id → that day's price at each store. storesOf: owner → preferred store ids.
export function applyPrices(wishlists, latestPrices, storesOf = () => []) {
    const alerts = [];
    for (const list of wishlists) {
        if (!list.ownerId) continue;
        const preferredStores = storesOf(list.ownerId);
        for (const item of list.items) {
            const latest = cheapestIn(latestPrices.get(Number(item.gameId)), preferredStores);
            if (latest) item.currentPrice = latest.price;
            const price = item.currentPrice;
            if (price === null || price === undefined) continue;
            const discount = latest ? latest.discount : item.regularPrice > price ? 1 : 0;

            const qualifies = isAlertPrice(item, price, discount);
            if (item.alertType === 'low') item.lowestSeen = Math.min(item.lowestSeen ?? price, price);

            if (!qualifies) {
                if (item.alertType !== 'low') item.alertedPrice = null;
            } else if (item.alertedPrice === null || item.alertedPrice === undefined || price < item.alertedPrice) {
                item.alertedPrice = price;
                alerts.push({
                    userId: list.ownerId,
                    gameId: Number(item.gameId) || null,
                    title: item.title,
                    price,
                    alertType: item.alertType ?? 'target',
                    targetPrice: item.targetPrice ?? null,
                    discount: latest?.discount ?? null,
                    store: latest?.store ?? null,
                    url: item.url,
                });
            }
        }
    }
    return alerts;
}

// Every store's price of each game on the last day it was saved.
const latestSaved = priceDb.prepare(`
    SELECT g.cheapshark_game_id AS gameId, p.price_ron AS price, p.discount_percent AS discount, s.name AS store, s.cheapshark_store_id AS storeId
    FROM prices p
    JOIN games g ON g.id = p.game_id
    JOIN stores s ON s.id = p.store_id
    WHERE p.recorded_on = (SELECT MAX(recorded_on) FROM prices WHERE game_id = p.game_id)
`);

export function checkAlerts() {
    const latestPrices = new Map();
    for (const row of latestSaved.all()) {
        if (!latestPrices.has(row.gameId)) latestPrices.set(row.gameId, []);
        latestPrices.get(row.gameId).push(row);
    }
    const alerts = changeAllWishlists((wishlists) => applyPrices(wishlists, latestPrices, (userId) => getPreferences(userId).stores));
    if (alerts.length === 0) return 0;

    const notifications = loadNotifications();
    const now = new Date();
    for (const alert of alerts) {
        const showAt = deliveryTime(getPreferences(alert.userId).frequency, now);
        notifications.push({ id: randomBytes(8).toString('hex'), ...alert, createdAt: showAt.toISOString(), read: false });
    }
    saveNotifications(notifications);
    return alerts.length;
}

// Alerts collected for a daily or weekly delivery stay hidden until their time comes.
export function getNotifications(userId) {
    const now = new Date();
    return loadNotifications()
        .filter((notification) => notification.userId === userId && new Date(notification.createdAt) <= now)
        .reverse()
        .slice(0, 30);
}

export function markNotificationsRead(userId) {
    const notifications = loadNotifications();
    const now = new Date();
    for (const notification of notifications) {
        if (notification.userId === userId && new Date(notification.createdAt) <= now) notification.read = true;
    }
    saveNotifications(notifications);
}

// Checks every 10 minutes, so new daily prices turn into alerts soon after they are saved.
export function startAlertTimer() {
    const check = () => {
        try {
            checkAlerts();
        } catch (error) {
            console.error('Price alert check failed:', error.message);
        }
    };
    check();
    setInterval(check, TEN_MINUTES).unref();
}

// Removes every alert of an account, used when it is deleted.
export function deleteNotificationsOf(userId) {
    saveNotifications(loadNotifications().filter((notification) => notification.userId !== userId));
}