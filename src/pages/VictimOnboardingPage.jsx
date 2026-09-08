import { useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import GlobalFooter from '../components/GlobalFooter.jsx';
import { ShieldIcon } from '../components/icons.jsx';

const VictimOnboardingPage = ({ onCompleteOnboarding }) => {
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [answers, setAnswers] = useState({
        safety: 'Yes, I am in a safe space',
        support_need: 'Emotional distress & grounding',
        communication_preference: 'Gentle, text-based guided care',
        monitoring_pace: 'Self-paced reflection'
    });

    const handleNext = async () => {
        if (step < 4) {
            setStep(step + 1);
        } else {
            setError('');
            setIsSubmitting(true);
            try {
                await onCompleteOnboarding(answers);
            } catch (submitError) {
                setError(submitError.message);
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-sand">
            <TopBar currentPath="/victim/onboarding" />

            <main className="flex-1 max-w-xl mx-auto px-4 py-10 flex flex-col justify-center w-full">
                {/* Progress Header */}
                <div className="mb-8">
                    <div className="flex justify-between items-center text-xs text-charcoal-muted font-bold mb-2">
                        <span>BASELINE ASSESSMENT</span>
                        <span>Step {step} of 4</span>
                    </div>
                    <div className="w-full bg-sand-border h-2 rounded-pill overflow-hidden">
                        <div 
                            className="bg-terracotta h-full transition-all duration-500" 
                            style={{ width: `${(step / 4) * 100}%` }}
                        ></div>
                    </div>
                </div>

                {/* Step Card */}
                <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-lifted">
                    {step === 1 && (
                        <div>
                            <span className="text-[10px] uppercase tracking-widest font-bold text-terracotta bg-terracotta-light px-2.5 py-1 rounded-pill">Step 1: Immediate Safety</span>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-3 mb-2">Are you in a physically safe environment right now?</h3>
                            <p className="text-xs text-charcoal-muted mb-6">This helps us tailor your support mode.</p>
                            
                            <div className="space-y-3">
                                {[
                                    'Yes, I am in a safe space',
                                    'I am unsure / mildly uncomfortable',
                                    'No, I need immediate crisis guidance'
                                ].map((opt) => (
                                    <button
                                        key={opt}
                                        onClick={() => setAnswers({ ...answers, safety: opt })}
                                        className={`w-full text-left p-4 rounded-input border transition-all text-sm font-medium ${
                                            answers.safety === opt 
                                                ? 'border-terracotta bg-terracotta-light/30 text-charcoal font-bold' 
                                                : 'border-sand-border hover:bg-sand-hover text-charcoal'
                                        }`}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div>
                            <span className="text-[10px] uppercase tracking-widest font-bold text-terracotta bg-terracotta-light px-2.5 py-1 rounded-pill">Step 2: Core Need</span>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-3 mb-2">What brings you to SafeHaven today?</h3>
                            <p className="text-xs text-charcoal-muted mb-6">Choose what feels most accurate right now.</p>
                            
                            <div className="space-y-3">
                                {[
                                    'Emotional distress & grounding',
                                    'Processing recent or past trauma',
                                    'Need confidential doctor/counselor advice',
                                    'Looking for safe resources & legal clarity'
                                ].map((opt) => (
                                    <button
                                        key={opt}
                                        onClick={() => setAnswers({ ...answers, support_need: opt })}
                                        className={`w-full text-left p-4 rounded-input border transition-all text-sm font-medium ${
                                            answers.support_need === opt 
                                                ? 'border-terracotta bg-terracotta-light/30 text-charcoal font-bold' 
                                                : 'border-sand-border hover:bg-sand-hover text-charcoal'
                                        }`}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div>
                            <span className="text-[10px] uppercase tracking-widest font-bold text-terracotta bg-terracotta-light px-2.5 py-1 rounded-pill">Step 3: Support Style</span>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-3 mb-2">How would you like Saarthi AI to communicate with you?</h3>
                            <p className="text-xs text-charcoal-muted mb-6">You can change this anytime in your preferences.</p>
                            
                            <div className="space-y-3">
                                {[
                                    'Gentle, text-based guided care',
                                    'Direct, concise grounding exercises',
                                    'Reflective listening & journal prompts'
                                ].map((opt) => (
                                    <button
                                        key={opt}
                                        onClick={() => setAnswers({ ...answers, communication_preference: opt })}
                                        className={`w-full text-left p-4 rounded-input border transition-all text-sm font-medium ${
                                            answers.communication_preference === opt 
                                                ? 'border-terracotta bg-terracotta-light/30 text-charcoal font-bold' 
                                                : 'border-sand-border hover:bg-sand-hover text-charcoal'
                                        }`}
                                    >
                                        {opt}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {step === 4 && (
                        <div>
                            <span className="text-[10px] uppercase tracking-widest font-bold text-terracotta bg-terracotta-light px-2.5 py-1 rounded-pill">Step 4: Affirmation & Privacy</span>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-3 mb-2">Your Space is Ready</h3>
                            <p className="text-xs text-charcoal-muted mb-6">Here is a quick summary of your baseline preferences.</p>
                            
                            <div className="bg-sand p-4 rounded-input border border-sand-border space-y-2 text-xs mb-6">
                                <div className="flex justify-between"><span className="text-charcoal-muted">Safety Status:</span> <span className="font-bold text-charcoal">{answers.safety}</span></div>
                                <div className="flex justify-between"><span className="text-charcoal-muted">Primary Focus:</span> <span className="font-bold text-charcoal">{answers.support_need}</span></div>
                                <div className="flex justify-between"><span className="text-charcoal-muted">Support Tone:</span> <span className="font-bold text-charcoal">{answers.communication_preference}</span></div>
                            </div>

                            <div className="p-3 bg-sage-light text-sage-dark rounded-input text-xs mb-2 flex items-center gap-2">
                                <ShieldIcon />
                                <span>Your answers are stored securely to create your starting support indicator.</span>
                            </div>
                        </div>
                    )}

                    <div className="mt-8 flex justify-between items-center">
                        {step > 1 ? (
                            <button 
                                onClick={() => setStep(step - 1)}
                                className="text-xs font-bold text-charcoal-muted hover:text-charcoal px-4 py-2"
                            >
                                ← Back
                            </button>
                        ) : <div />}

                        {error && <p className="text-xs text-terracotta font-bold mr-4" role="alert">{error}</p>}
                        <button
                            onClick={handleNext}
                            disabled={isSubmitting}
                            className="bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm px-6 py-3 rounded-pill transition-all"
                        >
                            {isSubmitting ? 'Saving...' : step === 4 ? 'Enter Dashboard' : 'Next Step →'}
                        </button>
                    </div>
                </div>
            </main>
            <GlobalFooter />
        </div>
    );
};

export default VictimOnboardingPage;
