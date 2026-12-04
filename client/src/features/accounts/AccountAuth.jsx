import { useState, useEffect } from 'react';
import {
    registerUser,
    verifyEmail,
    loginUser,
    resendVerification,
    forgotPassword,
    resetPassword,
    updateProfile,
} from './authApi.js';
import './Auth.css';

export default function AccountAuth({ currentUser, onUserChange }) {
    const [mode, setMode] = useState('register'); // 'register' | 'login' | 'forgot' | 'reset'
    const [email, setEmail] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [error, setError] = useState(null);
    const [successMessage, setSuccessMessage] = useState(null);
    const [loading, setLoading] = useState(false);

    // Simulated email inbox showing verification or reset link
    const [mockEmailReceived, setMockEmailReceived] = useState(null);
    const [mockResetEmail, setMockResetEmail] = useState(null);

    // Profile editing state
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [editUsername, setEditUsername] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [editNewPassword, setEditNewPassword] = useState('');

    // Check for #verify=<token> in the URL hash
    useEffect(() => {
        const checkHash = async () => {
            const hash = window.location.hash;
            if (hash.startsWith('#verify=')) {
                const token = hash.replace('#verify=', '');
                if (token) {
                    setLoading(true);
                    try {
                        const res = await verifyEmail(token);
                        setSuccessMessage(res.message || 'Email successfully verified! You can now log in.');
                        if (currentUser && currentUser.email === res.user?.email) {
                            onUserChange({ ...currentUser, isVerified: true });
                        }
                    } catch (err) {
                        setError(err.message);
                    } finally {
                        setLoading(false);
                        window.location.hash = '';
                    }
                }
            } else if (hash.startsWith('#reset-password=')) {
                const token = hash.replace('#reset-password=', '');
                if (token) {
                    setResetToken(token);
                    setMode('reset');
                    setError(null);
                    setSuccessMessage(null);
                    window.location.hash = '';
                }
            }
        };

        checkHash();
        window.addEventListener('hashchange', checkHash);
        if (mode === 'forgot') {
        return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Reset Password</h2>
                    <p>Enter your email address to receive a password reset link.</p>
                </div>

                {error && <div className="auth-alert auth-alert-error">{error}</div>}
                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

                {mockResetEmail && (
                    <div className="verification-inbox-sim">
                        <div className="inbox-title">
                            ✉ Simulated Email to {mockResetEmail.email}
                        </div>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            Subject: <strong>Reset your Price Crit password</strong>
                        </p>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            Click the link below to set a new password:
                        </p>
                        <a
                            href={mockResetEmail.link}
                            className="verification-link-btn"
                            onClick={(e) => {
                                e.preventDefault();
                                window.location.hash = `reset-password=${mockResetEmail.token}`;
                            }}
                        >
                            Reset Password
                        </a>
                    </div>
                )}

                <form className="auth-form" onSubmit={handleForgotPassword}>
                    <div className="form-group">
                        <label htmlFor="forgot-email">Email Address *</label>
                        <input
                            id="forgot-email"
                            type="email"
                            required
                            className="form-input"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px', padding: '10px' }}>
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                </form>

                <div className="auth-toggle">
                    <span>
                        Remembered your password?{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setMode('login');
                                setError(null);
                                setSuccessMessage(null);
                            }}
                        >
                            Back to Sign In
                        </button>
                    </span>
                </div>
            </div>
        );
    }

    if (mode === 'reset') {
        return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Set New Password</h2>
                    <p>Choose a new password for your account.</p>
                </div>

                {error && <div className="auth-alert auth-alert-error">{error}</div>}
                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

                <form className="auth-form" onSubmit={handleResetPassword}>
                    <div className="form-group">
                        <label htmlFor="reset-new-password">New Password *</label>
                        <input
                            id="reset-new-password"
                            type="password"
                            required
                            minLength={6}
                            className="form-input"
                            placeholder="••••••••"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <span className="form-hint">Must be at least 6 characters.</span>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px', padding: '10px' }}>
                        {loading ? 'Resetting...' : 'Reset Password'}
                    </button>
                </form>
            </div>
        );
    }

    return () => window.removeEventListener('hashchange', checkHash);
    }, [currentUser, onUserChange]);

    const handleRegister = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        setMockEmailReceived(null);
        setLoading(true);

        try {
            const res = await registerUser({ email, username, password });
            setSuccessMessage(res.message);
            // Save mock email delivery
            setMockEmailReceived({
                email: res.user.email,
                link: res.verificationLink,
                token: res.verificationToken,
            });
            onUserChange(res.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        setLoading(true);

        try {
            const res = await loginUser({ email, password });
            setSuccessMessage(`Welcome back, ${res.user.username}!`);
            onUserChange(res.user);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (!currentUser?.email && !email) return;
        setError(null);
        try {
            const res = await resendVerification(currentUser?.email || email);
            setSuccessMessage('A fresh verification link has been issued.');
            setMockEmailReceived({
                email: res.email || currentUser?.email || email,
                link: res.verificationLink,
                token: res.verificationToken,
            });
        } catch (err) {
            setError(err.message);
        }
    };

    const handleLogout = () => {
        onUserChange(null);
        setMockEmailReceived(null);
        setMockResetEmail(null);
        setIsEditingProfile(false);
        setSuccessMessage('You have logged out.');
    };

    const handleForgotPassword = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        setMockResetEmail(null);
        setLoading(true);

        try {
            const res = await forgotPassword(email);
            setSuccessMessage(res.message);
            setMockResetEmail({
                email,
                link: res.resetLink,
                token: res.resetToken,
            });
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        setLoading(true);

        try {
            const res = await resetPassword({ token: resetToken, newPassword });
            setSuccessMessage(res.message);
            setNewPassword('');
            setResetToken('');
            setMockResetEmail(null);
            setMode('login');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleStartEditProfile = () => {
        setEditUsername(currentUser.username || '');
        setEditEmail(currentUser.email || '');
        setCurrentPassword('');
        setEditNewPassword('');
        setError(null);
        setSuccessMessage(null);
        setIsEditingProfile(true);
    };

    const handleSaveProfile = async (e) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);
        setLoading(true);

        try {
            const payload = {
                userId: currentUser.id,
                username: editUsername,
                email: editEmail,
            };
            if (editNewPassword) {
                payload.currentPassword = currentPassword;
                payload.newPassword = editNewPassword;
            }
            const res = await updateProfile(payload);
            onUserChange(res.user);
            setSuccessMessage(res.message);
            setIsEditingProfile(false);
            setCurrentPassword('');
            setEditNewPassword('');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // If already logged in, show user profile card and verification state
    if (currentUser) {
        if (mode === 'forgot') {
        return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Reset Password</h2>
                    <p>Enter your email address to receive a password reset link.</p>
                </div>

                {error && <div className="auth-alert auth-alert-error">{error}</div>}
                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

                {mockResetEmail && (
                    <div className="verification-inbox-sim">
                        <div className="inbox-title">
                            ✉ Simulated Email to {mockResetEmail.email}
                        </div>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            Subject: <strong>Reset your Price Crit password</strong>
                        </p>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            Click the link below to set a new password:
                        </p>
                        <a
                            href={mockResetEmail.link}
                            className="verification-link-btn"
                            onClick={(e) => {
                                e.preventDefault();
                                window.location.hash = `reset-password=${mockResetEmail.token}`;
                            }}
                        >
                            Reset Password
                        </a>
                    </div>
                )}

                <form className="auth-form" onSubmit={handleForgotPassword}>
                    <div className="form-group">
                        <label htmlFor="forgot-email">Email Address *</label>
                        <input
                            id="forgot-email"
                            type="email"
                            required
                            className="form-input"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px', padding: '10px' }}>
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                </form>

                <div className="auth-toggle">
                    <span>
                        Remembered your password?{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setMode('login');
                                setError(null);
                                setSuccessMessage(null);
                            }}
                        >
                            Back to Sign In
                        </button>
                    </span>
                </div>
            </div>
        );
    }

    if (mode === 'reset') {
        return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Set New Password</h2>
                    <p>Choose a new password for your account.</p>
                </div>

                {error && <div className="auth-alert auth-alert-error">{error}</div>}
                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

                <form className="auth-form" onSubmit={handleResetPassword}>
                    <div className="form-group">
                        <label htmlFor="reset-new-password">New Password *</label>
                        <input
                            id="reset-new-password"
                            type="password"
                            required
                            minLength={6}
                            className="form-input"
                            placeholder="••••••••"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <span className="form-hint">Must be at least 6 characters.</span>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px', padding: '10px' }}>
                        {loading ? 'Resetting...' : 'Reset Password'}
                    </button>
                </form>
            </div>
        );
    }

    return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Account Profile</h2>
                    <p>Signed in as <strong>{currentUser.username}</strong></p>
                </div>

                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}
                {error && <div className="auth-alert auth-alert-error">{error}</div>}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Email:</span>
                        <strong>{currentUser.email}</strong>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Status:</span>
                        {currentUser.isVerified ? (
                            <span className="account-status-badge badge-verified">
                                ✓ Email Verified
                            </span>
                        ) : (
                            <span className="account-status-badge badge-unverified">
                                ⚠ Unverified Email
                            </span>
                        )}
                    </div>

                    {!currentUser.isVerified && (
                        <div style={{ marginTop: '8px' }}>
                            <button
                                type="button"
                                className="btn btn-secondary"
                                style={{ width: '100%' }}
                                onClick={handleResend}
                            >
                                Resend verification email
                            </button>
                        </div>
                    )}

                    {mockEmailReceived && (
                        <div className="verification-inbox-sim">
                            <div className="inbox-title">
                                ✉ Simulated Email to {mockEmailReceived.email}
                            </div>
                            <p style={{ margin: 0, fontSize: '0.85rem' }}>
                                Subject: <strong>Verify your Price Crit account</strong>
                            </p>
                            <p style={{ margin: 0, fontSize: '0.85rem' }}>
                                Click the link below to confirm your email address:
                            </p>
                            <a
                                href={mockEmailReceived.link}
                                className="verification-link-btn"
                                onClick={(e) => {
                                    e.preventDefault();
                                    window.location.hash = `verify=${mockEmailReceived.token}`;
                                }}
                            >
                                Confirm Email Address
                            </a>
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        {!isEditingProfile && (
                            <button
                                type="button"
                                className="btn btn-secondary"
                                style={{ flex: 1 }}
                                onClick={handleStartEditProfile}
                            >
                                Edit Profile
                            </button>
                        )}
                        <button
                            type="button"
                            className="btn btn-danger"
                            style={{ flex: 1 }}
                            onClick={handleLogout}
                        >
                            Sign Out
                        </button>
                    </div>

                    {isEditingProfile && (
                        <form className="auth-form" onSubmit={handleSaveProfile} style={{ marginTop: '8px' }}>
                            <div className="form-group">
                                <label htmlFor="edit-username">Display Name</label>
                                <input
                                    id="edit-username"
                                    type="text"
                                    required
                                    className="form-input"
                                    value={editUsername}
                                    onChange={(e) => setEditUsername(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="edit-email">Email Address</label>
                                <input
                                    id="edit-email"
                                    type="email"
                                    required
                                    className="form-input"
                                    value={editEmail}
                                    onChange={(e) => setEditEmail(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="edit-current-password">Current Password (only if changing password)</label>
                                <input
                                    id="edit-current-password"
                                    type="password"
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label htmlFor="edit-new-password">New Password (optional)</label>
                                <input
                                    id="edit-new-password"
                                    type="password"
                                    minLength={6}
                                    className="form-input"
                                    placeholder="Leave blank to keep current"
                                    value={editNewPassword}
                                    onChange={(e) => setEditNewPassword(e.target.value)}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '8px' }}>
                                <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1 }}>
                                    {loading ? 'Saving...' : 'Save Changes'}
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setIsEditingProfile(false)}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        );
    }

    if (mode === 'forgot') {
        return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Reset Password</h2>
                    <p>Enter your email address to receive a password reset link.</p>
                </div>

                {error && <div className="auth-alert auth-alert-error">{error}</div>}
                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

                {mockResetEmail && (
                    <div className="verification-inbox-sim">
                        <div className="inbox-title">
                            ✉ Simulated Email to {mockResetEmail.email}
                        </div>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            Subject: <strong>Reset your Price Crit password</strong>
                        </p>
                        <p style={{ margin: 0, fontSize: '0.85rem' }}>
                            Click the link below to set a new password:
                        </p>
                        <a
                            href={mockResetEmail.link}
                            className="verification-link-btn"
                            onClick={(e) => {
                                e.preventDefault();
                                window.location.hash = `reset-password=${mockResetEmail.token}`;
                            }}
                        >
                            Reset Password
                        </a>
                    </div>
                )}

                <form className="auth-form" onSubmit={handleForgotPassword}>
                    <div className="form-group">
                        <label htmlFor="forgot-email">Email Address *</label>
                        <input
                            id="forgot-email"
                            type="email"
                            required
                            className="form-input"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px', padding: '10px' }}>
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                </form>

                <div className="auth-toggle">
                    <span>
                        Remembered your password?{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setMode('login');
                                setError(null);
                                setSuccessMessage(null);
                            }}
                        >
                            Back to Sign In
                        </button>
                    </span>
                </div>
            </div>
        );
    }

    if (mode === 'reset') {
        return (
            <div className="auth-container">
                <div className="auth-header">
                    <h2>Set New Password</h2>
                    <p>Choose a new password for your account.</p>
                </div>

                {error && <div className="auth-alert auth-alert-error">{error}</div>}
                {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

                <form className="auth-form" onSubmit={handleResetPassword}>
                    <div className="form-group">
                        <label htmlFor="reset-new-password">New Password *</label>
                        <input
                            id="reset-new-password"
                            type="password"
                            required
                            minLength={6}
                            className="form-input"
                            placeholder="••••••••"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                        />
                        <span className="form-hint">Must be at least 6 characters.</span>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: '8px', padding: '10px' }}>
                        {loading ? 'Resetting...' : 'Reset Password'}
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div className="auth-container">
            <div className="auth-header">
                <h2>{mode === 'register' ? 'Create an Account' : 'Sign In'}</h2>
                <p>
                    {mode === 'register'
                        ? 'Follow price drops, build wishlists, and track games.'
                        : 'Welcome back! Enter your details to continue.'}
                </p>
            </div>

            {error && <div className="auth-alert auth-alert-error">{error}</div>}
            {successMessage && <div className="auth-alert auth-alert-success">{successMessage}</div>}

            {mockEmailReceived && (
                <div className="verification-inbox-sim">
                    <div className="inbox-title">
                        ✉ Simulated Email to {mockEmailReceived.email}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.85rem' }}>
                        Subject: <strong>Verify your Price Crit account</strong>
                    </p>
                    <p style={{ margin: 0, fontSize: '0.85rem' }}>
                        Click the button below to simulate opening the email verification link:
                    </p>
                    <a
                        href={mockEmailReceived.link}
                        className="verification-link-btn"
                        onClick={(e) => {
                            e.preventDefault();
                            window.location.hash = `verify=${mockEmailReceived.token}`;
                        }}
                    >
                        Confirm Email Address
                    </a>
                </div>
            )}

            <form className="auth-form" onSubmit={mode === 'register' ? handleRegister : handleLogin}>
                {mode === 'register' && (
                    <div className="form-group">
                        <label htmlFor="auth-username">Username (optional)</label>
                        <input
                            id="auth-username"
                            type="text"
                            className="form-input"
                            placeholder="GamerTag"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                        />
                    </div>
                )}

                <div className="form-group">
                    <label htmlFor="auth-email">Email Address *</label>
                    <input
                        id="auth-email"
                        type="email"
                        required
                        className="form-input"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                <div className="form-group">
                    <label htmlFor="auth-password">Password *</label>
                    <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={6}
                        className="form-input"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    {mode === 'register' && (
                        <span className="form-hint">Must be at least 6 characters. Hashed securely with scrypt.</span>
                    )}
                </div>

                <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={loading}
                    style={{ marginTop: '8px', padding: '10px' }}
                >
                    {loading ? 'Please wait...' : mode === 'register' ? 'Create Account' : 'Sign In'}
                </button>

                {mode === 'login' && (
                    <div style={{ textAlign: 'right', marginTop: '4px' }}>
                        <button
                            type="button"
                            style={{ background: 'none', border: 'none', color: 'inherit', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.85rem' }}
                            onClick={() => {
                                setMode('forgot');
                                setError(null);
                                setSuccessMessage(null);
                            }}
                        >
                            Forgot password?
                        </button>
                    </div>
                )}
            </form>

            <div className="auth-toggle">
                {mode === 'register' ? (
                    <span>
                        Already have an account?{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setMode('login');
                                setError(null);
                                setSuccessMessage(null);
                            }}
                        >
                            Sign In
                        </button>
                    </span>
                ) : (
                    <span>
                        Don&apos;t have an account yet?{' '}
                        <button
                            type="button"
                            onClick={() => {
                                setMode('register');
                                setError(null);
                                setSuccessMessage(null);
                            }}
                        >
                            Create one
                        </button>
                    </span>
                )}
            </div>
        </div>
    );
}
