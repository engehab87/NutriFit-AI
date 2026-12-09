import React, { useState, useRef, useEffect } from "react";
import { 
  CreditCard, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  UploadCloud, 
  Clock, 
  Sparkles, 
  ShieldCheck, 
  FileText, 
  RefreshCw, 
  ArrowRight,
  ThumbsUp,
  Flame,
  Check
} from "lucide-react";
import { UserProfile } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface PaymentPaywallProps {
  profile: UserProfile;
  dark: boolean;
  onUpdateProfile: (updated: UserProfile) => void;
}

export default function PaymentPaywall({ profile, dark, onUpdateProfile }: PaymentPaywallProps) {
  const [selectedPlan, setSelectedPlan] = useState<string>("Custom AI NutriPlan Pro • EGP 499/mo");
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [proofFile, setProofFile] = useState<{ name: string; base64: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionMsg, setSubmissionMsg] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [instapayDetails, setInstapayDetails] = useState({
    address: "nutriplan@instapay",
    mobileNumber: "+20 100 123 4567",
    accountName: "NutriPlan Technologies Egypt S.A.E."
  });

  const plans = [
    {
      name: "Essential Metabolic Plan",
      price: "EGP 249",
      period: "month",
      description: "Calculates baseline metabolic rates and daily nutrition targets.",
      features: [
        "Dynamic BMR & TDEE Calculations",
        "Calorie Target Slider Adjustments",
        "Water Recommendation Tracking",
        "Cellular Hydration Engine Logs"
      ],
      popular: false,
      color: "from-blue-500 to-indigo-500"
    },
    {
      name: "Custom AI NutriPlan Pro",
      price: "EGP 499",
      period: "month",
      description: "Harness the power of Gemini AI to create hyper-customized meal plans.",
      features: [
        "Everything in Essential Plan",
        "7-Day Personalized AI Generator",
        "Clinical Nutrient Breakdown Stats",
        "Strict Dietary Allergy Matching",
        "Modular Multiplier Comparison Charts"
      ],
      popular: true,
      color: "from-emerald-500 to-teal-500"
    },
    {
      name: "Athletic Champion Elite",
      price: "EGP 749",
      period: "month",
      description: "Engineered for competitors and serious athletes with direct support.",
      features: [
        "Everything in NutriPlan Pro",
        "1-on-1 Simulated AI Coach Chat",
        "Automated Multi-ingredient Grocery Assembler",
        "Uncapped Profile Switching Accounts",
        "Priority Model Support Lines"
      ],
      popular: false,
      color: "from-amber-500 to-orange-500"
    }
  ];

  // Fetch InstaPay config on mount
  useEffect(() => {
    const fetchInstapay = async () => {
      try {
        const res = await fetch("/api/instapay-details");
        if (res.ok) {
          const data = await res.json();
          if (data && data.address) {
            setInstapayDetails(data);
          }
        }
      } catch (e) {
        console.warn("Failed to load InstaPay config:", e);
      }
    };
    fetchInstapay();
  }, []);

  // Fetch status from server to sync with local user profile
  useEffect(() => {
    const fetchStatusFromServer = async () => {
      try {
        const response = await fetch(`/api/payments/status/${profile.id}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.status) {
            if (data.status !== (profile.paymentStatus || 'none')) {
              // Update local profile status
              const updated = {
                ...profile,
                paymentStatus: data.status,
                selectedPlan: data.selectedPlan || profile.selectedPlan,
                paymentProofName: data.paymentProofName || profile.paymentProofName,
                paymentProofUrl: data.paymentProofUrl || profile.paymentProofUrl,
                paymentSubmittedAt: data.paymentSubmittedAt || profile.paymentSubmittedAt
              };
              onUpdateProfile(updated);
            }
          }
        }
      } catch (err) {
        console.warn("Could not sync payment status with backend server:", err);
      }
    };

    fetchStatusFromServer();
    // Poll every 8 seconds for convenience in viewing admin activations
    const interval = setInterval(fetchStatusFromServer, 8000);
    return () => clearInterval(interval);
  }, [profile.id, profile.paymentStatus]);

  // Handle drag and drop files
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setProofFile({
        name: file.name,
        base64: reader.result as string
      });
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleManualSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Submit payment receipt upload
  const submitPaymentProof = async () => {
    if (!proofFile) {
      alert("Please select or drop a payment proof receipt first!");
      return;
    }
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/payments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: profile.id,
          userName: profile.name,
          selectedPlan: selectedPlan,
          paymentProofUrl: proofFile.base64,
          paymentProofName: proofFile.name,
          amountPaid: Number(selectedPlan.match(/(?:EGP\s*)(\d+)/)?.[1]) || 499
        })
      });

      if (response.ok) {
        const result = await response.json();
        setSubmissionMsg("Success! Proof of payment submitted to physical review team.");
        
        // Update user state locally too to minimize delays
        const updatedProfile: UserProfile = {
          ...profile,
          paymentStatus: 'pending',
          selectedPlan: selectedPlan,
          paymentProofName: proofFile.name,
          paymentProofUrl: proofFile.base64,
          paymentSubmittedAt: new Date().toISOString()
        };
        onUpdateProfile(updatedProfile);
      } else {
        const errData = await response.json();
        alert(`Submission failed: ${errData.error || "Unknown server error"}`);
      }
    } catch (e) {
      console.error(e);
      alert("Network exception communicating payment submission.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Calculate Trial details
  const millisecondsInOneDay = 1000 * 60 * 60 * 24;
  const createdDate = new Date(profile.createdAt || new Date());
  const now = new Date();
  const trialLengthDays = 7;
  const diffDays = (now.getTime() - createdDate.getTime()) / millisecondsInOneDay;
  const trialDaysRemaining = Math.max(0, Math.round((trialLengthDays - diffDays) * 10) / 10);
  const isTrialActuallyExpired = diffDays >= trialLengthDays || profile.trialExpired;

  // Simulate immediate expiration
  const triggerTrialExpiry = () => {
    const updated = {
      ...profile,
      trialExpired: true
    };
    onUpdateProfile(updated);
  };

  // Reset/Clear Payments
  const resetPaymentStatus = async () => {
    try {
      const updated = {
        ...profile,
        paymentStatus: 'none' as any,
        selectedPlan: undefined,
        paymentProofName: undefined,
        paymentProofUrl: undefined,
        paymentSubmittedAt: undefined,
        trialExpired: false
      };
      onUpdateProfile(updated);
      
      await fetch("/api/admin/clear-all", { method: "POST" });
    } catch (e) {
      console.warn("Reset error:", e);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-4">
      {/* Trial Banner */}
      <div className={`p-6 sm:p-8 rounded-3xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-6 ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm`}>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${isTrialActuallyExpired ? 'bg-red-500' : 'bg-emerald-500'}`} />
            <h3 className="font-extrabold text-base tracking-tight">Active Plan & Evaluation Core</h3>
          </div>
          <p className={`text-xs ${dark ? 'text-zinc-400' : 'text-slate-500'} leading-relaxed max-w-xl`}>
            {isTrialActuallyExpired ? (
              <span className="text-red-500 font-bold">Your evaluation period has concluded.</span>
            ) : (
              <span>Your profile remains under a complimentary 7-day trial. You have <strong className="font-extrabold text-emerald-555 dark:text-emerald-400">{trialDaysRemaining} days</strong> remaining to evaluate all automated tracking systems.</span>
            )}
            {" "}You may lock in premium access at any time by choosing a dedicated plan below.
          </p>
        </div>

        <div className="flex gap-2 shrink-0">
          {!isTrialActuallyExpired && (
            <button
              onClick={triggerTrialExpiry}
              className={`px-4 py-2 text-xs font-extrabold rounded-xl border transition-all ${dark ? 'bg-red-950/20 hover:bg-red-950/40 border-red-900/30 text-red-400' : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'}`}
            >
              Simulate Trial Expiration
            </button>
          )}
          {(profile.paymentStatus === 'pending' || profile.paymentStatus === 'approved') && (
            <button
              onClick={resetPaymentStatus}
              className={`px-4 py-2 text-xs font-extrabold rounded-xl border transition-all ${dark ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-800 text-zinc-400' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'}`}
            >
              Reset Status (Testing)
            </button>
          )}
        </div>
      </div>

      {/* Grid of Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {plans.map((plan, idx) => {
          const isSelected = selectedPlan.startsWith(plan.name);
          return (
            <div 
              key={plan.name}
              onClick={() => setSelectedPlan(`${plan.name} • ${plan.price}/mo`)}
              className={`cursor-pointer rounded-3xl border p-6 flex flex-col justify-between transition-all duration-300 relative group overflow-hidden ${
                isSelected 
                  ? dark 
                    ? 'bg-zinc-900/70 border-emerald-500 shadow-md shadow-emerald-500/5' 
                    : 'bg-white border-emerald-500 shadow-lg shadow-emerald-500/5' 
                  : dark 
                    ? 'bg-zinc-900/40 border-zinc-850 hover:border-zinc-700' 
                    : 'bg-white border-slate-200 hover:border-slate-350'
              }`}
            >
              {plan.popular && (
                <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl">
                  Popular Option
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <h4 className="font-black text-lg tracking-tight">{plan.name}</h4>
                  <p className={`text-xs mt-1 leading-relaxed ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>{plan.description}</p>
                </div>

                <div className="py-2 flex items-baseline">
                  <span className="text-4xl font-black tracking-tighter">{plan.price}</span>
                  <span className={`text-xs ml-1 font-semibold ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>/ {plan.period}</span>
                </div>

                <ul className="space-y-2.5 pt-2 border-t border-dashed border-zinc-200/10 dark:border-zinc-800/80">
                  {plan.features.map((feature, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-2 text-xs">
                      <span className="text-emerald-500 mt-0.5 shrink-0">✓</span>
                      <span className={dark ? 'text-zinc-300' : 'text-slate-600'}>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-4">
                <div className={`w-full py-2.5 rounded-xl text-center text-xs font-black transition-all ${
                  isSelected 
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : dark 
                      ? 'bg-zinc-950 group-hover:bg-zinc-900 text-zinc-400' 
                      : 'bg-slate-50 group-hover:bg-slate-100 text-slate-600'
                }`}>
                  {isSelected ? "Selected Core Plan" : "Choose Plan"}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload proof zone layout in single-row bento */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm`}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          
          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-emerald-500">
              <CreditCard className="w-5 h-5" />
              <h3 className="font-extrabold text-lg tracking-tight">Direct InstaPay Transfer Proof</h3>
            </div>
            
            <p className={`text-xs ${dark ? 'text-zinc-400' : 'text-slate-500'} leading-relaxed`}>
              We support fast and secure payments across Egypt using the official <strong className="font-bold">InstaPay (انستاباي)</strong> mobile application. Please initiate a manual transfer to the beneficiary details configured by our admin below:
            </p>

            <div className={`p-4 rounded-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-medium border ${dark ? 'bg-zinc-950/80 border-zinc-850' : 'bg-slate-50 border-slate-200'}`}>
              <div>
                <span className={`block text-[9px] uppercase font-mono tracking-wider font-bold ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>InstaPay Address (IPA)</span>
                <span className="text-sm font-mono font-black select-all text-emerald-500">{instapayDetails.address}</span>
              </div>
              <div>
                <span className={`block text-[9px] uppercase font-mono tracking-wider font-bold ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Mobile Number</span>
                <span className="text-sm font-mono font-black select-all">{instapayDetails.mobileNumber}</span>
              </div>
              <div>
                <span className={`block text-[9px] uppercase font-mono tracking-wider font-bold ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Beneficiary / Account Name</span>
                <span className="text-sm font-extrabold">{instapayDetails.accountName}</span>
              </div>
              <div>
                <span className={`block text-[9px] uppercase font-mono tracking-wider font-bold ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Reference Note</span>
                <span className="text-sm font-mono font-bold text-emerald-500 select-all">NP-{profile.id.substring(0, 8).toUpperCase()}</span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs">
              <span className={`text-[10px] font-mono uppercase tracking-widest ${dark ? 'text-zinc-500' : 'text-zinc-400'}`}>Selected Selection:</span>
              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-555 dark:text-emerald-400 font-extrabold rounded-lg border border-emerald-500/20 shadow-sm">{selectedPlan}</span>
            </div>
          </div>

          {/* Receipt Uploader Area */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              onClick={triggerFileInput}
              className={`w-full p-6 rounded-2xl border-2 border-dashed flex flex-col items-center text-center justify-center cursor-pointer transition-all ${
                dragActive 
                  ? 'border-emerald-500 bg-emerald-500/5' 
                  : proofFile 
                    ? 'border-emerald-500/40 bg-zinc-500/5' 
                    : dark 
                      ? 'border-zinc-800 hover:border-zinc-700 bg-zinc-950/20' 
                      : 'border-slate-205 hover:border-slate-350 bg-slate-50/50'
              }`}
            >
              <input 
                ref={fileInputRef}
                type="file" 
                className="hidden" 
                accept="image/*,.pdf,.txt"
                onChange={handleManualSelection}
              />
              
              {proofFile ? (
                <div className="space-y-3 w-full">
                  <div className="flex justify-center">
                    {proofFile.base64.startsWith("data:image/") ? (
                      <img src={proofFile.base64} alt="receipt" className="h-20 w-auto rounded-lg shadow-sm border border-emerald-500/20 object-contain" />
                    ) : (
                      <FileText className="w-10 h-10 text-emerald-500" />
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-mono font-bold block truncate max-w-[200px] mx-auto">{proofFile.name}</span>
                    <span className="text-[10px] block text-emerald-500 font-bold mt-1">Receipt Loaded ✓</span>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setProofFile(null); }}
                    className="text-[10px] text-red-500 font-bold hover:underline"
                  >
                    Remove Receipt
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <UploadCloud className="w-8 h-8 text-zinc-400 dark:text-zinc-600 mx-auto" />
                  <div>
                    <span className="text-xs font-bold block text-emerald-555">Drag & Drop Receipt Proof</span>
                    <span className={`text-[10px] block mt-1 ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>Or click to tap file system</span>
                  </div>
                  <span className={`text-[9px] font-mono uppercase tracking-widest block ${dark ? 'text-zinc-650' : 'text-slate-400'}`}>Images / Documents / Plain text</span>
                </div>
              )}
            </div>

            {/* Displaying Current Profile status */}
            <div className="mt-4 w-full">
              {profile.paymentStatus === 'pending' ? (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-center flex items-center justify-center gap-2 text-amber-500">
                  <Clock className="w-4 h-4 animate-spin shrink-0" />
                  <span className="text-xs font-extrabold">Awaiting verification by the systems admin</span>
                </div>
              ) : profile.paymentStatus === 'approved' ? (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-center flex items-center justify-center gap-2 text-emerald-525 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-bold">Activated plan: <strong className="font-extrabold uppercase">{profile.selectedPlan?.split(" • ")[0] || "PRO"}</strong></span>
                </div>
              ) : (
                <button
                  onClick={submitPaymentProof}
                  disabled={isSubmitting || !proofFile}
                  className={`w-full py-2.5 rounded-xl text-center text-xs font-black transition-all ${
                    proofFile 
                      ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm' 
                      : 'bg-zinc-150 text-zinc-400 dark:bg-zinc-850 dark:text-zinc-600 cursor-not-allowed'
                  }`}
                >
                  {isSubmitting ? "Transmitting..." : "Submit Receipt Proof"}
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Info Warning banner */}
      <div className={`p-4 rounded-2xl border flex gap-3 text-xs ${dark ? 'bg-zinc-950 border-zinc-900 text-zinc-450' : 'bg-slate-50 border-slate-100 text-slate-500'}`}>
        <AlertCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-bold">Security Compliance Assurance:</strong> Direct verification requires a secure biological signature lookup. Activation times may vary between 2 minutes and 24 hours depending on the designated health system load. You can immediately activate any profile instantly using the <strong className="font-bold">Admin Panel</strong> linked in the top-right toolbar.
        </p>
      </div>

    </div>
  );
}
