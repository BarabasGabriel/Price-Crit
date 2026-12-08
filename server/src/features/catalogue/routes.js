// F1 – Game catalogue and price comparison · Ferraglio Danut Octavian
// Every route here starts with /api/catalogue.
import { Router } from 'express';
import { cheapSharkGet } from './cheapshark.js';
import { getUsdToRon } from './exchangeRate.js';
import { getSteamDetails } from './steam.js';
import { toGamePage, toStoreMap } from './gamePage.js';
import { GENRES, applyFilters, cheapestPerGame, readFilters } from './filters.js';
import { STORE_SORTS, toStore, toStoreDeals } from './storePage.js';
import { endingSoon, getGiveaways } from './giveaways.js';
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

// Steam details for many games at once, a few at a time so Steam doesn't refuse us. They are cached for a day.
async function genresOf(appIds) {
    const genres = new Map();
    const queue = [...appIds];
    const worker = async () => {
        while (queue.length > 0) {
            const appId = queue.shift();
            const details = await getSteamDetails(appId).catch(() => null);
            genres.set(appId, details?.genres ?? []);
        }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
    return genres;
}

// GET /api/catalogue/results?title=portal&sort=title&page=2&genre=RPG&store=1&minPrice=0&maxPrice=100&minDiscount=50&minRating=80
// → one page of results, cards shaped like the deals
router.get('/results', async (req, res) => {
    const title = String(req.query.title ?? '').trim();
    const sortByTitle = req.query.sort === 'title';
    const requestedPage = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const filters = readFilters(req.query);
    if (!title) return res.json({ results: [], page: 1, totalPages: 0, total: 0 });

    // Every store's price for games matching the title: two pages of 60 cover most searches.
    const dealQuery = (pageNumber) => ({ title, pageSize: '60', pageNumber: String(pageNumber), ...(filters.store ? { storeID: filters.store } : {}) });
    const [first, second, rate] = await Promise.all([
        cheapSharkGet('deals', dealQuery(0)),
        cheapSharkGet('deals', dealQuery(1)).catch(() => []),
        getUsdToRon().catch(() => null),
    ]);

    let games = applyFilters(cheapestPerGame([...first, ...second]), filters, rate);
    if (filters.genre) {
        const appIds = [...new Set(games.map((game) => Number(game.steamAppID)).filter(Boolean))];
        const genres = await genresOf(appIds);
        games = games.filter((game) => genres.get(Number(game.steamAppID))?.includes(filters.genre));
    }

    const sorted = games.sort((a, b) => (sortByTitle ? a.title.localeCompare(b.title) : Number(a.salePrice) - Number(b.salePrice)));
    const totalPages = Math.ceil(sorted.length / RESULTS_PER_PAGE);
    const page = Math.min(requestedPage, Math.max(totalPages, 1));
    const pageItems = sorted.slice((page - 1) * RESULTS_PER_PAGE, page * RESULTS_PER_PAGE);
    const toRon = (usd) => (rate === null ? null : Math.round(Number(usd) * rate * 100) / 100);

    res.json({
        results: pageItems.map((game) => ({
            id: game.gameID,
            gameId: game.gameID,
            title: game.title,
            price: toRon(game.salePrice),
            regularPrice: toRon(game.normalPrice),
            discount: Math.round(Number(game.savings)),
            image: game.steamAppID ? `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.steamAppID}/header.jpg` : game.thumb,
            fallbackImage: game.thumb,
            // CheapShark's deal ids are already URL-encoded.
            url: `https://www.cheapshark.com/redirect?dealID=${game.dealID}`,
        })),
        page,
        totalPages,
        total: sorted.length,
    });
});

// GET /api/catalogue/genres → the genres the search can filter by
router.get('/genres', (req, res) => {
    res.json(GENRES);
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

// GET /api/catalogue/ending-soon → free PC game giveaways, the ones ending first (home page shelf)
router.get('/ending-soon', async (req, res) => {
    const [giveaways, rate] = await Promise.all([getGiveaways(), getUsdToRon().catch(() => null)]);
    res.json(endingSoon(giveaways, rate));
});

const STORE_PAGE_SIZE = 60;

// GET /api/catalogue/store/7?sort=discount&page=0 → one store and the games it has on sale, 60 at a time
router.get('/store/:storeId', async (req, res) => {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) return res.status(400).json({ error: 'That store id is not valid.' });
    const sort = STORE_SORTS[req.query.sort] ? req.query.sort : 'discount';
    const page = Math.max(0, Number.parseInt(req.query.page, 10) || 0);

    const [stores, deals, rate] = await Promise.all([
        cheapSharkGet('stores', {}),
        cheapSharkGet('deals', { storeID: String(storeId), onSale: '1', sortBy: STORE_SORTS[sort], pageSize: String(STORE_PAGE_SIZE), pageNumber: String(page) }),
        getUsdToRon().catch(() => null),
    ]);
    const store = stores.find((item) => Number(item.storeID) === storeId && item.isActive === 1);
    if (!store) return res.status(404).json({ error: 'This store was not found.' });

    res.json({ store: toStore(store), sort, page, hasMore: deals.length === STORE_PAGE_SIZE, deals: toStoreDeals(deals, rate) });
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