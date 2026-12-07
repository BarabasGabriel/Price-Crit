// F3 – Accounts, wishlists and alerts
// The "Add to wishlist" button on a game page, with the kind of price alert the user wants.
import { useEffect, useState } from 'react';
import { addGameToWishlistApi, fetchWishlists, removeGameFromWishlistApi, updateGameInWishlistApi } from './api.js';
import './WishlistButton.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });

const ALERTS = [
    { type: 'target', label: 'It drops to my price' },
    { type: 'low', label: 'It hits a new all-time low' },
    { type: 'discount', label: 'It goes on sale' },
];

function alertText(item) {
    if (item.alertType === 'low') return 'alert on a new low';
    if (item.alertType === 'discount') return 'alert on any sale';
    return item.targetPrice === null ? null : `alert at ${ron.format(item.targetPrice)}`;
}

function findSaved(lists, gameId) {
    for (const list of lists) {
        const item = list.items.find((entry) => Number(entry.gameId) === gameId);
        if (item) return { list, item };
    }
    return null;
}

export default function WishlistButton({ game, signedIn }) {
    const [lists, setLists] = useState(null);
    const [open, setOpen] = useState(false);
    const [listId, setListId] = useState('');
    const [target, setTarget] = useState('');
    const [alertType, setAlertType] = useState('target');
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    const best = game.offers[0];

    useEffect(() => {
        if (!signedIn) return;
        fetchWishlists()
            .then(setLists)
            .catch(() => setLists([]));
    }, [signedIn, game.id]);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (event) => event.key === 'Escape' && setOpen(false);
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open]);

    if (!signedIn) {
        return (
            <a className="wish-button" href="/?view=account">
                Add to wishlist
            </a>
        );
    }
    if (!lists) return null;

    const saved = findSaved(lists, game.id);

    const openPanel = () => {
        setFailed(false);
        setListId(saved?.list.id ?? lists[0]?.id ?? '');
        const suggested = best?.price ? Math.floor(best.price * 0.8) : '';
        setTarget(saved ? (saved.item.targetPrice ?? suggested) : suggested);
        setAlertType(saved?.item.alertType ?? 'target');
        setOpen(true);
    };

    const run = async (action) => {
        setBusy(true);
        setFailed(false);
        try {
            await action();
            setLists(await fetchWishlists());
            setOpen(false);
        } catch {
            setFailed(true);
        } finally {
            setBusy(false);
        }
    };

    const targetPrice = alertType !== 'target' || target === '' ? null : Number(target);

    const onSave = (event) => {
        event.preventDefault();
        run(() =>
            saved
                ? updateGameInWishlistApi(saved.list.id, saved.item.id, { targetPrice, alertType })
                : addGameToWishlistApi(listId, {
                    gameId: game.id,
                    title: game.title,
                    image: game.image,
                    currentPrice: best?.price ?? null,
                    regularPrice: best?.regularPrice ?? null,
                    targetPrice,
                    alertType,
                    lowestPrice: game.cheapestEver?.price ?? null,
                    url: `/game/${game.id}`,
                }),
        );
    };

    return (
        <div className="wish">
            <button type="button" className={`wish-button${saved ? ' wish-saved' : ''}`} onClick={() => (open ? setOpen(false) : openPanel())} aria-expanded={open}>
                {saved ? (
                    <>
                        <span aria-hidden="true">♥</span> In {saved.list.name}
                        {alertText(saved.item) && <span className="wish-target">· {alertText(saved.item)}</span>}
                    </>
                ) : (
                    'Add to wishlist'
                )}
            </button>

            {open && (
                <form className="wish-panel" onSubmit={onSave}>
                    {!saved && lists.length > 1 && (
                        <label className="wish-field">
                            <span>List</span>
                            <select value={listId} onChange={(event) => setListId(event.target.value)}>
                                {lists.map((list) => (
                                    <option key={list.id} value={list.id}>
                                        {list.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    <label className="wish-field">
                        <span>Alert me when</span>
                        <select value={alertType} onChange={(event) => setAlertType(event.target.value)}>
                            {ALERTS.map((alert) => (
                                <option key={alert.type} value={alert.type}>
                                    {alert.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    {alertType === 'target' && (
                        <label className="wish-field">
                            <span>My price</span>
                            <span className="wish-price">
                                <input type="number" min="0" step="0.01" value={target} onChange={(event) => setTarget(event.target.value)} autoFocus />
                                RON
                            </span>
                        </label>
                    )}
                    {failed && <p className="wish-error">That didn't save. Try again.</p>}
                    <div className="wish-row">
                        {saved && (
                            <button type="button" className="wish-remove" disabled={busy} onClick={() => run(() => removeGameFromWishlistApi(saved.list.id, saved.item.id))}>
                                Remove
                            </button>
                        )}
                        <button type="submit" className="wish-save" disabled={busy}>
                            Save
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}