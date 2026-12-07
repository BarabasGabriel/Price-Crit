// F1 – Game catalogue and price comparison
// Turns CheapShark's answer for one game, plus its Steam details, into what the game page shows.

const STEAM_IMAGE = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const CHEAPSHARK = 'https://www.cheapshark.com';

// CheapShark lists its stores once; the game page needs their names and logos.
export function toStoreMap(stores) {
    return new Map(
        stores.map((store) => [
            String(store.storeID),
            { name: store.storeName, logo: store.images?.logo ? `${CHEAPSHARK}${store.images.logo}` : null },
        ]),
    );
}

function sameStart(title, base) {
    return title.toLowerCase().startsWith(base.toLowerCase());
}

export function toGamePage({ gameId, lookup, stores, rate, details, related }) {
    const toRon = (usd) => (rate === null || usd === undefined ? null : Math.round(Number(usd) * rate * 100) / 100);
    const steamAppId = lookup.info.steamAppID ? Number(lookup.info.steamAppID) : null;
    const baseTitle = lookup.info.title;

    const offers = [...lookup.deals]
        .sort((a, b) => Number(a.price) - Number(b.price))
        .map((deal) => {
            const store = stores.get(String(deal.storeID));
            return {
                storeId: Number(deal.storeID),
                storeName: store?.name ?? 'Store',
                storeLogo: store?.logo ?? null,
                price: toRon(deal.price),
                regularPrice: toRon(deal.retailPrice),
                discount: Math.round(Number(deal.savings)),
                // CheapShark's deal ids are already URL-encoded.
                url: `${CHEAPSHARK}/redirect?dealID=${deal.dealID}`,
            };
        });

    const cheapestEver = lookup.cheapestPriceEver?.price
        ? {
              price: toRon(lookup.cheapestPriceEver.price),
              date: new Date(lookup.cheapestPriceEver.date * 1000).toISOString().slice(0, 10),
          }
        : null;

    // Editions and DLC are separate games on CheapShark; their titles start with the base game's title.
    const editions = related
        .filter((game) => Number(game.gameID) !== gameId && sameStart(game.external ?? '', baseTitle))
        .slice(0, 8)
        .map((game) => ({ id: Number(game.gameID), title: game.external, cheapest: toRon(game.cheapest) }));

    return {
        id: gameId,
        title: details?.title ?? baseTitle,
        steamAppId,
        image: steamAppId ? `${STEAM_IMAGE}/${steamAppId}/header.jpg` : lookup.info.thumb,
        fallbackImage: lookup.info.thumb,
        details: details
            ? {
                  description: details.description,
                  genres: details.genres,
                  releaseDate: details.releaseDate,
                  metacriticScore: details.metacriticScore,
                  screenshots: details.screenshots,
              }
            : null,
        offers,
        cheapestEver,
        editions,
    };
}