import { useState } from 'react';

const VictimJournalPage = () => {
    const [entries, setEntries] = useState([
        {
            id: 1,
            date: 'September 2, 2026',
            title: 'Finding quiet moments',
            body: 'Today I tried the box breathing exercise for 3 minutes. It helped ease the tightness in my chest.'
        }
    ]);
    const [title, setTitle] = useState('');
    const [body, setBody] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    const handleSave = (e) => {
        e.preventDefault();
        if (!body.trim()) return;

        const newEntry = {
            id: Date.now(),
            date: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            title: title.trim() || 'Untitled Reflection',
            body: body.trim()
        };

        setEntries([newEntry, ...entries]);
        setTitle('');
        setBody('');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
    };

    const handleClearAll = () => {
        if (window.confirm("Are you sure? This permanently deletes all local journal entries.")) {
            setEntries([]);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                    <div>
                        <h2 className="font-fraunces text-3xl font-bold text-charcoal">Private Journal</h2>
                        <p className="text-xs text-charcoal-muted mt-1">
                            Write freely. Your entries are stored strictly inside your active browser session.
                        </p>
                    </div>
                    <button
                        onClick={handleClearAll}
                        className="bg-terracotta-light text-terracotta hover:bg-terracotta hover:text-white transition-colors px-3.5 py-1.5 rounded-pill text-xs font-bold border border-terracotta/20"
                    >
                        🗑️ Purge Local Entries
                    </button>
                </div>

                {showSuccess && (
                    <div className="p-3 bg-sage-light text-sage-dark rounded-input text-xs font-bold mb-4 animate-fade-in">
                        ✓ Reflection saved to local browser state for this session.
                    </div>
                )}

                {/* Journal Form */}
                <form onSubmit={handleSave} className="space-y-4">
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Entry Title (Optional)..."
                        className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta"
                    />
                    <textarea
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        rows="4"
                        placeholder="Write your thoughts here..."
                        className="w-full bg-sand p-4 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta"
                    ></textarea>
                    <div className="flex justify-between items-center">
                        <span className="text-[11px] text-charcoal-muted">Stored only in the active browser page state</span>
                        <button
                            type="submit"
                            disabled={!body.trim()}
                            className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-50 text-white font-bold text-xs px-6 py-3 rounded-pill transition-all"
                        >
                            Save Entry
                        </button>
                    </div>
                </form>
            </div>

            {/* Past Entries List */}
            <div className="space-y-4">
                <h3 className="font-fraunces text-xl font-bold text-charcoal">Saved Reflections ({entries.length})</h3>
                {entries.length === 0 ? (
                    <div className="p-8 text-center text-xs text-charcoal-muted bg-sand-card rounded-card border border-sand-border">
                        No entries saved yet. Use the form above to record your reflections.
                    </div>
                ) : (
                    entries.map(entry => (
                        <div key={entry.id} className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                            <div className="flex justify-between items-center mb-2">
                                <h4 className="font-fraunces font-bold text-lg text-charcoal">{entry.title}</h4>
                                <span className="text-[10px] font-mono text-charcoal-muted">{entry.date}</span>
                            </div>
                            <p className="text-xs text-charcoal-muted leading-relaxed whitespace-pre-line">
                                {entry.body}
                            </p>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default VictimJournalPage;
