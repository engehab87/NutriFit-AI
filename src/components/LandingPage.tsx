import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Flame, Sparkles, Scale, Apple, ShieldCheck, ArrowRight, Activity, Calendar, Droplets, BookOpen, UserCheck, MessageSquare, Plus, Minus, Info, Heart, Send, MessageCircle, Phone, Video, CheckCheck, MoreHorizontal } from 'lucide-react';
import { calculateNutrition } from '../utils/nutritionCalculations';

interface LandingPageProps {
  onNavigate: (view: 'login' | 'registration') => void;
  dark: boolean;
  toggleDark: () => void;
  lang: 'en' | 'ar';
  onChangeLang: (l: 'en' | 'ar') => void;
}

const landingTranslations = {
  en: {
    secureSignIn: "Secure Sign-In",
    createProfile: "Create Profile",
    aiWellness: "AI Wellness Assistant",
    heroTitle: "The Scientific Way to Meet Your Fitness Targets",
    heroDesc: "Instantly compute BMR, TDEE, and exact daily macronutrient curves. Get custom, chef-grade 7-day meal plans aligned with your favorite lifestyle and food restrictions.",
    establishAccount: "Establish Account & Onboard",
    exploreCapabilities: "Explore Capabilities",
    liveCalibrator: "Live Instant Calibrator",
    sliderNotice: "⚡ ADJUST THE QUANTUM SLIDERS BELOW TO SCORE METRICS INSTANTLY",
    testAnyway: "No Sign Up? Test It Anyway!",
    sandboxNotice: "We appreciate your time. Play with our live metabolic model. Observe the dynamic macro percentages shifting in real-time.",
    weightBaseline: "Weight Baseline",
    physicalHeight: "Physical Height",
    targetAge: "Target Age",
    biologicalCore: "Biological Core",
    maleVector: "Male Vector",
    femaleVector: "Female Vector",
    primaryTarget: "Primary Target Milestone",
    weeklyLoad: "Weekly Metabolic Load (Activity)",
    preferredDiet: "Preferred Diet Formulation Type",
    computedTarget: "Computed Target Intake",
    dailyProtein: "⚡ Daily Protein Targets",
    carbAllocation: "🌾 Carbohydrate Allocation",
    lipidFats: "🥑 Lipid / Healthy Fats",
    hydrationBaseline: "Hydration Baseline",
    compileLog: "🔥 Compile My 7-Day Meal Plan With These Custom values",
    yearsCore: "years",
    litersDay: "Liters / Day",
    featuresTitle: "Every Metric Tracked, Curated with AI",
    featuresDesc: "A bespoke stack of physiological calculators and recipes to make nutritional accountability second nature."
  },
  ar: {
    secureSignIn: "تسجيل الدخول الآمن",
    createProfile: "أنشئ ملفاً شخصياً",
    aiWellness: "مساعد العافية بالذكاء الاصطناعي",
    heroTitle: "الطريقة العلمية والمثبتة لتحقيق أهدافك اللياقية",
    heroDesc: "احسب فوراً معدل الأيض الأساسي (BMR)، السعرات الحرارية اليومية (TDEE)، ونسب المغذيات الكبرى. احصل على خطط وجبات مخصصة لمدة 7 أيام متوافقة تماماً مع أسلوب حياتك ومحاذيرك الغذائية.",
    establishAccount: "أنشئ حسابك وابدأ التقييم البدني",
    exploreCapabilities: "استكشف المزايا والوظائف",
    liveCalibrator: "حاسبة التقييم الحي الفوري",
    sliderNotice: "⚡ عدّل مؤشرات القياس الدقيقة بالأسفل لحساب أرقامك مباشرة",
    testAnyway: "بدون تسجيل؟ جرب الحاسبة فوراً!",
    sandboxNotice: "نحن نقدر وقتك الثمين جداً. تلاعب بنموذج الأيض التفاعلي لترى نسب المغذيات تتغير في نفس اللحظة تلقائياً.",
    weightBaseline: "الوزن المستهدف (كجم)",
    physicalHeight: "الطول الفعلي (سم)",
    targetAge: "العمر المستهدف",
    biologicalCore: "الجنس البيولوجي",
    maleVector: "ذكر",
    femaleVector: "أنثى",
    primaryTarget: "الهدف اللياقي الأساسي للمرحلة",
    weeklyLoad: "المجهود ومعدل النشاط البدني الأسبوعي",
    preferredDiet: "نوع وجودة النظام الغذائي المفضل",
    computedTarget: "إجمالي السعرات المستهدفة يومياً",
    dailyProtein: "⚡ بروتين مستهدف يومياً",
    carbAllocation: "🌾 مخصص كربوهيدرات يومية",
    lipidFats: "🥑 دهون صحية مستهدفة",
    hydrationBaseline: "الحد الأدنى لترطيب المياه",
    compileLog: "🔥 صمم وجبات الـ 7 أيام ببياناتي المخصصة هذه",
    yearsCore: "عاماً",
    litersDay: "لتر / يوم",
    featuresTitle: "كل مؤشر وتحليل تحت المجهر مع الذكاء الاصطناعي",
    featuresDesc: "مجموعة أدوات فسيولوجية مخصصة وحاسبات تغذية متطورة لتصبح المتابعة الصحية جزءاً من حياتك اليومية بيسر."
  }
};

export default function LandingPage({ onNavigate, dark, toggleDark, lang, onChangeLang }: LandingPageProps) {
  // Sandbox state inputs for energetic, high-conversion guest exploration
  const [trialWeight, setTrialWeight] = useState<number>(76);
  const [trialHeight, setTrialHeight] = useState<number>(176);
  const [trialAge, setTrialAge] = useState<number>(27);
  const [trialGender, setTrialGender] = useState<'male' | 'female'>('male');
  const [trialGoal, setTrialGoal] = useState<'weight-loss' | 'weight-maintenance' | 'muscle-gain' | 'fat-loss'>('weight-maintenance');
  const [trialActivity, setTrialActivity] = useState<'sedentary' | 'lightly-active' | 'moderately-active' | 'very-active' | 'athlete'>('moderately-active');
  const [trialPreference, setTrialPreference] = useState<'standard' | 'keto' | 'low-carb' | 'vegetarian' | 'vegan' | 'mediterranean'>('standard');

  const liveCalcs = calculateNutrition({
    name: "Sandbox Trial",
    age: trialAge,
    gender: trialGender,
    height: trialHeight,
    heightUnit: 'cm',
    heightFt: 5,
    heightIn: 8,
    weight: trialWeight,
    weightUnit: 'kg',
    activityLevel: trialActivity,
    goal: trialGoal,
    dietaryPreference: trialPreference,
    allergies: [],
    customAllergies: ''
  });

  const features = [
    {
      icon: <Sparkles className="w-5 h-5 text-indigo-500" />,
      title: "AI-Powered Generation",
      description: "Generates tailored meal structures using Gemini 3.5 deep-context medical-nutrition matching."
    },
    {
      icon: <Flame className="w-5 h-5 text-orange-500" />,
      title: "Precision Calorie Scoring",
      description: "Automatically scores your personal Mifflin-St Jeor metabolic formulas and macronutrient distributions."
    },
    {
      icon: <Apple className="w-5 h-5 text-emerald-500" />,
      title: "Allergy Smart Shield",
      description: "Applies deep allergen exclusions for dairy, nuts, shellfish, and custom dietary restrictions."
    },
    {
      icon: <Droplets className="w-5 h-5 text-blue-500" />,
      title: "Smart Water Log",
      description: "Recommends custom cellular hydration goals matched to your physical weight and activity multipliers."
    },
    {
      icon: <Calendar className="w-5 h-5 text-pink-500" />,
      title: "Continuous 7-Day Variety",
      description: "Full week calendars detailing high-density portion ingredients to ward off dietary decision fatigue."
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-teal-500" />,
      title: "Local State Vault",
      description: "Save, manage, print, or download meal plans locally with continuous state synchronization."
    }
  ];

  const faqs = [
    {
      q: "How does NutriPlan AI compute my target caloric needs?",
      a: "We deploy the clinically-proven Mifflin-St Jeor equation, multiplying your Basal Metabolic Rate (BMR) with the physical activity level triggers. We then safely scale down calories for weight goals or scale up for lean mass gains."
    },
    {
      q: "Can I use NutriPlan AI if I have multiple allergies?",
      a: "Absolutely. Our engine excludes base allergens like gluten, dairy, nuts, and shellfish, and allows you to enter any custom string (like 'soy' or 'egg') which filters meals instantly."
    },
    {
      q: "Does this require a continuous internet connection?",
      a: "No! If our server is disconnected or you lack an API key, our localized clinical fallback planner activates immediately, producing accurate macronutrient meal plans on the fly."
    },
    {
      q: "How does the Shopping List generator compile ingredients?",
      a: "It scans your active 7-day meal plan, aggregates the ingredients, and partitions them into logical sections like Meat, Produce, Grains, and Dairy for painless shopping."
    }
  ];

  const t = landingTranslations[lang];

  return (
    <div className={`min-h-screen ${dark ? 'bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-zinc-900'} transition-colors duration-300`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {/* Premium Header */}
      <header className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">
        <div className="flex items-center space-x-2.5 space-x-reverse">
          <div className="p-2 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-xl text-white shadow-md shadow-emerald-500/10">
            <Activity className="w-6 h-6" />
          </div>
          <span className="font-sans font-extrabold text-xl tracking-tight bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
            NutriPlan AI
          </span>
        </div>
        <div className="flex items-center space-x-4 space-x-reverse">
          {/* Language Switcher */}
          <button
            onClick={() => onChangeLang(lang === 'en' ? 'ar' : 'en')}
            className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-xs font-bold transition-all ${
              dark 
                ? 'bg-zinc-900 border-zinc-805 text-emerald-400 hover:text-emerald-300' 
                : 'bg-white border-slate-205 text-emerald-600 hover:text-emerald-700'
            }`}
          >
            <span>🌐</span>
            <span>{lang === 'en' ? 'العربية' : 'English'}</span>
          </button>

          <button
            onClick={toggleDark}
            className={`p-2 rounded-xl transition-all border ${dark ? 'bg-zinc-900 border-zinc-800 text-yellow-400 hover:bg-zinc-800' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100'}`}
            title="Toggle Theme"
          >
            {dark ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m12.728 0l-.707-.707M6.343 6.343l-.707-.707m2.828 9.9a5 5 0 117.072 0l-7.072-7.072z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
          <button
            onClick={() => onNavigate('login')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              dark ? 'bg-zinc-900 border border-zinc-805 text-zinc-300 hover:bg-zinc-800' : 'bg-white border border-slate-205 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.secureSignIn}
          </button>
          <button
            onClick={() => onNavigate('registration')}
            className="px-4.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-extrabold transition-all shadow-md hover:shadow-emerald-500/20"
          >
            {t.createProfile}
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-6 pt-16 pb-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl mx-auto"
        >
          <div className="inline-flex items-center space-x-1.5 space-x-reverse px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-xs font-semibold uppercase tracking-wider mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.aiWellness}</span>
          </div>
          
          <h1 className="font-sans font-extrabold text-4xl sm:text-6xl tracking-tight leading-none mb-6">
            {lang === 'ar' ? (
              <>
                {t.heroTitle.split('تحقيق')[0]}
                <span className="bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
                  تحقيق أهدافك اللياقية
                </span>
                {t.heroTitle.split('تحقيق')[1] || ''}
              </>
            ) : (
              <>
                The Scientific Way to Meet Your{" "}
                <span className="bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
                  Fitness Targets
                </span>
              </>
            )}
          </h1>
          
          <p className={`text-base sm:text-lg ${dark ? 'text-zinc-400' : 'text-slate-600'} leading-relaxed max-w-2xl mx-auto mb-10`}>
            {t.heroDesc}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => onNavigate('registration')}
              className="w-full sm:w-auto px-8 py-4 bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-extrabold rounded-2xl transition-all shadow-lg shadow-emerald-400/10 flex items-center justify-center space-x-2 space-x-reverse cursor-pointer animate-pulse"
            >
              <span>{t.establishAccount}</span>
              <ArrowRight className={`w-5 h-5 ${lang === 'ar' ? 'rotate-180' : ''}`} />
            </button>
            <a
              href="#features"
              className={`w-full sm:w-auto px-8 py-4 rounded-2xl font-semibold border transition-all text-center ${dark ? 'border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800 text-zinc-300' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'}`}
            >
              {t.exploreCapabilities}
            </a>
          </div>
        </motion.div>

        {/* Interactive Energetic Sandbox Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="mt-16 max-w-6xl mx-auto relative rounded-3xl overflow-hidden border border-emerald-500/20 shadow-2xl shadow-emerald-500/5"
        >
          {/* Top terminal bar with high-energy blinking badge */}
          <div className={`p-4 ${dark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-200'} border-b flex flex-col sm:flex-row items-center justify-between gap-2.5`}>
            <div className="flex items-center space-x-2 space-x-reverse">
              <div className="flex space-x-1.5 space-x-reverse mr-2">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
              </div>
              <span className={`text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest text-emerald-500 flex items-center gap-1.5 bg-emerald-500/10 px-2.5 py-1 rounded-full`}>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping shrink-0" />
                {t.liveCalibrator}
              </span>
            </div>
            <div className={`text-[10px] sm:text-xs ${dark ? 'text-zinc-400' : 'text-slate-500'} font-semibold font-mono text-center sm:text-right`}>
              {t.sliderNotice}
            </div>
          </div>

          <div className={`p-6 sm:p-10 ${dark ? 'bg-zinc-950/90' : 'bg-slate-100/90'} backdrop-blur-md grid grid-cols-1 lg:grid-cols-12 gap-8 text-left`}>
            
            {/* Left Box: Quantum Sliders & Inputs (7 columns on desktop) */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="text-xl font-black tracking-tight flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-400 animate-pulse" />
                  {t.testAnyway}
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-zinc-400' : 'text-slate-550'}`}>
                  {t.sandboxNotice}
                </p>
              </div>

              {/* Sliders Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                
                {/* Weight Slider */}
                <div className={`p-3.5 rounded-2xl border ${dark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-mono font-black uppercase text-zinc-500">{t.weightBaseline}</label>
                    <span className="text-sm font-extrabold text-emerald-400">{trialWeight.toFixed(1)} kg <span className="text-[10px] font-medium text-zinc-500">({(trialWeight * 2.20462).toFixed(1)} lbs)</span></span>
                  </div>
                  <input
                    type="range"
                    min="45"
                    max="150"
                    step="0.1"
                    value={trialWeight}
                    onChange={(e) => setTrialWeight(Number(e.target.value))}
                    className="w-full accent-emerald-500 bg-zinc-805 h-1.5 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-zinc-600 mt-1">
                    <span>45 kg</span>
                    <span>150 kg</span>
                  </div>
                </div>

                {/* Height Slider */}
                <div className={`p-3.5 rounded-2xl border ${dark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-mono font-black uppercase text-zinc-500">{t.physicalHeight}</label>
                    <span className="text-sm font-extrabold text-emerald-400">
                      {trialHeight} cm <span className="text-[10px] font-medium text-zinc-500">
                        ({Math.floor(trialHeight / 30.48)}' {Math.round((trialHeight / 2.54) % 12)}")
                      </span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min="135"
                    max="215"
                    value={trialHeight}
                    onChange={(e) => setTrialHeight(Number(e.target.value))}
                    className="w-full accent-emerald-500 bg-zinc-805 h-1.5 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-zinc-600 mt-1">
                    <span>135 cm</span>
                    <span>215 cm</span>
                  </div>
                </div>

                {/* Age Input Slider */}
                <div className={`p-3.5 rounded-2xl border ${dark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200'}`}>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-mono font-black uppercase text-zinc-500">{t.targetAge}</label>
                    <span className="text-sm font-extrabold text-emerald-400">{trialAge} {t.yearsCore}</span>
                  </div>
                  <input
                    type="range"
                    min="16"
                    max="80"
                    value={trialAge}
                    onChange={(e) => setTrialAge(Number(e.target.value))}
                    className="w-full accent-emerald-500 bg-zinc-805 h-1.5 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[8px] font-mono text-zinc-600 mt-1">
                    <span>16 yo</span>
                    <span>80 yo</span>
                  </div>
                </div>

                {/* Biological Gender Toggle */}
                <div className={`p-3.5 rounded-2xl border ${dark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200'} flex flex-col justify-between`}>
                  <label className="text-[10px] font-mono font-black uppercase text-zinc-500 mb-1">{t.biologicalCore}</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTrialGender('male')}
                      className={`py-1.5 rounded-xl text-xs font-bold transition-all ${
                        trialGender === 'male'
                          ? 'bg-emerald-500 text-white'
                          : dark ? 'bg-zinc-950 text-zinc-400 border border-zinc-850' : 'bg-slate-50 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {t.maleVector}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrialGender('female')}
                      className={`py-1.5 rounded-xl text-xs font-bold transition-all ${
                        trialGender === 'female'
                          ? 'bg-emerald-500 text-white'
                          : dark ? 'bg-zinc-950 text-zinc-400 border border-zinc-850' : 'bg-slate-50 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {t.femaleVector}
                    </button>
                  </div>
                </div>

              </div>

              {/* Goal Pills (Full Width) */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-black uppercase text-zinc-500 block">{t.primaryTarget}</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { val: 'weight-loss', lbl: lang === 'ar' ? 'خسارة وزن' : 'CalDef (Loss)' },
                    { val: 'fat-loss', lbl: lang === 'ar' ? 'حرق دهون' : 'Lipid Reduct' },
                    { val: 'weight-maintenance', lbl: lang === 'ar' ? 'تثبيت وزن' : 'Equilibrium' },
                    { val: 'muscle-gain', lbl: lang === 'ar' ? 'بناء عضل' : 'Muscle Build' }
                  ].map((goalItem) => (
                    <button
                      key={goalItem.val}
                      onClick={() => setTrialGoal(goalItem.val as any)}
                      className={`py-2 px-1 rounded-xl text-[11px] font-extrabold transition-all border ${
                        trialGoal === goalItem.val
                          ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white border-emerald-500 shadow-md'
                          : dark
                            ? 'bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                      }`}
                    >
                      {goalItem.lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Multiplier Grid */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-black uppercase text-zinc-500 block">{t.weeklyLoad}</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { val: 'sedentary', lbl: lang === 'ar' ? 'خامل' : 'Sedentary' },
                    { val: 'lightly-active', lbl: lang === 'ar' ? 'خفيف' : 'Light' },
                    { val: 'moderately-active', lbl: lang === 'ar' ? 'متوسط' : 'Moderate' },
                    { val: 'very-active', lbl: lang === 'ar' ? 'عالي' : 'Very Active' },
                    { val: 'athlete', lbl: lang === 'ar' ? 'رياضي' : 'Athlete' }
                  ].map((actItem) => (
                    <button
                      key={actItem.val}
                      onClick={() => setTrialActivity(actItem.val as any)}
                      className={`py-1.5 px-0.5 rounded-xl text-[10px] font-bold transition-all border leading-tight ${
                        trialActivity === actItem.val
                          ? 'border-emerald-400 bg-emerald-500/10 text-emerald-400'
                          : dark
                            ? 'bg-zinc-900/30 border-zinc-850 text-zinc-520 hover:text-zinc-300'
                            : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      {actItem.lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Diet Option Toggle layout */}
              <div className="space-y-2">
                <label className="text-[10px] font-mono font-black uppercase text-zinc-500 block font-bold">{t.preferredDiet}</label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { val: 'standard', lbl: lang === 'ar' ? 'عادي' : 'Standard' },
                    { val: 'keto', lbl: lang === 'ar' ? 'كيتو' : 'Keto' },
                    { val: 'low-carb', lbl: lang === 'ar' ? 'لوكارب' : 'Low Carb' },
                    { val: 'mediterranean', lbl: lang === 'ar' ? 'متوسطي' : 'Med Diet' },
                    { val: 'vegetarian', lbl: lang === 'ar' ? 'نباتي' : 'Veg' },
                    { val: 'vegan', lbl: lang === 'ar' ? 'نباتي صرف' : 'Vegan' }
                  ].map((dietItem) => (
                    <button
                      key={dietItem.val}
                      onClick={() => setTrialPreference(dietItem.val as any)}
                      className={`py-1 rounded-lg text-[9.5px] font-mono font-extrabold transition-all border ${
                        trialPreference === dietItem.val
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : dark
                            ? 'bg-zinc-950 border-zinc-850 text-zinc-400 hover:text-zinc-200'
                            : 'bg-slate-50 border-slate-205 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {dietItem.lbl}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Box: Live Formula Outputs (5 columns on desktop) */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              
              <div className={`p-6 rounded-3xl border ${
                dark ? 'bg-zinc-900/60 border-zinc-800/80 shadow-inner' : 'bg-white border-slate-250 shadow-sm'
              } space-y-6 flex-1 flex flex-col justify-between`}>
                
                {/* Result Calorie Block */}
                <div className="text-center relative py-4">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-500 font-extrabold block mb-1">{t.computedTarget}</span>
                  <div className="text-4xl sm:text-5xl font-black text-emerald-400 tracking-tight animate-pulse">
                    {liveCalcs.targetCalories} <span className="text-lg font-bold text-zinc-500">kcal</span>
                  </div>
                  <p className={`text-[10.5px] mt-2 font-mono ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>
                    Active BMR: <span className="font-bold text-zinc-300 dark:text-zinc-300">{liveCalcs.bmr} kcal</span> • Estimated Outgo (TDEE): <span className="font-bold text-zinc-300">{liveCalcs.tdee}</span>
                  </p>
                </div>

                {/* Macrometers visualization container */}
                <div className="space-y-4.5 pt-4 border-t border-dashed border-zinc-200/10 dark:border-zinc-800/60">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono font-black uppercase text-zinc-400 tracking-wider">Estimated Micronutrient Curves</span>
                    <span className="text-[9px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-400 uppercase font-black rounded">Computed Live</span>
                  </div>

                  {/* Protein */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold font-mono">
                      <span className="text-orange-400">{t.dailyProtein}</span>
                      <span>{liveCalcs.macros.protein}g <span className="text-[10px] font-medium text-zinc-500">({Math.round(liveCalcs.macros.protein * 4)} kcal)</span></span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-850">
                      <motion.div
                        className="h-full bg-orange-400 rounded-full"
                        animate={{ width: `${Math.min(100, (liveCalcs.macros.protein / 200) * 100)}%` }}
                        transition={{ type: "spring", stiffness: 120 }}
                      />
                    </div>
                  </div>

                  {/* Carbs */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold font-mono">
                      <span className="text-indigo-400">{t.carbAllocation}</span>
                      <span>{liveCalcs.macros.carbs}g <span className="text-[10px] font-medium text-zinc-500">({Math.round(liveCalcs.macros.carbs * 4)} kcal)</span></span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-850">
                      <motion.div
                        className="h-full bg-indigo-400 rounded-full"
                        animate={{ width: `${Math.min(100, (liveCalcs.macros.carbs / 350) * 100)}%` }}
                        transition={{ type: "spring", stiffness: 120 }}
                      />
                    </div>
                  </div>

                  {/* Fats */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-bold font-mono">
                      <span className="text-yellow-405 text-yellow-500">{t.lipidFats}</span>
                      <span>{liveCalcs.macros.fats}g <span className="text-[10px] font-medium text-zinc-500">({Math.round(liveCalcs.macros.fats * 9)} kcal)</span></span>
                    </div>
                    <div className="w-full h-2.5 bg-zinc-950 rounded-full overflow-hidden border border-zinc-850">
                      <motion.div
                        className="h-full bg-yellow-500 rounded-full"
                        animate={{ width: `${Math.min(100, (liveCalcs.macros.fats / 120) * 100)}%` }}
                        transition={{ type: "spring", stiffness: 120 }}
                      />
                    </div>
                  </div>

                  {/* Hydration cellular scale */}
                  <div className="pt-2 flex justify-between items-center text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-blue-400">
                      <Droplets className="w-4 h-4" />
                      {t.hydrationBaseline}:
                    </span>
                    <strong className="text-blue-400">{liveCalcs.waterRecommendation} {t.litersDay}</strong>
                  </div>

                </div>

                {/* Small live generated advice blurb depending on selections */}
                <div className={`p-3 rounded-2xl text-[11px] font-medium leading-relaxed mt-2 ${
                  dark ? 'bg-zinc-950/60 text-zinc-400 border border-zinc-900' : 'bg-slate-50 text-slate-600 border border-slate-100'
                }`}>
                  {trialGoal === 'weight-loss' && (lang === 'ar' ? "💡 الحساب يظهر عجز سعرات حرارية مناسب لخسارة الوزن بشكل صحي ومستدام." : "💡 Scoring shows a healthy calorie deficit configured. This creates a -500 kcal system drawdown optimized to utilize fat tissue as energy.")}
                  {trialGoal === 'fat-loss' && (lang === 'ar' ? "💡 التركيز على خسارة الدهون مع الحفاظ على الكتلة العضلية بنسب بروتين أعلى." : "💡 Focus set on lipids deconstruction. Mild -350 kcal deficit combined with increased standard protein thresholds to preserve lean active components.")}
                  {trialGoal === 'weight-maintenance' && (lang === 'ar' ? "💡 وضع التوازن وتثبيت الوزن المعياري الحالي فسيولوجياً." : "💡 Equilibrium setup. Matching intake precisely with estimated physical daily burn indices to sustain current metabolic mass weight.")}
                  {trialGoal === 'muscle-gain' && (lang === 'ar' ? "💡 فائض سعرات حرارية ذكي للبناء العضلي بدون تخزين للدهون." : "💡 Anabolic surplus (+300 kcal) selected. Ideal molecular environment to build complex high-density tissue safely combined with baseline resistance loops.")}
                </div>

              </div>

              {/* High-energy magnetic conversion trigger */}
              <button
                onClick={() => onNavigate('registration')}
                className="w-full py-4.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:scale-[1.02] active:scale-[0.99] text-white font-extrabold text-xs tracking-wider uppercase rounded-2xl transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{t.compileLog}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

            </div>

          </div>
        </motion.div>
      </section>

      {/* Features Grid */}

      <section id="features" className={`py-24 border-t ${dark ? 'border-zinc-900 bg-zinc-950/50' : 'border-slate-100 bg-white'}`}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight mb-4">{t.featuresTitle}</h2>
            <p className={`${dark ? 'text-zinc-400' : 'text-slate-600'}`}>{t.featuresDesc}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, i) => (
              <div
                key={i}
                className={`p-6 rounded-2xl border transition-all hover:scale-[1.01] ${dark ? 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700' : 'bg-slate-50 hover:bg-slate-100/50 border-slate-200'}`}
              >
                <div className="mb-4">{feature.icon}</div>
                <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
                <p className={`text-sm ${dark ? 'text-zinc-400' : 'text-slate-600'} leading-relaxed`}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 max-w-7xl mx-auto px-6 overflow-hidden">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-500 px-4 py-1.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase">
            <span>✨ Live Evidence / أدلة واقعية</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight flex flex-col items-center gap-1">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">
              Loved by Peak Athletes & Daily Builders
            </span>
            <span className="text-2xl sm:text-3xl mt-1 text-slate-900 dark:text-white" dir="rtl">
              محبوب من قبل رياضيي القمة وصنّاع اليوم
            </span>
          </h2>
          <p className={`text-sm sm:text-base ${dark ? 'text-zinc-400' : 'text-slate-600'} leading-relaxed max-w-2xl mx-auto`}>
            Real responses & progress updates shared directly from our high-performance community.
            <span className="block mt-1 font-medium text-emerald-550 dark:text-emerald-400" dir="rtl">
              لقطات حقيقية ومحادثات حماسية يشاركها معنا وحوش القوة والصحة يومياً لنتائج فورية وملموسة.
            </span>
          </p>
        </div>

        {/* Snapshots Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Card 1: WhatsApp Chat Live Snapshot */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={`rounded-3xl border overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 ${
              dark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-slate-200'
            }`}
          >
            {/* WhatsApp Header Group */}
            <div className="bg-[#075e54] text-white p-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black border border-emerald-400">
                    TM
                  </div>
                  <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#075e54] rounded-full" />
                </div>
                <div>
                  <h4 className="font-bold text-sm tracking-tight">المدرب طارق ⚡ Coach Tarek</h4>
                  <span className="text-[10px] opacity-90 animate-pulse font-mono flex items-center gap-1">
                    <span className="block w-1.5 h-1.5 rounded-full bg-emerald-300" />
                    typing... / يكتب الآن...
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-3.5 opacity-90">
                <Video className="w-4.5 h-4.5 cursor-pointer hover:scale-105 transition-transform" />
                <Phone className="w-4.5 h-4.5 cursor-pointer hover:scale-105 transition-transform" />
                <MoreHorizontal className="w-4.5 h-4.5 cursor-pointer" />
              </div>
            </div>

            {/* WhatsApp Background/Chat Body */}
            <div className={`p-4 space-y-4 max-h-[420px] overflow-y-auto ${
              dark ? 'bg-[#0b141a]' : 'bg-[#efeae2]'
            } font-sans text-xs`}>
              
              <div className="text-center">
                <span className={`px-3 py-1 rounded-lg text-[9.5px] font-mono font-bold uppercase shadow-sm ${
                  dark ? 'bg-zinc-805 text-zinc-400' : 'bg-white text-slate-500'
                }`}>
                  TODAY / اليوم
                </span>
              </div>

              {/* Message Left (Trainee - Inquirer) */}
              <div className="flex justify-start">
                <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${
                  dark ? 'bg-zinc-850 text-zinc-100' : 'bg-white text-slate-800'
                } rounded-tl-none`}>
                  <p className="font-bold text-[10.5px] text-teal-400 mb-1">أنس مصطفى (Anas)</p>
                  <p className="leading-relaxed" dir="rtl">
                    يا كابتن! عدلت طولي ووزني على حاسبة <strong>NutriPlan AI</strong> وطلع لي خطة تغذية دقيقة جداً ومحسوبة بالجرام بدون كارب ضار. إيش رأيك أبدأ عليها للبطولة الجاية؟
                  </p>
                  <div className="text-right text-[8.5px] text-zinc-500 mt-1 font-mono">11:42 AM</div>
                </div>
              </div>

              {/* Message Right (Coach Tarek) */}
              <div className="flex justify-end">
                <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${
                  dark ? 'bg-[#128c7e] text-white' : 'bg-[#e2f9ec] text-slate-800'
                } rounded-tr-none`}>
                  <p className="leading-relaxed font-semibold mb-0.5" dir="rtl">
                    ممتاز جداً يا بطل! دقة Mifflin TDEE في الموقع ممتازة، الخطة محسوبة بالملي لحرق الدهون وبناء العضل. التزم فوراً بالوجبات اليومية وحمل ملف الـ Shopping List لتوفر وقتك! 💪🔥
                  </p>
                  <div className="flex justify-end items-center gap-1 text-[8.5px] opacity-80 mt-1 font-mono">
                    <span>11:43 AM</span>
                    <CheckCheck className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                </div>
              </div>

              {/* Message Left (Trainee response) */}
              <div className="flex justify-start">
                <div className={`max-w-[85%] rounded-2xl p-3 shadow-sm ${
                  dark ? 'bg-zinc-850 text-zinc-100' : 'bg-white text-slate-800'
                } rounded-tl-none`}>
                  <p className="leading-relaxed" dir="rtl">
                    جبت أغراض الأسبوع بالكامل في ربع ساعة بفضل قائمة التسوق الذكية! البرنامج فنان وسريع جداً بدون أي لانتظار أو إعلانات مزعجة. شكراً يا كوتش! 🙏✨
                  </p>
                  <div className="text-right text-[8.5px] text-zinc-500 mt-1 font-mono">11:45 AM</div>
                </div>
              </div>

            </div>

            {/* WhatsApp Footer */}
            <div className={`p-3.5 border-t flex items-center justify-between ${
              dark ? 'bg-zinc-900 border-zinc-800/60' : 'bg-slate-50 border-slate-202'
            }`}>
              <div className={`flex-1 py-1.5 px-3 rounded-xl text-[11px] flex justify-between items-center ${
                dark ? 'bg-zinc-950 text-zinc-500' : 'bg-white text-slate-400'
              }`}>
                <span dir="rtl">اكتب رسالة... / Type a message...</span>
              </div>
              <div className="ml-3 p-2 bg-emerald-500 hover:bg-emerald-600 rounded-full text-white cursor-pointer shadow">
                <Send className="w-3.5 h-3.5" />
              </div>
            </div>
          </motion.div>

          {/* Card 2: Instagram High-Engagement Snapshot */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className={`rounded-3xl border overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 ${
              dark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-slate-200'
            }`}
          >
            {/* Instagram Profile Bar */}
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-[2px] rounded-full bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600">
                  <div className={`w-9 h-9 rounded-full ${dark ? 'bg-zinc-900' : 'bg-white'} p-[1.5px]`}>
                    <div className="w-full h-full rounded-full bg-teal-500 text-white flex items-center justify-center font-black text-xs">
                      YS
                    </div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <h4 className="font-extrabold text-xs tracking-tight text-slate-900 dark:text-white">yasmin_shereef</h4>
                    <span className="w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center text-[7px] text-white font-bold" title="Verified Athlete">✓</span>
                  </div>
                  <p className={`text-[10px] ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Cairo, Egypt / القاهرة، مصر</p>
                </div>
              </div>
              <MoreHorizontal className="w-5 h-5 cursor-pointer text-zinc-500" />
            </div>

            {/* Instagram Visual Showcase - High Energy Graphic Placeholder */}
            <div className="aspect-square w-full relative bg-gradient-to-br from-emerald-600 via-teal-500 to-indigo-600 flex flex-col justify-between p-6 text-white overflow-hidden shadow-inner">
              <div className="absolute inset-0 bg-black/15 pointer-events-none" />
              
              {/* Overlay elements resembling app metrics */}
              <div className="flex justify-between items-start z-10 w-full">
                <span className="px-3 py-1 bg-white/25 backdrop-blur-md rounded-full text-[9px] font-mono font-black uppercase tracking-wider">
                  🔥 MEAL #02 COMPLETED
                </span>
                <span className="px-2.5 py-0.5 bg-emerald-450 rounded-full text-[9px] font-mono font-bold">
                  KETO CALIBRATED
                </span>
              </div>

              {/* Central typography highlighting performance */}
              <div className="text-center space-y-2 z-10">
                <Scale className="w-9 h-9 mx-auto text-emerald-300 animate-bounce" />
                <h5 className="font-black text-2xl tracking-tight leading-none uppercase">
                  185g Fuel Intake
                </h5>
                <p className="text-[10px] font-mono opacity-90">
                  Calculated dynamically with Mifflin-St Jeor Engine
                </p>
              </div>

              {/* Interactive preview indicators */}
              <div className="grid grid-cols-3 gap-2.5 z-10">
                <div className="bg-black/30 backdrop-blur-sm p-2 rounded-xl text-center border border-white/10">
                  <span className="text-[14px] font-black font-mono block">35%</span>
                  <span className="text-[8px] font-mono uppercase opacity-80 text-orange-300">Protein</span>
                </div>
                <div className="bg-black/30 backdrop-blur-sm p-2 rounded-xl text-center border border-white/10">
                  <span className="text-[14px] font-black font-mono block">10%</span>
                  <span className="text-[8px] font-mono uppercase opacity-80 text-indigo-300">Carbs</span>
                </div>
                <div className="bg-black/30 backdrop-blur-sm p-2 rounded-xl text-center border border-white/10">
                  <span className="text-[14px] font-black font-mono block">55%</span>
                  <span className="text-[8px] font-mono uppercase opacity-80 text-yellow-300">Fats</span>
                </div>
              </div>
            </div>

            {/* Instagram Action Buttons */}
            <div className="p-4 space-y-3">
              <div className="flex justify-between items-center text-slate-800 dark:text-zinc-200">
                <div className="flex items-center space-x-4">
                  <Heart className="w-5.5 h-5.5 cursor-pointer hover:scale-110 hover:text-red-500 transition-all text-red-500 fill-red-500" />
                  <MessageCircle className="w-5.5 h-5.5 cursor-pointer hover:scale-110 transition-transform" />
                  <Send className="w-5.5 h-5.5 cursor-pointer hover:scale-110 transition-transform" />
                </div>
                <span className="text-xs font-bold font-mono text-emerald-500">🏆 Verified Metric</span>
              </div>

              {/* Likes & Captions in Dual Language */}
              <div className="space-y-1.5 text-xs text-left">
                <p className="font-extrabold text-slate-900 dark:text-white">5,124 likes</p>
                <div className="space-y-1">
                  <p className="leading-relaxed">
                    <span className="font-extrabold mr-1.5 text-slate-900 dark:text-white">yasmin_shereef</span>
                    No more guess-work! Fired up <strong className="text-emerald-500">@NutriPlan</strong> metrics this morning. Customized Keto formula is insane! 🥑✨
                  </p>
                  <p className="text-zinc-500 font-medium" dir="rtl">
                    الاستعداد للبطولة صار أسهل بكتير! نظام متكامل ونسب الماكروز محسوبة بالملي وبدقة متناهية.. شكرًا نوتري بلان! 🏋️‍♀️💪
                  </p>
                </div>
                
                {/* Simulated Comment */}
                <div className="pt-2 border-t border-zinc-200/10 dark:border-zinc-800/40 text-[11px] leading-snug">
                  <p>
                    <span className="font-extrabold mr-1 text-slate-900 dark:text-white">cap_tarek:</span>
                    الالتزام التام بالتسوق الذكي هو سر النجاح ياسمين! 🔥💯
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Verified Spotlight Story - Athlete Testimonial */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className={`rounded-3xl border p-6 flex flex-col justify-between h-full hover:border-emerald-500/20 shadow-xl hover:shadow-2xl transition-all duration-300 ${
              dark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="space-y-4">
              {/* Badge & Rating */}
              <div className="flex justify-between items-center">
                <span className="px-3 py-1 bg-yellow-400/10 text-yellow-500 text-[10px] font-mono font-black uppercase rounded-full">
                  ⭐ Verified Spotlight
                </span>
                <div className="flex text-yellow-405 text-yellow-500 text-xs">★★★★★</div>
              </div>

              <blockquote className={`text-sm sm:text-base leading-relaxed italic ${dark ? 'text-zinc-200' : 'text-slate-800'}`}>
                "I was skeptical about AI nutrition layout, but the shopping lists and Mifflin equation matching are flawlessly synchronized. Best app of the year!"
              </blockquote>

              <blockquote className="text-xs leading-relaxed font-bold text-emerald-500 tracking-wide" dir="rtl">
                "كنت متشككاً في جدوى أنظمة الذكاء الاصطناعي للتغذية، لكن دقة معادلات ميبلين وقائمة المشتريات التلقائية غيرت قواعد اللعبة بالكامل بالنسبة لي. أنصح به بشدة لكل رياضي يبحث عن الفعالية والسرعة!"
              </blockquote>
            </div>

            {/* Author details with Arabic names */}
            <div className="flex items-center space-x-3 mt-6 pt-4 border-t border-zinc-200/10 dark:border-zinc-800/40">
              <div className="w-10 h-10 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold">
                رأ
              </div>
              <div className="text-left">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">رائد أبو العلا / Raed Abuela</h4>
                <p className={`text-[11px] ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>Calisthenics Lead Coach / كابتن كاليسثينكس</p>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* FAQ Section */}
      <section className={`py-24 border-t ${dark ? 'border-zinc-900 bg-zinc-950/30' : 'border-slate-100 bg-slate-50'}`}>
        <div className="max-w-4xl mx-auto px-6">
          <h2 className="text-3xl font-extrabold tracking-tight text-center mb-12">Frequently Asked Inquiries</h2>
          <div className="space-y-6">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className={`p-6 rounded-2xl border ${dark ? 'bg-zinc-900/50 border-zinc-800' : 'bg-white border-slate-200'}`}
              >
                <h3 className="font-bold text-base mb-2 flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{faq.q}</span>
                </h3>
                <p className={`text-sm ${dark ? 'text-zinc-400' : 'text-slate-600'} leading-relaxed pl-6`}>{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call To Action */}
      <section className="py-24 max-w-6xl mx-auto px-6 text-center">
        <div className="p-12 rounded-3xl bg-gradient-to-tr from-emerald-500/20 via-teal-500/10 to-transparent border border-emerald-500/20 shadow-xl relative overflow-hidden">
          <div className="absolute -right-32 -bottom-32 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl" />
          <h2 className="text-3.5xl font-extrabold tracking-tight mb-4">Take Complete Control of Your Health Today</h2>
          <p className={`max-w-xl mx-auto text-sm ${dark ? 'text-zinc-400' : 'text-slate-600'} mb-8`}>
            No subscription loops. No credit card traps. Calculate your physical metabolic baseline and instantly generate custom menus.
          </p>
          <button
            onClick={() => onNavigate('registration')}
            className="px-8 py-4 bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-extrabold rounded-2xl transition-all shadow-lg hover:scale-105 cursor-pointer"
          >
            Create Your Account Profile Now
          </button>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className={`py-8 text-center border-t ${dark ? 'border-zinc-900 text-zinc-600' : 'border-slate-200 text-slate-400'} text-xs font-mono`}>
        &copy; {new Date().getFullYear()} NutriPlan AI. Scientifically engineered for physiological performance.
      </footer>
    </div>
  );
}
