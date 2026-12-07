// F2 – Price history and analytics
// Turns the saved store prices into one point per day: the cheapest store that day.

export function toDailyLows(rows) {
    const days = [];
    for (const row of rows) {
        const last = days.at(-1);
        if (last?.date === row.date) {
            if (row.price < last.price) Object.assign(last, row);
        } else {
            days.push({ ...row });
        }
    }

    let lowest = null;
    for (const day of days) {
        if (lowest === null || day.price < lowest.price) lowest = day;
    }
    return { days, lowest };
}