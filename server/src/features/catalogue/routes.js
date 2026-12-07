// F1 – Game catalogue and price comparison · Ferraglio Danut Octavian
// Every route here starts with /api/catalogue.
import { Router } from 'express';
import { cheapSharkGet } from './cheapshark.js';
import { getUsdToRon } from './exchangeRate.js';
import { getSteamDetails } from './steam.js';
import { toGamePage, toStoreMap } from './gamePage.js';
import db from '../price-history/db.js';

const router = Router();

const DEAL_FILTERS = ['sortBy', 'desc', 'AAA', 'onSale', 'upperPrice', 'lowerPrice', 'storeID', 'pageNumber', 'pageSize'];

// GET /api/catalogue/deals?sortBy=Savings&onSale=1 → the deals for the home page shelves
router.get('/deals', async (req, res) => {
    const params = Object.fromEntries(DEAL_FILTERS.filter((key) => req.query[key] !== undefined).map((key) => [key, String(req.query[key])]));
    const [deals, rate] = await Promise.all([cheapSharkGet('deals', params), getUsdToRon().catch(() => null)]);
    const toRon = (usd) => (rate === null ? null : Math.round(Number(usd) * rate * 100) / 100);
    res.json(deals.map((deal) => ({ ...deal, salePriceRon: toRon(deal.salePrice), normalPriceRon: toRon(deal.normalPrice) })));
});

// GET /api/catalogue/search?title=portal → games whose title matches, with their cheapest price
router.get('/search', async (req, res) => {
    const title = String(req.query.title ?? '').trim();
    if (!title) return res.json([]);
    const [games, rate] = await Promise.all([cheapSharkGet('games', { title, limit: '8' }), getUsdToRon().catch(() => null)]);
    res.json(
        games.slice(0, 8).map((game) => ({
            id: game.gameID,
            title: game.external,
            cheapestRon: rate === null ? null : Math.round(Number(game.cheapest) * rate * 100) / 100,
            steamAppId: game.steamAppID,
        })),
    );
});

const RESULTS_PER_PAGE = 12;

// GET /api/catalogue/results?title=portal&sort=title&page=2 → one page of results, cards shaped like the deals
router.get('/results', async (req, res) => {
    const title = String(req.query.title ?? '').trim();
    const sortByTitle = req.query.sort === 'title';
    const requestedPage = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    if (!title) return res.json({ results: [], page: 1, totalPages: 0, total: 0 });

    const [games, rate] = await Promise.all([cheapSharkGet('games', { title, limit: '60' }), getUsdToRon().catch(() => null)]);
    const sorted = [...games].sort((a, b) =>
        sortByTitle ? (a.external ?? '').localeCompare(b.external ?? '') : Number(a.cheapest) - Number(b.cheapest),
    );
    const totalPages = Math.ceil(sorted.length / RESULTS_PER_PAGE);
    const page = Math.min(requestedPage, Math.max(totalPages, 1));
    const pageItems = sorted.slice((page - 1) * RESULTS_PER_PAGE, page * RESULTS_PER_PAGE);
    const toRon = (usd) => (rate === null ? null : Math.round(Number(usd) * rate * 100) / 100);

    res.json({
        results: pageItems.map((game) => ({
            id: game.gameID,
            gameId: game.gameID,
            title: game.external,
            price: toRon(game.cheapest),
            regularPrice: toRon(game.cheapest),
            discount: 0,
            image: game.steamAppID ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.steamAppID}/header.jpg` : game.thumb,
            fallbackImage: game.thumb,
            // cheapestDealID is already URL-encoded by CheapShark.
            url: `https://www.cheapshark.com/redirect?dealID=${game.cheapestDealID}`,
        })),
        page,
        totalPages,
        total: sorted.length,
    });
});

// GET /api/catalogue/steam/400 → one game's details from the Steam store
router.get('/steam/:appId', async (req, res) => {
    const appId = Number(req.params.appId);
    if (!Number.isInteger(appId) || appId <= 0) return res.status(400).json({ error: 'That game id is not valid.' });
    const details = await getSteamDetails(appId);
    if (!details) return res.status(404).json({ error: 'No Steam page was found for this game.' });
    res.json(details);
});

// A game counts as tracked once someone opens its page, so the daily price job saves its price (F2-02).
const markTracked = db.prepare(`
    INSERT INTO games (cheapshark_game_id, steam_app_id, title, tracked) VALUES (?, ?, ?, 1)
    ON CONFLICT (cheapshark_game_id) DO UPDATE SET tracked = 1, title = excluded.title
`);

// GET /api/catalogue/game/612 → everything the game page shows: Steam details, the price in every store, editions
router.get('/game/:gameId', async (req, res) => {
    const gameId = Number(req.params.gameId);
    if (!Number.isInteger(gameId) || gameId <= 0) return res.status(400).json({ error: 'That game id is not valid.' });

    const [lookup, stores, rate] = await Promise.all([
        cheapSharkGet('games', { id: String(gameId) }),
        cheapSharkGet('stores', {}).then(toStoreMap),
        getUsdToRon().catch(() => null),
    ]);
    if (!lookup?.info) return res.status(404).json({ error: 'This game was not found.' });

    const steamAppId = lookup.info.steamAppID ? Number(lookup.info.steamAppID) : null;
    const [details, related] = await Promise.all([
        steamAppId ? getSteamDetails(steamAppId).catch(() => null) : null,
        cheapSharkGet('games', { title: lookup.info.title, limit: '20' }).catch(() => []),
    ]);

    try {
        markTracked.run(gameId, steamAppId, lookup.info.title);
    } catch (error) {
        // Two CheapShark games can share a Steam id; the page still works without tracking.
        console.error(error.message);
    }

    res.json(toGamePage({ gameId, lookup, stores, rate, details, related }));
});

// Example: the stores CheapShark tracks → GET /api/catalogue/stores
router.get('/stores', async (req, res) => {
    const response = await fetch('https://www.cheapshark.com/api/1.0/stores', {
        headers: { 'User-Agent': 'PriceCrit/1.0 (university project)', Accept: 'application/json' },
    });
    if (!response.ok) {
        throw new Error(`CheapShark answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }
    const stores = await response.json();
    res.json(stores.filter((store) => store.isActive === 1).map((store) => ({ id: Number(store.storeID), name: store.storeName })));
});

export default router;