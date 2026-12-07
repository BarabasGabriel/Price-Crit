// F3 – Accounts, wishlists and alerts
// The bell in the header: price alerts for games that reached their target price.
import { useEffect, useRef, useState } from 'react';
import { fetchNotifications, markNotificationsReadApi } from './api.js';
import './NotificationBell.css';

const ron = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });
const when = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

function reason(notification) {
    if (notification.alertType === 'low') return 'new all-time low';
    if (notification.alertType === 'discount') return notification.discount ? `${notification.discount}% off` : 'on sale';
    return `your price ${ron.format(notification.targetPrice)}`;
}

export default function NotificationBell() {
    const [notifications, setNotifications] = useState([]);
    const [open, setOpen] = useState(false);
    const box = useRef(null);

    useEffect(() => {
        const load = () =>
            fetchNotifications()
                .then(setNotifications)
                .catch(() => { });
        load();
        const timer = setInterval(load, 60 * 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        if (!open) return undefined;
        const onClick = (event) => box.current && !box.current.contains(event.target) && setOpen(false);
        const onKey = (event) => event.key === 'Escape' && setOpen(false);
        document.addEventListener('mousedown', onClick);
        window.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onClick);
            window.removeEventListener('keydown', onKey);
        };
    }, [open]);

    const unread = notifications.filter((notification) => !notification.read).length;

    const toggle = () => {
        setOpen(!open);
        if (!open && unread > 0) {
            markNotificationsReadApi()
                .then(() => setNotifications((list) => list.map((notification) => ({ ...notification, read: true }))))
                .catch(() => { });
        }
    };

    return (
        <div className="bell" ref={box}>
            <button type="button" className="bell-button" onClick={toggle} aria-expanded={open} aria-label={unread > 0 ? `${unread} new price alerts` : 'Price alerts'}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16Z" />
                    <path d="M10 20a2 2 0 0 0 4 0" />
                </svg>
                {unread > 0 && <span className="bell-count">{unread}</span>}
            </button>

            {open && (
                <div className="bell-panel">
                    {notifications.length === 0 ? (
                        <p className="bell-empty">No price alerts yet.</p>
                    ) : (
                        <ul className="bell-list">
                            {notifications.map((notification) => (
                                <li key={notification.id}>
                                    <a href={notification.url || '#'} className={`bell-item${notification.read ? '' : ' bell-new'}`}>
                                        <strong>{notification.title}</strong>
                                        <span>
                                            {ron.format(notification.price)}
                                            {notification.store && ` at ${notification.store}`} · {reason(notification)}
                                        </span>
                                        <time dateTime={notification.createdAt}>{when.format(new Date(notification.createdAt))}</time>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}