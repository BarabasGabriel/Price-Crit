// Compares today's best price with the lowest price ever seen: buy now, or wait for a sale.
export function getVerdict(current, lowest) {
    if (current === null || current === undefined || lowest === null || current === 0) return null;
    if (current <= lowest) return { tone: 'buy', label: 'Lowest price ever', detail: 'It has never been cheaper.' };
    const above = Math.round((current / lowest - 1) * 100);
    if (above <= 10) return { tone: 'good', label: 'Good time to buy', detail: `Only ${above}% above the lowest price.` };
    return { tone: 'wait', label: 'Wait for a sale', detail: `${above}% above the lowest price.` };
}