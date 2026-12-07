// F2 – Price history and analytics
// Deal statistics (4.5): the week's biggest price drops and the average discount at each store.

const STEAM_IMAGE = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const WEEK = 7 * 24 * 60 * 60 * 1000;

// deals: CheapShark deals on sale. A drop is a price that changed in the last 7 days,
// measured in RON against the game's regular price. A game is counted once, at its biggest drop.
export function biggestDrops(deals, stores, rate, now = Date.now(), limit = 10) {
    if (rate === null) return [];
    const byGame = new Map();
    for (const deal of deals) {
        if (now - Number(deal.lastChange) * 1000 > WEEK) continue;
        const drop = (Number(deal.normalPrice) - Number(deal.salePrice)) * rate;
        if (drop <= 0) continue;
        const current = byGame.get(deal.gameID);
        if (!current || drop > current.drop) byGame.set(deal.gameID, { deal, drop });
    }
    return [...byGame.values()]
        .sort((a, b) => b.drop - a.drop)
        .slice(0, limit)
        .map(({ deal, drop }) => ({
            id: Number(deal.gameID),
            title: deal.title,
            image: deal.steamAppID ? `${STEAM_IMAGE}/${deal.steamAppID}/capsule_184x69.jpg` : deal.thumb,
            fallbackImage: deal.thumb,
            drop: Math.round(drop * 100) / 100,
            price: Math.round(Number(deal.salePrice) * rate * 100) / 100,
            discount: Math.round(Number(deal.savings)),
            store: stores.get(String(deal.storeID))?.name ?? 'Store',
        }));
}

// The average discount of the deals on sale at each store; stores with fewer than `minimum` deals are left out.
export function discountByStore(deals, stores, minimum = 3) {
    const totals = new Map();
    for (const deal of deals) {
        const entry = totals.get(deal.storeID) ?? { sum: 0, count: 0 };
        entry.sum += Number(deal.savings);
        entry.count += 1;
        totals.set(deal.storeID, entry);
    }
    return [...totals.entries()]
        .filter(([, entry]) => entry.count >= minimum)
        .map(([storeId, entry]) => ({
            id: Number(storeId),
            name: stores.get(String(storeId))?.name ?? 'Store',
            averageDiscount: Math.round(entry.sum / entry.count),
            deals: entry.count,
        }))
        .sort((a, b) => b.averageDiscount - a.averageDiscount);
}