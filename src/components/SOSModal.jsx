import { useState, useEffect } from 'react';
import { CRISIS_CONTACTS } from '../../shared/crisisContacts.js';
import { revokeCurrentSession } from '../services/api.js';

const SOSModal = ({ isOpen, onClose }) => {
    const [breatheState, setBreatheState] = useState("Inhale (4s)");
    const [breatheTimer, setBreatheTimer] = useState(4);

    const handleQuickExit = () => {
        void revokeCurrentSession().catch(() => {});
        window.location.replace('https://weather.com');
    };

    useEffect(() => {
        if (!isOpen) return;
        const interval = setInterval(() => {
            setBreatheTimer(prev => {
                if (prev <= 1) {
                    let nextTimer = 4;
                    setBreatheState(curr => {
                        if (curr.startsWith("Inhale")) {
                            nextTimer = 7;
                            return "Hold (7s)";
                        } else if (curr.startsWith("Hold")) {
                            nextTimer = 8;
                            return "Exhale (8s)";
                        } else {
                            nextTimer = 4;
                            return "Inhale (4s)";
                        }
                    });
                    return nextTimer;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(interval);
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-sand-card w-full max-w-lg rounded-card p-6 md:p-8 shadow-lifted border border-sand-border relative overflow-hidden">
                <button 
                    onClick={onClose}
                    className="absolute top-6 right-6 w-9 h-9 rounded-pill bg-sand hover:bg-sand-hover flex items-center justify-center text-charcoal-muted transition-colors"
                >
                    ✕
                </button>

                <div className="flex items-center gap-3 text-terracotta mb-4">
                    <div className="w-10 h-10 rounded-pill bg-terracotta-light flex items-center justify-center font-bold text-xl">
                        🆘
                    </div>
                    <div>
                        <h3 className="font-fraunces text-2xl font-bold text-charcoal">Safety Emergency Assist</h3>
                        <p className="text-xs text-charcoal-muted">Immediate crisis helplines & quick grounding</p>
                    </div>
                </div>

                {/* Quick Exit Safe Button */}
                <div className="bg-terracotta-light p-3.5 rounded-input mb-6 border border-terracotta/20 flex items-center justify-between">
                    <div className="text-xs text-charcoal">
                        <span className="font-bold text-terracotta">Need to leave quickly?</span>
                        <p>Clicking quick exit replaces this browser tab with weather news.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleQuickExit}
                        className="bg-terracotta text-white px-3.5 py-1.5 rounded-pill text-xs font-bold hover:bg-terracotta-hover transition-colors whitespace-nowrap"
                    >
                        Quick Exit ↗
                    </button>
                </div>

                {/* Breathing Grounding Mini Box */}
                <div className="bg-sage-light/50 p-4 rounded-input text-center mb-6 border border-sage/20">
                    <span className="text-xs uppercase tracking-wider text-sage-dark font-bold">Guided 4-7-8 Breathing</span>
                    <div className="my-2 font-fraunces text-2xl font-bold text-charcoal">
                        {breatheState} : {breatheTimer}s
                    </div>
                    <p className="text-xs text-charcoal-muted">Focus on your breathing. You are safe in this moment.</p>
                </div>

                {/* Helpline List */}
                <div className="space-y-3">
                    {CRISIS_CONTACTS.map((contact) => (
                    <a key={contact.href} href={contact.href} className="block p-3.5 bg-sand rounded-input border border-sand-border hover:border-terracotta transition-all">
                        <div className="flex justify-between items-center">
                            <span className="font-bold text-sm text-charcoal">{contact.name}</span>
                            <span className="font-fraunces font-bold text-terracotta text-sm">{contact.number}</span>
                        </div>
                    </a>
                    ))}
                </div>

                <div className="mt-6 text-center">
                    <button onClick={onClose} className="text-xs text-charcoal-muted underline hover:text-charcoal">
                        Return to SafeHaven app
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SOSModal;
