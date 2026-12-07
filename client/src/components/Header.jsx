import ThemeSwitch from './ThemeSwitch.jsx';
import SearchBox from '../features/catalogue/SearchBox.jsx';
import NotificationBell from '../features/accounts/NotificationBell.jsx';
import './Header.css';

export default function Header({ currentView, onViewChange, currentUser }) {
    return (
        <header className="header">
            <a
                href="#deals"
                className="brand"
                onClick={(e) => {
                    e.preventDefault();
                    onViewChange?.('deals');
                }}
            >
                <svg viewBox="0 0 32 32" aria-hidden="true">
                    <rect width="32" height="32" rx="8" fill="var(--accent)" />
                    <path d="M16 5C17 12 20 15 27 16C20 17 17 20 16 27C15 20 12 17 5 16C12 15 15 12 16 5Z" fill="var(--on-accent)" />
                    <circle cx="24.5" cy="8" r="2" fill="var(--deal-bg)" />
                </svg>
                Price Crit
            </a>
            <SearchBox />
            <div className="header-nav">
                <nav className="nav-links">
                    <button
                        type="button"
                        className={`nav-button ${currentView === 'deals' ? 'active' : ''}`}
                        onClick={() => onViewChange?.('deals')}
                    >
                        Deals
                    </button>
                    <button
                        type="button"
                        className={`nav-button ${currentView === 'lows' ? 'active' : ''}`}
                        onClick={() => onViewChange?.('lows')}
                    >
                        Lows
                    </button>
                    <button
                        type="button"
                        className={`nav-button ${currentView === 'stats' ? 'active' : ''}`}
                        onClick={() => onViewChange?.('stats')}
                    >
                        Stats
                    </button>
                    <button
                        type="button"
                        className={`nav-button ${currentView === 'wishlists' ? 'active' : ''}`}
                        onClick={() => onViewChange?.('wishlists')}
                    >
                        Wishlists
                    </button>
                    <button
                        type="button"
                        className={`nav-button ${currentView === 'account' ? 'active' : ''}`}
                        onClick={() => onViewChange?.('account')}
                    >
                        {currentUser ? (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                <span>{currentUser.username}</span>
                                {currentUser.isVerified ? (
                                    <span style={{ color: '#2b8a3e', fontSize: '0.8rem' }}>✓</span>
                                ) : (
                                    <span style={{ color: '#e67700', fontSize: '0.8rem' }}>!</span>
                                )}
                            </span>
                        ) : (
                            'Account'
                        )}
                    </button>
                </nav>
                {currentUser && <NotificationBell />}
                <ThemeSwitch />
            </div>
        </header>
    );
}