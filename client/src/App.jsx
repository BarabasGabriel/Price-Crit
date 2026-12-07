import { useState } from 'react';
import Header from './components/Header.jsx';
import Shelf from './components/Shelf.jsx';
import Wishlists from './features/accounts/Wishlists.jsx';
import AccountAuth from './features/accounts/AccountAuth.jsx';
import SearchResults from './features/catalogue/SearchResults.jsx';
import GamePage from './features/catalogue/GamePage.jsx';
import PriceHistory from './features/price-history/PriceHistory.jsx';

const SHELVES = [
    { title: 'Biggest discounts', query: { sortBy: 'Savings', AAA: '1' } },
    { title: 'Newest deals', query: { sortBy: 'Recent' } },
    { title: 'Top rated on sale', query: { sortBy: 'Reviews', onSale: '1' } },
    { title: 'Free to keep', query: { upperPrice: '0' } },
];

const VIEWS = ['deals', 'wishlists', 'account'];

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
    const [currentUser, setCurrentUser] = useState(null);
    const path = window.location.pathname;
    const gameMatch = path.match(/^\/game\/(\d+)\/?$/);

    if (path === '/search') {
        return (
            <>
                <Header onViewChange={openView} currentUser={currentUser} />
                <SearchResults />
            </>
        );
    }

    if (gameMatch) {
        return (
            <>
                <Header onViewChange={openView} currentUser={currentUser} />
                <GamePage gameId={Number(gameMatch[1])} renderHistory={(game) => <PriceHistory game={game} />} />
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
                    SHELVES.map((shelf) => (
                        <Shelf key={shelf.title} title={shelf.title} query={shelf.query} />
                    ))
                )}
                {currentView === 'wishlists' && (
                    <Wishlists />
                )}
                {currentView === 'account' && (
                    <AccountAuth
                        currentUser={currentUser}
                        onUserChange={setCurrentUser}
                    />
                )}
            </main>
        </>
    );
}