// F2 – Price history and analytics
// Seasonal sales calendar (4.6): the big sales on a timeline from the first to the last one, with today marked.
import { useEffect, useState } from 'react';
import './SalesCalendar.css';

const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const monthName = new Intl.DateTimeFormat('en-GB', { month: 'short' });
const DAY = 24 * 60 * 60 * 1000;

function status(sale) {
    if (sale.status === 'now') return 'On now';
    if (sale.status === 'past') return 'Over';
    return sale.daysUntil === 1 ? 'Tomorrow' : `In ${sale.daysUntil} days`;
}

export default function SalesCalendar() {
    const [sales, setSales] = useState(null);

    useEffect(() => {
        fetch('/api/price-history/sales')
            .then((response) => (response.ok ? response.json() : []))
            .then(setSales)
            .catch(() => setSales([]));
    }, []);

    if (!sales || sales.length === 0) return null;

    // The timeline runs from the first day of the first sale's month to the last day of the last sale's month.
    const first = new Date(`${sales[0].start.slice(0, 7)}-01T00:00:00Z`);
    const lastEnd = new Date(`${sales.at(-1).end}T00:00:00Z`);
    const last = new Date(Date.UTC(lastEnd.getUTCFullYear(), lastEnd.getUTCMonth() + 1, 1));
    const span = last - first;
    const at = (iso) => ((new Date(`${iso}T00:00:00Z`) - first) / span) * 100;
    const months = [];
    for (let month = new Date(first); month < last; month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1))) {
        months.push(month);
    }
    const today = new Date().toISOString().slice(0, 10);
    const todayAt = at(today);

    return (
        <section className="sales" aria-labelledby="sales-heading">
            <h2 id="sales-heading">Big sales calendar</h2>

            <div className="sales-timeline" aria-hidden="true">
                <div className="sales-months">
                    {months.map((month) => (
                        <span key={month.toISOString()} style={{ left: `${at(month.toISOString().slice(0, 10))}%` }}>
                            {monthName.format(month)}
                        </span>
                    ))}
                </div>
                <div className="sales-track">
                    {sales.map((sale) => (
                        <span
                            key={sale.name}
                            className={`sales-bar sales-${sale.status}`}
                            style={{ left: `${at(sale.start)}%`, width: `max(6px, ${((new Date(sale.end) - new Date(sale.start) + DAY) / span) * 100}%)` }}
                            title={`${sale.name}: ${dayMonth.format(new Date(sale.start))} – ${dayMonth.format(new Date(sale.end))}`}
                        />
                    ))}
                    {todayAt >= 0 && todayAt <= 100 && <span className="sales-today" style={{ left: `${todayAt}%` }} />}
                </div>
            </div>

            <ol className="sales-list">
                {sales.map((sale) => (
                    <li key={sale.name} className={`sale sale-${sale.status}`}>
                        <span className="sale-name">{sale.name}</span>
                        <span className="sale-dates">
                            {dayMonth.format(new Date(sale.start))} – {dayMonth.format(new Date(sale.end))} {sale.end.slice(0, 4)}
                        </span>
                        <span className="sale-status">{status(sale)}</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}