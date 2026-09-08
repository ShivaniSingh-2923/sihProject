import { useEffect, useState } from 'react';
import { createSupportAssignment, createSupportIntervention, getSupportCases } from '../services/api.js';

const SUPPORT_TYPES = ['COUNSELLOR_CONTACT', 'SUPPORT_CHECK_IN', 'CASE_STATUS_FOLLOW_UP', 'JOURNEY_SPECIFIC_SUPPORT', 'OTHER_SUPPORT'];

const DoctorHomePage = () => {
    const [cases, setCases] = useState([]);
    const [victimUserId, setVictimUserId] = useState('');
    const [selectedCase, setSelectedCase] = useState(null);
    const [supportType, setSupportType] = useState('SUPPORT_CHECK_IN');
    const [notes, setNotes] = useState('');
    const [status, setStatus] = useState('PLANNED');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadCases = async () => {
        try {
            const payload = await getSupportCases();
            setCases(payload.cases || []);
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadCases();
    }, []);

    const assignVictim = async () => {
        setError('');
        try {
            await createSupportAssignment(Number(victimUserId));
            setVictimUserId('');
            await loadCases();
        } catch (assignError) {
            setError(assignError.message);
        }
    };

    const recordSupport = async () => {
        if (!selectedCase) return;
        setIsSaving(true);
        setError('');
        try {
            await createSupportIntervention(selectedCase.assignment.victim_user_id, { support_type: supportType, status, notes });
            setNotes('');
            await loadCases();
        } catch (saveError) {
            setError(saveError.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <span className="text-xs font-bold uppercase tracking-wider text-sage-dark bg-sage-light px-3 py-1 rounded-pill">Assigned support workspace</span>
                <h2 className="font-fraunces text-3xl font-bold text-charcoal mt-2">Assigned cases</h2>
                <p className="text-xs text-charcoal-muted mt-1">Review explicitly assigned cases and record human-provided support. No action is triggered automatically.</p>
            </div>

            <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <h3 className="font-fraunces text-xl font-bold text-charcoal">Add an assignment</h3>
                <p className="text-xs text-charcoal-muted mt-1">Enter the victim account ID to create an explicit assignment for your support account.</p>
                <div className="flex flex-col sm:flex-row gap-3 mt-4">
                    <input value={victimUserId} onChange={(event) => setVictimUserId(event.target.value)} type="number" min="1" placeholder="Victim user ID" className="flex-1 bg-sand border border-sand-border rounded-input p-3 text-sm outline-none focus:border-terracotta" />
                    <button type="button" onClick={assignVictim} className="bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm px-5 py-3 rounded-pill">Assign to me</button>
                </div>
            </section>

            {error && <p className="text-sm text-terracotta font-bold" role="alert">{error}</p>}
            {isLoading ? <p className="text-sm text-charcoal-muted">Loading assigned cases...</p> : cases.length === 0 ? <p className="text-sm text-charcoal-muted">No cases are assigned to this support account.</p> : (
                <div className="space-y-4">
                    {cases.map((caseItem) => (
                        <section key={caseItem.assignment.id} className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                                <div>
                                    <span className="font-mono font-bold text-terracotta text-sm">{caseItem.assignment.anonymous_user_id}</span>
                                    <h3 className="font-fraunces text-xl font-bold text-charcoal mt-2">Attention: {caseItem.attention_priority.priority} · {caseItem.attention_priority.score}/100</h3>
                                    <p className="text-xs text-charcoal-muted mt-1">{caseItem.explanation.summary}</p>
                                </div>
                                <button type="button" onClick={() => setSelectedCase(caseItem)} className="bg-sand hover:bg-sand-hover text-charcoal text-xs font-bold py-2.5 px-4 rounded-pill border border-sand-border">Record support</button>
                            </div>
                            {caseItem.alerts.length > 0 && <div className="mt-4 space-y-2"><p className="text-xs font-bold uppercase tracking-wider text-terracotta">Human-review alerts</p>{caseItem.alerts.slice(0, 3).map((alert) => <p key={alert.id} className="text-sm text-charcoal-muted">{alert.priority}: {alert.explanation}</p>)}</div>}
                            <p className="text-xs text-charcoal-muted mt-3">{caseItem.intervention_count} intervention record(s)</p>
                        </section>
                    ))}
                </div>
            )}

            {selectedCase && <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <div className="flex items-center justify-between gap-4">
                    <div><span className="text-xs font-bold uppercase tracking-wider text-sage-dark">Intervention &amp; follow-up</span><h3 className="font-fraunces text-xl font-bold text-charcoal mt-2">Record support for {selectedCase.assignment.anonymous_user_id}</h3></div>
                    <button type="button" onClick={() => setSelectedCase(null)} className="text-xs font-bold text-charcoal-muted hover:text-charcoal">Close</button>
                </div>
                <div className="grid md:grid-cols-2 gap-3 mt-4">
                    <select value={supportType} onChange={(event) => setSupportType(event.target.value)} className="bg-sand border border-sand-border rounded-input p-3 text-sm">{SUPPORT_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select>
                    <select value={status} onChange={(event) => setStatus(event.target.value)} className="bg-sand border border-sand-border rounded-input p-3 text-sm"><option value="PLANNED">PLANNED</option><option value="IN_PROGRESS">IN PROGRESS</option><option value="FOLLOW_UP_REQUIRED">FOLLOW-UP REQUIRED</option><option value="COMPLETED">COMPLETED</option></select>
                </div>
                <textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={5000} rows={4} placeholder="Record what support was provided or what follow-up is needed..." className="w-full bg-sand border border-sand-border rounded-input p-3 text-sm mt-3 outline-none focus:border-terracotta" />
                <button type="button" disabled={isSaving} onClick={recordSupport} className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-bold text-sm px-5 py-3 rounded-pill mt-3">{isSaving ? 'Saving...' : 'Save support record'}</button>
                <p className="text-[11px] text-charcoal-muted mt-3">Tracking only. Authorized humans decide whether support is provided.</p>
            </section>}
        </div>
    );
};

export default DoctorHomePage;
