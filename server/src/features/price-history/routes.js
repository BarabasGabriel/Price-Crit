// F2 – Price history and analytics · Avram Maria Eliana
// Every route here starts with /api/price-history.
import { Router } from 'express';
import db from './db.js';
import { startSnapshotTimer } from './snapshot.js';
import { toDailyLows } from './history.js';
import { findNewLows } from './lows.js';
import { cheapSharkGet } from '../catalogue/cheapshark.js';
import { getUsdToRon } from '../catalogue/exchangeRate.js';
import { toStoreMap } from '../catalogue/gamePage.js';
import { biggestDrops, discountByStore } from './stats.js';
import { salesCalendar } from './sales.js';

const router = Router();

const markTracked = db.prepare(`
    INSERT INTO games (cheapshark_game_id, title, tracked) VALUES (?, ?, 1)
    ON CONFLICT (cheapshark_game_id) DO UPDATE SET tracked = 1, title = excluded.title
`);

// POST /api/price-history/track { "cheapsharkGameId": 82, "title": "Portal" } → save this game's price every day
router.post('/track', (req, res) => {
    const cheapsharkGameId = Number(req.body?.cheapsharkGameId);
    const title = String(req.body?.title ?? '').trim();
    if (!Number.isInteger(cheapsharkGameId) || cheapsharkGameId <= 0 || !title) {
        return res.status(400).json({ error: 'Send a CheapShark game id and a title.' });
    }
    markTracked.run(cheapsharkGameId, title);
    res.status(201).json({ cheapsharkGameId, title, tracked: true });
});

const savedPrices = db.prepare(`
    SELECT p.recorded_on AS date, p.price_ron AS price, p.discount_percent AS discount, s.name AS store
    FROM prices p
    JOIN games g ON g.id = p.game_id
    JOIN stores s ON s.id = p.store_id
    WHERE g.cheapshark_game_id = ?
    ORDER BY p.recorded_on, p.price_ron
`);

// GET /api/price-history/game/612 → the cheapest price of each saved day, and the lowest one
router.get('/game/:gameId', (req, res) => {
    const gameId = Number(req.params.gameId);
    if (!Number.isInteger(gameId) || gameId <= 0) return res.status(400).json({ error: 'That game id is not valid.' });
    res.json(toDailyLows(savedPrices.all(gameId)));
});

// GET /api/price-history/lows → games that reached a new all-time low in the last 7 days
// The games come from CheapShark's newest and biggest deals; each is checked against its all-time low.
router.get('/lows', async (req, res) => {
    const [recent, biggest, stores, rate] = await Promise.all([
        cheapSharkGet('deals', { sortBy: 'Recent', onSale: '1', pageSize: '60' }),
        cheapSharkGet('deals', { sortBy: 'Savings', onSale: '1', pageSize: '60' }).catch(() => []),
        cheapSharkGet('stores', {}).then(toStoreMap),
        getUsdToRon().catch(() => null),
    ]);
    const ids = [...new Set([...recent, ...biggest].map((deal) => deal.gameID))];
    // CheapShark looks up at most 25 games per request.
    const batches = [];
    for (let start = 0; start < ids.length; start += 25) batches.push(ids.slice(start, start + 25));
    const answers = await Promise.all(batches.map((batch) => cheapSharkGet('games', { ids: batch.join(',') }).catch(() => ({}))));
    res.json(findNewLows(Object.assign({}, ...answers), stores, rate));
});

// GET /api/price-history/stats → the week's 10 biggest price drops and the average discount at each store,
// worked out from CheapShark's 240 most recently changed deals.
router.get('/stats', async (req, res) => {
    const pages = await Promise.all(
        [0, 1, 2, 3].map((page) => cheapSharkGet('deals', { sortBy: 'Recent', onSale: '1', pageSize: '60', pageNumber: String(page) }).catch(() => [])),
    );
    const [stores, rate] = await Promise.all([cheapSharkGet('stores', {}).then(toStoreMap), getUsdToRon().catch(() => null)]);
    const deals = pages.flat();
    res.json({ drops: biggestDrops(deals, stores, rate), stores: discountByStore(deals, stores), deals: deals.length });
});

// GET /api/price-history/sales → the big seasonal sales, with whether each is over, on now or to come
router.get('/sales', (req, res) => {
    res.json(salesCalendar());
});

// The daily price snapshot runs while the API is running.
startSnapshotTimer();

export default router;