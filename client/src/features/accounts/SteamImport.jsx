// F3 – Accounts, wishlists and alerts
// Steam wishlist import (5.7): one row under the wishlists to copy a public Steam wishlist.
import { useState } from 'react';
import { importSteamWishlistApi } from './api.js';
import './SteamImport.css';

export default function SteamImport({ onImported }) {
    const [profile, setProfile] = useState('');
    const [alertType, setAlertType] = useState('discount');
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState(null);

    const submit = async (event) => {
        event.preventDefault();
        if (!profile.trim()) return;
        setBusy(true);
        setMessage(null);
        try {
            const result = await importSteamWishlistApi(profile.trim(), alertType);
            const games = (count) => (count === 1 ? '1 game' : `${count} games`);
            const notSold = result.missing > 0 ? ` ${games(result.missing)} from Steam ${result.missing === 1 ? "isn't" : "aren't"} sold in any store we track.` : '';
            setMessage({ ok: true, text: `Added ${games(result.added)} to “Steam wishlist”.${notSold}` });
            setProfile('');
            onImported?.();
        } catch (error) {
            setMessage({ ok: false, text: error.message });
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="steam-import" onSubmit={submit}>
            <svg className="steam-mark" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="15.5" cy="8.5" r="4" />
                <circle cx="15.5" cy="8.5" r="1.6" />
                <circle cx="7.5" cy="16" r="2.6" />
                <path d="M3 13.5 7.5 16l4.6-4.2" />
            </svg>
            <label className="steam-field">
                <span>Import from Steam</span>
                <input type="text" placeholder="Steam profile link" value={profile} onChange={(event) => setProfile(event.target.value)} disabled={busy} />
            </label>
            <label className="steam-field steam-alert">
                <span>Alert me when</span>
                <select value={alertType} onChange={(event) => setAlertType(event.target.value)} disabled={busy}>
                    <option value="discount">A game goes on sale</option>
                    <option value="low">A game hits a new low</option>
                    <option value="none">No alerts</option>
                </select>
            </label>
            <button type="submit" className="steam-button" disabled={busy || !profile.trim()}>
                {busy ? 'Importing…' : 'Import'}
            </button>
            {message && <p className={`steam-message${message.ok ? '' : ' steam-error'}`}>{message.text}</p>}
        </form>
    );
}