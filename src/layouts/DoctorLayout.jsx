import React from 'react';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';

const DoctorLayout = ({ children, currentPath, onNavigate, doctorName, isVerified, verificationStatus, onLogout }) => (
    <div className="min-h-screen flex flex-col">
        <TopBar role="doctor" doctorName={doctorName} onNavigate={onNavigate} currentPath={currentPath} onLogout={onLogout} />
        
        <div className="bg-sage-light border-b border-sage/20 px-4 py-2 text-center text-xs text-sage-dark font-medium">
            Clinical Portal • Trauma-Informed Response Center • HIPAA/GDPR Compliant
        </div>

        <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Navigation */}
            <aside className="md:col-span-3 space-y-2">
                <nav className="bg-sand-card p-3 rounded-card border border-sand-border shadow-soft space-y-1">
                    {[
                        { path: '/doctor/home', label: 'Triage Dashboard', icon: '📥', disabled: !isVerified },
                        { path: '/doctor/sessions', label: 'Active Sessions', icon: '💬', disabled: !isVerified },
                        { path: '/doctor/resources', label: 'Clinical Resources', icon: '📑', disabled: !isVerified },
                        { path: '/doctor/verify', label: 'Credentialing Info', icon: '🛡️', disabled: false },
                    ].map((item) => {
                        const isActive = currentPath === item.path;
                        return (
                            <button
                                key={item.path}
                                disabled={item.disabled}
                                onClick={() => !item.disabled && onNavigate(item.path)}
                                className={`w-full flex items-center justify-between px-4 py-3 rounded-pill text-sm font-semibold transition-all ${
                                    item.disabled ? 'opacity-40 cursor-not-allowed' : ''
                                } ${
                                    isActive 
                                        ? 'bg-sage-dark text-white shadow-paper' 
                                        : 'text-charcoal hover:bg-sand-hover'
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <span className="text-base">{item.icon}</span>
                                    <span>{item.label}</span>
                                </div>
                                {item.disabled && <span className="text-[10px] font-mono bg-charcoal/10 px-2 py-0.5 rounded-pill">Locked</span>}
                            </button>
                        );
                    })}
                </nav>

                <div className="bg-sand-card p-5 rounded-card border border-sand-border shadow-soft">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-sage-dark">Doctor Verification</span>
                    <div className="mt-2 text-xs font-bold text-charcoal">
                        Status: {isVerified
                            ? <span className="text-emerald-700">Verified Professional</span>
                            : verificationStatus === 'REJECTED'
                                ? <span className="text-terracotta">Rejected — resubmission required</span>
                                : <span className="text-terracotta">Under Review</span>}
                    </div>
                    <p className="text-xs text-charcoal-muted mt-2">
                        Credentials must be verified by SafeHaven clinical board before reviewing victim requests.
                    </p>
                </div>
            </aside>

            {/* Main Content */}
            <main className="md:col-span-9 flex flex-col">
                {children}
            </main>
        </div>
        <GlobalFooter />
    </div>
);

export default DoctorLayout;
