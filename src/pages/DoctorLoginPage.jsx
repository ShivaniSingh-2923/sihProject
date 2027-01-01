import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';

const DoctorLoginPage = ({ onAuth }) => {
    const location = useLocation();
    const sessionExpiredMessage = location.state?.sessionExpiredMessage;
    const [isSignup, setIsSignup] = useState(!sessionExpiredMessage);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (sessionExpiredMessage) setIsSignup(false);
    }, [sessionExpiredMessage]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            await onAuth({ email, password, role: 'DOCTOR', display_name: name }, isSignup);
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-sand">
            <TopBar currentPath="/doctor/login" />

            <main className="flex-1 max-w-md mx-auto px-4 py-12 flex flex-col justify-center items-center text-center">
                <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-lifted w-full">
                    <div className="w-12 h-12 rounded-pill bg-sage-light text-sage-dark flex items-center justify-center text-2xl mx-auto mb-4">
                        🩺
                    </div>

                    <h2 className="font-fraunces text-2xl font-bold text-charcoal">Doctor & Counselor Portal</h2>
                    <p className="text-xs text-charcoal-muted mt-1 mb-6">
                        Licensed Mental Health Professional Entrance
                    </p>

                    <form onSubmit={handleSubmit} className="space-y-4 text-left">
                        {isSignup && <div>
                            <label className="text-xs font-bold text-charcoal block mb-1">Professional Name</label>
                            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-sage-dark" />
                        </div>}
                        <div>
                            <label className="text-xs font-bold text-charcoal block mb-1">Work Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-sage-dark"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-bold text-charcoal block mb-1">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-sage-dark"
                            />
                        </div>

                        {sessionExpiredMessage && <p className="text-xs text-terracotta font-bold" role="status">{sessionExpiredMessage}</p>}
                        {error && <p className="text-xs text-terracotta font-bold" role="alert">{error}</p>}
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-sage-dark hover:bg-sage disabled:opacity-60 text-white font-bold py-3.5 rounded-pill shadow-paper transition-all mt-4"
                        >
                            {isSubmitting ? 'Connecting...' : isSignup ? 'Create Clinical Account' : 'Log In to Clinical Portal'}
                        </button>
                    </form>
                    <button type="button" onClick={() => setIsSignup(!isSignup)} className="text-xs text-sage-dark font-bold mt-4">{isSignup ? 'Already registered? Log in' : 'New professional? Create an account'}</button>
                </div>
            </main>
            <GlobalFooter />
        </div>
    );
};

export default DoctorLoginPage;
