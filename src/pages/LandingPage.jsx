import React from 'react';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';

const LandingPage = ({ onNavigate }) => {
    return (
        <div className="min-h-screen flex flex-col bg-sand">
            <TopBar onNavigate={onNavigate} currentPath="/" />
            
            <main className="flex-1 max-w-6xl mx-auto px-4 py-12 md:py-20 flex flex-col justify-center items-center text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-pill bg-terracotta-light text-terracotta border border-terracotta/20 text-xs font-bold mb-6">
                    <span>🌱</span>
                    <span>A Safe Space for Healing & Trauma Recovery</span>
                </div>

                <h1 className="font-fraunces text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-charcoal max-w-4xl leading-[1.15]">
                    Gentle, Anonymous Support When You Need It Most.
                </h1>

                <p className="mt-6 text-lg sm:text-xl text-charcoal-muted max-w-2xl leading-relaxed">
                    SafeHaven connects survivors with AI-guided grounding and verified trauma specialists—100% anonymous, encrypted, and at your own pace.
                </p>

                {/* CTA Cluster */}
                <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                    <button 
                        onClick={() => onNavigate('/role')}
                        className="w-full sm:w-auto bg-terracotta hover:bg-terracotta-hover text-white font-bold text-base px-8 py-4 rounded-pill shadow-lifted transition-all transform hover:-translate-y-0.5"
                    >
                        Get Support Now
                    </button>
                    <button 
                        onClick={() => onNavigate('/role')}
                        className="w-full sm:w-auto bg-sand-card hover:bg-sand-hover text-charcoal font-bold text-base px-8 py-4 rounded-pill border border-sand-border shadow-paper transition-all"
                    >
                        I'm a Counselor / Doctor
                    </button>
                </div>

                {/* Core Pillars Grid */}
                <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 w-full text-left">
                    <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-soft">
                        <div className="w-12 h-12 rounded-pill bg-terracotta-light flex items-center justify-center text-2xl mb-4">
                            🔒
                        </div>
                        <h3 className="font-fraunces text-xl font-bold text-charcoal mb-2">Zero-Knowledge ID</h3>
                        <p className="text-sm text-charcoal-muted leading-relaxed">
                            No real name, phone number, or email required. You get a randomly generated anonymous ID like #SA-8492.
                        </p>
                    </div>

                    <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-soft">
                        <div className="w-12 h-12 rounded-pill bg-sage-light flex items-center justify-center text-2xl mb-4">
                            🕊️
                        </div>
                        <h3 className="font-fraunces text-xl font-bold text-charcoal mb-2">Saarthi AI Companion</h3>
                        <p className="text-sm text-charcoal-muted leading-relaxed">
                            Trauma-informed AI companion trained to offer gentle grounding exercises, de-escalation, and non-judgmental listening.
                        </p>
                    </div>

                    <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-soft">
                        <div className="w-12 h-12 rounded-pill bg-sand-hover flex items-center justify-center text-2xl mb-4">
                            🩺
                        </div>
                        <h3 className="font-fraunces text-xl font-bold text-charcoal mb-2">Verified Specialists</h3>
                        <p className="text-sm text-charcoal-muted leading-relaxed">
                            Optionally match with licensed trauma counselors who review anonymous cases with total respect for your privacy.
                        </p>
                    </div>
                </div>
            </main>

            <GlobalFooter />
        </div>
    );
};

export default LandingPage;
