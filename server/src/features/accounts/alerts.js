// F3 – Accounts, wishlists and alerts
// Price alerts: when a wishlisted game drops to its target price, hits a new all-time low or goes on sale, its owner gets a notification.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import priceDb from '../price-history/db.js';
import { changeAllWishlists } from './db.js';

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

// Updates each wishlisted game's price and returns the alerts to send.
// A game alerts once when it qualifies, and again only if it gets even cheaper.
export function applyPrices(wishlists, latestPrices) {
    const alerts = [];
    for (const list of wishlists) {
        if (!list.ownerId) continue;
        for (const item of list.items) {
            const latest = latestPrices.get(Number(item.gameId));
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

// The cheapest store price of each game on the last day it was saved.
const latestSaved = priceDb.prepare(`
    SELECT g.cheapshark_game_id AS gameId, p.price_ron AS price, p.discount_percent AS discount, s.name AS store
    FROM prices p
    JOIN games g ON g.id = p.game_id
    JOIN stores s ON s.id = p.store_id
    WHERE p.recorded_on = (SELECT MAX(recorded_on) FROM prices WHERE game_id = p.game_id)
    ORDER BY p.price_ron DESC
`);

export function checkAlerts() {
    // Sorted from expensive to cheap, so the cheapest store of each game is the one kept.
    const latestPrices = new Map(latestSaved.all().map((row) => [row.gameId, row]));
    const alerts = changeAllWishlists((wishlists) => applyPrices(wishlists, latestPrices));
    if (alerts.length === 0) return 0;

    const notifications = loadNotifications();
    const now = new Date().toISOString();
    for (const alert of alerts) {
        notifications.push({ id: randomBytes(8).toString('hex'), ...alert, createdAt: now, read: false });
    }
    saveNotifications(notifications);
    return alerts.length;
}

export function getNotifications(userId) {
    return loadNotifications()
        .filter((notification) => notification.userId === userId)
        .reverse()
        .slice(0, 30);
}

export function markNotificationsRead(userId) {
    const notifications = loadNotifications();
    for (const notification of notifications) {
        if (notification.userId === userId) notification.read = true;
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