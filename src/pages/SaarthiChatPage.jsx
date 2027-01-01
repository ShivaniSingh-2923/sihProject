import { useState, useEffect, useRef } from 'react';
import { sendSaarthiMessage } from '../services/api';
import { suggestsImmediateRisk } from '../../shared/saarthiSafety.js';
import { CRISIS_CONTACTS } from '../../shared/crisisContacts.js';

const CrisisSupportNotice = ({ onOpenSOS }) => (
    <div className="m-4 p-4 rounded-card border border-terracotta/30 bg-terracotta-light/40" role="alert">
        <h4 className="text-sm font-bold text-charcoal">Crisis support is available now</h4>
        <p className="text-xs text-charcoal-muted mt-1">If you are in immediate danger or cannot stay safe, contact emergency services or a helpline below.</p>
        <div className="mt-3 flex flex-col gap-2 text-xs">
            {CRISIS_CONTACTS.map((contact) => (
                <a key={contact.href} href={contact.href} className="font-bold text-terracotta underline">
                    {contact.name}: {contact.number}
                </a>
            ))}
        </div>
        <button
            type="button"
            onClick={onOpenSOS}
            className="mt-3 bg-terracotta text-white font-bold text-xs px-4 py-2.5 rounded-pill"
        >
            Open app Emergency SOS
        </button>
    </div>
);

const SaarthiChatPage = () => {
    const [messages, setMessages] = useState([
        {
            sender: 'saarthi',
            text: 'Hello, my friend. I am Saarthi, your trauma-informed companion. Take your time. How are you feeling right now?',
            time: 'Just now'
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [hasAcknowledgedNotice, setHasAcknowledgedNotice] = useState(false);
    const [showCrisisSupport, setShowCrisisSupport] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSend = async (textToSend) => {
        if (!hasAcknowledgedNotice) return;
        const query = textToSend || input;
        if (!query.trim()) return;
        if (suggestsImmediateRisk(query)) setShowCrisisSupport(true);

        const userMsg = { sender: 'user', text: query, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
        setMessages(prev => [...prev, userMsg]);
        if (!textToSend) setInput('');
        setIsLoading(true);

        try {
            const { reply, crisisSupport } = await sendSaarthiMessage(query);
            if (crisisSupport) setShowCrisisSupport(true);
            setMessages(prev => [
                ...prev,
                { sender: 'saarthi', text: reply, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
            ]);
        } catch (err) {
            console.error("Saarthi chat error:", err);
            setShowCrisisSupport(true);
            setMessages(prev => [
                ...prev,
                { sender: 'saarthi', text: "I'm having a little trouble responding right now, but I'm still here with you. Please try again in a moment.", time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-sand-card rounded-card border border-sand-border shadow-soft flex flex-col h-[650px] overflow-hidden">
            {!hasAcknowledgedNotice && (
                <div className="m-4 p-4 rounded-card border border-sand-border bg-sand" role="region" aria-label="Saarthi chat notice">
                    <p className="text-xs text-charcoal leading-relaxed">
                        <strong>Before your first message:</strong> chats are sent to <strong>Groq, an outside AI service</strong>. Saarthi is not a therapist or emergency service. It can provide general support, but it cannot provide clinical care or guarantee safety.
                    </p>
                    <button
                        type="button"
                        onClick={() => setHasAcknowledgedNotice(true)}
                        className="mt-3 bg-terracotta text-white font-bold text-xs px-4 py-2.5 rounded-pill"
                    >
                        I understand — continue
                    </button>
                </div>
            )}
            {/* Chat Header */}
            <div className="p-4 border-b border-sand-border bg-sand/60 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-pill bg-terracotta-light text-terracotta flex items-center justify-center font-bold text-lg">
                        🕊️
                    </div>
                    <div>
                        <h3 className="font-fraunces font-bold text-charcoal text-lg">Saarthi AI Companion</h3>
                        <div className="flex items-center gap-2 text-[11px] text-sage-dark font-medium">
                            <span className="w-2 h-2 rounded-full bg-sage"></span>
                            <span>Trauma-informed AI companion</span>
                        </div>
                    </div>
                </div>

                {/* Quick Grounding Shortcuts */}
                <div className="hidden sm:flex items-center gap-2">
                    <button 
                        onClick={() => handleSend("Can you guide me through a quick 5-4-3-2-1 grounding exercise?")}
                        disabled={!hasAcknowledgedNotice}
                        className="text-xs bg-sand hover:bg-sand-hover text-charcoal px-3 py-1.5 rounded-pill border border-sand-border transition-colors font-medium"
                    >
                        🧘 5-4-3-2-1 Grounding
                    </button>
                </div>
            </div>

            {/* Messages Body */}
            <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4">
                {showCrisisSupport && (
                    <CrisisSupportNotice onOpenSOS={() => window.dispatchEvent(new CustomEvent('open-sos'))} />
                )}
                {messages.map((m, idx) => (
                    <div 
                        key={idx} 
                        className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div className={`max-w-[85%] md:max-w-[75%] p-4 ${
                            m.sender === 'user'
                                ? 'bg-terracotta text-white rounded-2xl rounded-tr-none shadow-paper'
                                : 'paper-torn text-charcoal rounded-2xl rounded-tl-none'
                        }`}>
                            <div className="flex items-center justify-between gap-4 mb-1">
                                <span className={`text-[10px] font-bold ${m.sender === 'user' ? 'text-white/80' : 'text-terracotta'}`}>
                                    {m.sender === 'user' ? 'You (Anonymous)' : 'Saarthi AI'}
                                </span>
                                <span className={`text-[9px] ${m.sender === 'user' ? 'text-white/70' : 'text-charcoal-muted'}`}>
                                    {m.time}
                                </span>
                            </div>
                            <p className="text-sm leading-relaxed whitespace-pre-line font-jakarta">
                                {m.text}
                            </p>
                        </div>
                    </div>
                ))}

                {isLoading && (
                    <div className="flex justify-start">
                        <div className="paper-torn p-4 rounded-2xl rounded-tl-none text-xs text-charcoal-muted flex items-center gap-2">
                            <span className="animate-pulse">🕊️ Saarthi is listening gently...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestion Chips */}
            <div className="px-4 py-2 border-t border-sand-border/50 bg-sand/30 flex items-center gap-2 overflow-x-auto text-xs">
                <span className="text-charcoal-muted whitespace-nowrap text-[11px]">Quick Prompts:</span>
                {[
                    "I feel overwhelmed right now",
                    "Help me calm my breathing",
                    "I need reassuring thoughts"
                ].map(prompt => (
                    <button 
                        key={prompt}
                        onClick={() => handleSend(prompt)}
                        disabled={!hasAcknowledgedNotice}
                        className="whitespace-nowrap px-3 py-1 rounded-pill bg-sand-card border border-sand-border hover:bg-terracotta-light hover:text-terracotta transition-colors text-charcoal-muted"
                    >
                        {prompt}
                    </button>
                ))}
            </div>

            {/* Input Area */}
            <form 
                onSubmit={(e) => { e.preventDefault(); handleSend(); }} 
                className="p-3 border-t border-sand-border bg-sand-card flex items-center gap-2"
            >
                <input
                    type="text"
                    disabled={!hasAcknowledgedNotice}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Share what's on your mind... (Press Enter)"
                    className="flex-1 bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta transition-colors"
                />
                <button
                    type="submit"
                    disabled={!hasAcknowledgedNotice || !input.trim() || isLoading}
                    className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-50 text-white font-bold px-5 py-3 rounded-pill text-xs transition-colors"
                >
                    Send
                </button>
            </form>
        </div>
    );
};

export default SaarthiChatPage;