// F3 – Accounts, wishlists and alerts
// Account deletion (5.2): asks for the password, then removes the account and all its data.
import { useState } from 'react';
import { deleteAccountApi } from './api.js';
import { saveSession } from './session.js';
import './DeleteAccount.css';

export default function DeleteAccount() {
    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await deleteAccountApi(password);
            saveSession(null);
            window.location.assign('/');
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    if (!open) {
        return (
            <div className="delete-account">
                <button type="button" className="delete-link" onClick={() => setOpen(true)}>
                    Delete my account
                </button>
            </div>
        );
    }

    return (
        <form className="delete-account delete-open" onSubmit={submit}>
            <h2>Delete your account</h2>
            <p>Your account, wishlists, alerts and preferences will be removed. This can't be undone.</p>
            <label className="delete-field">
                <span>Password</span>
                <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} autoFocus />
            </label>
            {error && <p className="delete-error">{error}</p>}
            <div className="delete-actions">
                <button
                    type="button"
                    className="delete-cancel"
                    onClick={() => {
                        setOpen(false);
                        setPassword('');
                        setError(null);
                    }}
                >
                    Cancel
                </button>
                <button type="submit" className="delete-confirm" disabled={busy || !password}>
                    Delete account
                </button>
            </div>
        </form>
    );
}