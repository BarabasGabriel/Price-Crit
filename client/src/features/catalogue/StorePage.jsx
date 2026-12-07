// F1 – Game catalogue and price comparison
// Store page (3.6): one store's games on sale, as a list you can sort and extend.
import { useEffect, useState } from 'react';
import './StorePage.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });

const SORTS = [
    { value: 'discount', label: 'Biggest discount' },
    { value: 'price', label: 'Lowest price' },
    { value: 'newest', label: 'Newest' },
    { value: 'rating', label: 'Best rated' },
];

function price(value) {
    if (value === null) return '–';
    return value === 0 ? 'Free' : ron.format(value);
}

function sortFromUrl() {
    const sort = new URLSearchParams(window.location.search).get('sort');
    return SORTS.some((option) => option.value === sort) ? sort : 'discount';
}

export default function StorePage({ storeId }) {
    const [sort, setSort] = useState(sortFromUrl);
    const [store, setStore] = useState(null);
    const [deals, setDeals] = useState([]);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setLoading(true);
        setFailed(false);
        fetch(`/api/catalogue/store/${storeId}?sort=${sort}&page=${page}`)
            .then((response) => {
                if (!response.ok) throw new Error(`Store answered ${response.status}`);
                return response.json();
            })
            .then((data) => {
                setStore(data.store);
                setDeals((current) => (page === 0 ? data.deals : [...current, ...data.deals]));
                setHasMore(data.hasMore);
            })
            .catch(() => setFailed(true))
            .finally(() => setLoading(false));
    }, [storeId, sort, page]);

    useEffect(() => {
        if (store) document.title = `${store.name} deals · Price Crit`;
        return () => {
            document.title = 'Price Crit';
        };
    }, [store]);

    const changeSort = (value) => {
        window.history.replaceState(null, '', `/store/${storeId}?sort=${value}`);
        setDeals([]);
        setPage(0);
        setSort(value);
    };

    if (failed && !store) return <main className="page store-message">This store can't be loaded right now. Try again in a minute.</main>;
    if (!store) return <main className="page store-message">Loading…</main>;

    return (
        <main className="page store">
            <header className="store-head">
                {store.logo && <img className="store-logo" src={store.logo} alt="" />}
                <h1>{store.name}</h1>
            </header>

            <div className="store-sorts" role="group" aria-label="Sort deals">
                {SORTS.map((option) => (
                    <button key={option.value} type="button" className={`store-sort${sort === option.value ? ' store-sort-on' : ''}`} aria-pressed={sort === option.value} onClick={() => changeSort(option.value)}>
                        {option.label}
                    </button>
                ))}
            </div>

            {!loading && deals.length === 0 && <p className="store-message">This store has no games on sale right now.</p>}

            <ol className="store-list">
                {deals.map((deal) => (
                    <li key={deal.id}>
                        <a className="store-row" href={`/game/${deal.id}`}>
                            <img
                                className="store-thumb"
                                src={deal.image}
                                alt=""
                                loading="lazy"
                                onError={(event) => {
                                    if (event.currentTarget.src !== deal.fallbackImage) event.currentTarget.src = deal.fallbackImage;
                                }}
                            />
                            <span className="store-title">{deal.title}</span>
                            <span className="store-rating" title="Steam reviews">{deal.rating !== null && `${deal.rating}%`}</span>
                            <span className="store-discount">{deal.discount > 0 && `−${deal.discount}%`}</span>
                            <span className="store-price">
                                {deal.discount > 0 && <s>{price(deal.regularPrice)}</s>}
                                <strong>{price(deal.price)}</strong>
                            </span>
                        </a>
                    </li>
                ))}
            </ol>

            {loading && deals.length > 0 && <p className="store-message">Loading…</p>}
            {failed && store && <p className="store-message">More deals can't be loaded right now.</p>}
            {hasMore && !loading && (
                <button type="button" className="store-more" onClick={() => setPage(page + 1)}>
                    Show more
                </button>
            )}
        </main>
    );
}