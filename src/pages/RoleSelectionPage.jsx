import React from 'react';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';

const RoleSelectionPage = ({ onSelectRole }) => {
    return (
        <div className="min-h-screen flex flex-col bg-sand">
            <TopBar currentPath="/role" />

            <main className="flex-1 max-w-4xl mx-auto px-4 py-12 flex flex-col justify-center items-center text-center">
                <h2 className="font-fraunces text-3xl sm:text-5xl font-bold text-charcoal mb-3">
                    Welcome to SafeHaven
                </h2>
                <p className="text-charcoal-muted text-base max-w-md mb-10">
                    Please select how you would like to proceed today. Your choice dictates your secure portal.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
                    {/* Victim Gate */}
                    <button 
                        onClick={() => onSelectRole('victim')}
                        className="group bg-sand-card hover:bg-terracotta-light/40 p-8 rounded-card border-2 border-sand-border hover:border-terracotta shadow-soft transition-all text-left flex flex-col justify-between"
                    >
                        <div>
                            <div className="w-14 h-14 rounded-pill bg-terracotta-light text-terracotta flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform">
                                🌱
                            </div>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mb-2">I am seeking support</h3>
                            <p className="text-sm text-charcoal-muted leading-relaxed">
                                Access anonymous AI grounding, crisis tools, private journal, and match with trauma counselors.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center font-bold text-terracotta text-sm">
                            <span>Enter Terracotta Pathway</span>
                            <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                        </div>
                    </button>

                    {/* Doctor Gate */}
                    <button 
                        onClick={() => onSelectRole('doctor')}
                        className="group bg-sand-card hover:bg-sage-light/40 p-8 rounded-card border-2 border-sand-border hover:border-sage shadow-soft transition-all text-left flex flex-col justify-between"
                    >
                        <div>
                            <div className="w-14 h-14 rounded-pill bg-sage-light text-sage-dark flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform">
                                🩺
                            </div>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mb-2">I am a Doctor / Counselor</h3>
                            <p className="text-sm text-charcoal-muted leading-relaxed">
                                Verify your credentials and accept anonymous triage requests from survivors in need.
                            </p>
                        </div>
                        <div className="mt-8 flex items-center font-bold text-sage-dark text-sm">
                            <span>Enter Sage Pathway</span>
                            <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                        </div>
                    </button>
                </div>
            </main>

            <GlobalFooter />
        </div>
    );
};

export default RoleSelectionPage;
