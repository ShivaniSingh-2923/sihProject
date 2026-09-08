import { useEffect, useState } from 'react';
import { getVictimAttentionPriorityExplanation, getVictimCheckins, getVictimDdiTrend, getVictimJourney, submitVictimCheckin, updateVictimJourneyStage } from '../services/api.js';

const QUESTIONS = [
    {
        id: 'wellbeing',
        prompt: 'How would you describe your overall well-being today?',
        options: ['I am doing okay', 'I am having a difficult day', 'I am finding today very difficult']
    },
    {
        id: 'safety',
        prompt: 'How safe do you feel right now?',
        options: ['I feel safe', 'I feel unsure or somewhat uncomfortable', 'I do not feel safe']
    },
    {
        id: 'stress',
        prompt: 'How manageable does your stress feel right now?',
        options: ['Manageable', 'Somewhat difficult to manage', 'Overwhelming']
    },
    {
        id: 'daily_activities',
        prompt: 'How are you managing your usual day-to-day activities?',
        options: ['I am managing them', 'They are more difficult than usual', 'I am struggling to manage them']
    },
    {
        id: 'support',
        prompt: 'Would additional support feel helpful today?',
        options: ['Not right now', 'I am not sure', 'Yes, I would like additional support']
    }
];

const initialAnswers = Object.fromEntries(QUESTIONS.map((question) => [question.id, '']));
const formatDate = (value) => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

const AnalysisSummary = ({ analysis }) => analysis && (
    <div className="mt-4 bg-sand p-4 rounded-input border border-sand-border">
        <span className="text-xs font-bold uppercase tracking-wider text-terracotta">Text signal</span>
        <p className="text-sm font-bold text-charcoal mt-2">{analysis.sentiment_signal.replaceAll('_', ' ')}</p>
        <p className="text-sm text-charcoal-muted mt-1">{analysis.explanation}</p>
        {analysis.emotion_context_signals.length > 0 && <p className="text-xs text-charcoal-muted mt-2">Context: {analysis.emotion_context_signals.map((signal) => signal.replaceAll('_', ' ').toLowerCase()).join(', ')}</p>}
        <p className="text-[11px] text-charcoal-muted mt-2">AI-assisted NLP emotional signal, not a diagnosis.</p>
    </div>
);

const DdiSummary = ({ ddi }) => ddi && (
    <div className="mt-4 bg-terracotta-light/40 p-4 rounded-input border border-terracotta/20">
        <span className="text-xs font-bold uppercase tracking-wider text-terracotta">Dynamic well-being signal</span>
        <p className="text-sm font-bold text-charcoal mt-2">{ddi.level} · {ddi.score}/100</p>
        <p className="text-sm text-charcoal-muted mt-1">{ddi.explanation}</p>
        <p className="text-[11px] text-charcoal-muted mt-2">A support and monitoring signal, not a medical diagnosis or clinical risk score.</p>
        {ddi.journey_stage && <p className="text-xs text-charcoal-muted mt-1">Journey stage: {ddi.journey_stage.replaceAll('_', ' ')}</p>}
    </div>
);

const CheckinSummary = ({ checkin }) => (
    <div className="bg-sage-light p-5 rounded-card border border-sage/20">
        <span className="text-xs font-bold uppercase tracking-wider text-sage-dark">Check-in saved</span>
        <h2 className="font-fraunces text-2xl font-bold text-charcoal mt-2">Thank you for checking in.</h2>
        <p className="text-sm text-charcoal-muted mt-2">Your responses were saved as a private well-being record for your future support journey.</p>
        <p className="text-xs text-charcoal-muted mt-4">Submitted {formatDate(checkin.created_at)}</p>
        <AnalysisSummary analysis={checkin.analysis} />
        <DdiSummary ddi={checkin.ddi} />
    </div>
);

const CheckinHistory = ({ checkins, isLoading }) => (
    <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
        <div className="flex items-center justify-between gap-4 mb-4">
            <div>
                <span className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">Private history</span>
                <h2 className="font-fraunces text-2xl font-bold text-charcoal mt-1">Your check-ins</h2>
            </div>
            <span className="text-xs text-charcoal-muted">{checkins.length} saved</span>
        </div>
        {isLoading ? <p className="text-sm text-charcoal-muted">Loading your check-in history...</p> : checkins.length === 0 ? (
            <p className="text-sm text-charcoal-muted">Your submitted check-ins will appear here.</p>
        ) : (
            <div className="space-y-3">
                {checkins.map((checkin) => (
                    <div key={checkin.id} className="bg-sand p-4 rounded-input border border-sand-border">
                        <div className="flex flex-wrap justify-between gap-2">
                            <span className="text-sm font-bold text-charcoal">Check-in #{checkin.id}</span>
                            <span className="text-xs text-charcoal-muted">{formatDate(checkin.created_at)}</span>
                        </div>
                        {checkin.note && <p className="text-sm text-charcoal-muted mt-2">“{checkin.note}”</p>}
                        <AnalysisSummary analysis={checkin.analysis} />
                        <DdiSummary ddi={checkin.ddi} />
                    </div>
                ))}
            </div>
        )}
    </section>
);

const TrendSummary = ({ trend, isLoading }) => (
    <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
        <span className="text-xs font-bold uppercase tracking-wider text-terracotta">DDI over time</span>
        {isLoading ? <p className="text-sm text-charcoal-muted mt-2">Loading your trend...</p> : (
            <>
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mt-2">
                    <h2 className="font-fraunces text-2xl font-bold text-charcoal">{trend.status.replaceAll('_', ' ')}</h2>
                    {trend.distress_velocity !== null && <p className="text-sm font-bold text-charcoal">{trend.distress_velocity > 0 ? '+' : ''}{trend.distress_velocity} DDI/day</p>}
                </div>
                <p className="text-sm text-charcoal-muted mt-2">{trend.explanation}</p>
                <p className="text-[11px] text-charcoal-muted mt-3">Based on {trend.data_points} saved DDI check-in{trend.data_points === 1 ? '' : 's'}.</p>
            </>
        )}
    </section>
);

const JourneySummary = ({ journey, isLoading, onStageChange }) => (
    <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
        <span className="text-xs font-bold uppercase tracking-wider text-sage-dark">Case journey context</span>
        {isLoading ? <p className="text-sm text-charcoal-muted mt-2">Loading your journey stage...</p> : (
            <div className="flex flex-col md:flex-row md:items-end gap-4 mt-2">
                <label className="flex-1 text-sm font-bold text-charcoal" htmlFor="journey-stage">
                    Current stage
                    <select id="journey-stage" value={journey.current_stage || ''} onChange={(event) => onStageChange(event.target.value)} className="mt-2 w-full bg-sand border border-sand-border rounded-input p-3 text-sm font-normal outline-none focus:border-terracotta">
                        <option value="" disabled>Select a stage</option>
                        {['ONBOARDING', 'INVESTIGATION', 'HEARING_TRIAL', 'REHABILITATION', 'COMPENSATION', 'CASE_CLOSED'].map((stage) => <option key={stage} value={stage}>{stage.replaceAll('_', ' ')}</option>)}
                    </select>
                </label>
                <p className="text-xs text-charcoal-muted">This stage is saved with new check-ins when available.</p>
            </div>
        )}
    </section>
);

const VictimCheckinsPage = ({ onNavigate }) => {
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState(initialAnswers);
    const [note, setNote] = useState('');
    const [checkins, setCheckins] = useState([]);
    const [trend, setTrend] = useState({ status: 'INSUFFICIENT_DATA', explanation: '', data_points: 0, distress_velocity: null });
    const [journey, setJourney] = useState({ current_stage: null });
    const [attentionPriority, setAttentionPriority] = useState(null);
    const [isLoadingHistory, setIsLoadingHistory] = useState(true);
    const [isLoadingTrend, setIsLoadingTrend] = useState(true);
    const [isLoadingJourney, setIsLoadingJourney] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submittedCheckin, setSubmittedCheckin] = useState(null);
    const [error, setError] = useState('');

    const loadHistory = async () => {
        try {
            const payload = await getVictimCheckins();
            setCheckins(payload.checkins || []);
            const trendPayload = await getVictimDdiTrend();
            setTrend(trendPayload.trend);
            const journeyPayload = await getVictimJourney();
            setJourney(journeyPayload.journey);
            const priorityPayload = await getVictimAttentionPriorityExplanation();
            setAttentionPriority({ ...priorityPayload.attention_priority, explanationDetails: priorityPayload.explanation });
        } catch (loadError) {
            setError(loadError.message);
        } finally {
            setIsLoadingHistory(false);
            setIsLoadingTrend(false);
            setIsLoadingJourney(false);
        }
    };

    const handleStageChange = async (stage) => {
        try {
            const payload = await updateVictimJourneyStage(stage);
            setJourney(payload.journey);
        } catch (stageError) {
            setError(stageError.message);
        }
    };

    useEffect(() => {
        loadHistory();
    }, []);

    const selectAnswer = (answer) => {
        setAnswers({ ...answers, [QUESTIONS[step].id]: answer });
        setError('');
    };

    const handleNext = async () => {
        if (!answers[QUESTIONS[step].id]) {
            setError('Please choose an answer before continuing.');
            return;
        }
        if (step < QUESTIONS.length - 1) {
            setStep(step + 1);
            return;
        }

        setError('');
        setIsSubmitting(true);
        try {
            const payload = await submitVictimCheckin({ answers, note });
            setSubmittedCheckin(payload.checkin);
            setAnswers(initialAnswers);
            setNote('');
            setStep(0);
            await loadHistory();
        } catch (submitError) {
            setError(submitError.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-terracotta">LONGITUDINAL SUPPORT</span>
                    <h1 className="font-fraunces text-3xl font-bold text-charcoal mt-2">A gentle check-in</h1>
                    <p className="text-sm text-charcoal-muted mt-1">Share how things feel today. There are no right or wrong answers.</p>
                </div>
                <button onClick={() => onNavigate('/victim/home')} className="text-sm font-bold text-charcoal-muted hover:text-charcoal">Back to dashboard</button>
            </div>

            {submittedCheckin ? <CheckinSummary checkin={submittedCheckin} /> : (
                <section className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                    <div className="flex justify-between items-center text-xs text-charcoal-muted font-bold mb-2">
                        <span>QUESTION {step + 1} OF {QUESTIONS.length}</span>
                        <span>PRIVATE SELF-REPORT</span>
                    </div>
                    <div className="w-full bg-sand-border h-2 rounded-pill overflow-hidden mb-8">
                        <div className="bg-terracotta h-full transition-all duration-500" style={{ width: `${((step + 1) / QUESTIONS.length) * 100}%` }} />
                    </div>
                    <h2 className="font-fraunces text-2xl font-bold text-charcoal mb-6">{QUESTIONS[step].prompt}</h2>
                    <div className="space-y-3">
                        {QUESTIONS[step].options.map((option) => (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={answers[QUESTIONS[step].id] === option}
                                onClick={() => selectAnswer(option)}
                                className={`w-full text-left p-4 rounded-input border transition-all text-sm font-medium ${answers[QUESTIONS[step].id] === option ? 'border-terracotta bg-terracotta-light/30 text-charcoal font-bold' : 'border-sand-border hover:bg-sand-hover text-charcoal'}`}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                    {step === QUESTIONS.length - 1 && (
                        <div className="mt-8">
                            <label htmlFor="checkin-note" className="text-sm font-bold text-charcoal">Optional note</label>
                            <p className="text-xs text-charcoal-muted mt-1 mb-2">Add anything you would like to remember about today. Keep it under 1,000 characters.</p>
                            <textarea id="checkin-note" value={note} maxLength={1000} onChange={(event) => setNote(event.target.value)} rows={4} className="w-full bg-sand border border-sand-border rounded-input p-3 text-sm text-charcoal outline-none focus:border-terracotta" placeholder="A few words, if helpful..." />
                            <div className="text-right text-xs text-charcoal-muted mt-1">{note.length}/1000</div>
                        </div>
                    )}
                    <div className="mt-8 flex justify-between items-center gap-4">
                        {step > 0 ? <button type="button" onClick={() => { setStep(step - 1); setError(''); }} className="text-sm font-bold text-charcoal-muted hover:text-charcoal">Back</button> : <span />}
                        {error && <p className="text-xs text-terracotta font-bold text-right" role="alert">{error}</p>}
                        <button type="button" onClick={handleNext} disabled={isSubmitting} className="bg-terracotta hover:bg-terracotta-hover disabled:opacity-60 text-white font-bold text-sm px-6 py-3 rounded-pill transition-all">
                            {isSubmitting ? 'Saving...' : step === QUESTIONS.length - 1 ? 'Save check-in' : 'Next question'}
                        </button>
                    </div>
                </section>
            )}

            {submittedCheckin && <button onClick={() => setSubmittedCheckin(null)} className="bg-terracotta hover:bg-terracotta-hover text-white font-bold text-sm px-6 py-3 rounded-pill">Start another check-in</button>}
            <JourneySummary journey={journey} isLoading={isLoadingJourney} onStageChange={handleStageChange} />
            {attentionPriority && <section className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <span className="text-xs font-bold uppercase tracking-wider text-terracotta">Attention priority</span>
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mt-2">
                    <h2 className="font-fraunces text-2xl font-bold text-charcoal">{attentionPriority.priority}</h2>
                    <p className="text-sm font-bold text-charcoal">{attentionPriority.score}/100</p>
                </div>
                <p className="text-sm font-bold text-charcoal mt-2">Why this priority?</p>
                <p className="text-sm text-charcoal-muted mt-1">{attentionPriority.explanationDetails.summary}</p>
                <div className="mt-3 space-y-1">{attentionPriority.explanationDetails.factors.map((item) => <p key={item.signal} className="text-xs text-charcoal-muted">• {item.signal}: {item.effect}. {item.reason}</p>)}</div>
                {attentionPriority.explanationDetails.positive_signals.length > 0 && <div className="mt-3 space-y-1"><p className="text-xs font-bold text-sage-dark">Signals reducing or limiting priority</p>{attentionPriority.explanationDetails.positive_signals.map((item) => <p key={item.signal} className="text-xs text-charcoal-muted">• {item.signal}: {item.effect}. {item.reason}</p>)}</div>}
                <p className="text-[11px] text-charcoal-muted mt-3">Data status: {attentionPriority.explanationDetails.data_status.replaceAll('_', ' ')}</p>
                <p className="text-[11px] text-charcoal-muted mt-3">For human review and attention only. This is not a diagnosis or medical risk prediction.</p>
            </section>}
            <TrendSummary trend={trend} isLoading={isLoadingTrend} />
            <CheckinHistory checkins={checkins} isLoading={isLoadingHistory} />
        </div>
    );
};

export default VictimCheckinsPage;
