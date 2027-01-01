import React from 'react';

const GlobalFooter = () => (
    <footer className="mt-auto border-t border-sand-border py-6 px-4 bg-sand text-center text-xs text-charcoal-muted">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-sage"></span>
                <span>Anonymous Victim Identity • Account-Based Access</span>
            </div>
            <div>
                SafeHaven Support Platform &copy; 2026. Non-emergency trauma resource.
            </div>
            <a href="#sos" onClick={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent('open-sos')); }} className="text-terracotta font-bold hover:underline">
                Crisis Helplines List
            </a>
        </div>
    </footer>
);

export default GlobalFooter;
