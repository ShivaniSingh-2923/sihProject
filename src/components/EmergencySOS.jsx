import React from 'react';

const EmergencySOS = ({ onOpen }) => (
    <button 
        onClick={onOpen}
        className="fixed bottom-6 right-6 z-50 bg-terracotta hover:bg-terracotta-hover text-white font-bold px-6 py-3.5 rounded-pill shadow-lifted flex items-center gap-3 transition-all transform hover:scale-105 active:scale-95 border-2 border-white/20"
        aria-label="Emergency SOS"
    >
        <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
        </span>
        <span className="font-fraunces text-base tracking-wide uppercase">Emergency SOS</span>
    </button>
);

export default EmergencySOS;
