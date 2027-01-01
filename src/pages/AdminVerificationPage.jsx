import { useEffect, useRef, useState } from 'react';
import {
    getAdminVerificationApplications,
    getAdminVerificationDocument,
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

    useEffect(() => {
        loadApplications();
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
