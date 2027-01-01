import { useState } from 'react';
import { DEFAULT_DOCTOR_SPECIALIZATION, DOCTOR_SPECIALIZATIONS } from './doctorVerificationOptions.js';

const DoctorVerifyPage = ({ onSubmitVerify, wasRejected = false }) => {
    const [license, setLicense] = useState('');
    const [specialization, setSpecialization] = useState(DEFAULT_DOCTOR_SPECIALIZATION);
    const [document, setDocument] = useState(null);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);
        try {
            await onSubmitVerify({ license, specialization, document });
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft space-y-6">
            <div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-sage-light text-sage-dark px-3 py-1 rounded-pill">
                    Credentialing & Verification
                </span>
                <h2 className="font-fraunces text-3xl font-bold text-charcoal mt-2">Professional Credential Upload</h2>
                <p className="text-xs text-charcoal-muted mt-1">
                    To maintain trauma-informed safety, all counselors must submit board credentials for manual clinical review.
                </p>
                {wasRejected && <p className="mt-3 p-3 bg-terracotta-light text-terracotta rounded-input text-xs font-bold" role="status">Your previous application was not approved. You may submit updated credentials for review.</p>}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="text-xs font-bold text-charcoal block mb-1">State License / Board Registration Number</label>
                    <input
                        type="text"
                        value={license}
                        onChange={(e) => setLicense(e.target.value)}
                        required
                        className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-sage-dark"
                    />
                </div>

                <div>
                    <label className="text-xs font-bold text-charcoal block mb-1">Primary Clinical Focus</label>
                    <select
                        value={specialization}
                        onChange={(e) => setSpecialization(e.target.value)}
                        className="w-full bg-sand px-4 py-3 rounded-input text-sm text-charcoal border border-sand-border focus:outline-none focus:border-sage-dark"
                    >
                        {DOCTOR_SPECIALIZATIONS.map((option) => (
                            <option key={option} value={option}>{option}</option>
                        ))}
                    </select>
                </div>

                <div className="p-4 border-2 border-dashed border-sand-border bg-sand rounded-input text-center">
                    <span className="text-2xl block mb-1">📄</span>
                    <label className="text-xs font-bold text-charcoal block cursor-pointer">Government ID & License Copy
                        <input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={(event) => setDocument(event.target.files[0])} className="block w-full mt-2 text-xs" />
                    </label>
                    <span className="text-[10px] text-charcoal-muted block mt-1">PDF, JPG, or PNG up to 5 MB</span>
                </div>

                {error && <p className="text-xs text-terracotta font-bold" role="alert">{error}</p>}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-sage-dark hover:bg-sage disabled:opacity-60 text-white font-bold text-xs px-6 py-3.5 rounded-pill transition-all"
                >
                    {isSubmitting ? 'Uploading...' : 'Submit Credentials for Review'}
                </button>
            </form>
        </div>
    );
};

export default DoctorVerifyPage;
