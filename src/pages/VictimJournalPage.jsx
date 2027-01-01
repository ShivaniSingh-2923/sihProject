import { useEffect, useState } from 'react';
import { createVictimJournalEntry, deleteVictimJournalEntry, getVictimJournalEntries } from '../services/api.js';

const formatDate = (value) => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

const VictimJournalPage = ({ draft, onDraftChange }) => {
    const [entries, setEntries] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [error, setError] = useState('');
    const [showSuccess, setShowSuccess] = useState(false);

    const loadEntries = async () => {
        setError('');
        try {
            const payload = await getVictimJournalEntries();
            setEntries(payload.entries || []);
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadEntries();
    }, []);

    const handleSave = async (event) => {
        event.preventDefault();
        if (!draft.body.trim()) return;

        setIsSaving(true);
        setError('');
        try {
            const payload = await createVictimJournalEntry({ title: draft.title, body: draft.body });
            setEntries((current) => [payload.entry, ...current]);
            onDraftChange({ title: '', body: '' });
            setShowSuccess(true);
            setTimeout(() => setShowSuccess(false), 3000);
        } catch (saveError) {
            setError(saveError.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (entryId) => {
        if (!window.confirm('Delete this journal entry permanently?')) return;

        setDeletingId(entryId);
        setError('');
        try {
            await deleteVictimJournalEntry(entryId);
            setEntries((current) => current.filter((entry) => entry.id !== entryId));
        } catch (deleteError) {
            setError(deleteError.message);
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <div className="mb-4">
                    <h2 className="font-fraunces text-3xl font-bold text-charcoal">Private Journal</h2>
                    <p className="text-xs text-charcoal-muted mt-1">
                        Write freely. Your entries are saved to your account.
                    </p>
                </div>

                {error && <p className="p-3 bg-terracotta-light text-terracotta rounded-input text-xs font-bold mb-4" role="alert">{error}</p>}

                {showSuccess && (
                    <div className="p-3 bg-sage-light text-sage-dark rounded-input text-xs font-bold mb-4 animate-fade-in">
                        ✓ Reflection saved.
                    </div>
                )}

                <form onSubmit={handleSave} className="space-y-4">
                    <input
                        type="text"
                        value={draft.title}
                        onChange={(event) => onDraftChange({ title: event.target.value })}
                        maxLength={200}
                        placeholder="Entry Title (Optional)..."
                        className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta"
                    />
                    <textarea
                        value={draft.body}
                        onChange={(event) => onDraftChange({ body: event.target.value })}
                        maxLength={10000}
                        rows="4"
                        placeholder="Write your thoughts here..."
                        className="w-full bg-sand p-4 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-terracotta"
                    ></textarea>
                    <div className="flex justify-between items-center">
                        <span className="text-[11px] text-charcoal-muted">{draft.body.length}/10000 characters</span>
                        <button
                            type="submit"
                            disabled={!draft.body.trim() || isSaving}
                            className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-50 text-white font-bold text-xs px-6 py-3 rounded-pill transition-all"
                        >
                            {isSaving ? 'Saving...' : 'Save Entry'}
                        </button>
                    </div>
                </form>
            </div>

            <div className="space-y-4">
                <h3 className="font-fraunces text-xl font-bold text-charcoal">Saved Reflections ({entries.length})</h3>
                {isLoading ? (
                    <div className="p-8 text-center text-xs text-charcoal-muted bg-sand-card rounded-card border border-sand-border">
                        Loading your journal entries...
                    </div>
                ) : entries.length === 0 ? (
                    <div className="p-8 text-center text-xs text-charcoal-muted bg-sand-card rounded-card border border-sand-border">
                        No entries saved yet. Use the form above to record your reflections.
                    </div>
                ) : (
                    entries.map((entry) => (
                        <div key={entry.id} className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                            <div className="flex justify-between items-center gap-4 mb-2">
                                <h4 className="font-fraunces font-bold text-lg text-charcoal">
                                    {entry.title || 'Untitled Reflection'}
                                </h4>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(entry.id)}
                                    disabled={deletingId === entry.id}
                                    className="text-xs font-bold text-terracotta hover:underline disabled:opacity-50"
                                >
                                    {deletingId === entry.id ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                            <span className="text-[10px] font-mono text-charcoal-muted">{formatDate(entry.created_at)}</span>
                            <p className="text-xs text-charcoal-muted leading-relaxed whitespace-pre-line mt-3">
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
