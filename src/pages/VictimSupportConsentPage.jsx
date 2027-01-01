import { useEffect, useState } from 'react';
import { getVictimSupportAssignments, respondToVictimSupportAssignment } from '../services/api.js';

const statusLabels = {
    PENDING: 'Waiting for your decision',
    ACTIVE: 'Consent active',
    DECLINED: 'Declined',
    WITHDRAWN: 'Consent withdrawn'
};

const VictimSupportConsentPage = () => {
    const [assignments, setAssignments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [actingAssignmentId, setActingAssignmentId] = useState(null);
    const [error, setError] = useState('');

    const loadAssignments = async () => {
        setError('');
        try {
            const payload = await getVictimSupportAssignments();
            setAssignments(payload.assignments || []);
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadAssignments();
    }, []);

    const respond = async (assignmentId, action) => {
        setActingAssignmentId(assignmentId);
        setError('');
        try {
            const payload = await respondToVictimSupportAssignment(assignmentId, action);
            setAssignments((current) => current.map((assignment) => (
                assignment.id === assignmentId
                    ? { ...assignment, ...payload.assignment }
                    : assignment
            )));
        } catch (actionError) {
            setError(actionError.message);
        } finally {
            setActingAssignmentId(null);
        }
    };

    return (
        <section className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft space-y-5">
            <header>
                <h2 className="font-fraunces text-3xl font-bold text-charcoal">Support requests</h2>
                <p className="text-sm text-charcoal-muted mt-2">
                    If you accept, the verified doctor can access the following support information:
                </p>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-sm text-charcoal-muted">
                    <li>Your internal account ID, anonymous case ID, and assignment status and dates.</li>
                    <li>Your support priority and the explanation for it.</li>
                    <li>Your alerts, including their titles, explanations, contributing factors, journey stage, status, and dates.</li>
                    <li>Recommendations associated with your alerts.</li>
                    <li>Your support intervention records, including type, status, notes, outcomes, and follow-up details. The doctor can add or update these records.</li>
                </ul>
                <p className="text-sm text-charcoal-muted mt-2">
                    The support APIs do not give doctors access to your journal entries or Saarthi chats. You can withdraw consent at any time to end their access.
                </p>
            </header>

            {error && <p className="p-3 bg-terracotta-light text-terracotta rounded-input text-sm font-bold" role="alert">{error}</p>}
            {isLoading ? (
                <p className="p-6 text-sm text-charcoal-muted">Loading support requests...</p>
            ) : assignments.length === 0 ? (
                <p className="p-6 text-sm text-charcoal-muted bg-sand rounded-input">You have no support requests or active consents.</p>
            ) : (
                <div className="space-y-4">
                    {assignments.map((assignment) => (
                        <article key={assignment.id} className="p-5 bg-sand rounded-input border border-sand-border">
                            <div className="flex flex-wrap justify-between gap-3">
                                <div>
                                    <h3 className="font-bold text-charcoal">{assignment.doctor_name || 'Verified doctor'}</h3>
                                    <p className="text-sm text-charcoal-muted">{assignment.specialization || 'Specialization not listed'}</p>
                                    <p className="text-xs text-charcoal-muted mt-2">
                                        Requested {new Date(assignment.created_at).toLocaleString()}
                                    </p>
                                </div>
                                <span className="h-fit px-3 py-1 bg-sand-card rounded-pill text-xs font-bold text-charcoal">
                                    {statusLabels[assignment.status] || assignment.status}
                                </span>
                            </div>

                            {assignment.status === 'PENDING' && (
                                <div className="flex gap-3 mt-4">
                                    <button
                                        type="button"
                                        onClick={() => respond(assignment.id, 'accept')}
                                        disabled={actingAssignmentId === assignment.id}
                                        className="bg-sage-dark hover:bg-sage disabled:opacity-50 text-white text-xs font-bold py-2.5 px-5 rounded-pill"
                                    >
                                        {actingAssignmentId === assignment.id ? 'Saving...' : 'Accept'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => respond(assignment.id, 'decline')}
                                        disabled={actingAssignmentId === assignment.id}
                                        className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-50 text-white text-xs font-bold py-2.5 px-5 rounded-pill"
                                    >
                                        Decline
                                    </button>
                                </div>
                            )}
                            {assignment.status === 'ACTIVE' && (
                                <button
                                    type="button"
                                    onClick={() => respond(assignment.id, 'withdraw')}
                                    disabled={actingAssignmentId === assignment.id}
                                    className="mt-4 text-xs font-bold text-terracotta hover:underline disabled:opacity-50"
                                >
                                    {actingAssignmentId === assignment.id ? 'Saving...' : 'Withdraw consent'}
                                </button>
                            )}
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default VictimSupportConsentPage;
