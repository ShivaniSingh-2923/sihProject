import { useEffect, useState } from 'react';
import { getLatestVictimCheckin, getVictimAlertRecommendation, getVictimAlerts, getVictimAttentionPriorityExplanation, getVictimDdiTrend, getVictimInterventions, getVictimJourney } from '../services/api.js';

const VictimHomePage = ({ onNavigate, anonymousId, baseline }) => {
    const [mood, setMood] = useState('Calm');
    const [latestCheckin, setLatestCheckin] = useState(null);
    const [journey, setJourney] = useState(null);
    const [trend, setTrend] = useState(null);
    const [attentionPriority, setAttentionPriority] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [recommendations, setRecommendations] = useState({});
    const [interventions, setInterventions] = useState([]);

    useEffect(() => {
        getLatestVictimCheckin()
            .then(({ checkin }) => setLatestCheckin(checkin))
            .catch(() => setLatestCheckin(null));
        getVictimJourney()
            .then(({ journey: currentJourney }) => setJourney(currentJourney))
            .catch(() => setJourney(null));
        getVictimDdiTrend()
            .then(({ trend: currentTrend }) => setTrend(currentTrend))
            .catch(() => setTrend(null));
        getVictimAttentionPriorityExplanation()
            .then(({ attention_priority: priority, explanation }) => setAttentionPriority({ ...priority, explanationDetails: explanation }))
            .catch(() => setAttentionPriority(null));
        getVictimAlerts()
            .then(async ({ alerts: currentAlerts }) => {
                const ownedAlerts = currentAlerts || [];
                setAlerts(ownedAlerts);
                const entries = await Promise.all(ownedAlerts.map(async (alert) => {
                    try {
                        const { recommendation } = await getVictimAlertRecommendation(alert.id);
                        return [alert.id, recommendation];
                    } catch {
                        return null;
                    }
                }));
                setRecommendations(Object.fromEntries(entries.filter(Boolean)));
            })
            .catch(() => setAlerts([]));
        getVictimInterventions()
            .then(({ interventions: currentInterventions }) => setInterventions(currentInterventions || []))
            .catch(() => setInterventions([]));
    }, []);

    const latestWellbeing = latestCheckin?.responses.find((response) => response.question_id === 'wellbeing')?.display_value;

    return (
        <div className="space-y-6">
            {/* Welcome Header */}
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-sage-dark bg-sage-light px-3 py-1 rounded-pill">
                        Terracotta Safe Path
                    </span>
                    <h2 className="font-fraunces text-3xl font-bold text-charcoal mt-2">
                        Welcome back, {anonymousId}
                    </h2>
                    <p className="text-xs text-charcoal-muted mt-1">
                        Take a slow breath. This space is entirely yours and zero-tracked.
                    </p>
                </div>
                <button 
                    onClick={() => onNavigate('/victim/checkins')}
                    className="bg-terracotta hover:bg-terracotta-hover text-white font-bold text-xs px-6 py-3 rounded-pill shadow-paper transition-all flex items-center gap-2 whitespace-nowrap"
                >
                    <span>📝</span>
                    <span>Start a check-in</span>
                </button>
            </div>

            {baseline && (
                <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                        <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-terracotta">Your starting well-being indicator</span>
                            <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-2">
                                {baseline.level} attention level · {baseline.score}/100
                            </h3>
                            <p className="text-xs text-charcoal-muted mt-1">
                                This is a monitoring signal based on your onboarding responses, not a medical diagnosis.
                            </p>
                        </div>
                        <div className="min-w-32 bg-sand rounded-input border border-sand-border p-3 text-center">
                            <div className="text-2xl font-bold text-charcoal">{baseline.score}</div>
                            <div className="text-[10px] uppercase tracking-wider text-charcoal-muted">indicator score</div>
                        </div>
                    </div>
                    <div className="mt-5 space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-charcoal-muted">What shaped this starting point</p>
                        {baseline.explanation.map((item) => (
                            <p key={item} className="text-sm text-charcoal flex gap-2">
                                <span className="text-terracotta" aria-hidden="true">•</span>
                                <span>{item}</span>
                            </p>
                        ))}
                    </div>
                </div>
            )}

            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-sage-dark">Latest check-in</span>
                        {latestCheckin ? (
                            <>
                                <h3 className="font-fraunces text-xl font-bold text-charcoal mt-2">{latestWellbeing}</h3>
                                <p className="text-xs text-charcoal-muted mt-1">Saved {new Date(latestCheckin.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
                                {latestCheckin.ddi && <p className="text-sm font-bold text-terracotta mt-3">DDI: {latestCheckin.ddi.level} · {latestCheckin.ddi.score}/100</p>}
                            </>
                        ) : <p className="text-sm text-charcoal-muted mt-2">No check-in has been saved yet.</p>}
                    </div>
                    <button onClick={() => onNavigate('/victim/checkins')} className="bg-sand hover:bg-sand-hover text-charcoal text-xs font-bold py-2.5 px-4 rounded-pill border border-sand-border">
                        {latestCheckin ? 'View check-in history' : 'Begin your first check-in'}
                    </button>
                </div>
            </div>

            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-sage-dark">Human support record</span>
                        <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-2">Intervention &amp; Follow-up</h3>
                    </div>
                    <span className="text-xs text-charcoal-muted">{interventions.length} recorded</span>
                </div>
                {interventions.length === 0 ? <p className="text-sm text-charcoal-muted mt-3">No support records have been recorded yet.</p> : (
                    <div className="mt-4 space-y-3">
                        {interventions.map((intervention) => <div key={intervention.id} className="bg-sand p-4 rounded-input border border-sand-border">
                            <div className="flex flex-wrap justify-between gap-2">
                                <p className="text-sm font-bold text-charcoal">{intervention.support_type.replaceAll('_', ' ')}</p>
                                <span className="text-xs text-charcoal-muted">{intervention.status.replaceAll('_', ' ')}</span>
                            </div>
                            <p className="text-xs text-charcoal-muted mt-2">Recorded {new Date(intervention.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
                            {intervention.recommendation_type && <p className="text-xs text-charcoal-muted mt-1">From recommendation: {intervention.recommendation_type.replaceAll('_', ' ')}</p>}
                            {intervention.related_alert_id && <p className="text-xs text-charcoal-muted mt-1">Related human-review alert #{intervention.related_alert_id}</p>}
                            {(intervention.follow_up_date || intervention.follow_up_status !== 'NOT_SCHEDULED') && <p className="text-xs text-charcoal-muted mt-2">Follow-up: {intervention.follow_up_status.replaceAll('_', ' ')}{intervention.follow_up_date ? ` · ${intervention.follow_up_date}` : ''}</p>}
                            {intervention.outcome_summary && <p className="text-sm text-charcoal-muted mt-2">Outcome: {intervention.outcome_summary}</p>}
                            {intervention.notes && <p className="text-sm text-charcoal-muted mt-2">Notes: {intervention.notes}</p>}
                        </div>)}
                    </div>
                )}
                <p className="text-[11px] text-charcoal-muted mt-3">Tracking only. Authorized humans decide whether any support is provided; nothing is triggered automatically.</p>
            </div>

            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-terracotta">For human review</span>
                        <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-2">Review alerts</h3>
                    </div>
                    <span className="text-xs text-charcoal-muted">{alerts.filter((alert) => alert.status === 'OPEN').length} open</span>
                </div>
                {alerts.length === 0 ? <p className="text-sm text-charcoal-muted mt-3">No review alerts are currently recorded.</p> : (
                    <div className="mt-4 space-y-3">
                        {alerts.map((alert) => <div key={alert.id} className="bg-sand p-4 rounded-input border border-sand-border">
                            <div className="flex flex-wrap justify-between gap-2">
                                <p className="text-sm font-bold text-charcoal">{alert.title} · {alert.priority}</p>
                                <span className="text-xs text-charcoal-muted">{alert.status}</span>
                            </div>
                            <p className="text-sm text-charcoal-muted mt-2">{alert.explanation}</p>
                            <p className="text-xs text-charcoal-muted mt-2">Created {new Date(alert.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
                            {recommendations[alert.id] && <div className="mt-4 border-t border-sand-border pt-3">
                                <p className="text-xs font-bold uppercase tracking-wider text-sage-dark">Suggested support action</p>
                                <p className="text-sm font-bold text-charcoal mt-1">{recommendations[alert.id].title}</p>
                                <p className="text-xs text-charcoal-muted mt-1">{recommendations[alert.id].recommendation_type.replaceAll('_', ' ')} · {recommendations[alert.id].urgency}</p>
                                <p className="text-sm text-charcoal-muted mt-2">{recommendations[alert.id].reason}</p>
                                <div className="mt-2 space-y-1">{recommendations[alert.id].suggested_actions.map((action) => <p key={action} className="text-xs text-charcoal-muted">• {action}</p>)}</div>
                                <p className="text-[11px] text-charcoal-muted mt-2">Requires human review. This is a suggestion, not an automatic intervention.</p>
                            </div>}
                        </div>)}
                    </div>
                )}
                <p className="text-[11px] text-charcoal-muted mt-3">These are decision-support signals for authorized human review, not diagnoses or emergency notifications.</p>
            </div>

            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-terracotta">Attention priority</span>
                        <h3 className="font-fraunces text-2xl font-bold text-charcoal mt-2">{attentionPriority?.priority || 'Not available yet'}</h3>
                        <p className="text-sm text-charcoal-muted mt-1">Score: {attentionPriority ? `${attentionPriority.score}/100` : 'Not available'}</p>
                    </div>
                    {attentionPriority && <div className="max-w-xl">
                        <p className="text-sm font-bold text-charcoal">Why this priority?</p>
                        <p className="text-sm text-charcoal-muted mt-1">{attentionPriority.explanationDetails.summary}</p>
                        <div className="mt-3 space-y-1">
                            {attentionPriority.explanationDetails.factors.map((item) => <p key={item.signal} className="text-xs text-charcoal-muted">• {item.signal}: {item.effect}. {item.reason}</p>)}
                        </div>
                        {attentionPriority.explanationDetails.positive_signals.length > 0 && <div className="mt-3 space-y-1"><p className="text-xs font-bold text-sage-dark">Signals reducing or limiting priority</p>{attentionPriority.explanationDetails.positive_signals.map((item) => <p key={item.signal} className="text-xs text-charcoal-muted">• {item.signal}: {item.effect}. {item.reason}</p>)}</div>}
                        <p className="text-[11px] text-charcoal-muted mt-3">Data status: {attentionPriority.explanationDetails.data_status.replaceAll('_', ' ')}</p>
                        <p className="text-[11px] text-charcoal-muted mt-3">For human review and attention only. This is not a diagnosis or medical risk prediction.</p>
                    </div>}
                </div>
            </div>

            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-sage-dark">Case journey context</span>
                        <h3 className="font-fraunces text-xl font-bold text-charcoal mt-2">{journey?.current_stage_label || 'No stage selected yet'}</h3>
                        <p className="text-xs text-charcoal-muted mt-1">Stages are human-entered context for your support journey.</p>
                    </div>
                    <div className="text-left md:text-right">
                        <p className="text-xs text-charcoal-muted">Latest DDI trend</p>
                        <p className="text-sm font-bold text-terracotta mt-1">{trend?.status ? trend.status.replaceAll('_', ' ') : 'Not available yet'}</p>
                        {trend?.distress_velocity !== null && trend?.distress_velocity !== undefined && <p className="text-xs text-charcoal-muted mt-1">{trend.distress_velocity > 0 ? '+' : ''}{trend.distress_velocity} DDI/day</p>}
                    </div>
                </div>
            </div>

            {/* Mood Check-In Widget */}
            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <h3 className="font-fraunces text-lg font-bold text-charcoal mb-1">Daily Emotional Grounding Check-In</h3>
                <p className="text-xs text-charcoal-muted mb-4">How are your energy and emotions feeling right this minute?</p>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                        { emoji: '🌿', label: 'Calm' },
                        { emoji: '🌊', label: 'Overwhelmed' },
                        { emoji: '⚡', label: 'Anxious' },
                        { emoji: '🌧️', label: 'Low Mood' },
                        { emoji: '☀️', label: 'Hopeful' }
                    ].map((item) => (
                        <button
                            key={item.label}
                            onClick={() => setMood(item.label)}
                            className={`p-3.5 rounded-input border text-center transition-all ${
                                mood === item.label
                                    ? 'border-terracotta bg-terracotta-light text-terracotta font-bold shadow-paper'
                                    : 'border-sand-border bg-sand hover:bg-sand-hover text-charcoal'
                            }`}
                        >
                            <div className="text-2xl mb-1">{item.emoji}</div>
                            <div className="text-xs">{item.label}</div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Quick Access Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Saarthi Prompt Card */}
                <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-terracotta font-bold text-xs mb-2">
                            <span>💬</span>
                            <span>SAARTHI AI COMPANION</span>
                        </div>
                        <h4 className="font-fraunces text-xl font-bold text-charcoal mb-2">
                            "Would you like to try a 3-minute grounding exercise with me?"
                        </h4>
                        <p className="text-xs text-charcoal-muted leading-relaxed">
                            Saarthi uses non-judgmental de-escalation to help navigate panic, intrusive thoughts, or emotional overwhelm.
                        </p>
                    </div>
                    <button 
                        onClick={() => onNavigate('/victim/chat')}
                        className="mt-6 bg-sand hover:bg-sand-hover text-charcoal text-xs font-bold py-2.5 px-4 rounded-pill border border-sand-border text-left flex justify-between items-center"
                    >
                        <span>Start confidential chat...</span>
                        <span>→</span>
                    </button>
                </div>

                {/* Private Journal Card */}
                <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft flex flex-col justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-sage-dark font-bold text-xs mb-2">
                            <span>📖</span>
                            <span>PRIVATE JOURNAL</span>
                        </div>
                        <h4 className="font-fraunces text-xl font-bold text-charcoal mb-2">
                            Express your thoughts safely
                        </h4>
                        <p className="text-xs text-charcoal-muted leading-relaxed">
                            Write reflections locally in this browser session. Entries are not saved to the server and are lost on refresh.
                        </p>
                    </div>
                    <button 
                        onClick={() => onNavigate('/victim/journal')}
                        className="mt-6 bg-sand hover:bg-sand-hover text-charcoal text-xs font-bold py-2.5 px-4 rounded-pill border border-sand-border text-left flex justify-between items-center"
                    >
                        <span>Open journal entries...</span>
                        <span>→</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VictimHomePage;
