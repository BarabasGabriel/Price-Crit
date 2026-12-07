// F3 – Accounts, wishlists and alerts
// Steam wishlist import (5.7): reads a public Steam wishlist and finds each game on CheapShark.
import { cheapSharkGet } from '../catalogue/cheapshark.js';
import { getUsdToRon } from '../catalogue/exchangeRate.js';
import priceDb from '../price-history/db.js';

const HEADERS = { 'User-Agent': 'PriceCrit/1.0 (university project)' };
const MAX_GAMES = 100;

// Imported games are tracked, so the daily price job saves their prices and their alerts can go off.
const markTracked = priceDb.prepare(`
    INSERT INTO games (cheapshark_game_id, steam_app_id, title, tracked) VALUES (?, ?, ?, 1)
    ON CONFLICT (cheapshark_game_id) DO UPDATE SET tracked = 1
`);

// Accepts a profile link (…/profiles/7656… or …/id/name), a 17-digit SteamID64, or a custom profile name.
export function parseProfile(input) {
    const text = String(input ?? '').trim().replace(/\/+$/, '');
    if (!text) return null;
    const byId = text.match(/(?:^|\/profiles\/)(7656\d{13})$/);
    if (byId) return { steamId: byId[1] };
    const byName = text.match(/\/id\/([A-Za-z0-9_-]{2,32})$/) ?? text.match(/^([A-Za-z0-9_-]{2,32})$/);
    if (byName) return { vanity: byName[1] };
    return null;
}

// A custom profile name is turned into the SteamID64 through the profile's public XML page.
async function resolveSteamId(profile) {
    if (profile.steamId) return profile.steamId;
    const response = await fetch(`https://steamcommunity.com/id/${encodeURIComponent(profile.vanity)}/?xml=1`, { headers: HEADERS });
    if (!response.ok) throw new Error('profile');
    const match = (await response.text()).match(/<steamID64>(\d{17})<\/steamID64>/);
    if (!match) throw new Error('profile');
    return match[1];
}

// The app ids on a public wishlist, most wanted first. A private wishlist answers with no items.
export function appIdsFrom(answer) {
    const items = answer?.response?.items ?? [];
    return [...items].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)).map((item) => Number(item.appid)).filter(Boolean);
}

async function wishlistAppIds(steamId) {
    const response = await fetch(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${steamId}`, { headers: HEADERS });
    if (!response.ok) throw new Error('wishlist');
    return appIdsFrom(await response.json());
}

// Looks up each Steam game on CheapShark, three at a time; games no store sells are counted as missing.
async function findGames(appIds, rate) {
    const found = [];
    let missing = 0;
    const queue = [...appIds];
    const worker = async () => {
        while (queue.length > 0) {
            const appId = queue.shift();
            const matches = await cheapSharkGet('games', { steamAppID: String(appId) }).catch(() => []);
            const game = matches[0];
            if (!game) {
                missing += 1;
                continue;
            }
            try {
                markTracked.run(Number(game.gameID), appId, game.external);
            } catch {
                // Two CheapShark games can share a Steam id; the import still works without tracking.
            }
            found.push({
                gameId: Number(game.gameID),
                title: game.external,
                image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`,
                currentPrice: rate === null ? null : Math.round(Number(game.cheapest) * rate * 100) / 100,
                url: `/game/${game.gameID}`,
            });
        }
    };
    await Promise.all(Array.from({ length: 3 }, worker));
    return { found, missing };
}

// Returns the games ready to add to a wishlist, or throws Error('profile' | 'wishlist' | 'empty').
export async function readSteamWishlist(input) {
    const profile = parseProfile(input);
    if (!profile) throw new Error('profile');
    const steamId = await resolveSteamId(profile);
    const appIds = await wishlistAppIds(steamId);
    if (appIds.length === 0) throw new Error('empty');
    const rate = await getUsdToRon().catch(() => null);
    const { found, missing } = await findGames(appIds.slice(0, MAX_GAMES), rate);
    return { games: found, missing, skipped: Math.max(0, appIds.length - MAX_GAMES) };
}