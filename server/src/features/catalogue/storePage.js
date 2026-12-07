// F1 – Game catalogue and price comparison
// Store page (3.6): one store and every game it has on sale.

const STEAM_IMAGE = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const CHEAPSHARK = 'https://www.cheapshark.com';

// How the store page can be sorted, and CheapShark's name for each order.
export const STORE_SORTS = { discount: 'Savings', price: 'Price', newest: 'Recent', rating: 'Reviews' };

export function toStore(store) {
    return {
        id: Number(store.storeID),
        name: store.storeName,
        logo: store.images?.logo ? `${CHEAPSHARK}${store.images.logo}` : null,
    };
}

export function toStoreDeals(deals, rate) {
    const toRon = (usd) => (rate === null ? null : Math.round(Number(usd) * rate * 100) / 100);
    return deals.map((deal) => ({
        id: Number(deal.gameID),
        title: deal.title,
        price: toRon(deal.salePrice),
        regularPrice: toRon(deal.normalPrice),
        discount: Math.round(Number(deal.savings)),
        rating: Number(deal.steamRatingPercent) || null,
        image: deal.steamAppID ? `${STEAM_IMAGE}/${deal.steamAppID}/capsule_184x69.jpg` : deal.thumb,
        fallbackImage: deal.thumb,
    }));
}