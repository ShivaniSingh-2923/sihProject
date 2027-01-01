import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';

import EmergencySOS from './components/EmergencySOS.jsx';
import SOSModal from './components/SOSModal.jsx';
import VictimLayout from './layouts/VictimLayout.jsx';
import DoctorLayout from './layouts/DoctorLayout.jsx';

import LandingPage from './pages/LandingPage.jsx';
import RoleSelectionPage from './pages/RoleSelectionPage.jsx';
import VictimLoginPage from './pages/VictimLoginPage.jsx';
import VictimOnboardingPage from './pages/VictimOnboardingPage.jsx';
import VictimHomePage from './pages/VictimHomePage.jsx';
import VictimCheckinsPage from './pages/VictimCheckinsPage.jsx';
import SaarthiChatPage from './pages/SaarthiChatPage.jsx';
import VictimResourcesPage from './pages/VictimResourcesPage.jsx';
import VictimJournalPage from './pages/VictimJournalPage.jsx';
import VictimSupportConsentPage from './pages/VictimSupportConsentPage.jsx';
import DoctorLoginPage from './pages/DoctorLoginPage.jsx';
import DoctorVerifyPage from './pages/DoctorVerifyPage.jsx';
import DoctorPendingPage from './pages/DoctorPendingPage.jsx';
import DoctorHomePage from './pages/DoctorHomePage.jsx';
import DoctorSessionsPage from './pages/DoctorSessionsPage.jsx';
import DoctorResourcesPage from './pages/DoctorResourcesPage.jsx';
import ResourceArticlePage from './pages/ResourceArticlePage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminVerificationPage from './pages/AdminVerificationPage.jsx';
import { getProfile, login, logout, signup, submitDoctorDocument, submitVictimOnboarding } from './services/api.js';
import { getSessionExpiryNavigation, getSessionExpiryReturnPath } from './services/sessionExpiry.js';

// Inner app: has access to react-router hooks (must be rendered inside <BrowserRouter>)
const AppShell = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const currentPath = location.pathname;

    // Role & Auth State
    const [role, setRole] = useState(null); // 'victim' | 'doctor'
    const [anonymousId, setAnonymousId] = useState(null);
    const [isOnboarded, setIsOnboarded] = useState(false);
    const [victimBaseline, setVictimBaseline] = useState(null);
    const [doctorName, setDoctorName] = useState('');
    const [doctorVerificationStatus, setDoctorVerificationStatus] = useState(null);
    const [isVerified, setIsVerified] = useState(false);
    const [isSOSOpen, setIsSOSOpen] = useState(false);
    const [isHydrating, setIsHydrating] = useState(true);
    const [journalDraft, setJournalDraft] = useState({ title: '', body: '' });
    const [journalDraftOwnerId, setJournalDraftOwnerId] = useState(null);
    const [currentUserId, setCurrentUserId] = useState(null);

    useEffect(() => {
        const handleGlobalSOS = () => setIsSOSOpen(true);
        window.addEventListener('open-sos', handleGlobalSOS);
        return () => window.removeEventListener('open-sos', handleGlobalSOS);
    }, []);

    useEffect(() => {
        const handleSessionExpired = (event) => {
            const expiredRole = event.detail?.role || role;
            const expiredPath = event.detail?.path || location.pathname;
            const { loginPath, returnTo } = getSessionExpiryNavigation(expiredRole, expiredPath);
            setRole(null);
            setAnonymousId(null);
            setIsOnboarded(false);
            setVictimBaseline(null);
            setDoctorName('');
            setDoctorVerificationStatus(null);
            setIsVerified(false);
            setIsHydrating(false);
            navigate(loginPath, {
                replace: true,
                state: {
                    sessionExpiredMessage: 'Your session expired due to inactivity. Please sign in again to continue.',
                    returnTo
                }
            });
        };
        window.addEventListener('safehaven:session-expired', handleSessionExpired);
        return () => window.removeEventListener('safehaven:session-expired', handleSessionExpired);
    }, [location.pathname, navigate, role]);

    useEffect(() => {
        getProfile()
            .then(({ user, victim, doctor }) => {
                setRole(user.role.toLowerCase());
                setCurrentUserId(user.id);
                setAnonymousId(victim?.anonymous_user_id || null);
                setIsOnboarded(Boolean(victim?.onboarding_completed));
                setVictimBaseline(victim?.baseline_assessment || null);
                setDoctorName(user.display_name || '');
                setDoctorVerificationStatus(doctor?.verification_status || null);
                setIsVerified(doctor?.verification_status === 'VERIFIED');
            })
            .catch(() => {})
            .finally(() => setIsHydrating(false));
    }, []);

    // Navigation Router Helper
    const navigateTo = (path) => {
        navigate(path);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Role Gate Handler
    const handleRoleSelect = (selectedRole) => {
        setRole(selectedRole);
        if (selectedRole === 'victim') {
            navigateTo('/victim/login');
        } else {
            navigateTo('/doctor/login');
        }
    };

    // Anonymous Login
    const handleVictimAuth = async (details, shouldSignup) => {
        const payload = shouldSignup ? await signup(details) : await login(details);
        const victim = payload.victim;
        alignJournalDraftOwner(payload.user.id);
        setRole('victim');
        setAnonymousId(victim?.anonymous_user_id || null);
        setIsOnboarded(Boolean(victim?.onboarding_completed));
        setVictimBaseline(victim?.baseline_assessment || null);
        const returnTo = getSessionExpiryReturnPath('VICTIM', location.state?.returnTo);
        navigateTo(victim?.onboarding_completed
            ? returnTo || '/victim/home'
            : '/victim/onboarding');
    };

    // Onboarding Complete
    const handleCompleteOnboarding = async (answers) => {
        const victim = await submitVictimOnboarding(answers);
        setAnonymousId(victim.anonymous_user_id);
        setIsOnboarded(true);
        setVictimBaseline(victim.baseline_assessment || null);
        navigateTo('/victim/home');
    };

    // Doctor Login
    const handleDoctorAuth = async (details, shouldSignup) => {
        const payload = shouldSignup ? await signup(details) : await login(details);
        const doctor = payload.doctor;
        alignJournalDraftOwner(payload.user.id);
        setRole('doctor');
        setDoctorName(payload.user.display_name || '');
        setDoctorVerificationStatus(doctor?.verification_status || null);
        setIsVerified(doctor?.verification_status === 'VERIFIED');
        const defaultPath = doctor?.verification_status === 'VERIFIED'
            ? '/doctor/home'
            : doctor?.verification_status === 'PENDING' && doctor?.document
                ? '/doctor/pending'
                : '/doctor/verify';
        const returnTo = doctor?.verification_status === 'VERIFIED'
            ? getSessionExpiryReturnPath('DOCTOR', location.state?.returnTo)
            : null;
        navigateTo(returnTo || defaultPath);
    };

    const handleAdminLogin = async (details) => {
        const payload = await login(details);
        alignJournalDraftOwner(payload.user.id);
        setRole('admin');
        navigateTo(getSessionExpiryReturnPath('ADMIN', location.state?.returnTo) || '/admin');
    };

    // Doctor Verify Submit
    const handleDoctorVerify = async ({ license, specialization, document }) => {
        const formData = new FormData();
        formData.append('license', license);
        formData.append('specialization', specialization);
        formData.append('document', document);
        await submitDoctorDocument(formData);
        setDoctorVerificationStatus('PENDING');
        navigateTo('/doctor/pending');
    };

    const handleLogout = async () => {
        await logout();
        setRole(null);
        setAnonymousId(null);
        setIsOnboarded(false);
        setVictimBaseline(null);
        setDoctorName('');
        setDoctorVerificationStatus(null);
        setIsVerified(false);
        setJournalDraft({ title: '', body: '' });
        setJournalDraftOwnerId(null);
        setCurrentUserId(null);
        navigateTo('/');
    };

    const alignJournalDraftOwner = (userId) => {
        setCurrentUserId(userId);
        if (journalDraftOwnerId !== null && journalDraftOwnerId !== userId) {
            setJournalDraft({ title: '', body: '' });
            setJournalDraftOwnerId(null);
        }
    };

    const updateJournalDraft = (updates) => {
        if (updates.title === '' && updates.body === '') {
            setJournalDraftOwnerId(null);
        } else if (journalDraftOwnerId === null && currentUserId !== null) {
            setJournalDraftOwnerId(currentUserId);
        }
        setJournalDraft((current) => ({ ...current, ...updates }));
    };

    if (isHydrating) return <div className="min-h-screen bg-sand flex items-center justify-center text-sm text-charcoal-muted">Loading your secure session...</div>;

    return (
        <div className="min-h-screen flex flex-col">
            <Routes>
                <Route path="/" element={<LandingPage onNavigate={navigateTo} />} />

                <Route path="/role" element={<RoleSelectionPage onSelectRole={handleRoleSelect} />} />

                {/* --- VICTIM PATHWAY --- */}
                <Route path="/victim/login" element={<VictimLoginPage onAuth={handleVictimAuth} />} />

                <Route path="/victim/onboarding" element={<VictimOnboardingPage onCompleteOnboarding={handleCompleteOnboarding} />} />

                <Route
                    path="/victim/home"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <VictimHomePage onNavigate={navigateTo} anonymousId={anonymousId} baseline={victimBaseline} />
                        </VictimLayout>
                    }
                />

                <Route
                    path="/victim/checkins"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <VictimCheckinsPage onNavigate={navigateTo} />
                        </VictimLayout>
                    }
                />

                <Route
                    path="/victim/chat"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <SaarthiChatPage />
                        </VictimLayout>
                    }
                />

                <Route
                    path="/victim/resources"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <VictimResourcesPage />
                        </VictimLayout>
                    }
                />
                <Route
                    path="/victim/resources/:resourceId"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <ResourceArticlePage audience="victim" />
                        </VictimLayout>
                    }
                />

                <Route
                    path="/victim/journal"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <VictimJournalPage draft={journalDraft} onDraftChange={updateJournalDraft} />
                        </VictimLayout>
                    }
                />
                <Route
                    path="/victim/support-requests"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <VictimSupportConsentPage />
                        </VictimLayout>
                    }
                />

                {/* --- DOCTOR PATHWAY --- */}
                <Route path="/doctor/login" element={<DoctorLoginPage onAuth={handleDoctorAuth} />} />

                <Route path="/admin/login" element={<AdminLoginPage onLogin={handleAdminLogin} />} />
                <Route path="/admin" element={<AdminVerificationPage onLogout={handleLogout} />} />

                <Route
                    path="/doctor/verify"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} verificationStatus={doctorVerificationStatus} onLogout={handleLogout}>
                            <DoctorVerifyPage wasRejected={doctorVerificationStatus === 'REJECTED'} onSubmitVerify={handleDoctorVerify} />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/pending"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} verificationStatus={doctorVerificationStatus} onLogout={handleLogout}>
                            <DoctorPendingPage />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/home"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} verificationStatus={doctorVerificationStatus} onLogout={handleLogout}>
                            <DoctorHomePage />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/sessions"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} verificationStatus={doctorVerificationStatus} onLogout={handleLogout}>
                            <DoctorSessionsPage />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/resources"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} verificationStatus={doctorVerificationStatus} onLogout={handleLogout}>
                            <DoctorResourcesPage />
                        </DoctorLayout>
                    }
                />
                <Route
                    path="/doctor/resources/:resourceId"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} verificationStatus={doctorVerificationStatus} onLogout={handleLogout}>
                            <ResourceArticlePage audience="doctor" />
                        </DoctorLayout>
                    }
                />

                {/* Fallback: unknown paths go back to the landing page, same as the original switch's default case */}
                <Route path="*" element={<LandingPage onNavigate={navigateTo} />} />
            </Routes>

            {/* Global Emergency SOS Button for Victim Pages */}
            {(role === 'victim' || currentPath.startsWith('/victim') || currentPath === '/' || currentPath === '/role') && (
                <EmergencySOS onOpen={() => setIsSOSOpen(true)} />
            )}

            {/* Emergency SOS Modal */}
            <SOSModal isOpen={isSOSOpen} onClose={() => setIsSOSOpen(false)} />
        </div>
    );
};

const App = () => (
    <BrowserRouter>
        <AppShell />
    </BrowserRouter>
);

export default App;
