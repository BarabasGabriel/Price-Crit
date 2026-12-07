// F2 – Price history and analytics · Avram Maria Eliana
// Every route here starts with /api/price-history.
import { Router } from 'express';
import db from './db.js';
import { startSnapshotTimer } from './snapshot.js';
import { toDailyLows } from './history.js';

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

// The daily price snapshot runs while the API is running.
startSnapshotTimer();

export default router;