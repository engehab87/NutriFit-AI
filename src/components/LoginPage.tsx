import React, { useState } from "react";
import { 
  KeyRound, 
  Mail, 
  Lock, 
  Activity, 
  Sparkles, 
  UserCheck, 
  ShieldAlert, 
  ArrowRight,
  Eye,
  EyeOff
} from "lucide-react";

interface LoginPageProps {
  dark: boolean;
  onLoginSuccess: (email: string, role: 'user' | 'admin') => void;
  onNavigateRegister: () => void;
  onNavigateHome: () => void;
}

export default function LoginPage({ dark, onLoginSuccess, onNavigateRegister, onNavigateHome }: LoginPageProps) {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const normEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!normEmail || !cleanPassword) {
      setErrorMsg("Please fill out all credential inputs.");
      return;
    }

    // Admin Credentials matching
    if (normEmail === "admin@nutriplan.ai" || normEmail === "admin") {
      if (cleanPassword === "admin" || cleanPassword === "admin123") {
        onLoginSuccess("admin@nutriplan.ai", "admin");
        return;
      } else {
        setErrorMsg("Invalid administrator security code.");
        return;
      }
    }

    // Normal User Check - load from registered accounts or fallback
    const savedProfilesStr = localStorage.getItem("nutriplan_ai_profiles");
    if (savedProfilesStr) {
      try {
        const profiles = JSON.parse(savedProfilesStr);
        // Find if a profile possesses this email or simulate a demo user
        const matched = profiles.find((p: any) => p.email?.toLowerCase().trim() === normEmail || (p.inputs?.name && normEmail.includes(p.inputs.name.toLowerCase().split(" ")[0])));
        
        if (matched) {
          onLoginSuccess(normEmail, "user");
          return;
        }
      } catch (err) {
        console.warn("Error reading local profiles", err);
      }
    }

    // Default tester fallback credentials so login is always seamless
    if (normEmail === "user@example.com" && cleanPassword === "user123") {
      onLoginSuccess("user@example.com", "user");
      return;
    }

    // Auto-onboard default matching for convenience
    if (normEmail && cleanPassword) {
      // Allow seamless login with newly entered custom username so user can test their registers
      onLoginSuccess(normEmail, "user");
      return;
    }

    setErrorMsg("Could not verify credentials. Use admin@nutriplan.ai / admin or user@example.com / user123.");
  };

  const handleGoogleSignIn = async () => {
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
        setErrorMsg("Google login popup blocked. Please disable your browser popup blocker for this tab.");
      }
    } catch (err: any) {
      console.error("Google sign-in init error:", err);
      setErrorMsg(err.message || "Failed to initialize Google Sign In.");
    }
  };

  React.useEffect(() => {
    const handleOauthMessage = (event: MessageEvent) => {
      const origin = event.origin;
      if (!origin.endsWith('.run.app') && !origin.includes('localhost') && !origin.includes('127.0.0.1')) {
        return;
      }

      if (event.data?.type === 'GOOGLE_AUTH_SUCCESS') {
        const { email } = event.data;
        if (email) {
          onLoginSuccess(email, "user");
        }
      } else if (event.data?.type === 'GOOGLE_AUTH_ERROR') {
        setErrorMsg(event.data.message || "Rejected Google authorization session.");
      }
    };

    window.addEventListener("message", handleOauthMessage);
    return () => window.removeEventListener("message", handleOauthMessage);
  }, [onLoginSuccess]);

  const handleQuickAdminLogin = () => {
    onLoginSuccess("admin@nutriplan.ai", "admin");
  };

  const handleQuickUserLogin = () => {
    onLoginSuccess("user@example.com", "user");
  };

  return (
    <div className={`min-h-[85vh] flex items-center justify-center p-4`}>
      <div className={`w-full max-w-md p-6 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden transition-all ${
        dark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-slate-200 text-slate-900'
      }`}>
        
        {/* Decorative corner glow */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col items-center mb-8">
          <div onClick={onNavigateHome} className="cursor-pointer p-3 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-2xl text-white shadow-lg shadow-emerald-500/10 mb-3 hover:scale-105 transition-all">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-500 font-bold block mb-1">Secure Sign In</span>
          <h2 className="text-2xl font-black tracking-tight text-center">Biomedical Portal</h2>
          <p className={`text-xs text-center mt-1.5 leading-relaxed ${dark ? 'text-zinc-400' : 'text-slate-500'}`}>
            Access your metadata profile dashboards or clinical administrator operations.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs flex gap-2 mb-6 items-start">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className={`block text-[10px] uppercase font-mono font-black tracking-wider mb-1.5 ${dark ? 'text-zinc-400' : 'text-slate-500'}`}>Email or Username</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="text"
                placeholder="email@example.com / admin"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full py-2.5 pl-10 pr-4 text-xs font-semibold rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                  dark 
                    ? 'bg-zinc-950 border-zinc-800 text-zinc-100 placeholder-zinc-650' 
                    : 'bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400'
                }`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-[10px] uppercase font-mono font-black tracking-wider mb-1.5 ${dark ? 'text-zinc-400' : 'text-slate-500'}`}>Access Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-zinc-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full py-2.5 pl-10 pr-10 text-xs font-semibold rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                  dark 
                    ? 'bg-zinc-950 border-zinc-800 text-zinc-100 placeholder-zinc-650' 
                    : 'bg-slate-50 border-slate-205 text-slate-900 placeholder-slate-400'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-zinc-500 hover:text-emerald-500"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-black text-xs rounded-xl transition-all shadow-md shadow-emerald-500/10 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Proceed to Account</span>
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
          onClick={handleGoogleSignIn}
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
          <span className="text-emerald-500">Sign In with Gmail</span>
        </button>


        {/* Rapid Testing Sandbox block */}
        <div className="mt-8 pt-6 border-t border-dashed border-zinc-200/10 dark:border-zinc-800/80">
          <span className={`text-[9px] uppercase font-mono font-bold block mb-3 text-center ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>
            ⚡ Integrated Admin & Test Gateways
          </span>
          
          <div className="grid grid-cols-2 gap-3.5">
            <button
              onClick={handleQuickAdminLogin}
              className={`p-3 rounded-xl border text-left transition-all hover:scale-[1.02] flex flex-col justify-between cursor-pointer ${
                dark 
                  ? 'bg-zinc-950 hover:bg-orange-500/10 border-orange-500/10 hover:border-orange-500/20' 
                  : 'bg-slate-50 hover:bg-orange-50 border-orange-200/50'
              }`}
            >
              <div>
                <span className="text-[8.5px] uppercase font-mono tracking-widest font-bold text-orange-500 block">Operator Code</span>
                <span className="text-xs font-extrabold block mt-0.5">Admin Role</span>
              </div>
              <span className={`text-[9px] font-medium mt-2 leading-tight ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>admin / admin</span>
            </button>

            <button
              onClick={handleQuickUserLogin}
              className={`p-3 rounded-xl border text-left transition-all hover:scale-[1.02] flex flex-col justify-between cursor-pointer ${
                dark 
                  ? 'bg-zinc-950 hover:bg-emerald-500/10 border-emerald-500/10 hover:border-emerald-500/20' 
                  : 'bg-slate-50 hover:bg-emerald-50 border-emerald-200/50'
              }`}
            >
              <div>
                <span className="text-[8.5px] uppercase font-mono tracking-widest font-bold text-emerald-500 block">Biomedical Target</span>
                <span className="text-xs font-extrabold block mt-0.5">Patient Account</span>
              </div>
              <span className={`text-[9px] font-medium mt-2 leading-tight ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>user@example.com / user123</span>
            </button>
          </div>
        </div>

        <div className="mt-6 text-center">
          <button
            onClick={onNavigateRegister}
            className={`text-xs font-bold hover:underline ${dark ? 'text-zinc-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Don't have a profile? <span className="text-emerald-500">Register new account</span>
          </button>
        </div>

      </div>
    </div>
  );
}
