// F2 – Price history and analytics
// Seasonal sales calendar (4.6): the big store-wide sales, as published by Valve on its Steamworks events page.
// Dates are inclusive. The 2027 Autumn and Winter sales are left out until Valve announces them.

export const SALES = [
    { name: 'Steam Autumn Sale', start: '2026-10-01', end: '2026-10-08' },
    { name: 'Steam Black Friday', start: '2026-11-26', end: '2026-11-30' },
    { name: 'Steam Winter Sale', start: '2026-12-17', end: '2027-01-04' },
    { name: 'Steam Spring Sale', start: '2027-03-18', end: '2027-03-25' },
    { name: 'Steam Summer Sale', start: '2027-06-24', end: '2027-07-08' },
];

// Each sale with whether it is over, on now or still to come, and how many days are left until it starts.
export function salesCalendar(today = new Date().toISOString().slice(0, 10)) {
    const dayMs = 24 * 60 * 60 * 1000;
    return SALES.map((sale) => {
        const status = sale.end < today ? 'past' : sale.start <= today ? 'now' : 'upcoming';
        const daysUntil = status === 'upcoming' ? Math.round((Date.parse(sale.start) - Date.parse(today)) / dayMs) : 0;
        return { ...sale, status, daysUntil };
    });
}