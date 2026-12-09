import { useState } from 'react';
import { motion } from 'motion/react';
import { WeeklyMealPlan, UserInputs, NutritionCalculations } from '../types';
import { generateShoppingList } from '../utils/localMealPlanner';
import { Calendar, Apple, Printer, Download, ListChecks, CheckCircle2, ChevronRight, Calculator, RefreshCw, Flame, ArrowLeft, Info, HelpCircle, Globe, FileText, Image } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface MealPlanViewProps {
  plan: WeeklyMealPlan;
  inputs: UserInputs;
  calculations: NutritionCalculations;
  onBack: () => void;
  onRegenerate: () => void;
  isAiGenerating: boolean;
  dark: boolean;
  lang: 'en' | 'ar';
  onChangeLang: (l: 'en' | 'ar') => void;
}

const uiTranslations = {
  en: {
    back: "Back to Stats Core",
    calendar: "Calendar Plan",
    shopping: "Shopping List",
    exportTxt: "Export TXT",
    exportPng: "Export PNG",
    exportPdf: "Export PDF",
    printPdf: "Print",
    regenerate: "Regenerate AI Plan",
    breakfast: "Breakfast",
    morningSnack: "Morning Snack",
    lunch: "Lunch",
    afternoonSnack: "Afternoon Snack",
    dinner: "Dinner",
    dailyTotals: "Daily Totals",
    calories: "Calories",
    protein: "Protein",
    carbs: "Carbs",
    fats: "Fats",
    water: "Water Advice",
    insightsAndTips: "Insights & AI Guidance",
    noPlanFound: "No plan found.",
    shoppingCategory: "Category",
    done: "Done",
    shoppingInstructions: "Click items to check them off as you shop in the market.",
    portion: "Portion",
    items: "items",
    langAr: "العربية",
    langEn: "English",
    targetCol: "Target Calorie Distribution",
    totals: "Totals",
    synthesizing: "Synthesizing...",
    pCopy: "Need a physical copy? Use the Print/PDF button above to format and export a highly stylized document suitable for laminating or taping to your refrigerator!"
  },
  ar: {
    back: "العودة إلى المؤشرات الحيوية",
    calendar: "خطة التقويم",
    shopping: "قائمة التسوق",
    exportTxt: "تصدير نص TXT",
    exportPng: "تحميل صورة PNG",
    exportPdf: "تحميل ملف PDF",
    printPdf: "طباعة",
    regenerate: "إعادة بناء خطة الذكاء الاصطناعي",
    breakfast: "وجبة الفطور",
    morningSnack: "وجبة خفيفة صباحية",
    lunch: "وجبة الغداء",
    afternoonSnack: "وجبة خفيفة مسائية",
    dinner: "وجبة العشاء",
    dailyTotals: "المجموع اليومي",
    calories: "سعرة حرارية",
    protein: "بروتين",
    carbs: "كربوهيدرات",
    fats: "دهون",
    water: "توصية المياه اليومية",
    insightsAndTips: "نصائح وإرشادات الذكاء الاصطناعي",
    noPlanFound: "لم يتم العثور على خطة.",
    shoppingCategory: "التصنيف",
    done: "مكتمل",
    shoppingInstructions: "انقر فوق العناصر لتحديدها كعناصر تم شراؤها من السوق.",
    portion: "الحصة المقترحة",
    items: "عناصر",
    langAr: "العربية",
    langEn: "English",
    targetCol: "توزيع السعرات الحرارية المستهدفة",
    totals: "المجموع",
    synthesizing: "جاري الإنشاء...",
    pCopy: "هل تحتاج إلى نسخة مطبوعة؟ استخدم زر الطباعة أو PDF أعلاه لتنسيق وتصدير مستند رائع ومناسب لثلاجة مطبخك!"
  }
};

const dayArNames: { [key: string]: string } = {
  "Monday": "الإثنين",
  "Tuesday": "الثلاثاء",
  "Wednesday": "الأربعاء",
  "Thursday": "الخميس",
  "Friday": "الجمعة",
  "Saturday": "السبت",
  "Sunday": "الأحد"
};

const categoryArNames: { [key: string]: string } = {
  "Meat & Poultry": "اللحوم والدواجن",
  "Seafood": "المأكولات البحرية",
  "Dairy & Eggs": "الألبان والبيض",
  "Vegetables": "الخضروات",
  "Fruits": "الفواكه",
  "Grains & Fibers": "الحبوب والألياف",
  "Nuts & Seeds": "المكسرات والبذور",
  "Oils, Sauces & Condiments": "الزيوت والصوصات والتوابل",
  "Pantry & Other": "البقالة والأشياء الأخرى"
};

export default function MealPlanView({
  plan,
  inputs,
  calculations,
  onBack,
  onRegenerate,
  isAiGenerating,
  dark,
  lang,
  onChangeLang,
}: MealPlanViewProps) {
  const [selectedDay, setSelectedDay] = useState<string>("Monday");
  const [activeTab, setActiveTab] = useState<'calendar' | 'shopping'>('calendar');
  const [checkedShoppingItems, setCheckedShoppingItems] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);

  const t = uiTranslations[lang];
  const activeDayPlan = plan.find(day => day.dayName === selectedDay) || plan[0];
  const shoppingList = generateShoppingList(plan);

  const toggleShoppingCheck = (name: string) => {
    if (checkedShoppingItems.includes(name)) {
      setCheckedShoppingItems(checkedShoppingItems.filter(item => item !== name));
    } else {
      setCheckedShoppingItems([...checkedShoppingItems, name]);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPng = async () => {
    const element = document.getElementById("visual-meal-plan-card");
    if (!element) return;
    try {
      setIsExporting(true);
      await new Promise(r => setTimeout(r, 150));
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: dark ? '#09090b' : '#ffffff',
        useCORS: true,
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.download = `NutriPlan_${selectedDay}_MealPlan.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("PNG export failure", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    const element = document.getElementById("visual-meal-plan-card");
    if (!element) return;
    try {
      setIsExporting(true);
      await new Promise(r => setTimeout(r, 150));
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: dark ? '#09090b' : '#ffffff',
        useCORS: true,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });
      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }
      pdf.save(`NutriPlan_${selectedDay}_MealPlan.pdf`);
    } catch (err) {
      console.error("PDF export failure", err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadTxt = () => {
    let doc = `========================================\n`;
    doc += `NUTRIPLAN AI: 7-DAY NUTRITION SCHEDULER\n`;
    doc += `Profile: ${inputs.name || 'Core Account'}\n`;
    doc += `Compiled: ${new Date().toLocaleDateString()}\n`;
    doc += `----------------------------------------\n`;
    doc += `STATISTICS & BASELINES:\n`;
    doc += `- BMR: ${calculations.bmr} kcal\n`;
    doc += `- TDEE: ${calculations.tdee} kcal\n`;
    doc += `- Target Calories: ${calculations.targetCalories} kcal\n`;
    doc += `- Daily Protein: ${calculations.macros.protein}g\n`;
    doc += `- Daily Carbs: ${calculations.macros.carbs}g\n`;
    doc += `- Daily Fats: ${calculations.macros.fats}g\n`;
    doc += `- Daily Water: ${calculations.waterRecommendation} L\n`;
    doc += `========================================\n\n`;

    plan.forEach(day => {
      doc += `### ${day.dayName.toUpperCase()} ###\n`;
      doc += `Totals: ${day.totals.calories} kcal | P: ${day.totals.protein}g | C: ${day.totals.carbs}g | F: ${day.totals.fats}g\n`;
      doc += `----------------------------------------\n`;
      
      const mealKeys = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'];
      mealKeys.forEach(mKey => {
        const items = (day.meals as any)[mKey] || [];
        doc += `* ${mKey.replace(/([A-Z])/g, ' $1').toUpperCase()}:\n`;
        items.forEach((item: any) => {
          doc += `  - ${item.name} | Portion: ${item.portion} | ${item.calories} kcal\n`;
          if (item.nameAr) {
            doc += `    [Arabic]: ${item.nameAr} | الحصة: ${item.portionAr || item.portion}\n`;
          }
        });
      });
      doc += `\n`;
    });

    doc += `========================================\n`;
    doc += `AGGREGATED WEEKLY SHOPPING LIST:\n`;
    doc += `----------------------------------------\n`;
    const categoriesSet = new Set(shoppingList.map(item => item.category));
    categoriesSet.forEach(cat => {
      doc += `[${cat.toUpperCase()}]\n`;
      const catItems = shoppingList.filter(item => item.category === cat);
      catItems.forEach(item => {
        doc += `- [ ] ${item.name} (${item.amount})\n`;
      });
      doc += `\n`;
    });

    const blob = new Blob([doc], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NutriPlan_${inputs.name.replace(/\s+/g, '_')}_7Day_Plan.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 animate-fade-in print:p-0" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* Upper Navigation / Actions strip */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-emerald-500/10 pb-4 print:hidden">
        <button
          onClick={onBack}
          className={`inline-flex items-center space-x-2 text-sm font-bold transition-all ${lang === 'ar' ? 'flex-row-reverse space-x-reverse' : ''} ${dark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'}`}
        >
          <ArrowLeft className={`w-4 h-4 ${lang === 'ar' ? 'rotate-185' : ''}`} />
          <span>{t.back}</span>
        </button>

        {/* Exporters and Toggles */}
        <div className={`flex flex-wrap gap-2.5 w-full md:w-auto ${lang === 'ar' ? 'flex-row-reverse' : ''}`}>
          
          {/* Language Toggle */}
          <div className={`p-1 rounded-xl flex items-center ${dark ? 'bg-zinc-900 border border-zinc-800' : 'bg-slate-100 border border-slate-200'}`}>
            <button
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${lang === 'en' ? 'bg-emerald-500 text-white shadow-sm' : dark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Globe className="w-3.5 h-3.5 mr-0.5" />
              <span>{t.langEn}</span>
            </button>
            <button
              onClick={() => onChangeLang('ar')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center space-x-1 ${lang === 'ar' ? 'bg-emerald-500 text-white shadow-sm' : dark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'}`}
            >
              <Globe className="w-3.5 h-3.5 mr-0.5" />
              <span>{t.langAr}</span>
            </button>
          </div>

          <div className={`p-1 rounded-xl flex ${dark ? 'bg-zinc-900 border border-zinc-800' : 'bg-slate-100 border border-slate-200'}`}>
            <button
              onClick={() => setActiveTab('calendar')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'calendar' ? 'bg-emerald-500 text-white shadow-sm' : dark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {t.calendar}
            </button>
            <button
              onClick={() => setActiveTab('shopping')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'shopping' ? 'bg-emerald-500 text-white shadow-sm' : dark ? 'text-zinc-400 hover:text-zinc-200' : 'text-slate-600 hover:text-slate-900'}`}
            >
              {t.shopping} ({shoppingList.length})
            </button>
          </div>

          <button
            onClick={handleDownloadTxt}
            className={`px-3 focus:outline-none py-1.5 rounded-xl border text-xs font-extrabold flex items-center space-x-1.5 transition-all ${dark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>TXT</span>
          </button>

          {/* PNG Export Button */}
          <button
            onClick={handleExportPng}
            disabled={isExporting}
            className={`px-3 focus:outline-none py-1.5 rounded-xl border text-xs font-extrabold flex items-center space-x-1.5 transition-all ${dark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <Image className="w-3.5 h-3.5" />
            <span>{isExporting ? '...' : 'PNG'}</span>
          </button>

          {/* PDF Export Button */}
          <button
            onClick={handleExportPdf}
            disabled={isExporting}
            className={`px-3 focus:outline-none py-1.5 rounded-xl border text-xs font-extrabold flex items-center space-x-1.5 transition-all ${dark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isExporting ? '...' : 'PDF'}</span>
          </button>

          <button
            onClick={handlePrint}
            className={`px-3 focus:outline-none py-1.5 rounded-xl border text-xs font-extrabold flex items-center space-x-1.5 transition-all ${dark ? 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-900' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printPdf}</span>
          </button>

          <button
            onClick={onRegenerate}
            disabled={isAiGenerating}
            className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/20 text-white rounded-xl text-xs font-extrabold transition-all flex items-center space-x-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isAiGenerating ? 'animate-spin' : ''}`} />
            <span>{isAiGenerating ? t.synthesizing : t.regenerate}</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Calendar Day View */}
      {activeTab === 'calendar' ? (
        <div className="space-y-8">
          
          {/* Day Selector Ribbon */}
          <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-none print:hidden" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            {plan.map((day) => {
              const isActive = day.dayName === selectedDay;
              const formattedName = lang === 'ar' ? (dayArNames[day.dayName] || day.dayName) : day.dayName;
              return (
                <button
                  key={day.dayName}
                  onClick={() => setSelectedDay(day.dayName)}
                  className={`px-5 py-3 rounded-2xl shrink-0 font-extrabold text-xs transition-all flex flex-col items-center ${isActive ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/10' : dark ? 'bg-zinc-900/50 border border-zinc-850 hover:bg-zinc-900 text-zinc-400' : 'bg-white border border-slate-200 hover:bg-slate-50 text-slate-600'}`}
                >
                  <span className="uppercase text-[9px] tracking-wider mb-0.5 opacity-80">{formattedName}</span>
                  <span>{day.totals.calories} {lang === 'ar' ? 'سعرة' : 'kcal'}</span>
                </button>
              );
            })}
          </div>

          {/* Combined Visual Block for Capturing Image/PDF Exports */}
          <div id="visual-meal-plan-card" className={`p-6 sm:p-8 rounded-3xl border ${dark ? 'bg-zinc-950 border-zinc-850/80 text-zinc-100' : 'bg-white border-slate-205 text-zinc-900'} space-y-6 shadow-sm`}>
            
            {/* Visual Header card decoration */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-teal-500/10 pb-4">
              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-emerald-500 flex items-center space-x-2 space-x-reverse">
                  <span>🍉 {lang === 'ar' ? "الجدول الغذائي الرياضي" : "NutriPlan Sporter Pro"}</span>
                </h3>
                <p className={`text-xs mt-1 ${dark ? 'text-zinc-400' : 'text-slate-500 font-medium'}`}>
                  {lang === 'ar' ? `للحساب: ${inputs.name || 'مطور اللياقة'} • السعرات المستهدفة` : `For user: ${inputs.name || 'Athlete'} • Calculated Target Base`}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-black bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-3.5 py-1.5 rounded-2xl">
                  {calculations.targetCalories} {lang === 'ar' ? 'سعرة مستهدفة' : 'kcal target budget'}
                </span>
              </div>
            </div>

            {/* Calorie Stats for active day */}
            <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row justify-between items-center gap-4 ${dark ? 'bg-zinc-900/30 border-zinc-855' : 'bg-slate-50 border-slate-200'} print:border-none`}>
              <div className="flex items-center space-x-3 space-x-reverse">
                <Calendar className="w-5 h-5 text-emerald-500 shrink-0" />
                <span className="font-extrabold text-base">{lang === 'ar' ? (dayArNames[selectedDay] || selectedDay) : selectedDay} {t.targetCol}</span>
              </div>
              <div className="flex gap-4 font-mono font-bold text-xs">
                <span className="text-emerald-500">{t.totals}: {activeDayPlan.totals.calories} {lang === 'ar' ? 'سعرة' : 'kcal'}</span>
                <span className="text-indigo-400">{lang === 'ar' ? 'بروتين' : 'P'}: {activeDayPlan.totals.protein}g</span>
                <span className="text-emerald-400">{lang === 'ar' ? 'كاربس' : 'C'}: {activeDayPlan.totals.carbs}g</span>
                <span className="text-amber-400">{lang === 'ar' ? 'دهون' : 'F'}: {activeDayPlan.totals.fats}g</span>
              </div>
            </div>

            {/* Meals Cards list formatted in Bento style */}
            <div className="space-y-6">
              {['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'].map((mKey, idx) => {
                const mealsList = (activeDayPlan.meals as any)[mKey] || [];
                const translatedMealKey = lang === 'ar' ? (mealArNames[mKey] || mKey) : mKey.replace(/([A-Z])/g, ' $1');
                const timeSlot = [
                  "08:00 AM",
                  "11:00 AM",
                  "01:30 PM",
                  "04:30 PM",
                  "07:30 PM"
                ][idx];

                return (
                  <div
                    key={mKey}
                    className={`p-6 sm:p-8 rounded-3xl border flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 ${dark ? 'bg-zinc-900/20 border-zinc-850' : 'bg-slate-50 border-slate-205'} shadow-xs relative overflow-hidden transition-all duration-300`}
                  >
                    {/* Left Meal type descriptor */}
                    <div className="flex-1 space-y-3 w-full text-left">
                      <div className="flex items-center gap-3">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl shadow-inner shrink-0 ${
                          mKey === 'breakfast' ? (dark ? 'bg-orange-950/40 text-orange-400' : 'bg-orange-100/80 text-orange-700') :
                          mKey === 'morningSnack' ? (dark ? 'bg-blue-950/40 text-blue-400' : 'bg-blue-100/80 text-blue-700') :
                          mKey === 'lunch' ? (dark ? 'bg-emerald-950/40 text-emerald-400' : 'bg-emerald-100/80 text-emerald-700') :
                          mKey === 'afternoonSnack' ? (dark ? 'bg-indigo-950/40 text-indigo-400' : 'bg-indigo-100/80 text-indigo-700') :
                          (dark ? 'bg-rose-950/40 text-rose-400' : 'bg-rose-100/80 text-rose-700')
                        }`}>
                          {mKey === 'breakfast' ? '🍳' :
                           mKey === 'morningSnack' ? '🫐' :
                           mKey === 'lunch' ? '🥗' :
                           mKey === 'afternoonSnack' ? '🍿' :
                           '🍣'}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[10px] uppercase font-mono font-black tracking-widest ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>
                              {translatedMealKey} • {timeSlot}
                            </span>
                            {idx === 2 && <span className="bg-emerald-500 h-1.5 w-1.5 rounded-full animate-pulse inline-block" />}
                          </div>
                          {mealsList.length > 0 ? (
                            <h4 className={`font-extrabold text-lg mt-0.5 tracking-tight ${dark ? 'text-zinc-100' : 'text-slate-900'}`}>
                              {lang === 'ar' && mealsList[0].nameAr ? mealsList[0].nameAr : mealsList[0].name}
                            </h4>
                          ) : (
                            <h4 className={`font-extrabold text-base mt-0.5 italic ${dark ? 'text-zinc-500' : 'text-slate-400'}`}>
                              {lang === 'ar' ? 'فترة صيام / غير مجدول' : 'Empty Slot'}
                            </h4>
                          )}
                        </div>
                      </div>

                      {mealsList.length === 0 ? (
                        <p className={`text-xs pl-15 ${dark ? 'text-zinc-500' : 'text-slate-500'} italic`}>
                          {lang === 'ar' ? 'مواءمة صيام متقطع أو فترة راحة غذائية في هذا التوقيت.' : 'Fast or zero items mapped to this slot.'}
                        </p>
                      ) : (
                        <div className="space-y-2 mt-2" style={{ paddingLeft: lang === 'ar' ? '0px' : '60px', paddingRight: lang === 'ar' ? '60px' : '0px' }}>
                          {mealsList.slice(1).map((item: any, itemIdx: number) => {
                            const itemName = lang === 'ar' && item.nameAr ? item.nameAr : item.name;
                            const itemPortion = lang === 'ar' && item.portionAr ? item.portionAr : item.portion;
                            return (
                              <div key={item.id || itemIdx} className="border-l-2 border-emerald-500/10 pl-3 py-0.5">
                                <span className={`font-bold text-sm ${dark ? 'text-zinc-300' : 'text-slate-800'}`}>{itemName}</span>
                                <span className={`text-xs ml-2 font-mono ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>({itemPortion})</span>
                              </div>
                            );
                          })}
                          {mealsList[0] && (
                            <div className="pt-1">
                              <p className={`text-xs font-semibold ${dark ? 'text-zinc-450' : 'text-slate-500'}`}>
                                {t.portion}: <span className="font-bold text-emerald-500">{lang === 'ar' && mealsList[0].portionAr ? mealsList[0].portionAr : mealsList[0].portion}</span>
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right Nutrition totals */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-2xl bg-emerald-500/5 min-w-full lg:min-w-[340px] text-center sm:text-left self-stretch sm:self-center">
                      <div>
                        <span className={`text-[10px] uppercase font-mono tracking-widest block font-bold ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>{lang === 'ar' ? 'السعرات' : 'Calories'}</span>
                        <span className={`text-sm font-black ${dark ? 'text-emerald-400' : 'text-emerald-600'}`}>{mealsList.reduce((acc: number, curr: any) => acc + curr.calories, 0)} {lang === 'ar' ? 'سعرة' : 'kcal'}</span>
                      </div>
                      <div>
                        <span className={`text-[10px] uppercase font-mono tracking-widest block font-bold ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>{lang === 'ar' ? 'بروتين' : 'Protein'}</span>
                        <span className={`text-sm font-black ${dark ? 'text-indigo-400' : 'text-indigo-600'}`}>{mealsList.reduce((acc: number, curr: any) => acc + curr.protein, 0)}g</span>
                      </div>
                      <div>
                        <span className={`text-[10px] uppercase font-mono tracking-widest block font-bold ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>{lang === 'ar' ? 'كاربس' : 'Carbs'}</span>
                        <span className={`text-sm font-black ${dark ? 'text-teal-400' : 'text-teal-600'}`}>{mealsList.reduce((acc: number, curr: any) => acc + curr.carbs, 0)}g</span>
                      </div>
                      <div>
                        <span className={`text-[10px] uppercase font-mono tracking-widest block font-bold ${dark ? 'text-zinc-500' : 'text-slate-500'}`}>{lang === 'ar' ? 'دهون' : 'Fats'}</span>
                        <span className={`text-sm font-black ${dark ? 'text-amber-400' : 'text-amber-600'}`}>{mealsList.reduce((acc: number, curr: any) => acc + curr.fats, 0)}g</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* AI Wellness Insights and Action Tips block */}
            {plan.length > 0 && (
              <div className="p-6 rounded-2xl border border-teal-500/15 bg-teal-500/5 space-y-3">
                <h4 className="text-sm font-bold tracking-tight text-emerald-500 flex items-center gap-1.5">
                  <Apple className="w-4 h-4 text-emerald-400" />
                  <span>{t.insightsAndTips}</span>
                </h4>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-400">
                  {lang === 'ar' ? (
                    <>
                      <li className="flex items-start gap-2">• <span>اشرب ما لا يقل عن {calculations.waterRecommendation} لترًا من الماء بانتظام طوال اليوم للحفاظ على معدلات الهضم المثالية والمساهمة في استرجاع العضلات.</span></li>
                      <li className="flex items-start gap-2">• <span>تعديل حصص الكربوهيدرات المعقدة والبروتينات يضمن توزيعًا عادلاً للمستويات الأيضية لمنع الشعور بالخمول.</span></li>
                      <li className="flex items-start gap-2">• <span>قم بتحضير وجباتك الخفيفة مسبقًا لتجنب الوجبات السريعة غير المخطط لها خارج المنزل.</span></li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-start gap-2">• <span>Consume at least {calculations.waterRecommendation} L of pure hydration water distributed evenly to optimize cell metabolism and peak sport performance.</span></li>
                      <li className="flex items-start gap-2">• <span>Complex fuel sources like oats or quinoa mapped before major lunch sessions supply progressive thermic energy.</span></li>
                      <li className="flex items-start gap-2">• <span>Prepare high-protein snacks like Greek yogurt or mixed pumpkin seed bundles ahead of weekends to control food choices.</span></li>
                    </>
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Quick clinical print notice */}
          <div className="flex items-center space-x-2.5 p-4 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs leading-relaxed max-w-2xl mx-auto print:hidden">
            <Info className="w-5 h-5 shrink-0" />
            <span>{t.pCopy}</span>
          </div>

        </div>
      ) : (
        /* Tab 2: Shopping Aggregation */
        <div className={`p-6 sm:p-8 rounded-3xl border ${dark ? 'bg-zinc-900/40 border-zinc-850' : 'bg-white border-slate-205'} shadow-sm space-y-6`}>
          <div>
            <h3 className="font-extrabold text-lg mb-1">{lang === 'ar' ? 'تجميع المكونات الغذائية الأسبوعية' : 'Weekly Ingredient Aggregation'}</h3>
            <p className={`text-xs ${dark ? 'text-zinc-550' : 'text-slate-400'}`}>{t.shoppingInstructions}</p>
          </div>

          {/* Checkboxes arranged by section categories */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
            {Array.from(new Set(shoppingList.map(item => item.category))).map((cat) => {
              const catItems = shoppingList.filter(item => item.category === cat);
              const translatedCatName = lang === 'ar' ? (categoryArNames[cat] || cat) : cat;
              return (
                <div key={cat} className="space-y-3">
                  <h4 className="text-xs uppercase font-mono font-black tracking-wider text-emerald-500 border-b border-zinc-805 pb-1 flex items-center space-x-2 space-x-reverse">
                    <ListChecks className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>{translatedCatName}</span>
                  </h4>
                  <div className="space-y-2">
                    {catItems.map((item) => {
                      const isChecked = checkedShoppingItems.includes(item.name);
                      const itemName = lang === 'ar' ? (translateLocalMealToArabic(item.name)) : item.name;
                      const itemAmount = lang === 'ar' ? (translateLocalMealToArabic(item.amount)) : item.amount;
                      return (
                        <button
                          key={item.name}
                          onClick={() => toggleShoppingCheck(item.name)}
                          className={`w-full p-2.5 rounded-xl text-left border text-xs font-bold transition-all flex items-center justify-between ${isChecked ? 'bg-zinc-950/20 border-zinc-800 text-zinc-500 line-through' : dark ? 'bg-zinc-950 border-zinc-800 text-zinc-200' : 'bg-slate-50 border-slate-200 text-slate-700'}`}
                        >
                          <div className="flex items-center space-x-2.5 space-x-reverse">
                            <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${isChecked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-zinc-550'}`}>
                              {isChecked && <span className="text-[10px]">✔</span>}
                            </div>
                            <span>{itemName}</span>
                          </div>
                          <span className={`text-[10px] font-mono leading-tight ${isChecked ? 'text-zinc-600' : 'text-zinc-400'}`}>({itemAmount})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const mealArNames: { [key: string]: string } = {
  breakfast: "وجبة الفطور",
  morningSnack: "وجبة خفيفة صباحية",
  lunch: "وجبة الغداء",
  afternoonSnack: "وجبة خفيفة مسائية",
  dinner: "وجبة العشاء"
};

// Local lookup translation mapping helper specifically matching fallback meals
function translateLocalMealToArabic(text: string): string {
  if (!text) return "";
  const dict: { [key: string]: string } = {
    "Classic Avocado Toast with Eggs": "توست الأفوكادو الكلاسيكي مع البيض",
    "High-Protein Berry Oatmeal Bowl": "وعاء الشوفان بالتوت عالي البروتين",
    "Keto Spinach & Feta Scramble": "مخفوق البيض الكيتو بالسبانخ والفيتا",
    "Tofu Scramble with Bell Peppers & Toast": "مخفوق التوفو مع الفلفل الرومي والتوست",
    "Vegan Coconut Yogurt Parfait": "بارفيه لبن جوز الهند النباتي",
    "Mediterranean Greek Yogurt Bowl": "وعاء الزبادي اليوناني المتوسطي",
    "Greek Yogurt & Almonds": "زبادي يوناني مع لوز",
    "Apple Slices with Peanut Butter": "شرائح تفاح مع زبدة الفول السوداني",
    "Keto Keto-Fat Bombs or Macadamia Nuts": "دهون كيتو الصحية أو مكسرات المكاديميا",
    "Mixed Berries Bowl": "وعاء التوت المشكل",
    "Chia Seed Coconut Pudding": "بودنج جوز الهند ببذور الشيا",
    "Hummus with Cucumber Slices": "حمص مع شرائح خيار",
    "Grilled Lemon Herb Chicken Salads": "سلطات الدجاج المشوي بالليمون والأعشاب",
    "Baked Salmon with Quinoa & Asparagus": "سلمون مخبوز مع كينوا وهليون",
    "Zesty Garlic Shrimp with Roasted Zucchini": "روبيان بالثوم اللذيذ مع كوسة مشوية",
    "Lean Sirloin Steak with Sweet Potato & Broccoli": "ستيك سيرلوين قليل الدسم مع بطاطا حلوة وبروكلي",
    "Quinoa Mediterranean Salad with Chickpeas": "سلطة كينوا متوسطية مع الحمص",
    "Keto Avocado & Bacon Wrap": "لفافة أفوكادو ولحم مقدد للكيتو",
    "Mixed Walnuts & Pumpkin Seeds": "جوز مشكل وبذور اليقطين",
    "Celery Sticks with Almond Butter": "أعواد كرفس مع زبدة اللوز",
    "Dark Chocolate Squares & Raspberries": "مربعات شوكولاتة داكنة وتوت أحمر",
    "Steamed Edamame with Sea Salt": "إيدامامي على البخار مع ملح البحر",
    "Keto Beef Jerky": "لحم بقري مجفف كيتو",
    "Tomato & Basil Mozzarella Skewers": "أسياخ موزاريلا بالطماطم والريحان",
    "Herb Roasted Chicken Breast with Quinoa": "صدر دجاج مشوي بالأعشاب مع كينوا",
    "Baked Salmon with Wild Rice & Asparagus": "سلمون مخبوز مع أرز بري وهليون",
    "Mediterranean Baked Cod with Couscous": "سمك قد متوسطي مخبوز مع كسكسي",
    "Lentil & Vegetable Hearty Stew": "يخنة عدس وخضار غنية",
    "Tofu & Broccoli Stir-Fry with Brown Rice": "توفو وبروكلي مقلي مع أرز بني",
    "Keto Ribeye Steak with Garlic Butter Asparagus": "ستيك ريب آي كيتو مع هليون بزبدة الثوم",
    "Grilled Chicken Quinoa Bowl": "وعاء كينوا الدجاج المشوي",
    "Slow-Cooked Beef Stew with Root Vegetables": "يخنة لحم بقر مطبوخة ببطء مع خضروات جذرية",
    "Chickpea Curry with Basmati Rice & Spinach": "كاري الحمص مع أرز بسمتي وسبانخ",
    "Roasted Turkey Breast with Mashed Sweet Potatoes": "صدر ديك رومي مشوي مع بطاطا حلوة مهروسة",
    "Seared Ahi Tuna with Sesame Ginger Greens": "سمك تونة أهي مشوح مع خضار بالسمسم والزنجبيل",
    "Baked Stuffed Peppers with Lentils & Rice": "فلفل محشو مخبوز بالعدس والأرز",
    "Portobello Mushroom Steak with Quinoa & Greens": "ستيك فطر بورتوبيللو مع كينوا وخضار ورقية",
    "Keto Roast Lemon Herb Chicken & Zoodles": "دجاج كيتو محمر بالليمون والأعشاب مع حلزونات الكوسا",
    "Hearty Black Bean & Quinoa Chili Bowl": "وعاء تشيلي فاصوليا سوداء وكينوا مغذي",
    "Grilled Shrimp Skewers with Mediterranean Couscous": "أسياخ روبيان مشوي مع كسكسي متوسطي",
    "Meat & Poultry": "اللحوم والدواجن",
    "Seafood": "المأكولات البحرية",
    "Dairy & Eggs": "الألبان والبيض",
    "Vegetables": "الخضروات",
    "Fruits": "الفواكه",
    "Grains & Fibers": "الحبوب والألياف",
    "Nuts & Seeds": "المكسرات والبذور",
    "Oils, Sauces & Condiments": "الزيوت والتتبيلات",
    "Pantry & Other": "مواد مختلفة",
    "Monday": "الإثنين",
    "Tuesday": "الثلاثاء",
    "Wednesday": "الأربعاء",
    "Thursday": "الخميس",
    "Friday": "الجمعة",
    "Saturday": "السبت",
    "Sunday": "الأحد"
  };

  if (dict[text]) return dict[text];

  let result = text;
  result = result
    .replace(/slices whole wheat bread/gi, "شرائح خبز القمح الكامل")
    .replace(/slice whole wheat bread/gi, "شريحة خبز القمح الكامل")
    .replace(/slices sourdough toast/gi, "شرائح توست العجينة المخمرة")
    .replace(/slice sourdough toast/gi, "شريحة توست العجينة المخمرة")
    .replace(/whole wheat bread/gi, "خبز القمح الكامل")
    .replace(/poached eggs/gi, "بيض مسلوق")
    .replace(/poached egg/gi, "بيضة مسلوقة")
    .replace(/large egg/gi, "بيضة كبيرة")
    .replace(/large eggs/gi, "بيضات كبيرة")
    .replace(/rolled oats/gi, "شوفان مطحون")
    .replace(/scoop whey protein/gi, "مكيال بروتين مصل اللبن")
    .replace(/scoop/gi, "مكيال")
    .replace(/blueberries/gi, "التوت الأزرق")
    .replace(/chia seeds/gi, "بذور الشيا")
    .replace(/fresh spinach/gi, "سبانخ طازجة")
    .replace(/feta cheese/gi, "جبنة فيتا")
    .replace(/tbsp olive oil/gi, "ملعقة كبيرة زيت زيتون")
    .replace(/tbsp almond butter/gi, "ملعقة كبيرة زبدة اللوز")
    .replace(/tbsp natural peanut butter/gi, "ملعقة كبيرة زبدة فول سوداني طبيعية")
    .replace(/tbsp/gi, "ملعقة كبيرة")
    .replace(/tsp/gi, "ملعقة صغيرة")
    .replace(/firm tofu/gi, "توفو متماسك")
    .replace(/bell pepper/gi, "فلفل حلو")
    .replace(/sourdough toast/gi, "توست العجينة المخمرة")
    .replace(/turmeric/gi, "كركم")
    .replace(/coconut yogurt/gi, "زبادي جوز الهند")
    .replace(/hemp seeds/gi, "بذور القنب")
    .replace(/almonds/gi, "لوز")
    .replace(/walnuts/gi, "عين جمل")
    .replace(/strawberries/gi, "فراولة")
    .replace(/Greek yogurt/gi, "زبادي يوناني")
    .replace(/honey/gi, "عسل")
    .replace(/pinch of cinnamon/gi, "رشة قرفة")
    .replace(/non-fat Greek yogurt/gi, "زبادي يوناني خالي الدسم")
    .replace(/non-fat/gi, "خالي الدسم")
    .replace(/medium apple/gi, "تفاحة متوسطة")
    .replace(/natural peanut butter/gi, "زبدة فول سوداني طبيعية")
    .replace(/macadamia nuts/gi, "مكسرات المكاديميا")
    .replace(/mixed berries/gi, "توت مشكل")
    .replace(/coconut milk/gi, "حليب جوز الهند")
    .replace(/vanilla extract/gi, "مستخلص الفانيليا")
    .replace(/cucumber slices/gi, "شرائح خيار")
    .replace(/baked breast/gi, "صدر مخبوز")
    .replace(/mixed salad greens/gi, "خضار مشكلة للسلطة")
    .replace(/cherry tomatoes/gi, "طماطم كرزية")
    .replace(/balsamic vinaigrette/gi, "خل بلسميك")
    .replace(/grilled chicken/gi, "دجاج مشوي")
    .replace(/quinoa/gi, "كينوا")
    .replace(/asparagus/gi, "هليون")
    .replace(/garlic/gi, "ثوم")
    .replace(/zucchini/gi, "كوسة")
    .replace(/lean sirloin steak/gi, "ستيك سيرلوين قليل الدسم")
    .replace(/mashed sweet potato/gi, "بطاطس حلوة مهروسة")
    .replace(/steamed broccoli/gi, "بروكلي مطهو على البخار")
    .replace(/canned chickpeas/gi, "حمص معلب")
    .replace(/kalamata olives/gi, "زيتون كالاماتا")
    .replace(/lemon-herb dressing/gi, "تتبيلة الليمون والأعشاب")
    .replace(/turkey bacon/gi, "قديد الديك الرومي")
    .replace(/large wrap/gi, "لفافة كبيرة")
    .replace(/raw walnuts/gi, "عين جمل نيء")
    .replace(/raw pumpkin seeds/gi, "بذور يقطين نيئة")
    .replace(/celery sticks/gi, "أعواد كرفس")
    .replace(/dark chocolate/gi, "ช็อกโกแลตเข้ม")
    .replace(/raspberries/gi, "توت العليق")
    .replace(/sea salt/gi, "ملح البحر")
    .replace(/beef jerky/gi, "لحم مجفف")
    .replace(/mozzarella balls/gi, "كرات موزاريلا")
    .replace(/fresh basil/gi, "ريحان طازج")
    .replace(/wild rice/gi, "أرز بري")
    .replace(/cod fillet/gi, "فيليه سمك قد")
    .replace(/cooked couscous/gi, "كسكسي مطبوخ")
    .replace(/red lentils/gi, "عدس أحمر")
    .replace(/mixed vegetables/gi, "خضروات مشكلة")
    .replace(/brown rice/gi, "أرز بني")
    .replace(/ribeye steak/gi, "ستيك ريب آي")
    .replace(/roasted chicken/gi, "دجاج مشوي")
    .replace(/zoodles/gi, "حلزونات الكوسة")
    .replace(/black bean/gi, "فاصوليا سوداء")
    .replace(/shrimp/gi, "جمبري")
    .replace(/avocado/gi, "أفوكادو");

  return result;
}
