// F1 – Game catalogue and price comparison
// Search filters (3.2): genre, store, price range, minimum discount and Steam rating.

// The genres Steam uses most; a game can have several.
export const GENRES = ['Action', 'Adventure', 'RPG', 'Strategy', 'Simulation', 'Sports', 'Racing', 'Casual', 'Indie', 'Massively Multiplayer'];

// Reads the filters from the address, ignoring anything that isn't a valid value.
export function readFilters(query) {
    const number = (value) => {
        const parsed = Number.parseFloat(value);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
    };
    return {
        genre: GENRES.includes(query.genre) ? query.genre : null,
        store: Number.parseInt(query.store, 10) > 0 ? String(Number.parseInt(query.store, 10)) : null,
        minPrice: number(query.minPrice),
        maxPrice: number(query.maxPrice),
        minDiscount: number(query.minDiscount),
        minRating: number(query.minRating),
    };
}

// CheapShark lists one deal per game per store; keep each game's cheapest store.
export function cheapestPerGame(deals) {
    const games = new Map();
    for (const deal of deals) {
        const current = games.get(deal.gameID);
        if (!current || Number(deal.salePrice) < Number(current.salePrice)) games.set(deal.gameID, deal);
    }
    return [...games.values()];
}

// Keeps the games that pass every filter except genre, which needs Steam details and is checked after.
// Without today's exchange rate the price range can't be checked in RON, so it is skipped.
export function applyFilters(deals, filters, rate) {
    return deals.filter((deal) => {
        const price = rate === null ? null : Number(deal.salePrice) * rate;
        if (price !== null && filters.minPrice !== null && price < filters.minPrice) return false;
        if (price !== null && filters.maxPrice !== null && price > filters.maxPrice) return false;
        if (filters.minDiscount !== null && Number(deal.savings) < filters.minDiscount) return false;
        if (filters.minRating !== null && Number(deal.steamRatingPercent) < filters.minRating) return false;
        return true;
    });
}