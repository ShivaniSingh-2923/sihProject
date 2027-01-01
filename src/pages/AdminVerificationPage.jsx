import { useEffect, useRef, useState } from 'react';
import {
    createAdminSupportAssignment,
    getAdminVerificationApplications,
    getAdminVerificationDocument,
    getAdminSupportAssignmentOptions,
    reviewAdminVerificationApplication
} from '../services/api.js';

const AdminVerificationPage = ({ onLogout }) => {
    const [applications, setApplications] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [reviewingId, setReviewingId] = useState(null);
    const [reviewNote, setReviewNote] = useState('');
    const [error, setError] = useState('');
    const [preview, setPreview] = useState(null);
    const previewUrl = useRef(null);
    const [assignmentOptions, setAssignmentOptions] = useState({ victims: [], doctors: [] });
    const [isLoadingAssignmentOptions, setIsLoadingAssignmentOptions] = useState(true);
    const [selectedVictimId, setSelectedVictimId] = useState('');
    const [selectedDoctorId, setSelectedDoctorId] = useState('');
    const [isAssigning, setIsAssigning] = useState(false);
    const [assignmentError, setAssignmentError] = useState('');
    const [assignmentOptionsError, setAssignmentOptionsError] = useState('');
    const [assignmentNotice, setAssignmentNotice] = useState('');

    const loadApplications = async () => {
        setError('');
        try {
            const payload = await getAdminVerificationApplications();
            setApplications(payload.applications || []);
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setIsLoading(false);
        }
    };

    const loadAssignmentOptions = async () => {
        setAssignmentOptionsError('');
        try {
            const payload = await getAdminSupportAssignmentOptions();
            setAssignmentOptions({
                victims: payload.victims || [],
                doctors: payload.doctors || []
            });
        } catch (loadError) {
            setAssignmentOptionsError(loadError.message);
        } finally {
            setIsLoadingAssignmentOptions(false);
        }
    };

    useEffect(() => {
        loadApplications();
        loadAssignmentOptions();
        return () => {
            if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
        };
    }, []);

    const showDocument = async (application) => {
        if (!application.document_id) return;
        setError('');
        try {
            const document = await getAdminVerificationDocument(application.document_id);
            if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
            previewUrl.current = URL.createObjectURL(document);
            setPreview({ url: previewUrl.current, name: application.original_filename });
        } catch (documentError) {
            setError(documentError.message);
        }
    };

    const closePreview = () => {
        if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
        previewUrl.current = null;
        setPreview(null);
    };

    const reviewApplication = async (application, status) => {
        setReviewingId(application.user_id);
        setError('');
        try {
            await reviewAdminVerificationApplication(application.user_id, status, reviewNote);
            setReviewNote('');
            setApplications((current) => current.filter((item) => item.user_id !== application.user_id));
        } catch (reviewError) {
            setError(reviewError.message);
        } finally {
            setReviewingId(null);
        }
    };

    const assignVictim = async (event) => {
        event.preventDefault();
        const selectedVictim = assignmentOptions.victims.find((victim) => String(victim.user_id) === selectedVictimId);
        if (!selectedVictim || !selectedDoctorId) {
            setAssignmentError('Select an active victim and a verified doctor.');
            return;
        }
        setAssignmentError('');
        setAssignmentNotice('');
        setIsAssigning(true);
        try {
            const result = await createAdminSupportAssignment({
                supportUserId: Number(selectedDoctorId),
                victimUserId: Number(selectedVictimId)
            });
            setAssignmentNotice(result.assignment.status === 'PENDING'
                ? `Consent request sent for ${selectedVictim.anonymous_user_id}. Doctor access begins only after acceptance.`
                : `The consented assignment for ${selectedVictim.anonymous_user_id} is already active.`);
            setSelectedVictimId('');
            setSelectedDoctorId('');
        } catch (assignError) {
            setAssignmentError(assignError.message);
        } finally {
            setIsAssigning(false);
        }
    };

    return (
        <main className="min-h-screen bg-sand px-4 py-8">
            <div className="max-w-5xl mx-auto space-y-6">
                <header className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft flex items-center justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-terracotta">Admin</span>
                        <h1 className="font-fraunces text-3xl font-bold text-charcoal mt-1">Support verification</h1>
                        <p className="text-sm text-charcoal-muted mt-1">Review pending professional credentials.</p>
                    </div>
                    <button onClick={onLogout} className="text-xs font-bold text-charcoal-muted hover:text-charcoal">Log out</button>
                </header>

                {error && <p className="p-3 bg-terracotta-light text-terracotta rounded-input text-sm font-bold" role="alert">{error}</p>}

                <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft space-y-4">
                    <div>
                        <h2 className="font-fraunces text-xl font-bold text-charcoal">Assign a victim to a verified doctor</h2>
                        <p className="text-xs text-charcoal-muted mt-1">Victims are identified here only by their anonymous ID. Journal entries and chats are not accessed.</p>
                    </div>
                    {assignmentError && <p className="p-3 bg-terracotta-light text-terracotta rounded-input text-sm font-bold" role="alert">{assignmentError}</p>}
                    {assignmentOptionsError && <p className="p-3 bg-terracotta-light text-terracotta rounded-input text-sm font-bold" role="alert">{assignmentOptionsError}</p>}
                    {assignmentNotice && <p className="p-3 bg-sage-light text-sage-dark rounded-input text-sm font-bold" role="status">{assignmentNotice}</p>}
                    {isLoadingAssignmentOptions ? (
                        <p className="text-sm text-charcoal-muted">Loading assignment options...</p>
                    ) : assignmentOptionsError ? (
                        <button type="button" onClick={loadAssignmentOptions} className="text-sm font-bold text-terracotta hover:underline">Retry loading assignment options</button>
                    ) : assignmentOptions.victims.length === 0 ? (
                        <p className="text-sm text-charcoal-muted">No active victims are available for assignment.</p>
                    ) : assignmentOptions.doctors.length === 0 ? (
                        <p className="text-sm text-charcoal-muted">No active verified doctors are available for assignment.</p>
                    ) : (
                        <form onSubmit={assignVictim} className="grid gap-4 md:grid-cols-2">
                            <label className="text-xs font-bold text-charcoal">
                                Victim (anonymous ID)
                                <select
                                    value={selectedVictimId}
                                    onChange={(event) => setSelectedVictimId(event.target.value)}
                                    required
                                    className="mt-1 w-full bg-sand border border-sand-border rounded-input p-3 text-sm font-normal"
                                >
                                    <option value="" disabled>Select anonymous ID</option>
                                    {assignmentOptions.victims.map((victim) => (
                                        <option key={victim.user_id} value={victim.user_id}>{victim.anonymous_user_id}</option>
                                    ))}
                                </select>
                            </label>
                            <label className="text-xs font-bold text-charcoal">
                                Verified doctor
                                <select
                                    value={selectedDoctorId}
                                    onChange={(event) => setSelectedDoctorId(event.target.value)}
                                    required
                                    className="mt-1 w-full bg-sand border border-sand-border rounded-input p-3 text-sm font-normal"
                                >
                                    <option value="" disabled>Select doctor</option>
                                    {assignmentOptions.doctors.map((doctor) => (
                                        <option key={doctor.user_id} value={doctor.user_id}>
                                            {doctor.display_name || 'Verified doctor'}{doctor.specialization ? ` — ${doctor.specialization}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button
                                type="submit"
                                disabled={isAssigning || !selectedVictimId || !selectedDoctorId}
                                className="w-fit bg-terracotta hover:bg-terracotta-hover disabled:opacity-50 text-white text-xs font-bold py-2.5 px-5 rounded-pill md:col-span-2"
                            >
                                {isAssigning ? 'Saving assignment...' : 'Assign victim'}
                            </button>
                        </form>
                    )}
                </section>

                <section className="space-y-4">
                    {isLoading ? (
                        <p className="p-8 bg-sand-card rounded-card border border-sand-border text-sm text-charcoal-muted">Loading pending applications...</p>
                    ) : applications.length === 0 ? (
                        <p className="p-8 bg-sand-card rounded-card border border-sand-border text-sm text-charcoal-muted">There are no pending verification applications.</p>
                    ) : applications.map((application) => (
                        <article key={application.user_id} className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                            <div className="flex flex-wrap justify-between gap-4">
                                <div>
                                    <h2 className="font-fraunces text-xl font-bold text-charcoal">{application.display_name || 'Professional applicant'}</h2>
                                    <p className="text-sm text-charcoal-muted">{application.email}</p>
                                    <p className="text-sm text-charcoal mt-3">License: {application.license_number || 'Not provided'}</p>
                                    <p className="text-sm text-charcoal">Specialization: {application.specialization || 'Not provided'}</p>
                                    <p className="text-xs text-charcoal-muted mt-1">Applied {new Date(application.applied_at).toLocaleString()}</p>
                                    {application.original_filename && <p className="text-xs text-charcoal-muted mt-2">Document: {application.original_filename}</p>}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => showDocument(application)}
                                    disabled={!application.document_id}
                                    className="h-fit bg-sand hover:bg-sand-hover disabled:opacity-50 text-charcoal text-xs font-bold py-2.5 px-4 rounded-pill border border-sand-border"
                                >
                                    View document
                                </button>
                            </div>
                            <label className="block text-xs font-bold text-charcoal mt-5">
                                Review note (optional)
                                <textarea
                                    value={reviewNote}
                                    onChange={(event) => setReviewNote(event.target.value)}
                                    maxLength={1000}
                                    rows={2}
                                    className="mt-1 w-full bg-sand border border-sand-border rounded-input p-3 text-sm font-normal"
                                />
                            </label>
                            <div className="flex gap-3 mt-4">
                                <button
                                    type="button"
                                    onClick={() => reviewApplication(application, 'VERIFIED')}
                                    disabled={reviewingId !== null}
                                    className="bg-sage-dark hover:bg-sage disabled:opacity-50 text-white text-xs font-bold py-2.5 px-5 rounded-pill"
                                >
                                    {reviewingId === application.user_id ? 'Saving...' : 'Approve'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => reviewApplication(application, 'REJECTED')}
                                    disabled={reviewingId !== null}
                                    className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-50 text-white text-xs font-bold py-2.5 px-5 rounded-pill"
                                >
                                    Reject
                                </button>
                            </div>
                        </article>
                    ))}
                </section>
            </div>

            {preview && (
                <div className="fixed inset-0 z-[100] bg-charcoal/70 p-4 flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Verification document preview">
                    <div className="bg-sand-card rounded-card w-full max-w-5xl h-[90vh] p-4 flex flex-col">
                        <div className="flex justify-between items-center gap-4 mb-3">
                            <h2 className="font-bold text-charcoal truncate">{preview.name}</h2>
                            <button type="button" onClick={closePreview} className="text-sm font-bold text-terracotta">Close</button>
                        </div>
                        <iframe title="Verification document" src={preview.url} className="w-full flex-1 border border-sand-border rounded-input" />
                    </div>
                </div>
            )}
        </main>
    );
};

export default AdminVerificationPage;
