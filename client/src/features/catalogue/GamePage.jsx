import { useEffect, useState } from 'react';
import './GamePage.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function price(value) {
    if (value === null) return '–';
    return value === 0 ? 'Free' : ron.format(value);
}

// renderActions and renderHistory let the other features add their part (wishlist button, price chart) to the page.
export default function GamePage({ gameId, renderActions, renderHistory }) {
    const [game, setGame] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setGame(null);
        setFailed(false);
        fetch(`/api/catalogue/game/${gameId}`)
            .then((response) => {
                if (!response.ok) throw new Error(`Game answered ${response.status}`);
                return response.json();
            })
            .then(setGame)
            .catch(() => setFailed(true));
    }, [gameId]);

    useEffect(() => {
        if (game) document.title = `${game.title} · Price Crit`;
        return () => {
            document.title = 'Price Crit';
        };
    }, [game]);

    if (failed) return <main className="page game-message">This game can't be loaded right now. Try again in a minute.</main>;
    if (!game) return <main className="page game-message">Loading…</main>;

    const best = game.offers[0];
    const details = game.details;

    return (
        <main className="page game">
            <section className="game-hero">
                <img
                    className="game-art"
                    src={game.image}
                    alt=""
                    onError={(event) => {
                        if (event.currentTarget.src !== game.fallbackImage) event.currentTarget.src = game.fallbackImage;
                    }}
                />
                <div className="game-summary">
                    <h1 className="game-title">{game.title}</h1>
                    {details && (
                        <ul className="game-facts">
                            {details.genres.map((genre) => (
                                <li key={genre} className="game-chip">
                                    {genre}
                                </li>
                            ))}
                            {details.releaseDate && <li className="game-fact">{details.releaseDate}</li>}
                            {details.metacriticScore !== null && (
                                <li className="game-fact game-score" title="Metacritic score">
                                    {details.metacriticScore}
                                </li>
                            )}
                        </ul>
                    )}

                    {best && (
                        <div className="game-best">
                            <span className="game-best-price">{price(best.price)}</span>
                            {best.discount > 0 && <span className="game-pill">−{best.discount}%</span>}
                            <span className="game-best-store">at {best.storeName}</span>
                        </div>
                    )}
                    {game.cheapestEver && (
                        <p className="game-low">
                            All-time low {price(game.cheapestEver.price)} · {longDate.format(new Date(game.cheapestEver.date))}
                        </p>
                    )}

                    <div className="game-actions">
                        {best && (
                            <a className="game-buy" href={best.url} target="_blank" rel="noreferrer">
                                Buy at {best.storeName}
                            </a>
                        )}
                        {renderActions?.(game)}
                    </div>
                </div>
            </section>

            <div className="game-body">
                <div className="game-main">
                    <section aria-labelledby="offers-heading">
                        <h2 id="offers-heading" className="game-heading">
                            Prices in every store
                        </h2>
                        {game.offers.length === 0 && <p className="game-empty">No store sells this game right now.</p>}
                        <ol className="offer-list">
                            {game.offers.map((offer, index) => (
                                <li key={offer.storeId} className={`offer${index === 0 ? ' offer-best' : ''}`}>
                                    <a className="offer-store" href={`/store/${offer.storeId}`}>
                                        {offer.storeLogo && <img src={offer.storeLogo} alt="" width="20" height="20" />}
                                        {offer.storeName}
                                    </a>
                                    <span className="offer-price">
                                        <strong>{price(offer.price)}</strong>
                                        {offer.discount > 0 && <s>{price(offer.regularPrice)}</s>}
                                    </span>
                                    <span className="offer-discount">{offer.discount > 0 && <span className="game-pill">−{offer.discount}%</span>}</span>
                                    <a className="offer-buy" href={offer.url} target="_blank" rel="noreferrer" aria-label={`Buy at ${offer.storeName}`}>
                                        Buy
                                    </a>
                                </li>
                            ))}
                        </ol>
                    </section>
                    {renderHistory?.(game)}
                </div>

                <aside className="game-side">
                    {details?.description && <p className="game-description">{details.description}</p>}
                    {details?.screenshots.length > 0 && (
                        <div className="game-shots">
                            {details.screenshots.map((shot) => (
                                <img key={shot} src={shot} alt="" loading="lazy" />
                            ))}
                        </div>
                    )}
                    {game.editions.length > 0 && (
                        <section aria-labelledby="editions-heading">
                            <h2 id="editions-heading" className="game-heading">
                                Editions and DLC
                            </h2>
                            <ul className="edition-list">
                                {game.editions.map((edition) => (
                                    <li key={edition.id}>
                                        <a href={`/game/${edition.id}`} className="edition">
                                            <span>{edition.title}</span>
                                            {edition.cheapest !== null && <span className="edition-price">{price(edition.cheapest)}</span>}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </aside>
            </div>
        </main>
    );
}