import { useState, FormEvent, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { UserProfile, MealItem } from '../types';
import { Flame, Droplets, Users, Sparkles, Scale, Compass, ChevronRight, PlusCircle, Trash2, Calendar, CheckSquare, Plus, Info, Apple, BookOpen, Clock, Bell, Volume2, Mail, Play, Check, ExternalLink, AlertCircle, Settings, X } from 'lucide-react';

interface DashboardProps {
  profile: UserProfile;
  allProfiles: UserProfile[];
  onSelectProfile: (id: string) => void;
  onAddNewProfile: () => void;
  onDeleteProfile: (id: string) => void;
  onUpdateProfile: (p: UserProfile) => void;
  onViewPlan: () => void;
  onGeneratePlan: () => void;
  isAiGenerating: boolean;
  dark: boolean;
}

export default function Dashboard({
  profile,
  allProfiles,
  onSelectProfile,
  onAddNewProfile,
  onDeleteProfile,
  onUpdateProfile,
  onViewPlan,
  onGeneratePlan,
  isAiGenerating,
  dark,
}: DashboardProps) {
  const [waterInput, setWaterInput] = useState<number>(250);
  const [showProfileDropdown, setShowProfileDropdown] = useState<boolean>(false);
  const [showBmiModal, setShowBmiModal] = useState<boolean>(false);
  
  // Custom Food Logging state
  const [selectedMealLog, setSelectedMealLog] = useState<string>("breakfast");
  const [customFoodName, setCustomFoodName] = useState<string>("");
  const [customProt, setCustomProt] = useState<number>(15);
  const [customCarb, setCustomCarb] = useState<number>(20);
  const [customFat, setCustomFat] = useState<number>(5);

  const calcs = profile.calculations;
  const todayStr = new Date().toISOString().split('T')[0];

  // ==========================================
  // WATER REMINDERS & HYDRATION LOGIC MODULES
  // ==========================================
  const [showReminderConfig, setShowReminderConfig] = useState<boolean>(false);
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>((profile as any).waterRemindersEnabled || false);
  const [reminderInterval, setReminderInterval] = useState<number>((profile as any).waterReminderInterval || 3600); // Default 1 hour (3600 seconds)
  const [reminderChime, setReminderChime] = useState<boolean>((profile as any).waterReminderChime !== false); // Default true
  const [reminderPush, setReminderPush] = useState<boolean>((profile as any).waterReminderPush || false); // Default false
  const [reminderEmail, setReminderEmail] = useState<boolean>((profile as any).waterReminderEmail || false); // Default false
  const [lastFiredTime, setLastFiredTime] = useState<string | null>(null);
  const [nextFireCountdown, setNextFireCountdown] = useState<number>(0);
  const [isSendingReminderApi, setIsSendingReminderApi] = useState<boolean>(false);
  const [previewEmail, setPreviewEmail] = useState<any | null>(null);
  const [reminderLogs, setReminderLogs] = useState<{ id: string; time: string; channel: string; status: 'sent' | 'failed' }[]>(() => {
    return (profile as any).waterReminderLogs || [];
  });

  // Prevent stale closures when referenced inside setInterval tracker
  const statesRef = useRef({
    profile,
    reminderChime,
    reminderPush,
    reminderEmail,
    reminderInterval,
    calcs,
    remindersEnabled,
    reminderLogs
  });

  useEffect(() => {
    statesRef.current = {
      profile,
      reminderChime,
      reminderPush,
      reminderEmail,
      reminderInterval,
      calcs,
      remindersEnabled,
      reminderLogs
    };
  }, [profile, reminderChime, reminderPush, reminderEmail, reminderInterval, calcs, remindersEnabled, reminderLogs]);

  // Natively synthesized droplet/bubble chime using AudioContext frequencies
  const playWaterDropSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(450, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1300, ctx.currentTime + 0.12);
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
      
      // Secondary bubble echo resonance
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.setValueAtTime(900, ctx.currentTime);
        osc2.frequency.exponentialRampToValueAtTime(1600, ctx.currentTime + 0.08);
        
        gain2.gain.setValueAtTime(0, ctx.currentTime);
        gain2.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.01);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
        
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.25);
      }, 70);
    } catch (err) {
      console.warn("Chime Audio Synthesis not initialized:", err);
    }
  };

  // HTML5 native Desktop Notification permission handler
  const requestPushConsent = () => {
    if (!("Notification" in window)) {
      alert("This browser does not support desktop notifications.");
      return;
    }
    if (Notification.permission === "default") {
      Notification.requestPermission().then((perm) => {
        if (perm === "granted") {
          setReminderPush(true);
        }
      });
    } else if (Notification.permission === "granted") {
      setReminderPush(true);
    } else {
      alert("Notifications are disabled for this site. Enable them in your browser site controls.");
    }
  };

  // HTML5 Desktop Notification trigger
  const triggerPushNotification = (name: string, loggedMl: number, targetL: number) => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const currentL = loggedMl / 1000;
    const pct = Math.min(100, Math.round((currentL / targetL) * 100));
    try {
      new Notification("💧 NutriPlan Hydration Reminder", {
        body: `Hey ${name}! You've logged ${currentL.toFixed(2)}L today (${pct}% of target). Time to keep re-hydrating!`,
        icon: "https://ais-dev-pcccakl66yfxxg2zwhrhit-170501622159.europe-west2.run.app/assets/water-droplet-chime.png"
      });
    } catch (e) {
      console.warn("Failed standard Notification instantiation:", e);
    }
  };

  // Trigger reminders channel dispatcher
  const triggerReminderPipeline = async (isManual = false) => {
    const { 
      profile: curProf, 
      reminderChime: ch, 
      reminderPush: ps, 
      reminderEmail: em, 
      calcs: cl,
      remindersEnabled: activeEnabled,
      reminderLogs: rLogs 
    } = statesRef.current;
    
    const emailAddr = (curProf as any).email || "user@example.com";
    const nameVal = curProf.name || "User";
    const loggedMl = curProf.waterIntakeMl || 0;
    const targetL = cl.waterRecommendation || 2.5;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    const newLogsList: { id: string; time: string; channel: string; status: 'sent' | 'failed' }[] = [];

    // 1. Web Audio Bubble Chime
    if (ch) {
      playWaterDropSound();
      newLogsList.push({
        id: Math.random().toString(),
        time: timestamp,
        channel: "In-App Audio Chime",
        status: "sent"
      });
    }

    // 2. Browser Push
    if (ps) {
      triggerPushNotification(nameVal, loggedMl, targetL);
      newLogsList.push({
        id: Math.random().toString(),
        time: timestamp,
        channel: "Desktop Native Push",
        status: "sent"
      });
    }

    // 3. Simulated/Logged Email API
    if (em) {
      setIsSendingReminderApi(true);
      try {
        const response = await fetch("/api/send-water-reminder", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: emailAddr,
            name: nameVal,
            waterIntakeMl: loggedMl,
            targetL,
            reminderType: isManual ? "instant_test" : "scheduled"
          })
        });
        const data = await response.json();
        if (data.success) {
          newLogsList.push({
            id: Math.random().toString(),
            time: timestamp,
            channel: "Simulated Email Alert",
            status: "sent"
          });
          setPreviewEmail(data.emailDetails);
        } else {
          throw new Error(data.error || "Failed payload");
        }
      } catch (err) {
        console.error("Endpoint reminder email dispatch failed:", err);
        newLogsList.push({
          id: Math.random().toString(),
          time: timestamp,
          channel: "Simulated Email Alert",
          status: "failed"
        });
      } finally {
        setIsSendingReminderApi(false);
      }
    }

    // Fallback if no notifications were selected
    if (!ch && !ps && !em) {
      // Still visual toast fallback
      newLogsList.push({
        id: Math.random().toString(),
        time: timestamp,
        channel: "Visual Dashboard Alert",
        status: "sent"
      });
    }

    const updatedLogs = [...newLogsList, ...rLogs].slice(0, 5);
    setReminderLogs(updatedLogs);

    // Persist all preferences & logs inside profile so they persist securely
    const updatedProfile = {
      ...curProf,
      waterRemindersEnabled: activeEnabled,
      waterReminderInterval: reminderInterval,
      waterReminderChime: ch,
      waterReminderPush: ps,
      waterReminderEmail: em,
      waterReminderLogs: updatedLogs
    };
    onUpdateProfile(updatedProfile);

    setLastFiredTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  // Timer interval clockworks
  useEffect(() => {
    if (!remindersEnabled) {
      setNextFireCountdown(0);
      return;
    }

    setNextFireCountdown(reminderInterval);

    const checkInterval = setInterval(() => {
      setNextFireCountdown((prev) => {
        if (prev <= 1) {
          // Trigger reminder
          triggerReminderPipeline(false);
          return reminderInterval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(checkInterval);
  }, [remindersEnabled, reminderInterval]);

  // Keep logs synchronized if profile logs update
  useEffect(() => {
    if ((profile as any).waterReminderLogs) {
      setReminderLogs((profile as any).waterReminderLogs);
    }
  }, [profile]);

  // Save config state updates
  const handleSaveReminderSettings = () => {
    const updatedProfile = {
      ...profile,
      waterRemindersEnabled: remindersEnabled,
      waterReminderInterval: reminderInterval,
      waterReminderChime: reminderChime,
      waterReminderPush: reminderPush,
      waterReminderEmail: reminderEmail,
      waterReminderLogs: reminderLogs
    };
    onUpdateProfile(updatedProfile);
    setShowReminderConfig(false);
  };

  // Calculate totals consumed today
  const dailyLogs = profile.customFoodLogs?.[todayStr] || {};
  let consumedCal = 0;
  let consumedProt = 0;
  let consumedCarb = 0;
  let consumedFat = 0;

  Object.keys(dailyLogs).forEach(mealKey => {
    const items = dailyLogs[mealKey] || [];
    items.forEach(item => {
      consumedCal += item.calories;
      consumedProt += item.protein;
      consumedCarb += item.carbs;
      consumedFat += item.fats;
    });
  });

  // Hydration controllers
  const addWater = (ml: number) => {
    const updated = {
      ...profile,
      waterIntakeMl: Math.max(0, (profile.waterIntakeMl || 0) + ml)
    };
    onUpdateProfile(updated);
  };

  // Add custom food logs
  const handleAddFoodLog = (e: FormEvent) => {
    e.preventDefault();
    if (!customFoodName.trim()) return;

    // Calculate calories: 4*protein + 4*carb + 9*fat
    const cal = Math.round(customProt * 4 + customCarb * 4 + customFat * 9);
    const newFoodItem: MealItem = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: customFoodName,
      portion: "1 serving",
      calories: cal,
      protein: customProt,
      carbs: customCarb,
      fats: customFat
    };

    const currentLogs = profile.customFoodLogs || {};
    const dateLogs = currentLogs[todayStr] || {};
    const mealItems = dateLogs[selectedMealLog] || [];

    const updated = {
      ...profile,
      customFoodLogs: {
        ...currentLogs,
        [todayStr]: {
          ...dateLogs,
          [selectedMealLog]: [...mealItems, newFoodItem]
        }
      }
    };

    onUpdateProfile(updated);
    setCustomFoodName("");
    setCustomProt(15);
    setCustomCarb(20);
    setCustomFat(5);
  };

  // Remove specific food log
  const handleRemoveLog = (mealName: string, id: string) => {
    const currentLogs = profile.customFoodLogs || {};
    const dateLogs = currentLogs[todayStr] || {};
    const mealItems = dateLogs[mealName] || [];

    const updated = {
      ...profile,
      customFoodLogs: {
        ...currentLogs,
        [todayStr]: {
          ...dateLogs,
          [mealName]: mealItems.filter(item => item.id !== id)
        }
      }
    };
    onUpdateProfile(updated);
  };

  // Macro Target chart structures
  const macroBreakdownData = [
    { name: 'Protein', grams: calcs.macros.protein, kcal: calcs.macros.protein * 4, color: '#6366f1' },
    { name: 'Carbohydrates', grams: calcs.macros.carbs, kcal: calcs.macros.carbs * 4, color: '#10b981' },
    { name: 'Fats', grams: calcs.macros.fats, kcal: calcs.macros.fats * 9, color: '#f59e0b' },
  ];

  // Daily tracker data
  const trackerGaugeData = [
    {
      name: 'Energy',
      Target: calcs.targetCalories,
      Consumed: consumedCal,
    },
    {
      name: 'Protein',
      Target: calcs.macros.protein,
      Consumed: consumedProt,
    },
    {
      name: 'Carbs',
      Target: calcs.macros.carbs,
      Consumed: consumedCarb,
    },
    {
      name: 'Fat',
      Target: calcs.macros.fats,
      Consumed: consumedFat,
    }
  ];

  // BMI sliding dial pointer percent
  // normal BMI range 18.5 - 25. Dial scale 15 - 35
  const getBmiPercent = (b: number) => {
    const min = 15;
    const max = 35;
    const pct = ((b - min) / (max - min)) * 100;
    return Math.min(100, Math.max(0, pct));
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Upper Panel: Active profile trigger and generic details */}
      <div className={`p-6 rounded-3xl border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm`}>
        <div className="relative">
          <label className={`text-[10px] font-mono uppercase tracking-widest ${dark ? 'text-zinc-500' : 'text-slate-400'} block mb-1`}>Active Profile Base</label>
          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-2xl border text-sm font-extrabold focus:outline-none transition-all ${dark ? 'bg-zinc-950 border-zinc-800 text-zinc-100 hover:bg-zinc-900' : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'}`}
            >
              <Users className="w-4 h-4 text-emerald-500" />
              <span>{profile.name}</span>
              <span className="text-[10px] text-zinc-400">▼</span>
            </button>
            <span className={`text-xs px-2 py-1 rounded bg-emerald-500/10 text-emerald-500 font-bold capitalize`}>
              {profile.inputs.dietaryPreference}
            </span>
          </div>

          {showProfileDropdown && (
            <div className={`absolute left-0 mt-2.5 w-72 rounded-2xl border shadow-xl z-20 overflow-hidden ${dark ? 'bg-zinc-900 border-zinc-805 text-zinc-200' : 'bg-white border-slate-205 text-slate-700'}`}>
              <div className="p-3 border-b border-zinc-800 flex justify-between items-center bg-emerald-500/5">
                <span className="text-xs font-bold">Switch Profiles</span>
                <button
                  onClick={() => {
                    onAddNewProfile();
                    setShowProfileDropdown(false);
                  }}
                  className="text-xs text-emerald-500 hover:underline font-extrabold"
                >
                  + Add New
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto">
                {allProfiles.map((p) => (
                  <div
                    key={p.id}
                    className={`p-3 flex justify-between items-center text-sm transition-all hover:bg-emerald-500/5 ${p.id === profile.id ? 'font-bold bg-emerald-500/5' : ''}`}
                  >
                    <button
                      onClick={() => {
                        onSelectProfile(p.id);
                        setShowProfileDropdown(false);
                      }}
                      className="text-left flex-grow font-semibold"
                    >
                      {p.name}
                    </button>
                    {allProfiles.length > 1 && (
                      <button
                        onClick={() => {
                          onDeleteProfile(p.id);
                          if (p.id === profile.id) setShowProfileDropdown(false);
                        }}
                        className="p-1 text-red-400 hover:bg-red-400/10 rounded transition-all"
                        title="Delete profile"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4.5 w-full sm:w-auto">
          {profile.weeklyPlan ? (
            <button
              onClick={onViewPlan}
              className="flex-grow sm:flex-none px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-600 hover:to-teal-500 text-white rounded-2xl text-xs font-extrabold transition-all shadow-md flex items-center justify-center space-x-1.5"
            >
              <Calendar className="w-4 h-4" />
              <span>Open 7-Day Calendar</span>
            </button>
          ) : (
            <button
              onClick={onGeneratePlan}
              disabled={isAiGenerating}
              className="flex-grow sm:flex-none px-6 py-2.5 bg-emerald-400 hover:bg-emerald-500 disabled:bg-emerald-500/30 text-slate-950 rounded-2xl text-xs font-extrabold transition-all shadow-md flex items-center justify-center space-x-1.5"
            >
              {isAiGenerating ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Meal Grid...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate AI Meal Structure</span>
                </>
              )}
            </button>
          )}
          <button
            onClick={onAddNewProfile}
            className={`px-4 py-2.5 border rounded-2xl text-xs font-extrabold hover:bg-emerald-500/5 transition-all flex items-center justify-center space-x-1 ${dark ? 'border-zinc-800 text-zinc-300' : 'border-slate-200 text-slate-600'}`}
          >
            <Plus className="w-4 h-4 text-emerald-500" />
            <span className="hidden sm:inline">Modify Baselines</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Statistics Layout in a Pure Bento Grid System */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        
        {/* Bento Box 1: Energy Balance Card (Wide 8-column layout on large screens) */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className={`col-span-12 lg:col-span-8 p-6 sm:p-8 rounded-3xl border flex flex-col justify-between transition-all hover:shadow-md duration-300 ${dark ? 'bg-zinc-900/45 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm`}
        >
          <div>
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-extrabold text-base tracking-tight mb-1">Energy Balance</h3>
                <p className={`text-xs ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Target vs. physical intake logs</p>
              </div>
              <Flame className="w-5 h-5 text-emerald-500" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
              {/* Daily Target Progress Meter */}
              <div className="sm:col-span-5 flex flex-col items-center text-center justify-center relative py-4 border-r border-emerald-500/5">
                <div className="relative flex items-center justify-center w-36 h-36">
                  {/* Outer circle SVG */}
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      className={`${dark ? 'stroke-zinc-805' : 'stroke-slate-100'}`}
                      strokeWidth="10"
                      fill="transparent"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      className="stroke-emerald-500 transition-all duration-500"
                      strokeWidth="10"
                      fill="transparent"
                      strokeDasharray={377}
                      strokeDashoffset={377 - (377 * Math.min(1, consumedCal / calcs.targetCalories))}
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center">
                    <span className="text-3xl font-black text-emerald-500">{consumedCal}</span>
                    <span className={`text-[10px] font-mono uppercase tracking-widest ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>/ {calcs.targetCalories} kcal</span>
                  </div>
                </div>
                <div className="mt-4">
                  <span className={`text-[11px] font-extrabold ${consumedCal > calcs.targetCalories ? 'text-amber-500' : 'text-emerald-550'}`}>
                    {consumedCal > calcs.targetCalories ? `${consumedCal - calcs.targetCalories} kcal over target` : `${calcs.targetCalories - consumedCal} kcal remaining`}
                  </span>
                </div>
              </div>

              {/* Sub-Macro progress breakdown slots */}
              <div className="sm:col-span-7 space-y-4 pl-0 sm:pl-4">
                {[
                  { name: 'Protein (g)', target: calcs.macros.protein, consumed: consumedProt, color: 'bg-indigo-500', barColor: '#6366f1' },
                  { name: 'Carbohydrates (g)', target: calcs.macros.carbs, consumed: consumedCarb, color: 'bg-emerald-500', barColor: '#10b981' },
                  { name: 'Fats (g)', target: calcs.macros.fats, consumed: consumedFat, color: 'bg-amber-500', barColor: '#f59e0b' },
                ].map((macro) => {
                  const pct = Math.min(100, Math.round((macro.consumed / macro.target) * 100));
                  return (
                    <div key={macro.name} className="space-y-1">
                      <div className="flex justify-between items-center text-xs font-semibold">
                        <span className="flex items-center space-x-1.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${macro.color}`} />
                          <span>{macro.name}</span>
                        </span>
                        <span className="font-mono">{macro.consumed}g / {macro.target}g <span className={`text-[10px] ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>({pct}%)</span></span>
                      </div>
                      <div className={`w-full h-2 rounded-full overflow-hidden ${dark ? 'bg-zinc-950' : 'bg-slate-100'}`}>
                        <div className={`h-full ${macro.color} rounded-full transition-all duration-300`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Bento Box 2: BMI Diagnostic Card (4-column layout on large screens) */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className={`col-span-12 lg:col-span-4 p-6 sm:p-8 rounded-3xl border flex flex-col justify-between transition-all hover:shadow-md duration-300 ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm`}
        >
          <div>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-1.5">
                <h3 className="font-extrabold text-base tracking-tight">BMI Diagnostic</h3>
                <button
                  onClick={() => setShowBmiModal(true)}
                  className={`p-1 rounded-lg hover:bg-emerald-500/10 text-zinc-400 hover:text-emerald-500 transition-all cursor-pointer`}
                  title="What does my BMI status mean?"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
              <Scale className="w-5 h-5 text-emerald-400" />
            </div>
            
            <div className="text-center py-4 mb-4">
              <span className="text-5xl font-black text-emerald-500 tracking-tighter">{calcs.bmi}</span>
              <span className={`text-xs font-bold block mt-1 uppercase tracking-wider ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Status: {calcs.bmiStatus}</span>
            </div>
          </div>

          <div>
            {/* Slider track scale */}
            <div className="space-y-2 pt-1">
              <div className="relative w-full h-3 rounded-full bg-gradient-to-r from-blue-400 via-emerald-400 to-red-400 overflow-visible">
                {/* Pointer absolute */}
                <div
                  className="absolute w-4 h-4 rounded-full border-2 border-white bg-slate-950 flex items-center justify-center shadow-lg -top-0.5 transform -translate-x-1/2 cursor-default"
                  style={{ left: `${getBmiPercent(calcs.bmi)}%` }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                </div>
              </div>
              <div className="flex justify-between text-[9px] font-mono font-bold text-zinc-500">
                <span>15.0</span>
                <span>Normal (18.5)</span>
                <span>Overweight (25)</span>
                <span>35.0</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Bento Box 3: Cellular Hydration Card (Highly styled 4-column light-blue highlight block matches water bento) */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className={`col-span-12 md:col-span-6 lg:col-span-4 p-6 sm:p-8 rounded-3xl border flex flex-col justify-between transition-all hover:shadow-md duration-300 ${dark ? 'bg-sky-950/20 border-sky-900/40 text-sky-200' : 'bg-blue-50/50 border-blue-100 text-blue-950'} shadow-sm`}
        >
          {!showReminderConfig ? (
            <>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <Droplets className="w-5 h-5 text-blue-500 animate-pulse" />
                    <h3 className="font-extrabold text-base tracking-tight">Hydration Intake</h3>
                  </div>
                  <button
                    onClick={() => setShowReminderConfig(true)}
                    className={`p-1.5 rounded-xl transition-all flex items-center gap-1 text-[11px] font-bold ${
                      remindersEnabled 
                        ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500/20' 
                        : 'bg-zinc-500/10 text-zinc-500 border border-zinc-500/10 hover:bg-zinc-500/20'
                    }`}
                    title="Configure Water Reminders"
                  >
                    <Bell className={`w-3.5 h-3.5 ${remindersEnabled ? 'animate-bounce text-blue-500' : 'text-zinc-500'}`} />
                    <span>{remindersEnabled ? 'Remind On' : 'Reminders'}</span>
                  </button>
                </div>

                <div className="text-center py-2">
                  <span className="text-4xl font-black text-blue-600 dark:text-sky-400">{(profile.waterIntakeMl || 0) / 1000} L</span>
                  <span className={`text-[10px] font-mono block mt-1 uppercase tracking-wider ${dark ? 'text-sky-45 text-sky-400/80' : 'text-blue-700/85'}`}>Target: {calcs.waterRecommendation} Liters</span>
                </div>

                {/* Progress bar */}
                <div className={`w-full h-2.5 rounded-full overflow-hidden ${dark ? 'bg-sky-950/50' : 'bg-blue-100'}`}>
                  <div
                    className="h-full bg-blue-500 dark:bg-sky-500 rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round(((profile.waterIntakeMl || 0) / (calcs.waterRecommendation * 1000)) * 100))}%` }}
                  />
                </div>

                {/* Scheduler tiny countdown banner */}
                {remindersEnabled && (
                  <div className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-[10px] font-mono ${dark ? 'bg-sky-950/30' : 'bg-blue-50'}`}>
                    <span className="flex items-center gap-1 text-blue-500">
                      <Clock className="w-3 h-3 text-blue-500 animate-spin" />
                      <span>SchedulerActive</span>
                    </span>
                    <span>
                      Next in: <strong className="font-extrabold">{nextFireCountdown > 60 ? `${Math.ceil(nextFireCountdown / 60)}m` : `${nextFireCountdown}s`}</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Quick logs buttons */}
              <div className="grid grid-cols-3 gap-2 mt-6">
                <button
                  onClick={() => addWater(250)}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${dark ? 'bg-sky-900/30 hover:bg-sky-900/50 border-sky-800/40 text-sky-200' : 'bg-white hover:bg-blue-50 border-blue-200 text-blue-950'}`}
                >
                  +250ml
                </button>
                <button
                  onClick={() => addWater(500)}
                  className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${dark ? 'bg-sky-900/30 hover:bg-sky-900/50 border-sky-800/40 text-sky-200' : 'bg-white hover:bg-blue-50 border-blue-200 text-blue-950'}`}
                >
                  +500ml
                </button>
                <button
                  onClick={() => addWater(-250)}
                  className="py-2 rounded-xl text-xs font-extrabold border border-red-500/10 text-red-400 dark:text-red-300 hover:bg-red-400/5 transition-all"
                >
                  -250ml
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-xs font-semibold">
              <div className="flex justify-between items-center mb-1">
                <div className="flex items-center space-x-1.5 text-blue-500">
                  <Bell className="w-4 h-4 text-blue-500 animate-pulse" />
                  <span className="font-extrabold text-sm tracking-tight">Smart HydroReminders</span>
                </div>
                <button
                  onClick={() => setShowReminderConfig(false)}
                  className={`p-1 rounded-lg ${dark ? 'hover:bg-zinc-900 text-zinc-400' : 'hover:bg-blue-100 text-zinc-500'}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Main Enable Toggler */}
              <div className={`p-3 rounded-xl border flex justify-between items-center ${dark ? 'bg-zinc-950/40 border-zinc-800' : 'bg-white border-blue-100'}`}>
                <div className="text-left">
                  <span className="font-extrabold block">Automatic Drink Alerts</span>
                  <span className="text-[10px] text-zinc-500 font-medium block">Remind periodically if target unmet</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRemindersEnabled(!remindersEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${remindersEnabled ? 'bg-blue-500' : 'bg-zinc-400 dark:bg-zinc-850'}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${remindersEnabled ? 'translate-x-5' : 'translate-x-0'}`}
                  />
                </button>
              </div>

              {/* Interval & Channels */}
              <div className="space-y-2">
                <div className="text-left">
                  <label className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block mb-1">Alert Frequency</label>
                  <select
                    value={reminderInterval}
                    onChange={(e) => setReminderInterval(Number(e.target.value))}
                    disabled={!remindersEnabled}
                    className={`w-full px-3 py-2 rounded-lg border font-bold ${dark ? 'bg-zinc-950 border-zinc-800 text-zinc-200' : 'bg-white border-blue-100 text-zinc-800'} disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <option value={15}>Every 15 Seconds (Demo / Testing)</option>
                    <option value={1800}>Every 30 Minutes</option>
                    <option value={3600}>Every 1 Hour (Standard)</option>
                    <option value={7200}>Every 2 Hours (Active)</option>
                    <option value={14400}>Every 4 Hours</option>
                  </select>
                </div>

                <div className="space-y-1.5 text-left">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-zinc-500 block">Alert Channels</span>
                  
                  {/* Channels grid */}
                  <div className="grid grid-cols-1 gap-1.5 font-bold">
                    <button
                      type="button"
                      disabled={!remindersEnabled}
                      onClick={() => setReminderChime(!reminderChime)}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between text-left transition-all ${
                        reminderChime && remindersEnabled
                          ? 'border-blue-500 bg-blue-500/10 text-blue-505' 
                          : 'border-zinc-200 dark:border-zinc-800 opacity-60 text-zinc-500'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Volume2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Play In-App Water Drop Chime</span>
                      </span>
                      {reminderChime && remindersEnabled && <Check className="w-3.5 h-3.5 text-blue-505" />}
                    </button>

                    <button
                      type="button"
                      disabled={!remindersEnabled}
                      onClick={requestPushConsent}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between text-left transition-all ${
                        reminderPush && remindersEnabled
                          ? 'border-blue-500 bg-blue-500/10 text-blue-505' 
                          : 'border-zinc-200 dark:border-zinc-800 opacity-60 text-zinc-500'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Bell className="w-3.5 h-3.5 shrink-0" />
                        <span>System push desktop notification</span>
                      </span>
                      {reminderPush && remindersEnabled && <Check className="w-3.5 h-3.5 text-blue-505" />}
                    </button>

                    <button
                      type="button"
                      disabled={!remindersEnabled}
                      onClick={() => setReminderEmail(!reminderEmail)}
                      className={`px-3 py-2 rounded-xl border flex items-center justify-between text-left transition-all ${
                        reminderEmail && remindersEnabled
                          ? 'border-blue-500 bg-blue-500/10 text-blue-505' 
                          : 'border-zinc-200 dark:border-zinc-800 opacity-60 text-zinc-500'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-wrap">
                        <Mail className="w-3.5 h-3.5 shrink-0" />
                        <span>Send reminder via simulated Email</span>
                      </span>
                      {reminderEmail && remindersEnabled && <Check className="w-3.5 h-3.5 text-blue-505" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Test and Save triggers */}
              <div className="flex gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-805">
                <button
                  type="button"
                  onClick={() => triggerReminderPipeline(true)}
                  disabled={isSendingReminderApi}
                  className={`flex-1 py-2.5 rounded-xl text-[11px] font-extrabold border transition-all flex items-center justify-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/25`}
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>{isSendingReminderApi ? "Sending..." : "⚡ Test Alert"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveReminderSettings}
                  className="flex-1 py-2.5 rounded-xl text-[11px] font-extrabold bg-blue-500 hover:bg-blue-600 text-white shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Save Config</span>
                </button>
              </div>

              {/* Mini dispatch logs */}
              {reminderLogs.length > 0 && (
                <div className="border-t border-zinc-200 dark:border-zinc-800/40 pt-2 text-left">
                  <div className="text-[9px] text-zinc-500 font-mono flex justify-between items-center mb-1">
                    <span>REMINDER LOGS (LAST 3):</span>
                    {lastFiredTime && <span>Last: {lastFiredTime}</span>}
                  </div>
                  <div className="space-y-1 max-h-[50px] overflow-y-auto pr-1">
                    {reminderLogs.slice(0, 3).map((log) => (
                      <div key={log.id} className="text-[9px] font-mono flex justify-between tracking-tight items-center bg-zinc-500/5 px-2 py-0.5 rounded">
                        <span className="text-zinc-600 dark:text-zinc-400">{log.time} - {log.channel}</span>
                        <span className={log.status === 'sent' ? 'text-emerald-500' : 'text-red-500 font-bold'}>
                          {log.status === 'sent' ? 'SUCCESS' : 'FAILED'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Bento Box 4: NutriPlan AI Insights (Contrasting emerald-green/teal main bento banner) */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={`col-span-12 md:col-span-6 lg:col-span-8 p-6 sm:p-8 rounded-3xl flex flex-col justify-between transition-all hover:scale-[1.005] duration-300 ${dark ? 'bg-gradient-to-tr from-emerald-650 to-teal-650' : 'bg-gradient-to-tr from-emerald-600 to-teal-500'} text-white shadow-lg shadow-emerald-500/10 border-none`}
        >
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <Compass className="w-5 h-5 text-emerald-100" />
              <h3 className="font-extrabold text-base tracking-tight text-white">NutriPlan AI Insights</h3>
            </div>
            {profile.weeklyPlan ? (
              <ul className="space-y-3.5 text-xs text-white/90 leading-relaxed font-medium">
                {(profile as any).aiInsights?.slice(0, 3).map((insight: string, idx: number) => (
                  <li key={idx} className="flex gap-2">
                     <span className="text-teal-200 mt-0.5">✦</span>
                     <span>{insight}</span>
                  </li>
                )) || [
                  `Maintain your calculated water target of ${calcs.waterRecommendation}L to offset physical cellular respiration during daily active sessions.`,
                  `Your macronutrient ratio supports lean metrics. Avoid high preservative carbohydrates.`,
                  `Ensure you eat regular snacks to keep insulin spikes steady and prevent muscle breakdown.`
                ].map((insight: string, idx: number) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-teal-200 mt-0.5">✦</span>
                    <span>{insight}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center py-6">
                <p className="text-xs text-emerald-100 mb-4 font-medium">AI Meal plan not initialized. Generate your first plan to load insights.</p>
                <button
                  onClick={onGeneratePlan}
                  disabled={isAiGenerating}
                  className="px-5 py-2.5 bg-white text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-extrabold transition-all shadow-sm"
                >
                  Create Plan Today
                </button>
              </div>
            )}
          </div>
          {profile.weeklyPlan && (
            <div className="pt-4 border-t border-white/10 mt-4 flex justify-between items-center text-[10px] font-mono tracking-wider uppercase text-emerald-100 font-bold opacity-80">
              <span>Bio-Nutrition Model</span>
              <span>100% Calibrated</span>
            </div>
          )}
        </motion.div>

        {/* Bento Box 5: Recharts Multiplier Bar Chart (Spans full 12 columns for maximum legibility and visual grandeur) */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className={`col-span-12 p-6 sm:p-8 rounded-3xl border flex flex-col justify-between transition-all hover:shadow-md duration-300 ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm`}
        >
          <div>
            <h4 className="font-extrabold text-base tracking-tight mb-2">Total Energy Multipliers vs Biological Needs</h4>
            <p className={`text-xs mb-4 ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Visual comparison of your target baselines against today's custom consumed logs</p>
          </div>
          <div className="h-64 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trackerGaugeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke={dark ? "#71717a" : "#94a3b8"} fontSize={11} tickLine={false} />
                <YAxis stroke={dark ? "#71717a" : "#94a3b8"} fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: dark ? '#18181b' : '#ffffff', border: 'none', borderRadius: '12px', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Target" fill="#10b981" radius={[4, 4, 0, 0]} opacity={0.3} />
                <Bar dataKey="Consumed" fill="#34d399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

      </div>


      {/* SECTION 3: Premium Food Item Logging Panel */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className={`p-6 sm:p-8 rounded-3xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm`}
      >
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="font-extrabold text-base mb-1">MyFitnessPal-Style Food Diary</h3>
            <p className={`text-xs ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Manually log meals to track physical daily intake curves</p>
          </div>
          <Clock className="w-5 h-5 text-indigo-500 animate-pulse" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Custom entry form */}
          <div className="lg:col-span-1 border-r border-emerald-500/10 pr-0 lg:pr-6 space-y-4">
            <h4 className="font-bold text-xs uppercase text-zinc-500 tracking-wider">Log Custom Food</h4>
            <form onSubmit={handleAddFoodLog} className="space-y-4 text-xs font-semibold">
              <div className="flex flex-col space-y-1">
                <span>Food Item Name</span>
                <input
                  type="text"
                  value={customFoodName}
                  onChange={(e) => setCustomFoodName(e.target.value)}
                  placeholder="e.g. Scrambled eggs, protein bar"
                  className={`p-2.5 rounded-lg border focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col space-y-1">
                  <span>Meal Slot</span>
                  <select
                    value={selectedMealLog}
                    onChange={(e) => setSelectedMealLog(e.target.value)}
                    className={`p-2.5 rounded-lg border focus:outline-none ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-300' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="morningSnack">Morning Snack</option>
                    <option value="lunch">Lunch</option>
                    <option value="afternoonSnack">Afternoon Snack</option>
                    <option value="dinner">Dinner</option>
                  </select>
                </div>
                
                <div className="flex flex-col space-y-1">
                  <span>Protein (g)</span>
                  <input
                    type="number"
                    value={customProt || ""}
                    onChange={(e) => setCustomProt(parseInt(e.target.value) || 0)}
                    className={`p-2.5 rounded-lg border text-center ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col space-y-1">
                  <span>Carbohydrates (g)</span>
                  <input
                    type="number"
                    value={customCarb || ""}
                    onChange={(e) => setCustomCarb(parseInt(e.target.value) || 0)}
                    className={`p-2.5 rounded-lg border text-center ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
                
                <div className="flex flex-col space-y-1">
                  <span>Fats (g)</span>
                  <input
                    type="number"
                    value={customFat || ""}
                    onChange={(e) => setCustomFat(parseInt(e.target.value) || 0)}
                    className={`p-2.5 rounded-lg border text-center ${dark ? 'bg-zinc-950 border-zinc-800' : 'bg-slate-50 border-slate-200'}`}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold rounded-xl transition-all flex items-center justify-center space-x-1"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Log to Dashboard</span>
              </button>
            </form>
          </div>

          {/* Current log summary */}
          <div className="lg:col-span-2 space-y-4">
            <h4 className="font-bold text-xs uppercase text-zinc-500 tracking-wider">Today's Log Entries</h4>
            
            <div className="space-y-3 max-h-72 overflow-y-auto pr-2">
              {['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'].map((mealName) => {
                const items = dailyLogs[mealName] || [];
                return (
                  <div key={mealName} className={`p-3 rounded-xl border ${dark ? 'bg-zinc-950/40 border-zinc-850' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex justify-between items-center mb-1.5 border-b border-zinc-800/10 pb-1">
                      <span className="text-xs font-extrabold capitalize text-emerald-500">{mealName.replace(/([A-Z])/g, ' $1')}</span>
                      <span className="text-[10px] font-mono font-bold text-zinc-500">
                        Total Match: {items.reduce((acc, current) => acc + current.calories, 0)} kcal
                      </span>
                    </div>

                    {items.length === 0 ? (
                      <p className={`text-[10px] ${dark ? 'text-zinc-600' : 'text-slate-400'} italic`}>No items logged yet.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {items.map((item) => (
                          <div key={item.id} className="flex justify-between items-center text-xs">
                            <span className="font-medium text-zinc-300 shrink">{item.name}</span>
                            <div className="flex items-center space-x-3 text-[11px] font-mono shrink-0">
                              <span className="text-zinc-500">({item.calories} kcal)</span>
                              <span className="hidden sm:inline text-zinc-500">P: {item.protein}g / C: {item.carbs}g / F: {item.fats}g</span>
                              <button
                                onClick={() => handleRemoveLog(mealName, item.id)}
                                className="text-red-400 hover:text-red-500 p-1 rounded"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>

      {showBmiModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in" onClick={() => setShowBmiModal(false)}>
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`w-full max-w-md p-6 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden ${dark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-slate-200 text-slate-900'}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-[10px] uppercase font-mono font-black tracking-widest text-emerald-500 block mb-1">Clinical Insight</span>
                <h3 className="text-xl font-black tracking-tight">BMI Classification</h3>
              </div>
              <button
                onClick={() => setShowBmiModal(false)}
                className={`p-1.5 rounded-xl hover:bg-emerald-500/10 transition-all ${dark ? 'text-zinc-500 hover:text-zinc-300' : 'text-slate-400 hover:text-slate-600'}`}
              >
                ✕
              </button>
            </div>

            {/* Current Score Info Box */}
            <div className={`p-4 rounded-2xl mb-6 flex items-center justify-between ${dark ? 'bg-zinc-950' : 'bg-slate-50'}`}>
              <div>
                <p className={`text-[10px] font-mono uppercase tracking-wider ${dark ? 'text-zinc-400' : 'text-slate-400'}`}>Your BMI Score</p>
                <p className="text-3xl font-black text-emerald-500 mt-1">{calcs.bmi}</p>
              </div>
              <div className="text-right">
                <p className={`text-[10px] font-mono uppercase tracking-wider ${dark ? 'text-zinc-400' : 'text-slate-400'}`}>Determined Status</p>
                <div className="mt-1 flex items-center gap-1.5 justify-end">
                  <span className="bg-emerald-500 h-2 w-2 rounded-full animate-pulse" />
                  <span className="font-extrabold text-sm">{calcs.bmiStatus}</span>
                </div>
              </div>
            </div>

            {/* Explanations Section */}
            <div className="space-y-4 text-xs leading-relaxed">
              {calcs.bmiStatus === 'Underweight' && (
                <>
                  <p className={dark ? 'text-zinc-300' : 'text-slate-600'}>
                    A Body Mass Index below <strong className="text-emerald-550 dark:text-emerald-400 font-bold">18.5</strong> suggests that your weight is lower than optimal for your height. This can sometimes indicate nutrient deficits or reduced lean body tissue.
                  </p>
                  <div className={`p-4 rounded-xl border ${dark ? 'border-zinc-800 bg-zinc-950/20' : 'border-slate-100 bg-emerald-50/20'}`}>
                    <span className="font-bold text-emerald-500 block mb-1">Clinical Guidance:</span>
                    <span className={dark ? 'text-zinc-400' : 'text-slate-500'}>
                      Aim for a progressive caloric surplus emphasizing high-quality lean proteins, complex carbohydrates, and nutrient-dense healthy fats (such as nuts, avocados, and cold-pressed olive oils) to support robust target tissue reconstruction and physical cellular energy.
                    </span>
                  </div>
                </>
              )}

              {calcs.bmiStatus === 'Normal weight' && (
                <>
                  <p className={dark ? 'text-zinc-300' : 'text-slate-600'}>
                    A BMI between <strong className="text-emerald-550 dark:text-emerald-400 font-bold">18.5 and 24.9</strong> is classified under the optimal weight range, demonstrating an ideal physiological weight-to-height ratio.
                  </p>
                  <div className={`p-4 rounded-xl border ${dark ? 'border-zinc-800 bg-zinc-950/20' : 'border-slate-100 bg-emerald-50/20'}`}>
                    <span className="font-bold text-emerald-500 block mb-1">Clinical Guidance:</span>
                    <span className={dark ? 'text-zinc-400' : 'text-slate-500'}>
                      Maintain your biological equilibrium by keeping your total nutrient levels balanced, tracking active metabolic outputs (such as TDEE/BMR), drinking at least {calcs.waterRecommendation} liters of pure water daily, and integrating active core physical exercise regularly.
                    </span>
                  </div>
                </>
              )}

              {calcs.bmiStatus === 'Overweight' && (
                <>
                  <p className={dark ? 'text-zinc-300' : 'text-slate-600'}>
                    A BMI between <strong className="text-emerald-555 dark:text-emerald-400 font-bold">25.0 and 29.9</strong> indicates that your weight is slightly higher than the recommended baseline for your height, which can increase systemic metabolic work.
                  </p>
                  <div className={`p-4 rounded-xl border ${dark ? 'border-zinc-800 bg-zinc-950/20' : 'border-slate-100 bg-emerald-50/20'}`}>
                    <span className="font-bold text-emerald-500 block mb-1">Clinical Guidance:</span>
                    <span className={dark ? 'text-zinc-400' : 'text-slate-500'}>
                      A structured mild caloric deficit (such as 300-500 kcal below your TDEE) is ideal for targeting steady lipid reserves. Prioritize elevated dietary protein to guard lean body tissues while monitoring total carbohydrates and healthy oils.
                    </span>
                  </div>
                </>
              )}

              {calcs.bmiStatus === 'Obese' && (
                <>
                  <p className={dark ? 'text-zinc-300' : 'text-slate-600'}>
                    A BMI of <strong className="text-emerald-550 dark:text-emerald-400 font-bold">30.0 or higher</strong> is classified as obese. This can place extra mechanical strain on joints and increase cardiometabolic risk profiles.
                  </p>
                  <div className={`p-4 rounded-xl border ${dark ? 'border-zinc-800 bg-zinc-950/20' : 'border-slate-100 bg-emerald-50/20'}`}>
                    <span className="font-bold text-emerald-500 block mb-1">Clinical Guidance:</span>
                    <span className={dark ? 'text-zinc-450' : 'text-slate-500'}>
                      Working with a clinical doctor or registered dietitian is highly recommended. Structure a long-term nutritional program built around highly consistent water intake, high-fiber complexes, and an ongoing safe deficit to stabilize blood sugars and recover joint mobility.
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Standard Scale Guide */}
            <div className="mt-6 pt-4 border-t border-zinc-800/10">
              <span className={`text-[10px] uppercase font-mono font-bold block mb-2 ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Reference Scale:</span>
              <div className="grid grid-cols-4 gap-1 text-[9px] font-mono font-bold text-center">
                <div className={`p-1.5 rounded ${calcs.bmiStatus === 'Underweight' ? 'bg-blue-500 text-white font-black' : dark ? 'bg-zinc-950 text-zinc-500' : 'bg-slate-100 text-slate-500'}`}>
                  &lt;18.5
                  <span className="block text-[8px] font-sans font-semibold">Under</span>
                </div>
                <div className={`p-1.5 rounded ${calcs.bmiStatus === 'Normal weight' ? 'bg-emerald-500 text-white font-black' : dark ? 'bg-zinc-950 text-zinc-500' : 'bg-slate-100 text-slate-500'}`}>
                  18.5-24.9
                  <span className="block text-[8px] font-sans font-semibold">Normal</span>
                </div>
                <div className={`p-1.5 rounded ${calcs.bmiStatus === 'Overweight' ? 'bg-orange-500 text-white font-black' : dark ? 'bg-zinc-950 text-zinc-500' : 'bg-slate-100 text-slate-500'}`}>
                  25.0-29.9
                  <span className="block text-[8px] font-sans font-semibold">Over</span>
                </div>
                <div className={`p-1.5 rounded ${calcs.bmiStatus === 'Obese' ? 'bg-red-500 text-white font-black' : dark ? 'bg-zinc-950 text-zinc-500' : 'bg-slate-100 text-slate-500'}`}>
                  &ge;30.0
                  <span className="block text-[8px] font-sans font-semibold">Obese</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowBmiModal(false)}
              className="mt-6 w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black rounded-xl transition-all shadow-md shadow-emerald-500/10 cursor-pointer"
            >
              Understand & Acknowledge
            </button>
          </motion.div>
        </div>
      )}

      {/* Dynamic Simulated Email Inbox Notification Showcase */}
      {previewEmail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            className={`w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border ${dark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-slate-100 text-zinc-805'}`}
          >
            {/* Header */}
            <div className={`px-6 py-4 flex justify-between items-center border-b ${dark ? 'border-zinc-800 bg-zinc-950/40' : 'border-slate-100 bg-slate-50'}`}>
              <div className="flex items-center space-x-2.5 text-blue-500">
                <Mail className="w-5 h-5 text-blue-500 animate-pulse" />
                <div className="text-left">
                  <h4 className="font-extrabold text-sm tracking-tight text-blue-600 dark:text-sky-400">Simulated Email Transport Agent</h4>
                  <p className="text-[10px] text-zinc-500 font-mono block">MOCK SMTP RELAY DISPATCH PREVIEW</p>
                </div>
              </div>
              <button
                onClick={() => setPreviewEmail(null)}
                className={`p-1.5 rounded-lg transition-all ${dark ? 'hover:bg-zinc-850 text-zinc-400' : 'hover:bg-slate-200 text-zinc-500'}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Email Metadata */}
            <div className="p-4 px-6 border-b border-zinc-200 dark:border-zinc-800/40 text-[11px] space-y-1 bg-zinc-500/5 font-medium text-zinc-500 text-left">
              <div><strong className="text-zinc-600 dark:text-zinc-400 font-bold">Mail Recipient:</strong> {previewEmail.to}</div>
              <div><strong className="text-zinc-600 dark:text-zinc-400 font-bold">Subject Line:</strong> {previewEmail.subject}</div>
              <div className="flex justify-between items-center text-[9px] font-mono mt-1.5 pt-1.5 border-t border-dashed border-zinc-200 dark:border-zinc-805">
                <span>GATEWAY: localhost:3000 {"->"} SMTP OUTBOUND</span>
                <span>STATUS: DELIVERED (SUCCESS)</span>
              </div>
            </div>

            {/* Email Render Box */}
            <div className="p-6 overflow-y-auto max-h-[380px] bg-slate-100 dark:bg-zinc-950/70">
              <div 
                dangerouslySetInnerHTML={{ __html: previewEmail.bodyHtml }} 
                className="rounded-xl overflow-hidden shadow-inner bg-white text-zinc-805 text-left"
              />
            </div>

            {/* Sticky Foot */}
            <div className={`px-6 py-4 flex justify-between gap-3 border-t ${dark ? 'border-zinc-800 bg-zinc-950/20' : 'border-slate-105 bg-slate-50'}`}>
              <span className="text-[9px] text-zinc-500 font-mono self-center">
                Check terminal console stdout logs for details!
              </span>
              <button
                type="button"
                onClick={() => setPreviewEmail(null)}
                className="px-5 py-2 rounded-xl text-xs font-black bg-blue-500 hover:bg-blue-600 text-white transition-all shadow-md shadow-blue-500/20"
              >
                Dismiss Preview
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
