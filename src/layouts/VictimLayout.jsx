import React from 'react';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';
import { ShieldIcon } from '../components/icons.jsx';

const VictimLayout = ({ children, currentPath, onNavigate, anonymousId, onLogout }) => (
    <div className="min-h-screen flex flex-col">
        <TopBar role="victim" anonymousId={anonymousId} onNavigate={onNavigate} currentPath={currentPath} onLogout={onLogout} />
        
        {/* Banner */}
        <div className="bg-terracotta-light border-b border-terracotta/20 px-4 py-2 text-center text-xs text-terracotta font-medium flex items-center justify-center gap-2">
            <ShieldIcon className="w-3.5 h-3.5" />
            <span>Anonymous Session Active ({anonymousId}). No personal IP or email is stored.</span>
        </div>

        <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Sidebar */}
            <aside className="md:col-span-3 space-y-2">
                <nav className="bg-sand-card p-3 rounded-card border border-sand-border shadow-soft space-y-1">
                    {[
                        { path: '/victim/home', label: 'Dashboard', icon: '🏠' },
                        { path: '/victim/checkins', label: 'Check in', icon: '📝' },
                        { path: '/victim/chat', label: 'Talk to Saarthi', icon: '🕊️' },
                        { path: '/victim/journal', label: 'Private Journal', icon: '📖' },
                        { path: '/victim/support-requests', label: 'Support Requests', icon: '🤝' },
                        { path: '/victim/resources', label: 'Resource Library', icon: '🌿' },
                    ].map((item) => {
                        const isActive = currentPath === item.path;
                        return (
                            <button
                                key={item.path}
                                onClick={() => onNavigate(item.path)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-pill text-sm font-semibold transition-all ${
                                    isActive 
                                        ? 'bg-terracotta text-white shadow-paper' 
                                        : 'text-charcoal hover:bg-sand-hover'
                                }`}
                            >
                                <span className="text-base">{item.icon}</span>
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Counselor Card */}
                <div className="bg-sand-card p-5 rounded-card border border-sand-border shadow-soft text-left">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-sage-dark bg-sage-light px-2.5 py-1 rounded-pill">Matched Specialist</span>
                    <div className="mt-3 flex items-center gap-3">
                        <div className="w-10 h-10 rounded-pill bg-sage/20 font-fraunces font-bold text-sage-dark flex items-center justify-center text-base">
                            EV
                        </div>
                        <div>
                            <div className="text-sm font-bold text-charcoal">Dr. Elena Vance</div>
                            <div className="text-xs text-charcoal-muted">Trauma & PTSD Specialist</div>
                        </div>
                    </div>
                    <p className="text-xs text-charcoal-muted mt-3">Verified SafeHaven clinical counselor available for async care.</p>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="md:col-span-9 flex flex-col">
                {children}
            </main>
        </div>
        <GlobalFooter />
    </div>
);

export default VictimLayout;
