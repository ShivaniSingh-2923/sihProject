import React from 'react';
import { LeafLogo, ShieldIcon } from './icons.jsx';

const TopBar = ({ role, anonymousId, doctorName, onNavigate, currentPath, onLogout }) => {
    return (
        <header className="sticky top-0 z-40 bg-sand/90 backdrop-blur-md border-b border-sand-border px-4 md:px-8 py-3.5 transition-all">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
                {/* Logo */}
                <button onClick={() => onNavigate('/')} className="flex items-center gap-2.5 group">
                    <div className="p-2 rounded-pill bg-sand-card group-hover:bg-terracotta-light transition-colors border border-sand-border">
                        <LeafLogo className="w-6 h-6" />
                    </div>
                    <div className="text-left">
                        <span className="font-fraunces font-bold text-xl tracking-tight text-charcoal">SafeHaven</span>
                        <span className="hidden sm:inline-block ml-2 text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-pill bg-sage-light text-sage-dark">
                            Trauma-Informed
                        </span>
                    </div>
                </button>

                {/* Encrypted Badge & User Info */}
                <div className="flex items-center gap-3">
                    <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-pill bg-sand-card border border-sand-border text-xs text-sage-dark font-medium">
                        <ShieldIcon className="w-3.5 h-3.5 text-sage" />
                        <span>Zero-Knowledge Encrypted</span>
                    </div>

                    {role === 'victim' && (
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={() => onNavigate('/victim/journal')}
                                className="bg-sand-card hover:bg-sand-hover text-charcoal px-3.5 py-1.5 rounded-pill text-xs font-bold border border-sand-border transition-all flex items-center gap-1.5"
                            >
                                <span>📝</span>
                                <span className="hidden sm:inline">New Journal</span>
                            </button>
                            <span className="bg-terracotta-light text-terracotta px-3.5 py-1.5 rounded-pill text-xs font-bold border border-terracotta/20 font-mono">
                                {anonymousId || 'Anonymous ID unavailable'}
                            </span>
                        </div>
                    )}

                    {role === 'doctor' && (
                        <div className="flex items-center gap-2">
                            <span className="bg-sage-light text-sage-dark px-3 py-1.5 rounded-pill text-xs font-bold border border-sage/20">
                                👨‍⚕️ {doctorName || 'Support account'}
                            </span>
                        </div>
                    )}

                    {role && onLogout && <button onClick={onLogout} className="text-xs font-bold text-charcoal-muted hover:text-charcoal px-2 py-1">Log out</button>}

                    {(!role || currentPath === '/' || currentPath === '/role') && (
                        <button 
                            onClick={() => onNavigate('/role')}
                            className="bg-terracotta text-white px-5 py-2 rounded-pill text-xs font-bold hover:bg-terracotta-hover transition-colors"
                        >
                            Get Started
                        </button>
                    )}
                </div>
            </div>
        </header>
    );
};

export default TopBar;
