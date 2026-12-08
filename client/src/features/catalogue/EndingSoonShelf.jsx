// F1 – Game catalogue and price comparison
// Home page "Ending soon" shelf (3.5): free PC games you can keep, the giveaways ending first.
import { useEffect, useState } from 'react';
import '../../components/Shelf.css';
import '../../components/GameCover.css';
import './EndingSoonShelf.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });
const HOUR = 60 * 60 * 1000;

function timeLeft(endsAt, now = Date.now()) {
    const left = new Date(endsAt).getTime() - now;
    if (left < HOUR) return 'Ends within the hour';
    if (left < 24 * HOUR) return `Ends in ${Math.floor(left / HOUR)} h`;
    const days = Math.floor(left / (24 * HOUR));
    return days === 1 ? 'Ends tomorrow' : `Ends in ${days} days`;
}

export default function EndingSoonShelf() {
    const [games, setGames] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        fetch('/api/catalogue/ending-soon')
            .then((response) => {
                if (!response.ok) throw new Error(`Ending soon answered ${response.status}`);
                return response.json();
            })
            .then(setGames)
            .catch(() => setFailed(true));
    }, []);

    if (failed || (games && games.length === 0)) return null;

    return (
        <section className="shelf">
            <h2>Free, ending soon</h2>
            <div className="shelf-row">
                {games
                    ? games.map((game) => (
                        <a key={game.id} className="cover" href={game.url} target="_blank" rel="noreferrer">
                            <div className="cover-image">
                                <img src={game.image} alt="" loading="lazy" />
                                <span className="cover-badge ending-badge">{timeLeft(game.endsAt)}</span>
                            </div>
                            <span className="cover-title">{game.title}</span>
                            <span className="cover-price">
                                Free
                                {game.regularPrice !== null && <s>{ron.format(game.regularPrice)}</s>}
                                <span className="ending-store">{game.store}</span>
                            </span>
                        </a>
                    ))
                    : Array.from({ length: 6 }, (_, i) => <div key={i} className="shelf-placeholder" />)}
            </div>
        </section>
    );
}