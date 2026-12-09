import { useState, FormEvent, KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { UserInputs } from '../types';
import { Scale, ArrowLeft, ArrowRight, Activity, Smile, Info, ShieldAlert } from 'lucide-react';

interface OnboardingFormProps {
  onBack: () => void;
  onSubmit: (inputs: UserInputs) => void;
  dark: boolean;
  initialValues?: UserInputs;
}

export default function OnboardingForm({ onBack, onSubmit, dark, initialValues }: OnboardingFormProps) {
  // Pre-populate with beautiful, sensible defaults
  const [name, setName] = useState(initialValues?.name || "Core Health");
  const [heightUnit, setHeightUnit] = useState<'cm' | 'ft-in'>(initialValues?.heightUnit || 'cm');
  const [height, setHeight] = useState<number>(initialValues?.height || 175);
  const [heightFt, setHeightFt] = useState<number>(initialValues?.heightFt || 5);
  const [heightIn, setHeightIn] = useState<number>(initialValues?.heightIn || 9);
  
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>(initialValues?.weightUnit || 'kg');
  const [weight, setWeight] = useState<number>(initialValues?.weight || 72);
  
  const [age, setAge] = useState<number>(initialValues?.age || 28);
  const [gender, setGender] = useState<'male' | 'female'>(initialValues?.gender || 'male');
  const [activityLevel, setActivityLevel] = useState<UserInputs['activityLevel']>(initialValues?.activityLevel || 'moderately-active');
  const [goal, setGoal] = useState<UserInputs['goal']>(initialValues?.goal || 'weight-maintenance');
  const [dietaryPreference, setDietaryPreference] = useState<UserInputs['dietaryPreference']>(initialValues?.dietaryPreference || 'standard');
  const [allergies, setAllergies] = useState<string[]>(initialValues?.allergies || []);
  const [foodTags, setFoodTags] = useState<string[]>(
    initialValues?.customAllergies
      ? initialValues.customAllergies.split(',').map(f => f.trim()).filter(Boolean)
      : []
  );
  const [currentFoodInput, setCurrentFoodInput] = useState("");

  const [preferredMeals, setPreferredMeals] = useState<string[]>(initialValues?.preferredMeals || []);
  const [currentMealInput, setCurrentMealInput] = useState("");

  const handleAddMealTag = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = currentMealInput.trim();
      if (trimmed) {
        if (!preferredMeals.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
          setPreferredMeals([...preferredMeals, trimmed]);
        }
        setCurrentMealInput("");
      }
    }
  };

  const handleRemoveMealTag = (indexToRemove: number) => {
    setPreferredMeals(preferredMeals.filter((_, idx) => idx !== indexToRemove));
  };

  const handleAddFoodTag = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const trimmed = currentFoodInput.trim();
      if (trimmed) {
        const lowercased = trimmed.toLowerCase();
        if (!foodTags.some((tag) => tag.toLowerCase() === lowercased)) {
          setFoodTags([...foodTags, trimmed]);
        }
        setCurrentFoodInput("");
      }
    }
  };

  const handleRemoveFoodTag = (indexToRemove: number) => {
    setFoodTags(foodTags.filter((_, idx) => idx !== indexToRemove));
  };

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const toggleAllergy = (allergy: string) => {
    if (allergies.includes(allergy)) {
      setAllergies(allergies.filter(a => a !== allergy));
    } else {
      setAllergies([...allergies, allergy]);
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};
    if (!name.trim()) newErrors.name = "Please assign a name to this profile.";
    
    if (heightUnit === 'cm') {
      if (!height || height < 100 || height > 250) {
        newErrors.height = "Height must be between 100cm and 250cm.";
      }
    } else {
      if (heightFt < 3 || heightFt > 8) {
        newErrors.heightFt = "Feet must be between 3 and 8.";
      }
      if (heightIn < 0 || heightIn > 11) {
        newErrors.heightIn = "Inches must be between 0 and 11.";
      }
    }

    if (weightUnit === 'kg') {
      if (!weight || weight < 30 || weight > 250) {
        newErrors.weight = "Weight must be between 30kg and 250kg.";
      }
    } else {
      if (!weight || weight < 66 || weight > 550) {
        newErrors.weight = "Weight must be between 66lbs and 550lbs.";
      }
    }

    if (!age || age < 15 || age > 99) {
      newErrors.age = "Age must be between 15 and 99 years.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({
        name,
        height,
        heightUnit,
        heightFt,
        heightIn,
        weight,
        weightUnit,
        age,
        gender,
        activityLevel,
        goal,
        dietaryPreference,
        allergies,
        customAllergies: foodTags.join(', '),
        preferredMeals,
      });
    }
  };

  return (
    <div className={`min-h-screen ${dark ? 'bg-zinc-950 text-zinc-100' : 'bg-slate-50 text-zinc-900'} py-12 px-4 transition-colors duration-300`}>
      <div className="max-w-3.5xl mx-auto">
        {/* Back control */}
        <button
          onClick={onBack}
          className={`mb-8 inline-flex items-center space-x-2 text-sm font-semibold transition-all ${dark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'}`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit to Dashboard</span>
        </button>

        <h2 className="text-3xl font-extrabold tracking-tight mb-2 bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent">
          Create Tailored Health Profile
        </h2>
        <p className={`text-sm ${dark ? 'text-zinc-400' : 'text-slate-500'} mb-10`}>
          Provide your current biological baselines. Mifflin-St Jeor calculators will instantly partition your macronutrient thresholds.
        </p>

        <form onSubmit={handleFormSubmit} className="space-y-8">
          {/* Section 1: Biological Basics */}
          <div className={`p-6 sm:p-8 rounded-2xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm space-y-6`}>
            <h3 className="text-lg font-bold border-b pb-3 mb-4 flex items-center space-x-2 border-emerald-500/10">
              <Scale className="w-5 h-5 text-emerald-500" />
              <span>Diagnostic Metrics</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Profile Name */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-sm font-semibold">Profile Creator's Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Ehab Mostafa"
                  className={`px-4 py-3 rounded-xl border font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-100' : 'bg-slate-50 border-slate-205 text-zinc-900'}`}
                />
                {errors.name && <p className="text-xs text-red-400 font-semibold">{errors.name}</p>}
              </div>

              {/* Age */}
              <div className="flex flex-col space-y-1.5">
                <label className="text-sm font-semibold">Age (Years)</label>
                <input
                  type="number"
                  value={age || ""}
                  onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                  placeholder="e.g., 28"
                  className={`px-4 py-3 rounded-xl border font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-100' : 'bg-slate-50 border-slate-205 text-zinc-900'}`}
                />
                {errors.age && <p className="text-xs text-red-400 font-semibold">{errors.age}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {/* Weight selection */}
              <div className="flex flex-col space-y-1.5Packed">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-semibold">Body Weight</label>
                  <div className="flex bg-emerald-500/10 rounded-lg p-0.5 border border-emerald-500/20">
                    <button
                      type="button"
                      onClick={() => {
                        // Convert if toggling unit
                        if (weightUnit === 'lbs') {
                          setWeight(Math.round(weight * 0.45359237 * 10) / 10);
                        }
                        setWeightUnit('kg');
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${weightUnit === 'kg' ? 'bg-emerald-500 text-white shadow-sm' : 'text-emerald-500 hover:bg-emerald-500/5'}`}
                    >
                      KG
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (weightUnit === 'kg') {
                          setWeight(Math.round((weight / 0.45359237) * 10) / 10);
                        }
                        setWeightUnit('lbs');
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${weightUnit === 'lbs' ? 'bg-emerald-500 text-white shadow-sm' : 'text-emerald-500 hover:bg-emerald-500/5'}`}
                    >
                      LBS
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  step="0.1"
                  value={weight || ""}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setWeight(isNaN(val) ? 0 : val);
                  }}
                  placeholder={weightUnit === 'kg' ? "75.0" : "165.0"}
                  className={`px-4 py-3 rounded-xl border font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-100' : 'bg-slate-50 border-slate-205 text-zinc-900'}`}
                />
                {errors.weight && <p className="text-xs text-red-400 font-semibold">{errors.weight}</p>}
              </div>

              {/* Height Selection */}
              <div className="flex flex-col space-y-1.5">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-semibold">Height</label>
                  <div className="flex bg-emerald-500/10 rounded-lg p-0.5 border border-emerald-500/20">
                    <button
                      type="button"
                      onClick={() => {
                        if (heightUnit === 'ft-in') {
                          const calculatedCm = Math.round((heightFt * 12 + heightIn) * 2.54);
                          setHeight(calculatedCm);
                        }
                        setHeightUnit('cm');
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${heightUnit === 'cm' ? 'bg-emerald-500 text-white shadow-sm' : 'text-emerald-500 hover:bg-emerald-500/5'}`}
                    >
                      CM
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (heightUnit === 'cm') {
                          const totalInches = height / 2.54;
                          const ft = Math.floor(totalInches / 12);
                          const inches = Math.round(totalInches % 12);
                          setHeightFt(ft);
                          setHeightIn(inches);
                        }
                        setHeightUnit('ft-in');
                      }}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md transition-all ${heightUnit === 'ft-in' ? 'bg-emerald-500 text-white shadow-sm' : 'text-emerald-500 hover:bg-emerald-500/5'}`}
                    >
                      FT / IN
                    </button>
                  </div>
                </div>

                {heightUnit === 'cm' ? (
                  <input
                    type="number"
                    value={height || ""}
                    onChange={(e) => setHeight(parseInt(e.target.value) || 0)}
                    placeholder="175"
                    className={`px-4 py-3 rounded-xl border font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-100' : 'bg-slate-50 border-slate-205 text-zinc-900'}`}
                  />
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      value={heightFt || ""}
                      onChange={(e) => setHeightFt(parseInt(e.target.value) || 0)}
                      placeholder="Ft"
                      className={`px-4 py-3 rounded-xl border font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-center ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-100' : 'bg-slate-50 border-slate-205 text-zinc-900'}`}
                    />
                    <input
                      type="number"
                      value={heightIn || ""}
                      onChange={(e) => setHeightIn(parseInt(e.target.value) || 0)}
                      placeholder="In"
                      className={`px-4 py-3 rounded-xl border font-medium text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 text-center ${dark ? 'bg-zinc-950 border-zinc-805 text-zinc-100' : 'bg-slate-50 border-slate-205 text-zinc-900'}`}
                    />
                  </div>
                )}
                {errors.height && <p className="text-xs text-red-400 font-semibold">{errors.height}</p>}
                {(errors.heightFt || errors.heightIn) && <p className="text-xs text-red-400 font-semibold">Invalid Ft/In threshold.</p>}
              </div>
            </div>

            {/* Gender Switcher */}
            <div className="flex flex-col space-y-2 pt-2">
              <label className="text-sm font-semibold">Biological Sex</label>
              <div className="grid grid-cols-2 gap-3">
                {['male', 'female'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g as any)}
                    className={`py-3 rounded-xl text-sm font-bold border transition-all capitalize ${gender === g ? 'bg-emerald-500 text-white border-emerald-500 shadow-sm' : dark ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-805 text-zinc-400' : 'bg-white hover:bg-slate-50 border-slate-205 text-slate-600'}`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 2: Activity Adjusters */}
          <div className={`p-6 sm:p-8 rounded-2xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm space-y-6`}>
            <h3 className="text-lg font-bold border-b pb-3 mb-4 flex items-center space-x-2 border-emerald-500/10">
              <Activity className="w-5 h-5 text-emerald-500" />
              <span>Lifestyle & Performance Goals</span>
            </h3>

            {/* Activity Level info panel */}
            <div className="flex flex-col space-y-3">
              <label className="text-sm font-semibold">Continuous Activity Multipliers</label>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {[
                  { value: 'sedentary', title: 'Sedentary', speed: 'Desk Job (1.2x)' },
                  { value: 'lightly-active', title: 'Lightly Active', speed: '1-3 days/wk (1.375x)' },
                  { value: 'moderately-active', title: 'Moderately Active', speed: '3-5 days/wk (1.55x)' },
                  { value: 'very-active', title: 'Very Active', speed: '6-7 days/wk (1.725x)' },
                  { value: 'athlete', title: 'Athlete / Professional', speed: 'Hard 2x daily (1.9x)' }
                ].map((act) => (
                  <button
                    key={act.value}
                    type="button"
                    onClick={() => setActivityLevel(act.value as any)}
                    className={`p-4 rounded-xl text-left border transition-all flex flex-col justify-between ${activityLevel === act.value ? 'bg-emerald-500 border-emerald-500 text-white shadow-md' : dark ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-805' : 'bg-white hover:bg-slate-50 border-slate-205'}`}
                  >
                    <span className="text-sm font-extrabold block mb-1">{act.title}</span>
                    <span className={`text-[11px] font-mono leading-tight ${activityLevel === act.value ? 'text-emerald-100' : 'text-zinc-500'}`}>{act.speed}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Fitness Goal */}
            <div className="flex flex-col space-y-3 pt-3">
              <label className="text-sm font-semibold">Target Fitness Core Goal</label>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {[
                  { value: 'weight-loss', title: 'Weight Loss', label: 'TDEE -500 kcal' },
                  { value: 'fat-loss', title: 'Tone & Fat Loss', label: 'TDEE -350 kcal + High Protein' },
                  { value: 'weight-maintenance', title: 'Healthy Balance', label: 'Match TDEE metabolic usage' },
                  { value: 'muscle-gain', title: 'Lean Muscle Gain', label: 'TDEE +300 Lean Bulk' }
                ].map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setGoal(g.value as any)}
                    className={`p-4 rounded-xl text-left border transition-all flex flex-col justify-between ${goal === g.value ? 'bg-emerald-500 border-emerald-500 text-white shadow-md' : dark ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-805' : 'bg-white hover:bg-slate-50 border-slate-205'}`}
                  >
                    <span className="text-sm font-extrabold block mb-1">{g.title}</span>
                    <span className={`text-[11px] font-mono leading-tight ${goal === g.value ? 'text-emerald-100' : 'text-zinc-500'}`}>{g.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Section 3: Nutritional Blueprint & Restrictions */}
          <div className={`p-6 sm:p-8 rounded-2xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-200'} shadow-sm space-y-6`}>
            <h3 className="text-lg font-bold border-b pb-3 mb-4 flex items-center space-x-2 border-emerald-500/10">
              <Smile className="w-5 h-5 text-emerald-500" />
              <span>Lifestyle & Dietary Allergens Schema</span>
            </h3>

            {/* Dietary Preference */}
            <div className="flex flex-col space-y-3">
              <label className="text-sm font-semibold">Dietary Archetype</label>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                {[
                  { value: 'standard', name: 'Standard' },
                  { value: 'vegetarian', name: 'Vegetarian' },
                  { value: 'vegan', name: 'Vegan' },
                  { value: 'keto', name: 'Ketogenic' },
                  { value: 'mediterranean', name: 'Mediterranean' },
                  { value: 'low-carb', name: 'Low Carbohydrate' }
                ].map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => setDietaryPreference(d.value as any)}
                    className={`py-3.5 rounded-xl text-center text-xs font-bold border transition-all ${dietaryPreference === d.value ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm' : dark ? 'bg-zinc-950 hover:bg-zinc-900 border-zinc-805 text-zinc-400' : 'bg-white hover:bg-slate-50 border-slate-205 text-slate-600'}`}
                  >
                    {d.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Allergies checkboxes */}
            <div className="flex flex-col space-y-3 pt-3">
              <label className="text-sm font-semibold">Exclusions & Food Allergies</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'dairy', label: 'Dairy Product Exclusion' },
                  { id: 'gluten', label: 'Gluten Intolerance' },
                  { id: 'nuts', label: 'Peanuts/Tree Nuts' },
                  { id: 'shellfish', label: 'Shellfish Excretion' }
                ].map((all) => {
                  const hasAll = allergies.includes(all.id);
                  return (
                    <button
                      key={all.id}
                      type="button"
                      onClick={() => toggleAllergy(all.id)}
                      className={`p-3 rounded-xl text-left border text-xs font-bold transition-all flex items-center space-x-2.5 ${hasAll ? 'bg-yellow-500/10 border-yellow-500 text-yellow-500 shadow-sm' : dark ? 'bg-zinc-950 border-zinc-805 text-zinc-400 hover:bg-zinc-900' : 'bg-white border-slate-205 text-slate-600 hover:bg-slate-55'}`}
                    >
                      <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${hasAll ? 'bg-yellow-500 border-yellow-500 text-white' : 'border-zinc-400'}`}>
                        {hasAll && <span className="text-[9px]">✔</span>}
                      </div>
                      <span>{all.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Restrictions Input */}
            <div className="flex flex-col space-y-2 pt-2">
              <label className="text-sm font-semibold">Custom Exclusion / Allergenic Foods</label>
              
              <div className={`p-2 rounded-xl border flex flex-wrap gap-2 items-center min-h-[46px] transition-all focus-within:ring-2 focus-within:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-805' : 'bg-slate-50 border-slate-205'}`}>
                {foodTags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-525 dark:text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all select-none"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFoodTag(idx)}
                      className="text-emerald-500 hover:text-red-500 focus:outline-none text-[11px] leading-none px-1 h-3 flex items-center justify-center font-black"
                    >
                      ×
                    </button>
                  </span>
                ))}
                
                <input
                  type="text"
                  value={currentFoodInput}
                  onChange={(e) => setCurrentFoodInput(e.target.value)}
                  onKeyDown={handleAddFoodTag}
                  placeholder={foodTags.length === 0 ? "Type food & press Enter (e.g. soy, mushrooms, egg)" : "Add another..."}
                  className="flex-1 bg-transparent border-none outline-none text-xs font-semibold focus:ring-0 p-1 min-w-[150px]"
                />
              </div>
              
              <p className={`text-[11px] font-mono flex items-center space-x-1 ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>
                <Info className="w-3 h-3 text-emerald-500 shrink-0" />
                <span>Type any food and press <strong className="font-bold underline">Enter</strong> after each to add. Our AI filters meals containing these words completely.</span>
              </p>
            </div>

            {/* Custom Desired Meals Portioning Adaptive Integration */}
            <div className="flex flex-col space-y-2 pt-3 border-t border-emerald-500/5">
              <label className="text-sm font-semibold flex items-center space-x-1.5">
                <span>Preferred Custom Meals / Dishes</span>
                <span className="text-[10px] bg-emerald-500 text-white px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">AI Portion Adaptor</span>
              </label>
              
              <div className={`p-2 rounded-xl border flex flex-wrap gap-2 items-center min-h-[46px] transition-all focus-within:ring-2 focus-within:ring-emerald-500/20 ${dark ? 'bg-zinc-950 border-zinc-805' : 'bg-slate-50 border-slate-205'}`}>
                {preferredMeals.map((meal, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-600 transition-all select-none"
                  >
                    <span>{meal}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMealTag(idx)}
                      className="text-white hover:text-red-200 focus:outline-none text-[11px] leading-none px-1 h-3 flex items-center justify-center font-black"
                    >
                      ×
                    </button>
                  </span>
                ))}
                
                <input
                  type="text"
                  value={currentMealInput}
                  onChange={(e) => setCurrentMealInput(e.target.value)}
                  onKeyDown={handleAddMealTag}
                  placeholder={preferredMeals.length === 0 ? "Type meals you want & press Enter (e.g. Biryani, Falafel, Koshari)" : "Add another meal..."}
                  className="flex-1 bg-transparent border-none outline-none text-xs font-semibold focus:ring-0 p-1 min-w-[200px]"
                />
              </div>
              
              <p className={`text-[11px] font-mono flex items-center space-x-1 ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>
                <Info className="w-3 h-3 text-emerald-500 shrink-0" />
                <span>Type any meal type/recipe and press <strong className="font-bold underline">Enter</strong>. The AI will mathematically determine safe portions at ideal slots according to your calorie budget.</span>
              </p>
            </div>
          </div>

          {/* Actions panel */}
          <div className="pt-6 flex justify-between items-center">
            <button
              type="button"
              onClick={onBack}
              className={`px-6 py-3 rounded-xl text-sm font-bold border transition-all ${dark ? 'border-zinc-805 hover:bg-zinc-900 text-zinc-400' : 'border-slate-205 hover:bg-slate-50 text-slate-600'}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-8 py-3.5 bg-emerald-400 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl transition-all shadow-md flex items-center space-x-1.5"
            >
              <span>Build Physical Engine</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
