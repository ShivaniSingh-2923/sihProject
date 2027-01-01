import { shouldRedirectForExpiredSession } from './sessionExpiry.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
let hasNotifiedSessionExpiry = false;

const request = async (path, options = {}) => {
    const headers = { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...options.headers };
    const token = localStorage.getItem('safehaven_token');
    const pagePath = window.location.pathname;
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}${path}`, { ...options, headers });
    if (!response.ok) {
        if (shouldRedirectForExpiredSession({ status: response.status, token, path })) {
            notifySessionExpired(pagePath);
        }
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Something went wrong. Please try again.');
    }
    return response.status === 204 ? null : response.json();
};

const saveSession = (payload) => {
    hasNotifiedSessionExpiry = false;
    localStorage.setItem('safehaven_token', payload.token);
    localStorage.setItem('safehaven_user', JSON.stringify(payload.user));
    return payload;
};

const clearLocalSession = () => {
    localStorage.removeItem('safehaven_token');
    localStorage.removeItem('safehaven_user');
};

const notifySessionExpired = (path) => {
    if (hasNotifiedSessionExpiry) return;
    hasNotifiedSessionExpiry = true;
    let role = null;
    try {
        role = JSON.parse(localStorage.getItem('safehaven_user') || 'null')?.role || null;
    } catch {
        role = null;
    }
    clearLocalSession();
    window.dispatchEvent(new CustomEvent('safehaven:session-expired', { detail: { role, path } }));
};

const revokeSession = (token, keepalive = false) => {
    if (!token) return Promise.resolve();
    return fetch(`${API_URL}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        keepalive
    }).then((response) => {
        if (!response.ok && response.status !== 401) throw new Error('Unable to revoke the server session.');
    });
};

export const signup = async (details) => saveSession(await request('/auth/signup', { method: 'POST', body: JSON.stringify(details) }));
export const login = async (details) => saveSession(await request('/auth/login', { method: 'POST', body: JSON.stringify(details) }));
export const getProfile = () => request('/profile');
export const getVictimBaseline = () => request('/victim/baseline');
export const submitVictimOnboarding = (answers) => request('/onboarding/victim', { method: 'POST', body: JSON.stringify({ answers }) });
export const submitVictimCheckin = ({ answers, note }) => request('/victim/checkins', { method: 'POST', body: JSON.stringify({ answers, note }) });
export const getVictimCheckins = () => request('/victim/checkins');
export const getLatestVictimCheckin = () => request('/victim/checkins/latest');
export const getVictimCheckinAnalysis = (checkinId) => request(`/victim/checkins/${checkinId}/analysis`);
export const getVictimDdi = () => request('/victim/ddi');
export const getLatestVictimDdi = () => request('/victim/ddi/latest');
export const getVictimDdiTrend = () => request('/victim/ddi/trend');
export const getVictimDdiHistory = () => request('/victim/ddi/history');
export const getVictimJourney = () => request('/victim/journey');
export const updateVictimJourneyStage = (stage) => request('/victim/journey/stage', { method: 'PUT', body: JSON.stringify({ stage }) });
export const getVictimAttentionPriority = () => request('/victim/attention-priority');
export const getVictimAttentionPriorityExplanation = () => request('/victim/attention-priority/explanation');
export const getVictimAlerts = () => request('/victim/alerts');
export const getVictimAlertRecommendation = (alertId) => request(`/victim/alerts/${alertId}/recommendation`);
export const getVictimInterventions = () => request('/victim/interventions');
export const getVictimJournalEntries = () => request('/victim/journal');
export const createVictimJournalEntry = ({ title, body }) => request('/victim/journal', { method: 'POST', body: JSON.stringify({ title, body }) });
export const deleteVictimJournalEntry = (entryId) => request(`/victim/journal/${entryId}`, { method: 'DELETE' });
export const getVictimSupportAssignments = () => request('/victim/support-assignments');
export const respondToVictimSupportAssignment = (assignmentId, action) => request(`/victim/support-assignments/${assignmentId}/consent`, {
    method: 'POST',
    body: JSON.stringify({ action })
});
export const createAdminSupportAssignment = ({ supportUserId, victimUserId }) => request('/admin/support-assignments', {
    method: 'POST',
    body: JSON.stringify({ support_user_id: supportUserId, victim_user_id: victimUserId })
});
export const getAdminSupportAssignmentOptions = () => request('/admin/support-assignment-options');
export const getSupportCases = () => request('/support/cases');
export const getSupportCase = (victimUserId) => request(`/support/cases/${victimUserId}`);
export const getSupportRecommendation = (victimUserId, alertId) => request(`/support/cases/${victimUserId}/alerts/${alertId}/recommendation`);
export const createSupportIntervention = (victimUserId, details) => request(`/support/cases/${victimUserId}/interventions`, { method: 'POST', body: JSON.stringify(details) });
export const updateSupportIntervention = (interventionId, details) => request(`/support/interventions/${interventionId}`, { method: 'PUT', body: JSON.stringify(details) });
export const submitDoctorDocument = (details) => request('/doctor/documents', { method: 'POST', body: details });
export const getAdminVerificationApplications = () => request('/admin/verification-applications');
export const reviewAdminVerificationApplication = (userId, status, note) => request(`/admin/verification-applications/${userId}/review`, {
    method: 'POST',
    body: JSON.stringify({ status, note })
});
export const getAdminVerificationDocument = async (documentId) => {
    const headers = {};
    const token = localStorage.getItem('safehaven_token');
    const pagePath = window.location.pathname;
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}/admin/verification-documents/${documentId}`, { headers });
    if (!response.ok) {
        if (shouldRedirectForExpiredSession({ status: response.status, token, path: `/admin/verification-documents/${documentId}` })) {
            notifySessionExpired(pagePath);
        }
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error || 'Unable to load verification document.');
    }
    return response.blob();
};
export const logout = async () => {
    const token = localStorage.getItem('safehaven_token');
    hasNotifiedSessionExpiry = true;
    clearLocalSession();
    try {
        await revokeSession(token);
    } catch {
        // Local logout must still complete if the server is unreachable.
    }
};

export const revokeCurrentSession = () => {
    const token = localStorage.getItem('safehaven_token');
    hasNotifiedSessionExpiry = true;
    clearLocalSession();
    return revokeSession(token, true);
};

export const sendSaarthiMessage = (message) => request('/saarthi/chat', { method: 'POST', body: JSON.stringify({ message }) });


