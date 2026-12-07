import { useEffect, useState } from 'react';
import GameCover from '../../components/GameCover.jsx';
import './SearchResults.css';

const FILTERS = ['genre', 'store', 'minPrice', 'maxPrice', 'minDiscount', 'minRating'];
const DISCOUNTS = [25, 50, 75];
const RATINGS = [70, 80, 90];

function readUrl() {
    const params = new URLSearchParams(window.location.search);
    const query = {
        title: params.get('title') ?? '',
        sort: params.get('sort') === 'title' ? 'title' : 'price',
        page: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
    };
    for (const key of FILTERS) query[key] = params.get(key) ?? '';
    return query;
}

function toParams(query) {
    const params = new URLSearchParams({ title: query.title, sort: query.sort, page: String(query.page) });
    for (const key of FILTERS) if (query[key] !== '') params.set(key, query[key]);
    return params;
}

// A row of buttons where one choice is picked; picking it again clears it.
function Choices({ label, options, value, onChange }) {
    return (
        <fieldset className="filter">
            <legend>{label}</legend>
            <div className="filter-chips">
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        className={`filter-chip${value === option.value ? ' filter-chip-on' : ''}`}
                        aria-pressed={value === option.value}
                        onClick={() => onChange(value === option.value ? '' : option.value)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </fieldset>
    );
}

function Filters({ query, onChange }) {
    const [genres, setGenres] = useState([]);
    const [stores, setStores] = useState([]);
    const [minPrice, setMinPrice] = useState(query.minPrice);
    const [maxPrice, setMaxPrice] = useState(query.maxPrice);

    useEffect(() => {
        fetch('/api/catalogue/genres')
            .then((response) => (response.ok ? response.json() : []))
            .then(setGenres)
            .catch(() => { });
        fetch('/api/catalogue/stores')
            .then((response) => (response.ok ? response.json() : []))
            .then((list) => setStores(list.sort((a, b) => a.name.localeCompare(b.name))))
            .catch(() => { });
    }, []);

    useEffect(() => {
        setMinPrice(query.minPrice);
        setMaxPrice(query.maxPrice);
    }, [query.minPrice, query.maxPrice]);

    const applyPrice = (event) => {
        event.preventDefault();
        if (minPrice !== query.minPrice || maxPrice !== query.maxPrice) onChange({ minPrice, maxPrice });
    };

    const active = FILTERS.some((key) => query[key] !== '');

    return (
        <div className="filters">
            <Choices label="Genre" options={genres.map((genre) => ({ value: genre, label: genre }))} value={query.genre} onChange={(genre) => onChange({ genre })} />

            <label className="filter">
                <span className="filter-label">Store</span>
                <select value={query.store} onChange={(event) => onChange({ store: event.target.value })}>
                    <option value="">Any store</option>
                    {stores.map((store) => (
                        <option key={store.id} value={String(store.id)}>
                            {store.name}
                        </option>
                    ))}
                </select>
            </label>

            <form className="filter" onSubmit={applyPrice} onBlur={applyPrice}>
                <span className="filter-label">Price (RON)</span>
                <div className="filter-range">
                    <input type="number" min="0" inputMode="decimal" placeholder="Min" aria-label="Lowest price" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} />
                    <span aria-hidden="true">–</span>
                    <input type="number" min="0" inputMode="decimal" placeholder="Max" aria-label="Highest price" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
                </div>
            </form>

            <Choices label="Discount" options={DISCOUNTS.map((value) => ({ value: String(value), label: `${value}%+` }))} value={query.minDiscount} onChange={(minDiscount) => onChange({ minDiscount })} />

            <Choices label="Steam reviews" options={RATINGS.map((value) => ({ value: String(value), label: `${value}%+` }))} value={query.minRating} onChange={(minRating) => onChange({ minRating })} />

            {active && (
                <button type="button" className="filter-clear" onClick={() => onChange(Object.fromEntries(FILTERS.map((key) => [key, ''])))}>
                    Clear filters
                </button>
            )}
        </div>
    );
}

export default function SearchResults() {
    const [query, setQuery] = useState(readUrl);
    const [data, setData] = useState(null);
    const [failed, setFailed] = useState(false);

    // Back and forward buttons change the address bar, so read it again.
    useEffect(() => {
        const onPop = () => setQuery(readUrl());
        window.addEventListener('popstate', onPop);
        return () => window.removeEventListener('popstate', onPop);
    }, []);

    useEffect(() => {
        if (!query.title) return;
        setData(null);
        setFailed(false);
        fetch(`/api/catalogue/results?${toParams(query)}`)
            .then((response) => {
                if (!response.ok) throw new Error(`Results answered ${response.status}`);
                return response.json();
            })
            .then(setData)
            .catch(() => setFailed(true));
    }, [query]);

    const goTo = (changes) => {
        const next = { ...query, ...changes };
        window.history.pushState(null, '', `/search?${toParams(next)}`);
        setQuery(next);
    };

    const filter = (changes) => goTo({ ...changes, page: 1 });
    const activeCount = FILTERS.filter((key) => query[key] !== '').length;

    return (
        <main className="page results">
            <h1 className="results-heading">{query.title ? `Results for “${query.title}”` : 'Search'}</h1>

            {!query.title && <p className="results-message">Type a game name in the search box to find it.</p>}

            {query.title && (
                <div className="results-layout">
                    <aside className="results-side">
                        <details className="results-filters" open={window.matchMedia('(min-width: 861px)').matches}>
                            <summary>Filters{activeCount > 0 && <span className="filter-count">{activeCount}</span>}</summary>
                            <Filters query={query} onChange={filter} />
                        </details>
                    </aside>

                    <div className="results-main">
                        <div className="results-toolbar">
                            <span className="results-count">{data ? `${data.total} games` : ' '}</span>
                            <label className="results-sort">
                                Sort by
                                <select value={query.sort} onChange={(event) => goTo({ sort: event.target.value, page: 1 })}>
                                    <option value="price">Lowest price</option>
                                    <option value="title">Title A–Z</option>
                                </select>
                            </label>
                        </div>

                        {failed && <p className="results-message">These results can't be loaded right now. Try again in a minute.</p>}

                        {!failed && !data && <p className="results-message">Loading…</p>}

                        {data && data.results.length === 0 && <p className="results-message">No games match.</p>}

                        {data && data.results.length > 0 && (
                            <div className="results-grid">
                                {data.results.map((game) => (
                                    <GameCover key={game.id} game={game} />
                                ))}
                            </div>
                        )}

                        {data && data.totalPages > 1 && (
                            <nav className="results-pages" aria-label="Pages">
                                <button type="button" disabled={data.page <= 1} onClick={() => goTo({ page: data.page - 1 })}>
                                    Previous
                                </button>
                                <span>
                                    Page {data.page} of {data.totalPages}
                                </span>
                                <button type="button" disabled={data.page >= data.totalPages} onClick={() => goTo({ page: data.page + 1 })}>
                                    Next
                                </button>
                            </nav>
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}