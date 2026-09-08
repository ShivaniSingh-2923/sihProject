import React from 'react';

const DoctorPendingPage = () => {
    return (
        <div className="bg-sand-card p-8 rounded-card border border-sand-border shadow-soft text-center max-w-2xl mx-auto my-8">
            <div className="w-16 h-16 rounded-pill bg-terracotta-light text-terracotta flex items-center justify-center text-3xl mx-auto mb-4 animate-pulse-slow">
                ⏳
            </div>

            <h2 className="font-fraunces text-3xl font-bold text-charcoal">Verification Under Review</h2>
            <p className="text-xs text-charcoal-muted mt-2 max-w-md mx-auto leading-relaxed">
                Your credentials are currently being reviewed by the SafeHaven Clinical Safety Board. Triage access remains locked until approval.
            </p>

            <div className="my-8 p-4 rounded-input bg-sand border border-sand-border text-left space-y-3 text-xs">
                <div className="flex items-center gap-2 text-sage-dark font-bold">
                    <span>✓</span>
                    <span>Step 1: ID & License Uploaded</span>
                </div>
                <div className="flex items-center gap-2 text-terracotta font-bold">
                    <span>⏳</span>
                    <span>Step 2: Board Registry Check (In Progress)</span>
                </div>
                <div className="flex items-center gap-2 text-charcoal-muted">
                    <span>⚪</span>
                    <span>Step 3: Portal Clearance Unlocked</span>
                </div>
            </div>

        </div>
    );
};

export default DoctorPendingPage;
