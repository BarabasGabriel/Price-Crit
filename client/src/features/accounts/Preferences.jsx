// F3 – Accounts, wishlists and alerts
// Alert preferences (5.8): which stores to watch and how often alerts arrive.
import { useEffect, useState } from 'react';
import { fetchPreferences, savePreferencesApi } from './api.js';
import './Preferences.css';

const FREQUENCIES = [
    { value: 'instant', label: 'Right away' },
    { value: 'daily', label: 'Once a day' },
    { value: 'weekly', label: 'Once a week' },
];

export default function Preferences() {
    const [stores, setStores] = useState([]);
    const [chosen, setChosen] = useState([]);
    const [frequency, setFrequency] = useState('instant');
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        fetch('/api/catalogue/stores')
            .then((response) => (response.ok ? response.json() : []))
            .then((list) => setStores(list.sort((a, b) => a.name.localeCompare(b.name))))
            .catch(() => { });
        fetchPreferences()
            .then((preferences) => {
                setChosen(preferences.stores);
                setFrequency(preferences.frequency);
                setStatus('ready');
            })
            .catch(() => setStatus('failed'));
    }, []);

    const toggle = (id) => {
        setChosen((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
        setStatus('ready');
    };

    const save = async (event) => {
        event.preventDefault();
        setStatus('saving');
        try {
            const saved = await savePreferencesApi({ stores: chosen, frequency });
            setChosen(saved.stores);
            setFrequency(saved.frequency);
            setStatus('saved');
        } catch {
            setStatus('error');
        }
    };

    if (status === 'loading') return null;
    if (status === 'failed') return null;

    return (
        <form className="prefs" onSubmit={save}>
            <h2>Alert preferences</h2>

            <fieldset className="prefs-group">
                <legend>Stores to watch</legend>
                <div className="prefs-chips">
                    <button
                        type="button"
                        className={`prefs-chip${chosen.length === 0 ? ' prefs-chip-on' : ''}`}
                        aria-pressed={chosen.length === 0}
                        onClick={() => {
                            setChosen([]);
                            setStatus('ready');
                        }}
                    >
                        All stores
                    </button>
                    {stores.map((store) => (
                        <button
                            key={store.id}
                            type="button"
                            className={`prefs-chip${chosen.includes(store.id) ? ' prefs-chip-on' : ''}`}
                            aria-pressed={chosen.includes(store.id)}
                            onClick={() => toggle(store.id)}
                        >
                            {store.name}
                        </button>
                    ))}
                </div>
            </fieldset>

            <fieldset className="prefs-group">
                <legend>Send me alerts</legend>
                <div className="prefs-segments">
                    {FREQUENCIES.map((option) => (
                        <label key={option.value} className={`prefs-segment${frequency === option.value ? ' prefs-segment-on' : ''}`}>
                            <input
                                type="radio"
                                name="frequency"
                                value={option.value}
                                checked={frequency === option.value}
                                onChange={() => {
                                    setFrequency(option.value);
                                    setStatus('ready');
                                }}
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div className="prefs-actions">
                {status === 'saved' && <span className="prefs-note">Saved</span>}
                {status === 'error' && <span className="prefs-note prefs-error">That didn't save. Try again.</span>}
                <button type="submit" className="prefs-save" disabled={status === 'saving'}>
                    Save
                </button>
            </div>
        </form>
    );
}