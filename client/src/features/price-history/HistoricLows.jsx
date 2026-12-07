// F2 – Price history and analytics
// Historic lows feed (4.4): games that just reached their lowest price ever, grouped by day.
import { useEffect, useState } from 'react';
import './HistoricLows.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });
const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });

function dayLabel(isoDay) {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (isoDay === today) return 'Today';
    if (isoDay === yesterday) return 'Yesterday';
    return dayName.format(new Date(`${isoDay}T12:00:00`));
}

function groupByDay(lows) {
    const days = [];
    for (const low of lows) {
        const last = days.at(-1);
        if (last?.day === low.reachedOn) last.lows.push(low);
        else days.push({ day: low.reachedOn, lows: [low] });
    }
    return days;
}

export default function HistoricLows() {
    const [lows, setLows] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        fetch('/api/price-history/lows')
            .then((response) => {
                if (!response.ok) throw new Error(`Lows answered ${response.status}`);
                return response.json();
            })
            .then(setLows)
            .catch(() => setFailed(true));
    }, []);

    return (
        <section className="lows">
            <h1 className="lows-heading">New all-time lows</h1>

            {failed && <p className="lows-message">The feed can't be loaded right now. Try again in a minute.</p>}
            {!failed && !lows && <p className="lows-message">Loading…</p>}
            {lows && lows.length === 0 && <p className="lows-message">No game reached a new low this week.</p>}

            {lows &&
                groupByDay(lows).map(({ day, lows: dayLows }) => (
                    <div key={day} className="lows-day">
                        <h2 className="lows-date">{dayLabel(day)}</h2>
                        <ul className="lows-list">
                            {dayLows.map((low) => (
                                <li key={low.id}>
                                    <a className="low" href={`/game/${low.id}`}>
                                        <img
                                            className="low-thumb"
                                            src={low.image}
                                            alt=""
                                            loading="lazy"
                                            onError={(event) => {
                                                if (event.currentTarget.src !== low.fallbackImage) event.currentTarget.src = low.fallbackImage;
                                            }}
                                        />
                                        <span className="low-text">
                                            <span className="low-title">{low.title}</span>
                                            <span className="low-where">
                                                <strong>{low.price === 0 ? 'Free' : ron.format(low.price)}</strong> at {low.store}
                                            </span>
                                        </span>
                                        {low.discount > 0 && <span className="low-discount">−{low.discount}%</span>}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
        </section>
    );
}