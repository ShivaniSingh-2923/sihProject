import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';

const AdminLoginPage = ({ onLogin }) => {
    const location = useLocation();
    const sessionExpiredMessage = location.state?.sessionExpiredMessage;
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            await onLogin({ email, password, role: 'ADMIN' });
        } catch (loginError) {
            setError(loginError.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-sand">
            <TopBar currentPath="/admin/login" />
            <main className="flex-1 max-w-md mx-auto px-4 py-12 flex flex-col justify-center items-center text-center">
                <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-lifted w-full">
                    <h1 className="font-fraunces text-2xl font-bold text-charcoal">Administrator sign in</h1>
                    <p className="text-xs text-charcoal-muted mt-2 mb-6">Admin accounts are provisioned locally and cannot be created here.</p>
                    <form onSubmit={handleSubmit} className="space-y-4 text-left">
                        <label className="block text-xs font-bold text-charcoal">
                            Email
                            <input
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                required
                                autoComplete="username"
                                className="mt-1 w-full bg-sand px-4 py-3 rounded-input text-sm border border-sand-border focus:outline-none focus:border-terracotta"
                            />
                        </label>
                        <label className="block text-xs font-bold text-charcoal">
                            Password
                            <input
                                type="password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                required
                                autoComplete="current-password"
                                className="mt-1 w-full bg-sand px-4 py-3 rounded-input text-sm border border-sand-border focus:outline-none focus:border-terracotta"
                            />
                        </label>
                        {sessionExpiredMessage && <p className="text-xs text-terracotta font-bold" role="status">{sessionExpiredMessage}</p>}
                        {error && <p className="text-xs text-terracotta font-bold" role="alert">{error}</p>}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-bold py-3 rounded-pill"
                        >
                            {isSubmitting ? 'Signing in...' : 'Sign in'}
                        </button>
                    </form>
                </div>
            </main>
            <GlobalFooter />
        </div>
    );
};

export default AdminLoginPage;
