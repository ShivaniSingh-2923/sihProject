import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';

const VictimLoginPage = ({ onAuth }) => {
    const location = useLocation();
    const sessionExpiredMessage = location.state?.sessionExpiredMessage;
    const [isSignup, setIsSignup] = useState(!sessionExpiredMessage);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (sessionExpiredMessage) setIsSignup(false);
    }, [sessionExpiredMessage]);

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            await onAuth({ email, password, role: 'VICTIM' }, isSignup);
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-sand">
            <TopBar currentPath="/victim/login" />

            <main className="flex-1 max-w-md mx-auto px-4 py-12 flex flex-col justify-center items-center text-center">
                <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-lifted w-full">
                    <div className="w-12 h-12 rounded-pill bg-terracotta-light text-terracotta flex items-center justify-center text-2xl mx-auto mb-4">
                        🔐
                    </div>

                        <h2 className="font-fraunces text-2xl font-bold text-charcoal">{isSignup ? 'Create Anonymous Access' : 'Anonymous Access'}</h2>
                    <p className="text-xs text-charcoal-muted mt-2">
                        Your email and password secure your account; your victim-facing identity remains anonymous.
                    </p>

                    <form onSubmit={handleSubmit} className="mt-8 space-y-4 text-left">
                        <div>
                            <label className="text-xs font-bold text-charcoal block mb-1">Email</label>
                            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta" />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-charcoal block mb-1">Password</label>
                            <input type="password" minLength="8" value={password} onChange={(event) => setPassword(event.target.value)} required className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta" />
                        </div>

                        {sessionExpiredMessage && <p className="text-xs text-terracotta font-bold" role="status">{sessionExpiredMessage}</p>}
                        {error && <p className="text-xs text-terracotta font-bold" role="alert">{error}</p>}
                        <button type="submit" disabled={isSubmitting} className="w-full bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-bold py-3.5 rounded-pill shadow-paper transition-all">
                            {isSubmitting ? 'Connecting...' : isSignup ? 'Create Account & Continue' : 'Log In & Continue'}
                        </button>
                    </form>

                    <button type="button" onClick={() => setIsSignup(!isSignup)} className="text-xs text-terracotta font-bold mt-4">{isSignup ? 'Already have an account? Log in' : 'New here? Create an account'}</button>
                </div>
            </main>
            <GlobalFooter />
        </div>
    );
};

export default VictimLoginPage;
