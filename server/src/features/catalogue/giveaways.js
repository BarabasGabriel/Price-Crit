// F1 – Game catalogue and price comparison
// Home page "Ending soon" shelf (3.5): free PC game giveaways from GamerPower, the ones ending first.
// CheapShark doesn't say when a sale ends; GamerPower's giveaways do.
import db from '../price-history/db.js';
import './cheapshark.js';

const ONE_HOUR = 60 * 60 * 1000;
const URL = 'https://www.gamerpower.com/api/giveaways?platform=pc&type=game';
const CACHE_KEY = 'gamerpower:pc-games';

const readCache = db.prepare('SELECT body, fetched_at FROM cheapshark_cache WHERE cache_key = ?');
const writeCache = db.prepare(`
    INSERT INTO cheapshark_cache (cache_key, body, fetched_at) VALUES (?, ?, ?)
    ON CONFLICT (cache_key) DO UPDATE SET body = excluded.body, fetched_at = excluded.fetched_at
`);

// GamerPower's list, kept for an hour like CheapShark's answers.
export async function getGiveaways() {
    const cached = readCache.get(CACHE_KEY);
    if (cached && Date.now() - cached.fetched_at < ONE_HOUR) return JSON.parse(cached.body);
    try {
        const response = await fetch(URL, { headers: { 'User-Agent': 'PriceCrit/1.0 (university project)', Accept: 'application/json' } });
        if (!response.ok) throw new Error(`GamerPower answered ${response.status}`);
        const body = await response.text();
        writeCache.run(CACHE_KEY, body, Date.now());
        return JSON.parse(body);
    } catch (error) {
        if (cached) return JSON.parse(cached.body);
        throw error;
    }
}

// GamerPower writes dates as "2026-12-12 23:59:00" and "N/A" when a giveaway has no end.
function endTime(text) {
    const time = Date.parse(`${String(text).replace(' ', 'T')}Z`);
    return Number.isNaN(time) ? null : time;
}

// The store comes first in GamerPower's platform list, e.g. "PC, Epic Games Store".
function storeOf(platforms) {
    const parts = String(platforms ?? '').split(',').map((part) => part.trim());
    return parts.find((part) => part && part !== 'PC') ?? 'PC';
}

export function endingSoon(giveaways, rate, now = Date.now(), limit = 12) {
    return giveaways
        .filter((giveaway) => giveaway.status !== 'Expired')
        .map((giveaway) => ({ giveaway, ends: endTime(giveaway.end_date) }))
        .filter(({ ends }) => ends !== null && ends > now)
        .sort((a, b) => a.ends - b.ends)
        .slice(0, limit)
        .map(({ giveaway, ends }) => {
            const worth = Number.parseFloat(String(giveaway.worth).replace(/[^\d.]/g, ''));
            return {
                id: giveaway.id,
                title: giveaway.title.replace(/\s*\((Epic Games|Steam|GOG|Prime Gaming|Ubisoft)[^)]*\)\s*giveaway$/i, '').replace(/\s*giveaway$/i, ''),
                image: giveaway.thumbnail,
                store: storeOf(giveaway.platforms),
                regularPrice: Number.isFinite(worth) && rate !== null ? Math.round(worth * rate * 100) / 100 : null,
                endsAt: new Date(ends).toISOString(),
                url: giveaway.open_giveaway_url,
            };
        });
}