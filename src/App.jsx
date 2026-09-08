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
import DoctorLoginPage from './pages/DoctorLoginPage.jsx';
import DoctorVerifyPage from './pages/DoctorVerifyPage.jsx';
import DoctorPendingPage from './pages/DoctorPendingPage.jsx';
import DoctorHomePage from './pages/DoctorHomePage.jsx';
import DoctorSessionsPage from './pages/DoctorSessionsPage.jsx';
import DoctorResourcesPage from './pages/DoctorResourcesPage.jsx';
import { getProfile, login, logout, signup, submitDoctorDocument, submitVictimOnboarding } from './services/api.js';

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
    const [isVerified, setIsVerified] = useState(false);
    const [isSOSOpen, setIsSOSOpen] = useState(false);
    const [isHydrating, setIsHydrating] = useState(true);

    useEffect(() => {
        const handleGlobalSOS = () => setIsSOSOpen(true);
        window.addEventListener('open-sos', handleGlobalSOS);
        return () => window.removeEventListener('open-sos', handleGlobalSOS);
    }, []);

    useEffect(() => {
        getProfile()
            .then(({ user, victim, doctor }) => {
                setRole(user.role.toLowerCase());
                setAnonymousId(victim?.anonymous_user_id || null);
                setIsOnboarded(Boolean(victim?.onboarding_completed));
                setVictimBaseline(victim?.baseline_assessment || null);
                setDoctorName(user.display_name || '');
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
        setRole('victim');
        setAnonymousId(victim?.anonymous_user_id || null);
        setIsOnboarded(Boolean(victim?.onboarding_completed));
        setVictimBaseline(victim?.baseline_assessment || null);
        navigateTo(victim?.onboarding_completed ? '/victim/home' : '/victim/onboarding');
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
        setRole('doctor');
        setDoctorName(payload.user.display_name || '');
        setIsVerified(doctor?.verification_status === 'VERIFIED');
        navigateTo(doctor?.document ? (doctor.verification_status === 'VERIFIED' ? '/doctor/home' : '/doctor/pending') : '/doctor/verify');
    };

    // Doctor Verify Submit
    const handleDoctorVerify = async ({ license, specialization, document }) => {
        const formData = new FormData();
        formData.append('license', license);
        formData.append('specialization', specialization);
        formData.append('document', document);
        await submitDoctorDocument(formData);
        navigateTo('/doctor/pending');
    };

    const handleLogout = async () => {
        await logout();
        setRole(null);
        setAnonymousId(null);
        setIsOnboarded(false);
        setVictimBaseline(null);
        setDoctorName('');
        setIsVerified(false);
        navigateTo('/');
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
                    path="/victim/journal"
                    element={
                        <VictimLayout currentPath={currentPath} onNavigate={navigateTo} anonymousId={anonymousId} onLogout={handleLogout}>
                            <VictimJournalPage />
                        </VictimLayout>
                    }
                />

                {/* --- DOCTOR PATHWAY --- */}
                <Route path="/doctor/login" element={<DoctorLoginPage onAuth={handleDoctorAuth} />} />

                <Route
                    path="/doctor/verify"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} onLogout={handleLogout}>
                            <DoctorVerifyPage onSubmitVerify={handleDoctorVerify} />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/pending"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} onLogout={handleLogout}>
                            <DoctorPendingPage />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/home"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} onLogout={handleLogout}>
                            <DoctorHomePage />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/sessions"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} onLogout={handleLogout}>
                            <DoctorSessionsPage />
                        </DoctorLayout>
                    }
                />

                <Route
                    path="/doctor/resources"
                    element={
                        <DoctorLayout currentPath={currentPath} onNavigate={navigateTo} doctorName={doctorName} isVerified={isVerified} onLogout={handleLogout}>
                            <DoctorResourcesPage />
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
