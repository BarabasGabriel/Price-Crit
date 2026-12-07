// F2 – Price history and analytics
// Deal statistics (4.5): the week's biggest price drops and the average discount at each store.
import { useEffect, useState } from 'react';
import './DealStats.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });

export default function DealStats() {
    const [stats, setStats] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        fetch('/api/price-history/stats')
            .then((response) => {
                if (!response.ok) throw new Error(`Stats answered ${response.status}`);
                return response.json();
            })
            .then(setStats)
            .catch(() => setFailed(true));
    }, []);

    return (
        <section className="stats">
            <h1 className="stats-heading">Deal statistics</h1>

            {failed && <p className="stats-message">The statistics can't be loaded right now. Try again in a minute.</p>}
            {!failed && !stats && <p className="stats-message">Loading…</p>}

            {stats && (
                <div className="stats-grid">
                    <section className="stats-panel" aria-labelledby="drops-heading">
                        <h2 id="drops-heading">Biggest drops this week</h2>
                        {stats.drops.length === 0 && <p className="stats-message">No prices dropped this week.</p>}
                        <ol className="drops">
                            {stats.drops.map((drop, index) => (
                                <li key={drop.id}>
                                    <a className="drop" href={`/game/${drop.id}`}>
                                        <span className="drop-rank">{index + 1}</span>
                                        <img
                                            className="drop-thumb"
                                            src={drop.image}
                                            alt=""
                                            loading="lazy"
                                            onError={(event) => {
                                                if (event.currentTarget.src !== drop.fallbackImage) event.currentTarget.src = drop.fallbackImage;
                                            }}
                                        />
                                        <span className="drop-text">
                                            <span className="drop-title">{drop.title}</span>
                                            <span className="drop-store">
                                                {drop.store} · now {drop.price === 0 ? 'free' : ron.format(drop.price)}
                                            </span>
                                        </span>
                                        <span className="drop-amount">−{ron.format(drop.drop)}</span>
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </section>

                    <section className="stats-panel" aria-labelledby="stores-heading">
                        <h2 id="stores-heading">Average discount by store</h2>
                        {stats.stores.length === 0 && <p className="stats-message">Not enough deals to compare stores.</p>}
                        <table className="store-bars">
                            <thead>
                                <tr>
                                    <th scope="col">Store</th>
                                    <th scope="col">Average discount</th>
                                    <th scope="col">Deals</th>
                                </tr>
                            </thead>
                            <tbody>
                                {stats.stores.map((store) => (
                                    <tr key={store.id} className="store-bar" title={`${store.name}: ${store.averageDiscount}% average over ${store.deals} deals`}>
                                        <th scope="row">
                                            <a href={`/store/${store.id}`}>{store.name}</a>
                                        </th>
                                        <td className="store-bar-track">
                                            <span className="store-bar-fill" style={{ width: `${store.averageDiscount}%` }} />
                                            <span className="store-bar-value">{store.averageDiscount}%</span>
                                        </td>
                                        <td className="store-bar-deals">{store.deals}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                </div>
            )}
        </section>
    );
}