// F2 – Price history and analytics
// Historic lows feed (4.4): games whose price today is the lowest it has ever been, newest first.

const STEAM_IMAGE = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const DAY = 24 * 60 * 60 * 1000;

// lookups: CheapShark's answer to games?ids=…, keyed by game id. A game is in the feed when its cheapest
// deal today matches its all-time low and that low was first reached in the last `days` days.
export function findNewLows(lookups, stores, rate, now = Date.now(), days = 7) {
    const toRon = (usd) => (rate === null ? null : Math.round(Number(usd) * rate * 100) / 100);
    const lows = [];
    for (const [gameId, lookup] of Object.entries(lookups)) {
        const ever = lookup?.cheapestPriceEver;
        const cheapest = [...(lookup?.deals ?? [])].sort((a, b) => Number(a.price) - Number(b.price))[0];
        if (!ever?.price || !cheapest) continue;
        const reachedAt = Number(ever.date) * 1000;
        if (Number(cheapest.price) > Number(ever.price) + 0.005 || now - reachedAt > days * DAY) continue;

        const steamAppId = lookup.info?.steamAppID;
        lows.push({
            id: Number(gameId),
            title: lookup.info?.title ?? '',
            image: steamAppId ? `${STEAM_IMAGE}/${steamAppId}/capsule_184x69.jpg` : lookup.info?.thumb,
            fallbackImage: lookup.info?.thumb,
            price: toRon(cheapest.price),
            regularPrice: toRon(cheapest.retailPrice),
            discount: Math.round(Number(cheapest.savings)),
            store: stores.get(String(cheapest.storeID))?.name ?? 'Store',
            reachedOn: new Date(reachedAt).toISOString().slice(0, 10),
        });
    }
    return lows.sort((a, b) => b.reachedOn.localeCompare(a.reachedOn) || b.discount - a.discount);
}