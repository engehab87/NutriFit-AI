import { useState, useEffect } from 'react';
import { UserProfile, UserInputs, NutritionCalculations } from './types';
import { calculateNutrition } from './utils/nutritionCalculations';
import { generateLocalMealPlan, sanitizeWeeklyPlan } from './utils/localMealPlanner';
import LandingPage from './components/LandingPage';
import LoginPage from './components/LoginPage';
import RegistrationPage from './components/RegistrationPage';
import OnboardingForm from './components/OnboardingForm';
import Dashboard from './components/Dashboard';
import MealPlanView from './components/MealPlanView';
import PaymentPaywall from './components/PaymentPaywall';
import AdminPanel from './components/AdminPanel';
import { ShieldAlert, Info, Sparkles, Activity, Clock, LogOut, CreditCard, Terminal, Lock } from 'lucide-react';

const LOCAL_STORAGE_PROFILES_KEY = 'nutriplan_ai_profiles';
const LOCAL_STORAGE_ACTIVE_ID_KEY = 'nutriplan_ai_active_id';
const LOCAL_STORAGE_THEME_KEY = 'nutriplan_ai_theme';

export default function App() {
  const [view, setView] = useState<'landing' | 'login' | 'registration' | 'onboarding' | 'dashboard' | 'mealPlan' | 'paymentHub' | 'adminTerminal'>('landing');
  const [currentUser, setCurrentUser] = useState<{ email: string; role: 'user' | 'admin' } | null>(null);
  const [registrationPreFill, setRegistrationPreFill] = useState<{ name: string; email: string; goal: any } | null>(null);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [currentProfileId, setCurrentProfileId] = useState<string>('');
  const [dark, setDark] = useState<boolean>(true);
  const [lang, setLang] = useState<'en' | 'ar'>(() => {
    return (localStorage.getItem('nutriplan_ai_lang') as 'en' | 'ar') || 'en';
  });

  const handleLangChange = (newLang: 'en' | 'ar') => {
    setLang(newLang);
    localStorage.setItem('nutriplan_ai_lang', newLang);
  };

  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>("");

  // Seed default guest profile on startup and check sessions
  useEffect(() => {
    // Theme setup
    const savedTheme = localStorage.getItem(LOCAL_STORAGE_THEME_KEY);
    if (savedTheme === 'light') {
      setDark(false);
    }

    // 1. Session Restoration Check
    const savedSessionStr = localStorage.getItem('nutriplan_ai_session');
    let sessionRole: 'user' | 'admin' | null = null;
    let sessionEmail = '';
    if (savedSessionStr) {
      try {
        const parsedSession = JSON.parse(savedSessionStr);
        if (parsedSession && parsedSession.email) {
          setCurrentUser(parsedSession);
          sessionRole = parsedSession.role;
          sessionEmail = parsedSession.email;
        }
      } catch (err) {
        console.warn("Failed to restore session", err);
      }
    }

    // Default Seed Profiles Setup
    const savedProfilesStr = localStorage.getItem(LOCAL_STORAGE_PROFILES_KEY);
    const savedActiveId = localStorage.getItem(LOCAL_STORAGE_ACTIVE_ID_KEY);
    let activeProfilesList: UserProfile[] = [];

    if (savedProfilesStr) {
      try {
        const parsed = JSON.parse(savedProfilesStr);
        if (parsed && parsed.length > 0) {
          activeProfilesList = parsed;
          setProfiles(parsed);
        }
      } catch (err) {
        console.error("Failed to parse saved profiles", err);
      }
    }

    if (activeProfilesList.length === 0) {
      // Default Seed Profile
      const guestInputs: UserInputs = {
        name: "Guest Account",
        age: 28,
        gender: 'male',
        height: 178,
        heightUnit: 'cm',
        heightFt: 5,
        heightIn: 10,
        weight: 75,
        weightUnit: 'kg',
        activityLevel: 'moderately-active',
        goal: 'weight-maintenance',
        dietaryPreference: 'standard',
        allergies: [],
        customAllergies: ''
      };

      const guestCalcs = calculateNutrition(guestInputs);
      const initialWeeklyPlan = generateLocalMealPlan(guestInputs, guestCalcs);

      const guestProfile: UserProfile = {
        id: 'guest-profile-seed',
        name: "Guest Balance Target",
        createdAt: new Date().toISOString(),
        inputs: guestInputs,
        calculations: guestCalcs,
        weeklyPlan: initialWeeklyPlan,
        waterIntakeMl: 1000,
        customFoodLogs: {}
      };

      // Add a default user email so that simple credential matching can run dynamically
      (guestProfile as any).email = "user@example.com";

      activeProfilesList = [guestProfile];
      setProfiles(activeProfilesList);
      setCurrentProfileId('guest-profile-seed');
      localStorage.setItem(LOCAL_STORAGE_PROFILES_KEY, JSON.stringify(activeProfilesList));
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_ID_KEY, 'guest-profile-seed');
    } else {
      if (savedActiveId) {
        setCurrentProfileId(savedActiveId);
      } else {
        setCurrentProfileId(activeProfilesList[0].id);
      }
    }

    // 2. Perform Routing Decisiveness
    if (sessionRole === 'admin') {
      setView('adminTerminal');
    } else if (sessionRole === 'user') {
      setView('dashboard');
    } else {
      // Unauthenticated, render portal landing deck
      setView('landing');
    }
  }, []);

  // Save changes to local storage whenever profiles adjust
  const saveProfiles = (updatedProfiles: UserProfile[]) => {
    setProfiles(updatedProfiles);
    localStorage.setItem(LOCAL_STORAGE_PROFILES_KEY, JSON.stringify(updatedProfiles));
  };

  const getActiveProfile = (): UserProfile | undefined => {
    return profiles.find(p => p.id === currentProfileId);
  };

  const handleUpdateActiveProfile = (updated: UserProfile) => {
    const updatedProfiles = profiles.map(p => p.id === updated.id ? updated : p);
    saveProfiles(updatedProfiles);
  };

  const handleSelectActiveProfile = (id: string) => {
    setCurrentProfileId(id);
    localStorage.setItem(LOCAL_STORAGE_ACTIVE_ID_KEY, id);
    setView('dashboard');
  };

  const handleAddNewProfileTrigger = () => {
    setView('onboarding');
  };

  const handleDeleteProfile = (id: string) => {
    const filtered = profiles.filter(p => p.id !== id);
    if (filtered.length > 0) {
      const newActive = filtered[0].id;
      setCurrentProfileId(newActive);
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_ID_KEY, newActive);
      saveProfiles(filtered);
    }
  };

  const toggleTheme = () => {
    const nextTheme = !dark;
    setDark(nextTheme);
    localStorage.setItem(LOCAL_STORAGE_THEME_KEY, nextTheme ? 'dark' : 'light');
  };

  // Submit onboarding to create/modify profile
  const handleOnboardingSubmit = (newInputs: UserInputs) => {
    const calcs = calculateNutrition(newInputs);
    
    // Automatically generate direct localized plan as seed (instant client responsiveness)
    const seedWeeklyPlan = generateLocalMealPlan(newInputs, calcs);

    const userEmail = registrationPreFill?.email || currentUser?.email || "user@example.com";

    // Scan for an existing profile that is not the guest seed
    const existing = profiles.find(p => p.id === currentProfileId && p.id !== 'guest-profile-seed')
      || profiles.find(p => (p as any).email?.toLowerCase().trim() === userEmail.toLowerCase().trim() && p.id !== 'guest-profile-seed');

    let finalProfile: UserProfile;

    if (existing) {
      finalProfile = {
        ...existing,
        name: newInputs.name,
        inputs: newInputs,
        calculations: calcs,
        weeklyPlan: seedWeeklyPlan,
        waterIntakeMl: existing.waterIntakeMl ?? 0,
        customFoodLogs: existing.customFoodLogs ?? {}
      };
    } else {
      finalProfile = {
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        name: newInputs.name,
        createdAt: new Date().toISOString(),
        inputs: newInputs,
        calculations: calcs,
        weeklyPlan: seedWeeklyPlan,
        waterIntakeMl: 0,
        customFoodLogs: {}
      };
    }

    // Preserve custom email attribute
    (finalProfile as any).email = userEmail;

    // Build the updated list
    let updatedProfiles: UserProfile[];
    if (existing) {
      updatedProfiles = profiles.map(p => p.id === finalProfile.id ? finalProfile : p);
    } else {
      updatedProfiles = [...profiles, finalProfile];
    }

    // Always exclude guest seed if registering/onboarding a real account
    const finalProfiles = updatedProfiles.filter(p => p.id !== 'guest-profile-seed');

    saveProfiles(finalProfiles);
    setCurrentProfileId(finalProfile.id);
    localStorage.setItem(LOCAL_STORAGE_ACTIVE_ID_KEY, finalProfile.id);

    // Formulate local user session
    const sessionUser = { email: userEmail, role: 'user' as const };
    setCurrentUser(sessionUser);
    localStorage.setItem('nutriplan_ai_session', JSON.stringify(sessionUser));
    
    // Reset pre-fills
    setRegistrationPreFill(null);

    // Dynamic direct redirect to see the freshly generated meal board!
    setView('dashboard');
  };

  // Generate customized meal structures using the Live server-side Gemini Proxy API
  const handleGenerateAiPlan = async () => {
    const originalProfile = getActiveProfile();
    if (!originalProfile) return;

    setIsAiGenerating(true);
    setStatusMessage("Connecting to clinical medical-nutrition generator...");

    try {
      const response = await fetch("/api/generate-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inputs: originalProfile.inputs,
          calculations: originalProfile.calculations
        })
      });

      if (!response.ok) {
        throw new Error("Local backend connection timed out.");
      }

      const data = await response.json();

      if (data.success && data.weeklyPlan) {
        // AI successfully generated detailed plan! Sanitize it against custom exclusions
        const sanitizedPlan = sanitizeWeeklyPlan(data.weeklyPlan, originalProfile.inputs, originalProfile.calculations);
        const updatedProfile: UserProfile = {
          ...originalProfile,
          weeklyPlan: sanitizedPlan,
          // Attach AI Insights dynamically
          aiInsights: data.insights || []
        } as any;

        handleUpdateActiveProfile(updatedProfile);
        setStatusMessage("");
        setIsAiGenerating(false);
        setView('mealPlan');
      } else {
        // Fallback triggered due to missing credentials, connection issues, or manual activation
        console.warn("API returned fallback status. Activating local clinical calculations.");
        setStatusMessage("Applying high-accuracy local clinical calculators fallback...");
        
        // Wait slightly for a beautiful micro-animation
        await new Promise(resolve => setTimeout(resolve, 1000));

        const fallbackPlan = generateLocalMealPlan(originalProfile.inputs, originalProfile.calculations);
        const updatedProfile: UserProfile = {
          ...originalProfile,
          weeklyPlan: fallbackPlan,
          aiInsights: [
            `Maintain your calculated water target of ${originalProfile.calculations.waterRecommendation}L to offset physical cellular respiration.`,
            `Your customized macronutrient breakdown supports physiological targets. High protein levels prevent lean tissue loss.`,
            `Schedule meals exactly according to the daily calendar parameters to preserve energy and cellular glycogen.`
          ]
        } as any;

        handleUpdateActiveProfile(updatedProfile);
        setStatusMessage("");
        setIsAiGenerating(false);
        setView('mealPlan');
      }

    } catch (err: any) {
      console.error("AI Generation pipeline error. Using local fallback instead:", err.message);
      setStatusMessage("Offline fallback activated. Compiling regional ingredients...");
      
      await new Promise(resolve => setTimeout(resolve, 800));

      const fallbackPlan = generateLocalMealPlan(originalProfile.inputs, originalProfile.calculations);
      const updatedProfile: UserProfile = {
        ...originalProfile,
        weeklyPlan: fallbackPlan,
        aiInsights: [
          `Base cellular hydration recommendation: ${originalProfile.calculations.waterRecommendation} L/day.`,
          `Focus on high-fiber whole foods during morning snacks to support sustained fat oxidation.`,
          `Keep portions aligned with active multipliers for peak recovery dynamics.`
        ]
      } as any;

      handleUpdateActiveProfile(updatedProfile);
      setStatusMessage("");
      setIsAiGenerating(false);
      setView('mealPlan');
    }
  };

  const checkIsTrialExpired = (profile: UserProfile): boolean => {
    if (profile.paymentStatus === 'approved') return false;
    if (profile.trialExpired) return true;
    
    const createdDate = new Date(profile.createdAt || new Date());
    const now = new Date();
    const diffDays = (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= 7;
  };

  const handleLoginSuccess = (email: string, role: 'user' | 'admin') => {
    const sessionObj = { email, role };
    setCurrentUser(sessionObj);
    localStorage.setItem('nutriplan_ai_session', JSON.stringify(sessionObj));

    if (role === 'admin') {
      setView('adminTerminal');
    } else {
      // Find matching profile for this user email
      const cleanEmail = email.trim().toLowerCase();
      const matched = profiles.find(p => (p as any).email?.toLowerCase().trim() === cleanEmail);
      
      if (matched) {
        setCurrentProfileId(matched.id);
        localStorage.setItem(LOCAL_STORAGE_ACTIVE_ID_KEY, matched.id);
        setView('dashboard');
      } else {
        // If they possess no created profile yet, boot the onboarding sequence under their name!
        setRegistrationPreFill({ name: email.split('@')[0], email, goal: 'weight-maintenance' });
        setView('onboarding');
      }
    }
  };

  const handleRegisterSuccess = (details: { name: string; email: string; password?: string; goal: any }) => {
    setRegistrationPreFill(details);
    // Move to onboarding to complete physical attributes
    setView('onboarding');
  };

  const handleLogOut = () => {
    setCurrentUser(null);
    localStorage.removeItem('nutriplan_ai_session');
    setView('landing');
  };

  const activeProfile = getActiveProfile();
  const isTrialExpired = activeProfile ? checkIsTrialExpired(activeProfile) : false;

  return (
    <div className={`min-h-screen ${dark ? 'dark bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-zinc-900'} font-sans antialiased transition-colors duration-300 relative`}>
      
      {/* Dynamic AI Generation Overlay Loading Screen */}
      {isAiGenerating && (
        <div className="fixed inset-0 bg-slate-950/90 flex flex-col items-center justify-center z-50 p-6 animate-fade-in text-center">
          <div className="relative flex items-center justify-center w-24 h-24 mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-emerald-500/20 animate-pulse" />
            <div className="absolute inset-0 rounded-full border-4 border-t-emerald-500 animate-spin" />
            <Sparkles className="w-10 h-10 text-emerald-400 absolute" />
          </div>
          <h3 className="font-extrabold text-lg text-white mb-2">NutriPlan AI Compiler active</h3>
          <p className="text-zinc-400 text-xs font-mono max-w-sm mb-1">{statusMessage}</p>
          <div className="flex gap-1 py-1 mt-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        </div>
      )}

      {/* Main App views swapper container */}
      {view === 'landing' ? (
        <LandingPage
          onNavigate={(targetView) => setView(targetView)}
          dark={dark}
          toggleDark={toggleTheme}
          lang={lang}
          onChangeLang={handleLangChange}
        />
      ) : view === 'login' ? (
        <LoginPage
          dark={dark}
          onLoginSuccess={handleLoginSuccess}
          onNavigateRegister={() => setView('registration')}
          onNavigateHome={() => setView('landing')}
        />
      ) : view === 'registration' ? (
        <RegistrationPage
          dark={dark}
          onRegisterSuccess={handleRegisterSuccess}
          onNavigateLogin={() => setView('login')}
          onNavigateHome={() => setView('landing')}
        />
      ) : (
        <div className="max-w-7xl mx-auto px-6 py-6 space-y-8 relative">
          
          {/* Dashboard Header Bar */}
          <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 border-b border-emerald-500/10 pb-4 print:hidden">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-emerald-500 text-white rounded-xl shadow-md">
                <Activity className="w-5 h-5" />
              </div>
              <span className="font-sans font-extrabold text-lg tracking-tight bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
                NutriPlan AI
              </span>
            </div>

            {/* Main Tabs Navigation */}
            {view !== 'onboarding' && (
              <div className="flex items-center gap-1 overflow-x-auto py-1">
                <button
                  onClick={() => setView('dashboard')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all transition-colors ${
                    view === 'dashboard'
                      ? 'bg-emerald-500 text-white font-extrabold shadow-sm'
                      : dark ? 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  Dashboard
                </button>
                {activeProfile?.weeklyPlan && (
                  <button
                    onClick={() => setView('mealPlan')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      view === 'mealPlan'
                        ? 'bg-emerald-500 text-white font-extrabold shadow-sm'
                        : dark ? 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                    }`}
                  >
                    Meal Plans
                  </button>
                )}
                <button
                  onClick={() => setView('paymentHub')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    view === 'paymentHub'
                      ? 'bg-emerald-500 text-white font-extrabold shadow-sm'
                      : dark ? 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Billing & Plans
                  {activeProfile?.paymentStatus === 'approved' ? (
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  ) : activeProfile?.paymentStatus === 'pending' ? (
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  ) : isTrialExpired ? (
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                  ) : null}
                </button>
                <button
                  onClick={() => setView('adminTerminal')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border border-dashed ${
                    view === 'adminTerminal'
                      ? 'bg-red-500 text-white border-red-500 font-extrabold shadow-sm'
                      : dark
                        ? 'border-zinc-800 text-red-400 hover:bg-zinc-900'
                        : 'border-slate-200 text-red-600 hover:bg-slate-100'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Admin Terminal
                </button>
              </div>
            )}

            <div className="flex items-center space-x-3.5">
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-xl transition-all border ${dark ? 'bg-zinc-900 border-zinc-800 text-yellow-400' : 'bg-white border-slate-200 text-slate-500'}`}
              >
                {dark ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707m2.828 9.9a5 5 0 117.072 0l-7.072-7.072z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                  </svg>
                )}
              </button>
              <button
                onClick={handleLogOut}
                className={`flex items-center space-x-1 px-3 py-2 border rounded-xl text-xs font-mono font-bold hover:bg-red-400/5 hover:border-red-400/20 hover:text-red-400 transition-all ${dark ? 'border-zinc-800 text-zinc-400' : 'border-slate-200 text-slate-500'}`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </header>

          <main className="pb-12 relative">
            {/* Blocker Alert if Trial is Expired and not approved yet */}
            {isTrialExpired && view !== 'paymentHub' && view !== 'adminTerminal' && view !== 'onboarding' && (
              <div className="absolute inset-0 z-30 bg-zinc-950/70 backdrop-blur-md flex items-center justify-center p-4 min-h-[400px] rounded-3xl">
                <div className={`p-8 rounded-3xl border text-center shadow-2xl max-w-lg w-full relative overflow-hidden ${
                  dark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-slate-200 text-slate-900'
                }`}>
                  <div className="flex justify-center mb-4">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-500">
                      <Lock className="w-7 h-7" />
                    </div>
                  </div>
                  <h3 className="text-lg font-black tracking-tight mb-2">Clinical Evaluation Period Concluded</h3>
                  <p className={`text-xs leading-relaxed mb-6 ${dark ? 'text-zinc-405' : 'text-slate-500'}`}>
                    Your compliments of the 7-day automated biomedical evaluation have ended for <strong className="font-extrabold text-emerald-500">{activeProfile?.name}</strong>. Provide payment proof or activate your profile instantly via the System Operator Deck.
                  </p>
                  
                  <div className="space-y-2">
                    <button
                      onClick={() => setView('paymentHub')}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 rounded-xl font-black text-xs transition-all shadow-md shadow-emerald-500/10"
                    >
                      Choose Plan & Upload Payment Proof
                    </button>
                    <button
                      onClick={() => setView('adminTerminal')}
                      className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all border border-dashed ${
                        dark 
                          ? 'border-zinc-800 bg-zinc-950 text-red-400 hover:bg-zinc-900/60' 
                          : 'border-slate-200 bg-slate-50 text-red-600 hover:bg-slate-100'
                      }`}
                    >
                      Access Admin Operations deck (Instant Activation)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {view === 'onboarding' && (
              <OnboardingForm
                onBack={() => setView(activeProfile ? 'dashboard' : 'landing')}
                onSubmit={handleOnboardingSubmit}
                dark={dark}
                initialValues={registrationPreFill ? ({ name: registrationPreFill.name, goal: registrationPreFill.goal } as any) : activeProfile?.inputs}
              />
            )}

            {view === 'dashboard' && activeProfile && (
              <Dashboard
                profile={activeProfile}
                allProfiles={profiles}
                onSelectProfile={handleSelectActiveProfile}
                onAddNewProfile={handleAddNewProfileTrigger}
                onDeleteProfile={handleDeleteProfile}
                onUpdateProfile={handleUpdateActiveProfile}
                onViewPlan={() => setView('mealPlan')}
                onGeneratePlan={handleGenerateAiPlan}
                isAiGenerating={isAiGenerating}
                dark={dark}
              />
            )}

            {view === 'mealPlan' && activeProfile && activeProfile.weeklyPlan && (
              <MealPlanView
                plan={activeProfile.weeklyPlan}
                inputs={activeProfile.inputs}
                calculations={activeProfile.calculations}
                onBack={() => setView('dashboard')}
                onRegenerate={handleGenerateAiPlan}
                isAiGenerating={isAiGenerating}
                dark={dark}
                lang={lang}
                onChangeLang={handleLangChange}
              />
            )}

            {view === 'paymentHub' && activeProfile && (
              <PaymentPaywall
                profile={activeProfile}
                dark={dark}
                onUpdateProfile={handleUpdateActiveProfile}
              />
            )}

            {view === 'adminTerminal' && (
              <AdminPanel
                profiles={profiles}
                dark={dark}
                onUpdateProfiles={(p) => {
                  setProfiles(p);
                  localStorage.setItem(LOCAL_STORAGE_PROFILES_KEY, JSON.stringify(p));
                }}
                onClose={() => setView(activeProfile ? 'dashboard' : 'landing')}
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
