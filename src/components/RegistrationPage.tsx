import React, { useState } from "react";
import { 
  UserPlus, 
  Mail, 
  Lock, 
  User, 
  Activity, 
  Sparkles, 
  ArrowRight,
  CheckCircle,
  HelpCircle,
  Target
} from "lucide-react";

interface RegistrationPageProps {
  dark: boolean;
  onRegisterSuccess: (accountDetails: { name: string; email: string; password?: string; goal: any }) => void;
  onNavigateLogin: () => void;
  onNavigateHome: () => void;
}

export default function RegistrationPage({ dark, onRegisterSuccess, onNavigateLogin, onNavigateHome }: RegistrationPageProps) {
  const [fullName, setFullName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [goal, setGoal] = useState<'weight-loss' | 'weight-maintenance' | 'muscle-gain' | 'fat-loss'>("weight-maintenance");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const normEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();
    const cleanPassword = password.trim();

    if (!cleanName || !normEmail || !cleanPassword) {
      setErrorMsg("Please complete all registration fields.");
      return;
    }

    if (cleanPassword.length < 5) {
      setErrorMsg("Password security requires at least 5 characters.");
      return;
    }

    // Pass details upstream
    onRegisterSuccess({
      name: cleanName,
      email: normEmail,
      password: cleanPassword,
      goal: goal
    });
  };

  const handleGoogleRegister = async () => {
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/google/url");
      if (!res.ok) throw new Error("Could not reach Google sign-in proxy.");
      const data = await res.json();
      
      let authUrl = "";
      if (data.isConfigured) {
        authUrl = data.url;
      } else {
        // Open the beautiful Google Sandbox registration prompt directly for high fidelity
        authUrl = `/api/auth/google/sandbox-popup?email=ehab.amoustafa@gmail.com`;
      }

      const width = 500;
      const height = 660;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const popup = window.open(
        authUrl,
        "google_oauth_popup",
        `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`
      );

      if (!popup) {
        setErrorMsg("Google register popup blocked. Please disable your browser popup blocker for this tab.");
      }
    } catch (err: any) {
      console.error("Google registration init error:", err);
      setErrorMsg(err.message || "Failed to initialize Google Registration.");
    }
  };

  React.useEffect(() => {
    const handleOauthMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }

      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        const { email, name } = event.data;
        if (email) {
          onRegisterSuccess({
            name: name || email.split('@')[0],
            email: email,
            goal: goal
          });
        }
      } else if (event.data?.type === 'GOOGLE_AUTH_ERROR') {
        setErrorMsg(event.data.message || "Rejected Google registration session.");
      }
    };

    window.addEventListener("message", handleOauthMessage);
    return () => window.removeEventListener("message", handleOauthMessage);
  }, [onRegisterSuccess, goal]);

  const fitnessGoals = [
    { value: 'weight-loss', label: 'Weight Reductions File', desc: 'Focus on consistent safe caloric deficit goals.' },
    { value: 'weight-maintenance', label: 'Equilibrium Baseline', desc: 'Sustain current structural weight values.' },
    { value: 'muscle-gain', label: 'Anabolic Mass Reconstruct', desc: 'Target compound proteins to reinforce muscle structures.' },
    { value: 'fat-loss', label: 'Deconstruct Lipids Core', desc: 'Mild deficit prioritizing elevated protein levels.' }
  ];

  return (
    <div className={`min-h-[90vh] flex items-center justify-center p-4`}>
      <div className={`w-full max-w-lg p-6 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden transition-all ${
        dark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        
        {/* Glowing visual assets */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col items-center mb-6">
          <div onClick={onNavigateHome} className="cursor-pointer p-3 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-2xl text-white shadow-lg shadow-emerald-500/10 mb-3 hover:scale-105 transition-all">
            <Activity className="w-6 h-6" />
          </div>
          <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-500 font-bold block mb-1">Establish Token</span>
          <h2 className="text-2xl font-black tracking-tight text-center">Create Patient Profile</h2>
          <p className={`text-xs text-center mt-1.5 leading-relaxed max-w-sm ${dark ? 'text-zinc-405' : 'text-slate-500'}`}>
            Register your secure account to establish biological formulas, AI plan compilations, and continuous local session syncing.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex gap-2 mb-6 items-start">
            <span className="font-bold">Error:</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-[10px] uppercase font-mono font-black tracking-wider mb-1.5 ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>Full Name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="e.g. Jean-Luc Picard"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={`w-full py-2.5 pl-9 pr-4 text-xs font-semibold rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                    dark 
                      ? 'bg-zinc-950 border-zinc-800 text-zinc-100 placeholder-zinc-700' 
                      : 'bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className={`block text-[10px] uppercase font-mono font-black tracking-wider mb-1.5 ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>Email Address</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  placeholder="cap@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full py-2.5 pl-9 pr-4 text-xs font-semibold rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                    dark 
                      ? 'bg-zinc-950 border-zinc-800 text-zinc-100 placeholder-zinc-700' 
                      : 'bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>
            </div>
          </div>

          <div>
            <label className={`block text-[10px] uppercase font-mono font-black tracking-wider mb-1.5 ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>Define Account Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-zinc-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                placeholder="Choose at least 5 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full py-2.5 pl-9 pr-4 text-xs font-semibold rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                  dark 
                    ? 'bg-zinc-950 border-zinc-800 text-zinc-100 placeholder-zinc-700' 
                    : 'bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>
          </div>

          {/* Goals Selection inside Registration */}
          <div>
            <label className={`block text-[10px] uppercase font-mono font-black tracking-wider mb-2 ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>
              Select Primary Physiological Focus Target
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {fitnessGoals.map((g) => {
                const isSelected = goal === g.value;
                return (
                  <div
                    key={g.value}
                    onClick={() => setGoal(g.value as any)}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-2.5 ${
                      isSelected 
                        ? 'border-emerald-500 bg-emerald-500/5' 
                        : dark 
                          ? 'bg-zinc-950 border-zinc-800 hover:border-zinc-700' 
                          : 'bg-slate-50 border-slate-205 hover:border-slate-350'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isSelected ? (
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <div className={`w-4 h-4 rounded-full border ${dark ? 'border-zinc-700' : 'border-slate-300'}`} />
                      )}
                    </div>
                    <div>
                      <span className="text-xs font-black block leading-tight">{g.label}</span>
                      <span className={`text-[10px] block leading-tight mt-1 ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>{g.desc}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl transition-all shadow-md shadow-emerald-500/10 flex items-center justify-center gap-1.5 cursor-pointer mt-2"
          >
            <span>Initialize Onboarding Form</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="relative my-5 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className={`w-full border-t ${dark ? 'border-zinc-800' : 'border-slate-200'}`} />
          </div>
          <span className={`relative px-3 text-[10px] uppercase font-mono font-bold tracking-widest ${dark ? 'bg-zinc-900 text-zinc-500' : 'bg-white text-slate-400'}`}>or Connect with</span>
        </div>

        <button
          type="button"
          onClick={handleGoogleRegister}
          className={`w-full py-2.5 rounded-xl border font-black text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
            dark 
              ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-800 text-zinc-100 hover:border-zinc-750' 
              : 'bg-white hover:bg-slate-50 border-slate-205 text-slate-800 shadow-sm'
          }`}
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.62-.03-1.22-.05-1.22-.05z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          <span className="text-emerald-500">Register with Gmail</span>
        </button>


        <div className="mt-6 text-center">
          <button
            onClick={onNavigateLogin}
            className={`text-xs font-bold hover:underline ${dark ? 'text-zinc-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Already possess an active profile? <span className="text-emerald-500">Sign in securely</span>
          </button>
        </div>

      </div>
    </div>
  );
}
