import React, { useState, useEffect } from "react";
import { 
  Users, 
  CheckCircle, 
  XOctagon, 
  Server, 
  AlertCircle, 
  RefreshCw, 
  Clock, 
  Sparkles, 
  TrendingUp, 
  Trash2,
  Lock,
  ChevronRight,
  ShieldAlert
} from "lucide-react";
import { UserProfile } from "../types";
import { motion } from "motion/react";

interface AdminPanelProps {
  profiles: UserProfile[];
  dark: boolean;
  onUpdateProfiles: (profiles: UserProfile[]) => void;
  onClose: () => void;
}

interface PaymentRecord {
  userId: string;
  userName: string;
  selectedPlan: string;
  paymentProofUrl?: string;
  paymentProofName?: string;
  paymentSubmittedAt: string;
  amountPaid: number;
  status: 'none' | 'pending' | 'approved';
}

export default function AdminPanel({ profiles, dark, onUpdateProfiles, onClose }: AdminPanelProps) {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);

  const [ipaAddress, setIpaAddress] = useState<string>("nutriplan@instapay");
  const [mobileNumber, setMobileNumber] = useState<string>("+20 100 123 4567");
  const [accountName, setAccountName] = useState<string>("NutriPlan Technologies Egypt S.A.E.");
  const [updatingConfig, setUpdatingConfig] = useState<boolean>(false);
  const [configSuccessMsg, setConfigSuccessMsg] = useState<string>("");

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/instapay-details");
        if (res.ok) {
          const data = await res.json();
          if (data && data.address) {
            setIpaAddress(data.address);
            setMobileNumber(data.mobileNumber);
            setAccountName(data.accountName);
          }
        }
      } catch (err) {
        console.warn("Failed to load InstaPay config in Admin panel:", err);
      }
    };
    fetchConfig();
  }, []);

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingConfig(true);
    setConfigSuccessMsg("");
    try {
      const response = await fetch("/api/admin/instapay-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: ipaAddress,
          mobileNumber,
          accountName
        })
      });

      if (response.ok) {
        setConfigSuccessMsg("InstaPay details successfully synchronized live!");
        setTimeout(() => setConfigSuccessMsg(""), 3500);
      } else {
        alert("Failed to update custom configurations.");
      }
    } catch (err) {
      console.error(err);
      alert("Error calling configuration endpoint.");
    } finally {
      setUpdatingConfig(false);
    }
  };

  const fetchPayments = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/admin/payments");
      if (response.ok) {
        const data = await response.json();
        setPayments(data);
      } else {
        throw new Error("Failed to load records from backend server.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Network error fetching administrative payments.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  // Approve and activate profile
  const handleApprove = async (userId: string) => {
    try {
      const response = await fetch("/api/admin/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });

      if (response.ok) {
        // Reload listings
        await fetchPayments();
        
        // Update local React profiles array as well so that the user's view refreshes instantly!
        const updated = profiles.map(p => {
          if (p.id === userId) {
            return {
              ...p,
              paymentStatus: 'approved' as const,
              trialExpired: false // disable lock since payed
            };
          }
          return p;
        });
        onUpdateProfiles(updated);
      } else {
        alert("Activation failed on backend.");
      }
    } catch (err) {
      console.error(err);
      alert("Error calling activate API.");
    }
  };

  // Decline payment proof
  const handleDecline = async (userId: string) => {
    if (!window.confirm("Verify you want to decline this submission?")) return;
    try {
      const response = await fetch("/api/admin/decline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId })
      });

      if (response.ok) {
        await fetchPayments();
        
        const updated = profiles.map(p => {
          if (p.id === userId) {
            return {
              ...p,
              paymentStatus: 'none' as const,
              paymentProofName: undefined,
              paymentProofUrl: undefined
            };
          }
          return p;
        });
        onUpdateProfiles(updated);
      } else {
        alert("Decline command failed on backend.");
      }
    } catch (err) {
      console.error(err);
      alert("Error calling decline API.");
    }
  };

  // Clear all payments from store
  const handleClearAll = async () => {
    if (!window.confirm("Purge all administrative logs from backend memory? (Highly testing only)")) return;
    try {
      const response = await fetch("/api/admin/clear-all", { method: "POST" });
      if (response.ok) {
        setPayments([]);
        // Sync local profiles to Unpaid
        const updated = profiles.map(p => ({
          ...p,
          paymentStatus: 'none' as const,
          paymentProofName: undefined,
          paymentProofUrl: undefined,
          trialExpired: false
        }));
        onUpdateProfiles(updated);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Pre-approve standard profile without needing manual file submission
  const handlePreApprove = async (userId: string) => {
    try {
      // Simulate submission first then approve
      await fetch("/api/payments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          userName: profiles.find(p => p.id === userId)?.name || "Pre-Approved Tester",
          selectedPlan: "Custom AI NutriPlan Pro • EGP 499/mo",
          amountPaid: 499
        })
      });

      await handleApprove(userId);
    } catch (e) {
      console.error(e);
    }
  };

  // Totals for bento stat metrics
  const activeCount = payments.filter(p => p.status === 'approved').length;
  const pendingCount = payments.filter(p => p.status === 'pending').length;
  const totalRevenue = payments
    .filter(p => p.status === 'approved')
    .reduce((sum, item) => sum + (item.amountPaid || 0), 0);

  return (
    <div className="space-y-6 max-w-5xl mx-auto py-4">
      {/* Admin header */}
      <div className="flex justify-between items-center pb-2 border-b border-zinc-200/50 dark:border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-[10px] uppercase font-mono font-black tracking-widest bg-red-500 text-white rounded-lg">
              SYSTEM HOST
            </span>
            <Server className={`w-4 h-4 ${dark ? 'text-red-400' : 'text-red-600'}`} />
          </div>
          <h2 className="text-2xl font-black tracking-tight mt-1">Biomedical Operations Deck</h2>
          <p className={`text-xs ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Verify transfers, receipt proof visual matches, and switch manual activation keys.</p>
        </div>
        <button
          onClick={onClose}
          className={`px-4 py-2 text-xs font-extrabold rounded-xl border transition-all ${
            dark 
              ? 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800' 
              : 'bg-white border-slate-205 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          ✕ Exit Terminal
        </button>
      </div>

      {/* Admin Bento Analytics Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
        
        <div className={`p-5 rounded-3xl border flex flex-col justify-between ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm`}>
          <div>
            <span className={`text-[9px] uppercase font-mono tracking-widest font-extrabold block mb-1 ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Total Activations</span>
            <span className="text-3xl font-black text-emerald-500">{activeCount}</span>
          </div>
          <span className={`text-[9px] font-mono block mt-3 ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Activated profile tokens</span>
        </div>

        <div className={`p-5 rounded-3xl border flex flex-col justify-between ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm`}>
          <div>
            <span className={`text-[9px] uppercase font-mono tracking-widest font-extrabold block mb-1 ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Awaiting Review</span>
            <span className={`text-3xl font-black ${pendingCount > 0 ? 'text-amber-500' : 'text-zinc-400'}`}>{pendingCount}</span>
          </div>
          <div className="flex items-center gap-1.5 mt-3">
            {pendingCount > 0 && <span className="bg-amber-500 h-1.5 w-1.5 rounded-full animate-ping" />}
            <span className={`text-[9px] font-mono block ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Receipt uploads pending</span>
          </div>
        </div>

        <div className={`p-5 rounded-3xl border flex flex-col justify-between ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm`}>
          <div>
            <span className={`text-[9px] uppercase font-mono tracking-widest font-extrabold block mb-1 ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Locked Trials</span>
            <span className="text-3xl font-black text-rose-500">{profiles.filter(p => !p.paymentStatus || p.paymentStatus === 'none').length}</span>
          </div>
          <span className={`text-[9px] font-mono block mt-3 ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>Profiles to activate</span>
        </div>

        <div className={`p-5 rounded-3xl border flex flex-col justify-between ${dark ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-emerald-50/50 border-emerald-100'} shadow-sm`}>
          <div>
            <span className={`text-[9px] uppercase font-mono tracking-widest font-extrabold block mb-1 text-emerald-550`}>Total Simulated Revenue</span>
            <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">EGP {totalRevenue.toFixed(0)}</span>
          </div>
          <span className="text-[9px] font-mono block mt-3 text-emerald-500">Recalculated in real-time</span>
        </div>

      </div>

      {/* InstaPay Configuration Panel */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm`}>
        <div className="flex items-center gap-2 mb-4 text-emerald-500">
          <Sparkles className="w-5 h-5 shrink-0" />
          <h3 className="font-extrabold text-base tracking-tight">InstaPay (انستاباي) Transfer Configuration</h3>
        </div>
        <p className={`text-xs ${dark ? 'text-zinc-400' : 'text-slate-500'} mb-6 max-w-2xl leading-relaxed`}>
          Configure the active InstaPay transfer details and beneficiary credentials. Changes are propagated in real-time to all pending and future user paywall screens. 
        </p>

        <form onSubmit={handleUpdateConfig} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div className="space-y-1.5 text-xs">
            <label className={`block text-[10px] uppercase font-mono tracking-wider font-extrabold ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>InstaPay Address (IPA)</label>
            <input 
              type="text" 
              required
              value={ipaAddress}
              onChange={(e) => setIpaAddress(e.target.value)}
              placeholder="e.g. nutriplan@instapay"
              className={`w-full p-2.5 rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                dark ? 'bg-zinc-950 border-zinc-800 text-zinc-150' : 'bg-slate-50 border-slate-205 text-slate-800'
              }`}
            />
          </div>

          <div className="space-y-1.5 text-xs">
            <label className={`block text-[10px] uppercase font-mono tracking-wider font-extrabold ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>Registered Mobile Number</label>
            <input 
              type="text" 
              required
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="e.g. +20 100 123 4567"
              className={`w-full p-2.5 rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                dark ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-205 text-slate-800'
              }`}
            />
          </div>

          <div className="space-y-1.5 text-xs">
            <label className={`block text-[10px] uppercase font-mono tracking-wider font-extrabold ${dark ? 'text-zinc-500' : 'text-slate-450'}`}>Beneficiary / Account Name</label>
            <input 
              type="text" 
              required
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              placeholder="e.g. NutriPlan Inc"
              className={`w-full p-2.5 rounded-xl border focus:outline-none focus:ring-1 focus:ring-emerald-500/40 transition-all ${
                dark ? 'bg-zinc-950 border-zinc-800 text-zinc-100' : 'bg-slate-50 border-slate-205 text-slate-800'
              }`}
            />
          </div>

          <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-dashed border-zinc-200/10 dark:border-zinc-800/80">
            <div>
              {configSuccessMsg && (
                <span className="text-xs font-semibold text-emerald-525 dark:text-emerald-400 font-mono animate-fade-in">
                  ✓ {configSuccessMsg}
                </span>
              )}
            </div>
            <button 
              type="submit"
              disabled={updatingConfig}
              className={`px-5 py-2.5 text-xs font-black rounded-xl cursor-pointer transition-all shadow-sm ${
                dark 
                  ? 'bg-emerald-600 hover:bg-emerald-550 text-white' 
                  : 'bg-emerald-500 hover:bg-emerald-600 text-white animate-pulse'
              }`}
            >
              {updatingConfig ? "Syncing Live..." : "Update InstaPay Config"}
            </button>
          </div>
        </form>
      </div>

      {/* Main control dashboard list */}
      <div className={`p-6 sm:p-8 rounded-3xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm`}>
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500 h-2 w-2 rounded-full" />
            <h3 className="font-extrabold text-base tracking-tight">Active User Database & Verification Submissions</h3>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={fetchPayments} 
              disabled={loading}
              className={`p-2 rounded-xl border flex items-center gap-1 text-xs font-bold transition-all ${
                dark ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-800' : 'bg-white hover:bg-slate-50 border-slate-200'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button 
              onClick={handleClearAll}
              className="p-2 text-red-500 border border-red-500/10 hover:bg-red-500/5 hover:text-red-400 text-xs font-bold rounded-xl flex items-center gap-1 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Purge Database
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs flex gap-2 mb-6">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* User profile activations status row map */}
        <div className="space-y-4">
          {profiles.length === 0 ? (
            <p className="text-center text-xs text-zinc-500 italic py-10">No active profile containers detected on system.</p>
          ) : (
            profiles.map((prof) => {
              const paymentRec = payments.find(p => p.userId === prof.id);
              const status = paymentRec ? paymentRec.status : (prof.paymentStatus || 'none');
              const proofUrl = paymentRec?.paymentProofUrl || prof.paymentProofUrl;
              
              return (
                <div 
                  key={prof.id}
                  className={`p-4 rounded-2xl border flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all ${
                    status === 'approved' 
                      ? dark ? 'bg-emerald-950/5 border-emerald-900/20' : 'bg-emerald-50/20 border-emerald-100/50'
                      : status === 'pending'
                        ? dark ? 'bg-amber-950/10 border-amber-900/30 font-semibold' : 'bg-amber-50/30 border-amber-200/50'
                        : dark ? 'bg-zinc-950/45 border-zinc-850' : 'bg-slate-50/40 border-slate-200'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-zinc-100">{prof.name}</span>
                      <span className={`px-2 py-0.5 font-mono text-[8.5px] rounded ${dark ? 'bg-zinc-900 text-zinc-400' : 'bg-slate-100 text-slate-500'}`}>ID: {prof.id.substring(0, 8).toUpperCase()}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                      <span>Goal: <strong className="font-bold text-slate-700 dark:text-zinc-300">{prof.inputs.goal}</strong></span>
                      <span>Created: {new Date(prof.createdAt).toLocaleDateString()}</span>
                      {paymentRec && (
                        <span className="text-emerald-500">Plan: {paymentRec.selectedPlan?.split(" • ")[0] || "PRO"} (EGP {paymentRec.amountPaid})</span>
                      )}
                    </div>
                  </div>

                  {/* Receipt photo preview action */}
                  <div className="flex flex-wrap items-center gap-4 w-full md:w-auto md:justify-end">
                    
                    {proofUrl ? (
                      <button 
                        onClick={() => setSelectedProofUrl(proofUrl)}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                          dark ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800' : 'bg-white hover:bg-slate-50 border-slate-205'
                        }`}
                      >
                        <span className="inline-block w-2 h-2 rounded bg-emerald-500" />
                        View Proof File
                      </button>
                    ) : (
                      <span className="text-[10px] text-zinc-500 italic">No receipt proof uploaded</span>
                    )}

                    {/* Activation status indicators */}
                    <div className="flex items-center gap-2">
                      {status === 'approved' ? (
                        <span className="px-3 py-1 border border-emerald-500/20 bg-emerald-500/10 text-emerald-525 dark:text-emerald-400 text-xs font-black rounded-xl">
                          ● Activated
                        </span>
                      ) : status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(prof.id)}
                            className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-lg transition-all cursor-pointer shadow-sm shadow-emerald-500/10"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleDecline(prof.id)}
                            className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white text-xs font-black rounded-lg transition-all cursor-pointer shadow-sm shadow-red-500/10"
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handlePreApprove(prof.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all border ${
                            dark 
                              ? 'bg-zinc-900 hover:bg-zinc-800 border-zinc-800 text-emerald-400' 
                              : 'bg-white hover:bg-slate-50 border-slate-205 text-emerald-600'
                          }`}
                        >
                          Instant Activate
                        </button>
                      )}
                    </div>

                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal for proof lightbox */}
      {selectedProofUrl && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedProofUrl(null)}>
          <div className={`p-6 rounded-3xl w-full max-w-lg border relative ${dark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'}`} onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h4 className="font-extrabold text-base">Receipt Verification Image</h4>
              <button onClick={() => setSelectedProofUrl(null)} className="p-1 text-xs font-bold hover:underline">
                Close
              </button>
            </div>
            <div className="flex items-center justify-center bg-black/10 rounded-2xl p-2 max-h-[400px] overflow-hidden">
              <img src={selectedProofUrl} alt="Submitted payment receipt" className="max-w-full max-h-[350px] object-contain rounded-xl" />
            </div>
            <div className={`mt-4 p-3 rounded-xl text-center text-xs text-zinc-500 italic ${dark ? 'bg-zinc-950' : 'bg-slate-50'}`}>
              Double check transaction ID credentials match before confirmation activation.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
