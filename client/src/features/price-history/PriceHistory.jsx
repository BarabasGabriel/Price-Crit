import { useEffect, useState } from 'react';
import { getVerdict } from './verdict.js';
import './PriceHistory.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });
const ronShort = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 16, right: 16, bottom: 28, left: 48 };

// The part of a sale that falls inside the chart, as the first and last day index it covers.
function saleSpans(days, sales) {
    return sales
        .map((sale) => {
            const inside = days.map((day, index) => (day.date >= sale.start && day.date <= sale.end ? index : -1)).filter((index) => index >= 0);
            return inside.length ? { name: sale.name, first: inside[0], last: inside.at(-1) } : null;
        })
        .filter(Boolean);
}

function Chart({ days, lowest, sales }) {
    const [hover, setHover] = useState(null);
    const prices = days.map((day) => day.price);
    const low = Math.min(...prices, lowest ?? Infinity);
    const high = Math.max(...prices);
    const spread = Math.max(high - low, high * 0.1, 1);
    const yMin = Math.max(0, low - spread * 0.15);
    const yMax = high + spread * 0.15;

    const x = (index) => PAD.left + (index / (days.length - 1)) * (WIDTH - PAD.left - PAD.right);
    const y = (price) => PAD.top + (1 - (price - yMin) / (yMax - yMin)) * (HEIGHT - PAD.top - PAD.bottom);

    // A price holds until the next day's price, so the line moves in steps.
    const line = days.map((day, index) => (index === 0 ? `M${x(0)},${y(day.price)}` : `H${x(index)}V${y(day.price)}`)).join('');
    const area = `${line}V${HEIGHT - PAD.bottom}H${x(0)}Z`;
    const ticks = [yMin, (yMin + yMax) / 2, yMax];

    const onMove = (event) => {
        const box = event.currentTarget.getBoundingClientRect();
        const svgX = ((event.clientX - box.left) / box.width) * WIDTH;
        const step = (WIDTH - PAD.left - PAD.right) / (days.length - 1);
        setHover(Math.min(days.length - 1, Math.max(0, Math.round((svgX - PAD.left) / step))));
    };

    const point = hover === null ? null : days[hover];
    const spans = saleSpans(days, sales);
    const step = (WIDTH - PAD.left - PAD.right) / (days.length - 1);
    const saleOn = (index) => spans.find((span) => index >= span.first && index <= span.last);

    return (
        <div className="history-chart">
            <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label="Lowest price per day">
                {ticks.map((tick) => (
                    <g key={tick}>
                        <line className="history-grid" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(tick)} y2={y(tick)} />
                        <text className="history-axis" x={PAD.left - 8} y={y(tick) + 4} textAnchor="end">
                            {ronShort.format(tick)}
                        </text>
                    </g>
                ))}
                {lowest !== null && (
                    <line className="history-low" x1={PAD.left} x2={WIDTH - PAD.right} y1={y(lowest)} y2={y(lowest)} />
                )}
                {spans.map((span) => {
                    const left = x(span.first);
                    const right = Math.min(x(span.last) + step, WIDTH - PAD.right);
                    return (
                        <g key={span.name}>
                            <rect className="history-sale" x={left} y={PAD.top} width={Math.max(right - left, 3)} height={HEIGHT - PAD.top - PAD.bottom} />
                            <text className="history-sale-label" x={left + 6} y={PAD.top + 14}>
                                {span.name.replace('Steam ', '')}
                            </text>
                        </g>
                    );
                })}
                <path className="history-area" d={area} />
                <path className="history-line" d={line} />
                <text className="history-axis" x={PAD.left} y={HEIGHT - 8}>
                    {shortDate.format(new Date(days[0].date))}
                </text>
                <text className="history-axis" x={WIDTH - PAD.right} y={HEIGHT - 8} textAnchor="end">
                    {shortDate.format(new Date(days.at(-1).date))}
                </text>
                {point && (
                    <g>
                        <line className="history-guide" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={HEIGHT - PAD.bottom} />
                        <circle className="history-dot" cx={x(hover)} cy={y(point.price)} r="5" />
                    </g>
                )}
            </svg>
            {point && (
                <div className="history-tip" style={{ left: `${(x(hover) / WIDTH) * 100}%` }}>
                    <strong>{ron.format(point.price)}</strong>
                    <span>
                        {point.store} · {shortDate.format(new Date(point.date))}
                    </span>
                    {saleOn(hover) && <span>{saleOn(hover).name}</span>}
                </div>
            )}
        </div>
    );
}

export default function PriceHistory({ game }) {
    const [history, setHistory] = useState(null);
    const [sales, setSales] = useState([]);

    useEffect(() => {
        fetch('/api/price-history/sales')
            .then((response) => (response.ok ? response.json() : []))
            .then(setSales)
            .catch(() => { });
    }, []);

    useEffect(() => {
        setHistory(null);
        fetch(`/api/price-history/game/${game.id}`)
            .then((response) => (response.ok ? response.json() : { days: [], lowest: null }))
            .then(setHistory)
            .catch(() => setHistory({ days: [], lowest: null }));
    }, [game.id]);

    if (!history) return null;

    // The lowest price is the lower of CheapShark's all-time low and the lowest we saved.
    const candidates = [game.cheapestEver, history.lowest].filter((item) => item && item.price !== null);
    const lowest = candidates.length ? candidates.reduce((a, b) => (b.price < a.price ? b : a)) : null;
    const verdict = getVerdict(game.offers[0]?.price ?? null, lowest?.price ?? null);
    // A big sale on now, or starting within 30 days, helps decide whether to wait.
    const nextSale = sales.find((sale) => sale.status === 'now' || (sale.status === 'upcoming' && sale.daysUntil <= 30));

    return (
        <section aria-labelledby="history-heading" className="history">
            <h2 id="history-heading" className="game-heading">
                Price history
            </h2>

            {verdict && (
                <div className={`verdict verdict-${verdict.tone}`}>
                    <strong>{verdict.label}</strong>
                    <span>{verdict.detail}</span>
                </div>
            )}

            {nextSale && (
                <p className="history-sale-note">
                    {nextSale.status === 'now' ? `${nextSale.name} is on until ${longDate.format(new Date(nextSale.end))}.` : `${nextSale.name} starts in ${nextSale.daysUntil} ${nextSale.daysUntil === 1 ? 'day' : 'days'}, on ${longDate.format(new Date(nextSale.start))}.`}
                </p>
            )}

            {history.days.length >= 2 ? (
                <Chart days={history.days} lowest={lowest?.price ?? null} sales={sales} />
            ) : (
                <p className="history-empty">
                    Tracking since {longDate.format(new Date(history.days[0]?.date ?? Date.now()))}.
                </p>
            )}

            {lowest && (
                <p className="history-legend">
                    <span className="history-key" aria-hidden="true" />
                    Lowest price {ron.format(lowest.price)} · {longDate.format(new Date(lowest.date))}
                </p>
            )}
        </section>
    );
}