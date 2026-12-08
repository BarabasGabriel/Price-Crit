import { useState } from 'react';
import Header from './components/Header.jsx';
import Shelf from './components/Shelf.jsx';
import Wishlists from './features/accounts/Wishlists.jsx';
import AccountAuth from './features/accounts/AccountAuth.jsx';
import SearchResults from './features/catalogue/SearchResults.jsx';
import GamePage from './features/catalogue/GamePage.jsx';
import PriceHistory from './features/price-history/PriceHistory.jsx';
import WishlistButton from './features/accounts/WishlistButton.jsx';
import { loadSession, saveSession } from './features/accounts/session.js';
import { logoutUser } from './features/accounts/authApi.js';
import Preferences from './features/accounts/Preferences.jsx';
import SteamImport from './features/accounts/SteamImport.jsx';
import StorePage from './features/catalogue/StorePage.jsx';
import DeleteAccount from './features/accounts/DeleteAccount.jsx';
import HistoricLows from './features/price-history/HistoricLows.jsx';
import DealStats from './features/price-history/DealStats.jsx';
import EndingSoonShelf from './features/catalogue/EndingSoonShelf.jsx';
import SalesCalendar from './features/price-history/SalesCalendar.jsx';

const SHELVES = [
    { title: 'Biggest discounts', query: { sortBy: 'Savings', AAA: '1' } },
    { title: 'Newest deals', query: { sortBy: 'Recent' } },
    { title: 'Top rated on sale', query: { sortBy: 'Reviews', onSale: '1' } },
    { title: 'Free to keep', query: { upperPrice: '0' } },
];

const VIEWS = ['deals', 'lows', 'stats', 'wishlists', 'account'];

function viewFromUrl() {
    const view = new URLSearchParams(window.location.search).get('view');
    return VIEWS.includes(view) ? view : 'deals';
}

// From the search and game pages, the header buttons go back to the main page.
function openView(view) {
    window.location.assign(view === 'deals' ? '/' : `/?view=${view}`);
}

export default function App() {
    const [currentView, setCurrentView] = useState(viewFromUrl);
    const [currentUser, setCurrentUser] = useState(() => loadSession()?.user ?? null);
    // Changing this reloads the wishlists after a Steam import.
    const [wishlistsVersion, setWishlistsVersion] = useState(0);
    const path = window.location.pathname;
    const gameMatch = path.match(/^\/game\/(\d+)\/?$/);
    const storeMatch = path.match(/^\/store\/(\d+)\/?$/);

    // Signing in saves the account in the browser; signing out removes it.
    const changeUser = (user) => {
        if (user) {
            const session = loadSession();
            if (session) saveSession({ ...session, user });
        } else {
            logoutUser();
        }
        setCurrentUser(user);
    };

    if (path === '/search') {
        return (
            <>
                <Header onViewChange={openView} currentUser={currentUser} />
                <SearchResults />
            </>
        );
    }

    if (storeMatch) {
        return (
            <>
                <Header onViewChange={openView} currentUser={currentUser} />
                <StorePage storeId={Number(storeMatch[1])} />
            </>
        );
    }

    if (gameMatch) {
        return (
            <>
                <Header onViewChange={openView} currentUser={currentUser} />
                <GamePage
                    gameId={Number(gameMatch[1])}
                    renderActions={(game) => <WishlistButton game={game} signedIn={Boolean(currentUser)} />}
                    renderHistory={(game) => <PriceHistory game={game} />}
                />
            </>
        );
    }

    return (
        <>
            <Header
                currentView={currentView}
                onViewChange={setCurrentView}
                currentUser={currentUser}
            />
            <main className="page">
                {currentView === 'deals' && (
                    <>
                        {SHELVES.slice(0, 2).map((shelf) => (
                            <Shelf key={shelf.title} title={shelf.title} query={shelf.query} />
                        ))}
                        <EndingSoonShelf />
                        {SHELVES.slice(2).map((shelf) => (
                            <Shelf key={shelf.title} title={shelf.title} query={shelf.query} />
                        ))}
                    </>
                )}
                {currentView === 'lows' && <HistoricLows />}
                {currentView === 'stats' && (
                    <>
                        <DealStats />
                        <SalesCalendar />
                    </>
                )}
                {currentView === 'wishlists' && (
                    currentUser ? (
                        <>
                            <Wishlists key={wishlistsVersion} />
                            <SteamImport onImported={() => setWishlistsVersion((version) => version + 1)} />
                        </>
                    ) : (
                        <section className="signin-prompt">
                            <h2>Your wishlists</h2>
                            <p>Sign in to save games and get an alert when they drop to your price.</p>
                            <button type="button" className="wish-save" onClick={() => setCurrentView('account')}>
                                Sign in
                            </button>
                        </section>
                    )
                )}
                {currentView === 'account' && (
                    <>
                        <AccountAuth
                            currentUser={currentUser}
                            onUserChange={changeUser}
                        />
                        {currentUser && <Preferences key={currentUser.id} />}
                        {currentUser && <DeleteAccount />}
                    </>
                )}
            </main>
        </>
    );
}