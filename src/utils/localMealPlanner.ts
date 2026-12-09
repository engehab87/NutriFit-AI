import { UserInputs, NutritionCalculations, WeeklyMealPlan, DayPlan, DailyMealPlan, MealItem } from '../types';

interface MealTemplate {
  name: string;
  portion: string;
  baseCalories: number;
  baseProtein: number; // in g
  baseCarbs: number; // in g
  baseFats: number; // in g
  diets: string[]; // standard, vegetarian, vegan, keto, mediterranean, low-carb
  avoidAllergies: string[]; // dairy, gluten, nuts, shellfish
}

const BREAKFASTS: MealTemplate[] = [
  {
    name: "Classic Avocado Toast with Eggs",
    portion: "2 slices whole wheat bread, 1/2 avocado, 2 poached eggs",
    baseCalories: 450,
    baseProtein: 22,
    baseCarbs: 35,
    baseFats: 24,
    diets: ["standard", "mediterranean", "low-carb"],
    avoidAllergies: ["gluten"]
  },
  {
    name: "High-Protein Berry Oatmeal Bowl",
    portion: "40g rolled oats, 1 scoop whey protein, 50g blueberries, 10g chia seeds",
    baseCalories: 380,
    baseProtein: 30,
    baseCarbs: 45,
    baseFats: 8,
    diets: ["standard", "vegetarian", "mediterranean"],
    avoidAllergies: ["dairy"]
  },
  {
    name: "Keto Spinach & Feta Scramble",
    portion: "3 large eggs, 50g fresh spinach, 30g feta cheese, 1 tbsp olive oil",
    baseCalories: 420,
    baseProtein: 25,
    baseCarbs: 4,
    baseFats: 34,
    diets: ["keto", "low-carb"],
    avoidAllergies: []
  },
  {
    name: "Tofu Scramble with Bell Peppers & Toast",
    portion: "150g firm tofu, 1/2 bell pepper, spinach, 1 slice sourdough toast, turmeric",
    baseCalories: 320,
    baseProtein: 18,
    baseCarbs: 38,
    baseFats: 10,
    diets: ["vegetarian", "vegan", "mediterranean"],
    avoidAllergies: ["gluten"]
  },
  {
    name: "Vegan Coconut Yogurt Parfait",
    portion: "150g coconut yogurt, 15g hemp seeds, 10g almonds, sliced strawberries",
    baseCalories: 350,
    baseProtein: 9,
    baseCarbs: 22,
    baseFats: 26,
    diets: ["vegan", "vegetarian", "keto"],
    avoidAllergies: ["nuts"]
  },
  {
    name: "Mediterranean Greek Yogurt Bowl",
    portion: "200g Greek yogurt (0%), 15g honey, 15g walnuts, pinch of cinnamon",
    baseCalories: 310,
    baseProtein: 22,
    baseCarbs: 28,
    baseFats: 11,
    diets: ["standard", "vegetarian", "mediterranean"],
    avoidAllergies: ["dairy", "nuts"]
  }
];

const MORNING_SNACKS: MealTemplate[] = [
  {
    name: "Greek Yogurt & Almonds",
    portion: "150g non-fat Greek yogurt, 10 almonds",
    baseCalories: 180,
    baseProtein: 18,
    baseCarbs: 10,
    baseFats: 8,
    diets: ["standard", "vegetarian", "mediterranean", "low-carb"],
    avoidAllergies: ["dairy", "nuts"]
  },
  {
    name: "Apple Slices with Peanut Butter",
    portion: "1 medium apple, 1.5 tbsp natural peanut butter",
    baseCalories: 220,
    baseProtein: 6,
    baseCarbs: 25,
    baseFats: 12,
    diets: ["standard", "vegetarian", "vegan", "mediterranean"],
    avoidAllergies: ["nuts"]
  },
  {
    name: "Keto Keto-Fat Bombs or Macadamia Nuts",
    portion: "20g macadamia nuts",
    baseCalories: 150,
    baseProtein: 2,
    baseCarbs: 3,
    baseFats: 16,
    diets: ["keto", "low-carb"],
    avoidAllergies: ["nuts"]
  },
  {
    name: "Hummus & Cucumber Slices",
    portion: "3 tbsp hummus, 1 cucumber (sliced)",
    baseCalories: 140,
    baseProtein: 5,
    baseCarbs: 15,
    baseFats: 8,
    diets: ["vegetarian", "vegan", "mediterranean"],
    avoidAllergies: []
  },
  {
    name: "Boiled Eggs & Sea Salt",
    portion: "2 large hard-boiled eggs",
    baseCalories: 145,
    baseProtein: 13,
    baseCarbs: 1,
    baseFats: 10,
    diets: ["standard", "vegetarian", "keto", "low-carb", "mediterranean"],
    avoidAllergies: []
  }
];

const LUNCHES: MealTemplate[] = [
  {
    name: "Grilled Chicken & Quinoa Salad",
    portion: "150g chicken breast, 80g cooked quinoa, 2 cups mixed greens, tomato, lemon-tahini dressing",
    baseCalories: 520,
    baseProtein: 42,
    baseCarbs: 45,
    baseFats: 16,
    diets: ["standard", "mediterranean", "low-carb"],
    avoidAllergies: []
  },
  {
    name: "Zesty Chickpea & Avocado Wrap",
    portion: "1 large whole wheat tortilla, 100g spiced chickpeas, 1/4 avocado, spinach, tomato",
    baseCalories: 460,
    baseProtein: 15,
    baseCarbs: 62,
    baseFats: 18,
    diets: ["vegetarian", "vegan", "mediterranean"],
    avoidAllergies: ["gluten"]
  },
  {
    name: "Keto Garlic Butter Salmon with Asparagus",
    portion: "150g salmon fillet, 120g sautéed asparagus, 1.5 tbsp grass-fed butter",
    baseCalories: 540,
    baseProtein: 34,
    baseCarbs: 6,
    baseFats: 42,
    diets: ["keto", "low-carb", "mediterranean"],
    avoidAllergies: ["dairy"]
  },
  {
    name: "Lentil Soup with Sourdough Bread",
    portion: "250ml red lentil & vegetable soup, 1 slice toasted sourdough pane",
    baseCalories: 410,
    baseProtein: 18,
    baseCarbs: 64,
    baseFats: 6,
    diets: ["vegetarian", "vegan", "mediterranean"],
    avoidAllergies: ["gluten"]
  },
  {
    name: "Tuna Salad with Olive Oil & Greens",
    portion: "1 can albacore tuna, 1 tbsp extra virgin olive oil, olives, cherry tomatoes, baby kale",
    baseCalories: 450,
    baseProtein: 32,
    baseCarbs: 8,
    baseFats: 32,
    diets: ["standard", "keto", "low-carb", "mediterranean"],
    avoidAllergies: []
  }
];

const AFTERNOON_SNACKS: MealTemplate[] = [
  {
    name: "Mixed Berries with Walnuts",
    portion: "80g mixed berries, 15g walnuts",
    baseCalories: 160,
    baseProtein: 3,
    baseCarbs: 12,
    baseFats: 12,
    diets: ["standard", "vegetarian", "vegan", "mediterranean"],
    avoidAllergies: ["nuts"]
  },
  {
    name: "Celery Stalks with Almond Butter",
    portion: "3 celery stalks, 1.5 tbsp almond butter",
    baseCalories: 190,
    baseProtein: 5,
    baseCarbs: 9,
    baseFats: 16,
    diets: ["standard", "vegetarian", "vegan", "keto", "low-carb"],
    avoidAllergies: ["nuts"]
  },
  {
    name: "Protein Shake",
    portion: "1 scoop plant-based or whey protein powder with water/almond milk",
    baseCalories: 140,
    baseProtein: 25,
    baseCarbs: 3,
    baseFats: 3,
    diets: ["standard", "vegetarian", "low-carb", "keto"],
    avoidAllergies: ["dairy"]
  },
  {
    name: "Edamame Bowls",
    portion: "100g steamed edamame pulses in pods, sea salt flakes",
    baseCalories: 120,
    baseProtein: 11,
    baseCarbs: 10,
    baseFats: 5,
    diets: ["vegetarian", "vegan", "mediterranean"],
    avoidAllergies: []
  }
];

const DINNERS: MealTemplate[] = [
  {
    name: "Lean Steak with Sweet Potato & Broccoli",
    portion: "150g grilled sirloin steak, 150g baked sweet potato, 100g steamed broccoli, olive oil pinch",
    baseCalories: 580,
    baseProtein: 44,
    baseCarbs: 42,
    baseFats: 22,
    diets: ["standard", "low-carb"],
    avoidAllergies: []
  },
  {
    name: "Baked Salmon with Mediterranean Herbs & Herbs",
    portion: "150g salmon fillet, 100g cooked brown rice, zucchini, lemon zest, feta crumble",
    baseCalories: 590,
    baseProtein: 36,
    baseCarbs: 48,
    baseFats: 25,
    diets: ["standard", "mediterranean"],
    avoidAllergies: ["dairy"]
  },
  {
    name: "Tofu Steak with Peanut Sauce & Quinoa",
    portion: "180g crispy organic tofu, 1 tbsp peanut-ginger sauce, 100g black or red quinoa",
    baseCalories: 510,
    baseProtein: 22,
    baseCarbs: 52,
    baseFats: 24,
    diets: ["vegetarian", "vegan"],
    avoidAllergies: ["nuts"]
  },
  {
    name: "Keto Roast Lemon Herb Chicken & Zoodles",
    portion: "180g roasted chicken thighs with skin on, 200g zucchini noodles sautèed in pasture butter",
    baseCalories: 610,
    baseProtein: 38,
    baseCarbs: 8,
    baseFats: 48,
    diets: ["keto", "low-carb"],
    avoidAllergies: ["dairy"]
  },
  {
    name: "Hearty Black Bean & Quinoa Chili Bowl",
    portion: "200ml black bean chili, 80g quinoa, cilantro, lime wedge, diced green peppers",
    baseCalories: 460,
    baseProtein: 16,
    baseCarbs: 74,
    baseFats: 10,
    diets: ["vegetarian", "vegan", "mediterranean"],
    avoidAllergies: []
  },
  {
    name: "Grilled Shrimp Skewers with Mediterranean Couscous",
    portion: "150g marinated grilled shrimp, 100g fluffy herb-seasoned couscous, grilled peppers & onions",
    baseCalories: 480,
    baseProtein: 32,
    baseCarbs: 55,
    baseFats: 14,
    diets: ["standard", "mediterranean"],
    avoidAllergies: ["shellfish", "gluten"]
  }
];

// Generates a 7-day meal plan mathematically aligned with the user's requirements
export function generateLocalMealPlan(inputs: UserInputs, calcs: NutritionCalculations): WeeklyMealPlan {
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  
  // Ratios of calories allocated per meal
  const mealCalorieRatios = {
    breakfast: 0.25,      // 25% of calories
    morningSnack: 0.10,   // 10%
    lunch: 0.30,          // 30%
    afternoonSnack: 0.10, // 10%
    dinner: 0.25           // 25%
  };  const dietPref = inputs.dietaryPreference;
  const allergies = inputs.allergies;

  // Split the custom allergies/exclusions into individual lowercase, trimmed non-empty keywords
  const customExcludeWords = inputs.customAllergies
    ? inputs.customAllergies.split(',').map(w => w.trim().toLowerCase()).filter(Boolean)
    : [];

  // Parse preferred custom meals
  const preferredMeals = inputs.preferredMeals || [];
  const mainPreferred: string[] = [];
  const lightPreferred: string[] = [];

  preferredMeals.forEach(meal => {
    const l = meal.toLowerCase();
    if (
      l.includes("chicken") || l.includes("beef") || l.includes("steak") || l.includes("liver") ||
      l.includes("fish") || l.includes("salmon") || l.includes("shrimp") || l.includes("tuna") ||
      l.includes("rice") || l.includes("curry") || l.includes("pasta") || l.includes("stew") ||
      l.includes("lentil") || l.includes("wrap") || l.includes("salad") || l.includes("burger") ||
      l.includes("kebab") || l.includes("kofta") || l.includes("shawarma") || l.includes("meat") ||
      l.includes("basmati")
    ) {
      mainPreferred.push(meal);
    } else {
      lightPreferred.push(meal);
    }
  });

  // Multi-day offset generator to ensure variety
  const getFilteredTemplates = (templates: MealTemplate[], targetCal: number, mealType: string) => {
    // Filter templates matching diet preferences and omitting allergies
    let filtered = templates.filter(t => {
      // Must support dietary preference
      if (!t.diets.includes(dietPref)) return false;
      
      // Must not contain triggered allergies
      for (const allergy of allergies) {
        if (t.avoidAllergies.includes(allergy)) return false;
      }
      
      // If custom exclusion is inside the name or portion (bilingual verification), exclude it
      const nameEn = t.name.toLowerCase();
      const portionEn = t.portion.toLowerCase();
      const nameAr = translateLocalMealToArabic(t.name).toLowerCase();
      const portionAr = translateLocalMealToArabic(t.portion).toLowerCase();

      for (const word of customExcludeWords) {
        if (
          nameEn.includes(word) ||
          portionEn.includes(word) ||
          nameAr.includes(word) ||
          portionAr.includes(word)
        ) {
          return false;
        }
      }

      return true;
    });

    // If zero templates match (extreme allergy combinations), fall back to standard templates or any safe template
    if (filtered.length === 0) {
      filtered = templates.filter(t => {
        // Just avoid allergies if possible
        for (const allergy of allergies) {
          if (t.avoidAllergies.includes(allergy)) return false;
        }
        return true;
      });
    }

    if (filtered.length === 0) {
      // Absolute raw fallback
      filtered = [templates[0]];
    }

    return filtered;
  };

  const targetCal = calcs.targetCalories;

  const rawPlan = days.map((day, dayIndex) => {
    // Select templates dynamically with offset based on dayIndex to ensure variety
    const breakfastList = getFilteredTemplates(BREAKFASTS, targetCal * mealCalorieRatios.breakfast, 'breakfast');
    const mSnackList = getFilteredTemplates(MORNING_SNACKS, targetCal * mealCalorieRatios.morningSnack, 'morningSnack');
    const lunchList = getFilteredTemplates(LUNCHES, targetCal * mealCalorieRatios.lunch, 'lunch');
    const aSnackList = getFilteredTemplates(AFTERNOON_SNACKS, targetCal * mealCalorieRatios.afternoonSnack, 'afternoonSnack');
    const dinnerList = getFilteredTemplates(DINNERS, targetCal * mealCalorieRatios.dinner, 'dinner');

    const bTemp = breakfastList[dayIndex % breakfastList.length];
    const msTemp = mSnackList[dayIndex % mSnackList.length];
    const lTemp = lunchList[dayIndex % lunchList.length];
    const asTemp = aSnackList[dayIndex % aSnackList.length];
    const dTemp = dinnerList[dayIndex % dinnerList.length];

    // Helper to scale portion size name and nutrients
    const scaleMealElement = (temp: MealTemplate, targetCalForMeal: number, idx: string): MealItem => {
      const scale = targetCalForMeal / temp.baseCalories;
      
      // Round macros sensibly
      const calories = Math.round(temp.baseCalories * scale);
      const protein = Math.round(temp.baseProtein * scale);
      const carbs = Math.round(temp.baseCarbs * scale);
      const fats = Math.round(temp.baseFats * scale);

      // Nicely scale portion descriptors if they contain quantities starting with numbers
      let portion = temp.portion;
      if (scale !== 1) {
        // Look for common patterns e.g., "2 slices", "150g"
        portion = temp.portion.replace(/(\d+(\.\d+)?)\s*(g|ml|tbsp|tsp|slice|slices|scoop|scoops|cup|cups|large egg|large eggs|almond|almonds|walnut|walnuts)/gi, (match, num, dec, unit) => {
          const val = parseFloat(num);
          const scaledVal = Math.round(val * scale * 10) / 10;
          return `${scaledVal} ${unit}`;
        });
      }

      return {
        id: `${dayIndex}-${idx}-${temp.name.slice(0, 3)}`,
        name: temp.name,
        nameAr: translateLocalMealToArabic(temp.name),
        portion,
        portionAr: translateLocalMealToArabic(portion),
        calories,
        protein,
        carbs,
        fats
      };
    };

    // Helper to dynamically build preferred meals
    const createPreferredMealElement = (mealName: string, targetCalForMeal: number, idx: string): MealItem => {
      const name = mealName.charAt(0).toUpperCase() + mealName.slice(1);
      const l = name.toLowerCase();

      // Estimate base nutritional densities & typical macro splits
      let baseServCal = 300;
      let ratioP = 0.3; // 30% protein
      let ratioC = 0.4; // 40% carbs
      let ratioF = 0.3; // 30% fats
      let basePortionEn = "1 customized portion";
      let basePortionAr = "حصة واحدة مخصصة";

      if (l.includes("chicken")) {
        baseServCal = 350;
        ratioP = 0.5;
        ratioC = 0.1;
        ratioF = 0.4;
        basePortionEn = "150g grilled chicken breast, 85g sautéed greens";
        basePortionAr = "150 جرام صدر دجاج مشوي، 85 جرام خضروات مشوحة";
      } else if (l.includes("liver")) {
        baseServCal = 360;
        ratioP = 0.55;
        ratioC = 0.15;
        ratioF = 0.3;
        basePortionEn = "150g seared beef liver, sliced onions & peppers";
        basePortionAr = "150 جرام كبدة بقري مطهوة، مع شرائح بصل وفلفل";
      } else if (l.includes("tuna")) {
        baseServCal = 280;
        ratioP = 0.6;
        ratioC = 0.1;
        ratioF = 0.3;
        basePortionEn = "1 can premium tuna, 1 tbsp olive oil, fresh greens";
        basePortionAr = "علبة تونة فاخرة، 1 ملعقة زيت زيتون، خضار ورقي طازج";
      } else if (l.includes("salmon")) {
        baseServCal = 400;
        ratioP = 0.4;
        ratioC = 0.05;
        ratioF = 0.55;
        basePortionEn = "150g baked salmon fillet, lemon wedge & asparagus";
        basePortionAr = "150 جرام فيليه سلمون مخبوز، ليمون وهليون";
      } else if (l.includes("shrimp")) {
        baseServCal = 250;
        ratioP = 0.65;
        ratioC = 0.15;
        ratioF = 0.2;
        basePortionEn = "165g garlic sautéed shrimp, zucchini noodles";
        basePortionAr = "165 جرام جمبري بالثوم والتشويح، مع نودلز كوسة";
      } else if (l.includes("steak") || l.includes("beef") || l.includes("meat")) {
        baseServCal = 450;
        ratioP = 0.45;
        ratioC = 0.1;
        ratioF = 0.45;
        basePortionEn = "150g lean grilled beef steak, steamed broccoli florets";
        basePortionAr = "150 جرام ستيك بقري قليل الدسم، قطع بروكلي مطهوة";
      } else if (l.includes("rice") || l.includes("basmati")) {
        baseServCal = 280;
        ratioP = 0.1;
        ratioC = 0.8;
        ratioF = 0.1;
        basePortionEn = "150g steamed basmati rice, sautéed bell peppers";
        basePortionAr = "150 جرام أرز بسمتي بري وبخار، مع فلفل حلو";
      } else if (l.includes("yogurt") || l.includes("yougurt")) {
        baseServCal = 180;
        ratioP = 0.45;
        ratioC = 0.25;
        ratioF = 0.3;
        basePortionEn = "180g low-fat Greek yogurt, drizzle of natural honey";
        basePortionAr = "180 جرام زبادي يوناني قليل الدسم، عسل طبيعي";
      } else if (l.includes("oats") || l.includes("oatmeal")) {
        baseServCal = 250;
        ratioP = 0.15;
        ratioC = 0.65;
        ratioF = 0.2;
        basePortionEn = "55g organic rolled oats cooked in almond milk";
        basePortionAr = "55 جرام شوفان عضوي مطبوخ بحليب اللوز";
      } else if (l.includes("egg") || l.includes("eggs")) {
        baseServCal = 200;
        ratioP = 0.4;
        ratioC = 0.05;
        ratioF = 0.55;
        basePortionEn = "3 large scrambled or organic boiled eggs";
        basePortionAr = "3 بيضات مخفوقة أو مسلوقة كبيرة وعضوية";
      } else if (l.includes("shake") || l.includes("protein")) {
        baseServCal = 200;
        ratioP = 0.7;
        ratioC = 0.15;
        ratioF = 0.15;
        basePortionEn = "1.5 scoop clean protein isolate, 275ml water";
        basePortionAr = "مكيال ونصف بروتين نقي معزول، 275 مل ماء";
      } else if (l.includes("salad")) {
        baseServCal = 220;
        ratioP = 0.25;
        ratioC = 0.35;
        ratioF = 0.4;
        basePortionEn = "Large bowl of diverse greens, olive oil & mixed seeds";
        basePortionAr = "وعاء كبير من الخضار المشكل، زيت زيتون وبذور صحية";
      }

      const calories = Math.round(targetCalForMeal);
      const protein = Math.round((calories * ratioP) / 4);
      const carbs = Math.round((calories * ratioC) / 4);
      const fats = Math.round((calories * ratioF) / 9);

      // Scale quantities if not baseServCal
      const scale = targetCalForMeal / baseServCal;
      let portion = basePortionEn;
      let portionAr = basePortionAr;

      if (scale !== 1) {
        portion = basePortionEn.replace(/(\d+(\.\d+)?)\s*(g|ml|tbsp|tsp|slice|slices|scoop|scoops|cup|cups|large egg|large eggs|almond|almonds|walnut|walnuts)/gi, (match, num, dec, unit) => {
          const val = parseFloat(num);
          const scaledVal = Math.round(val * scale * 10) / 10;
          return `${scaledVal} ${unit}`;
        });

        portionAr = basePortionAr.replace(/(\d+(\.\d+)?)\s*(ج|جرام|مل|كوب|بيض|بيضة)/gi, (match, num, dec, unit) => {
          const val = parseFloat(num);
          const scaledVal = Math.round(val * scale * 10) / 10;
          return `${scaledVal} ${unit}`;
        });
      }

      let nameAr = name;
      if (l === "chicken") nameAr = "دجاج مخصص";
      else if (l.includes("chicken")) nameAr = `دجاج (${name})`;
      else if (l === "liver") nameAr = "كبدة مخصصة";
      else if (l.includes("liver")) nameAr = `كبدة (${name})`;
      else if (l === "basmati" || l.includes("basmati rice")) nameAr = "أرز بسمتي مخصص";
      else if (l === "tuna") nameAr = "تونة مخصصة";
      else if (l.includes("tuna")) nameAr = `تونة (${name})`;
      else if (l === "greek yougurt" || l === "greek yogurt") nameAr = "زبادي يوناني مخصص";
      else if (l.includes("yogurt") || l.includes("yougurt")) nameAr = `زبادي (${name})`;
      else {
        nameAr = `${name} مخصص`;
      }

      return {
        id: `${dayIndex}-${idx}-preferred`,
        name,
        nameAr: translateLocalMealToArabic(name) || nameAr,
        portion,
        portionAr: translateLocalMealToArabic(portion) || portionAr,
        calories,
        protein,
        carbs,
        fats
      };
    };

    let bItem = scaleMealElement(bTemp, targetCal * mealCalorieRatios.breakfast, 'breakfast');
    let msItem = scaleMealElement(msTemp, targetCal * mealCalorieRatios.morningSnack, 'm-snack');
    let lItem = scaleMealElement(lTemp, targetCal * mealCalorieRatios.lunch, 'lunch');
    let asItem = scaleMealElement(asTemp, targetCal * mealCalorieRatios.afternoonSnack, 'a-snack');
    let dItem = scaleMealElement(dTemp, targetCal * mealCalorieRatios.dinner, 'dinner');

    // Integrate user's main dynamic courses
    if (mainPreferred.length > 0) {
      if (dayIndex % 2 === 0) {
        const mealName = mainPreferred[dayIndex % mainPreferred.length];
        lItem = createPreferredMealElement(mealName, targetCal * mealCalorieRatios.lunch, 'lunch');
      } else {
        const mealName = mainPreferred[dayIndex % mainPreferred.length];
        dItem = createPreferredMealElement(mealName, targetCal * mealCalorieRatios.dinner, 'dinner');
      }
    }

    // Integrate user's light snack preferences
    if (lightPreferred.length > 0) {
      if (dayIndex % 2 === 0) {
        const mealName = lightPreferred[dayIndex % lightPreferred.length];
        msItem = createPreferredMealElement(mealName, targetCal * mealCalorieRatios.morningSnack, 'm-snack');
      } else {
        const mealName = lightPreferred[dayIndex % lightPreferred.length];
        asItem = createPreferredMealElement(mealName, targetCal * mealCalorieRatios.afternoonSnack, 'a-snack');
      }
    }

    const meals: DailyMealPlan = {
      breakfast: [bItem],
      morningSnack: [msItem],
      lunch: [lItem],
      afternoonSnack: [asItem],
      dinner: [dItem]
    };

    // Summations
    const totals = {
      calories: bItem.calories + msItem.calories + lItem.calories + asItem.calories + dItem.calories,
      protein: bItem.protein + msItem.protein + lItem.protein + asItem.protein + dItem.protein,
      carbs: bItem.carbs + msItem.carbs + lItem.carbs + asItem.carbs + dItem.carbs,
      fats: bItem.fats + msItem.fats + lItem.fats + asItem.fats + dItem.fats,
    };

    return {
      dayName: day,
      meals,
      totals
    };
  });

  return sanitizeWeeklyPlan(rawPlan, inputs, calcs);
}

export function sanitizeWeeklyPlan(plan: WeeklyMealPlan, inputs: UserInputs, calcs: NutritionCalculations): WeeklyMealPlan {
  const customExcludeWords = inputs.customAllergies
    ? inputs.customAllergies.split(',').map(w => w.trim().toLowerCase()).filter(Boolean)
    : [];

  if (customExcludeWords.length === 0) return plan;

  const getAlternativeMeal = (mealType: string, targetCal: number, dayIndex: number): MealItem => {
    let templates: MealTemplate[] = [];
    if (mealType === 'breakfast') templates = BREAKFASTS;
    else if (mealType === 'morningSnack') templates = MORNING_SNACKS;
    else if (mealType === 'lunch') templates = LUNCHES;
    else if (mealType === 'afternoonSnack') templates = AFTERNOON_SNACKS;
    else if (mealType === 'dinner') templates = DINNERS;

    const hasExclusionViolation = (tName: string, tPortion: string): boolean => {
      const nameEn = tName.toLowerCase();
      const portionEn = tPortion.toLowerCase();
      const nameAr = (translateLocalMealToArabic(tName) || '').toLowerCase();
      const portionAr = (translateLocalMealToArabic(tPortion) || '').toLowerCase();

      for (const word of customExcludeWords) {
        if (
          nameEn.includes(word) ||
          portionEn.includes(word) ||
          nameAr.includes(word) ||
          portionAr.includes(word)
        ) {
          return true;
        }
      }
      return false;
    };

    // Filter templates safely conforming to preferences and exclusions
    let safeTemplates = templates.filter(t => {
      if (!t.diets.includes(inputs.dietaryPreference)) return false;
      for (const allergy of inputs.allergies || []) {
        if (t.avoidAllergies.includes(allergy)) return false;
      }
      return !hasExclusionViolation(t.name, t.portion);
    });

    if (safeTemplates.length === 0) {
      // Fallback with lesser constraints (just allergies + exclusions)
      safeTemplates = templates.filter(t => {
        for (const allergy of inputs.allergies || []) {
          if (t.avoidAllergies.includes(allergy)) return false;
        }
        return !hasExclusionViolation(t.name, t.portion);
      });
    }

    if (safeTemplates.length === 0) {
      // Fallback: strictly avoid custom exclusions regardless of allergies or diets
      safeTemplates = templates.filter(t => !hasExclusionViolation(t.name, t.portion));
    }

    if (safeTemplates.length === 0) {
      // Last absolute fallback if everything is matched as invalid
      safeTemplates = [templates[0]];
    }

    // Pick one
    const temp = safeTemplates[dayIndex % safeTemplates.length];
    const scale = targetCal / temp.baseCalories;
    const calories = Math.round(temp.baseCalories * scale);
    const protein = Math.round(temp.baseProtein * scale);
    const carbs = Math.round(temp.baseCarbs * scale);
    const fats = Math.round(temp.baseFats * scale);

    let portion = temp.portion;
    if (scale !== 1) {
      portion = temp.portion.replace(/(\d+(\.\d+)?)\s*(g|ml|tbsp|tsp|slice|slices|scoop|scoops|cup|cups|large egg|large eggs|almond|almonds|walnut|walnuts)/gi, (match, num, dec, unit) => {
        const val = parseFloat(num);
        const scaledVal = Math.round(val * scale * 10) / 10;
        return `${scaledVal} ${unit}`;
      });
    }

    return {
      id: `${dayIndex}-${mealType.slice(0, 3)}-alt-${temp.name.slice(0, 3)}`,
      name: temp.name,
      nameAr: translateLocalMealToArabic(temp.name),
      portion,
      portionAr: translateLocalMealToArabic(portion),
      calories,
      protein,
      carbs,
      fats
    };
  };

  return plan.map((day, dayIndex) => {
    const checkAndSanitizeMeals = (items: MealItem[], mealType: string, targetCalForMeal: number): MealItem[] => {
      const sanitized: MealItem[] = [];
      let substitutedAny = false;

      for (const item of items) {
        let hasViolation = false;
        const nameEn = item.name.toLowerCase();
        const portionEn = item.portion?.toLowerCase() || '';
        const nameAr = (item.nameAr || '').toLowerCase();
        const portionAr = (item.portionAr || '').toLowerCase();

        for (const word of customExcludeWords) {
          if (
            nameEn.includes(word) ||
            portionEn.includes(word) ||
            nameAr.includes(word) ||
            portionAr.includes(word)
          ) {
            hasViolation = true;
            break;
          }
        }

        if (hasViolation) {
          substitutedAny = true;
        } else {
          sanitized.push(item);
        }
      }

      if (substitutedAny || sanitized.length === 0) {
        // If there was any violation or the meal was left empty, return safe alternative
        const altMeal = getAlternativeMeal(mealType, targetCalForMeal, dayIndex);
        return [altMeal];
      }

      return sanitized;
    };

    const targetCal = calcs.targetCalories;
    const mealCalorieRatios = {
      breakfast: 0.25,
      morningSnack: 0.10,
      lunch: 0.30,
      afternoonSnack: 0.10,
      dinner: 0.25,
    };

    const sBreakfast = checkAndSanitizeMeals(day.meals.breakfast, 'breakfast', targetCal * mealCalorieRatios.breakfast);
    const sMorningSnack = checkAndSanitizeMeals(day.meals.morningSnack, 'morningSnack', targetCal * mealCalorieRatios.morningSnack);
    const sLunch = checkAndSanitizeMeals(day.meals.lunch, 'lunch', targetCal * mealCalorieRatios.lunch);
    const sAfternoonSnack = checkAndSanitizeMeals(day.meals.afternoonSnack, 'afternoonSnack', targetCal * mealCalorieRatios.afternoonSnack);
    const sDinner = checkAndSanitizeMeals(day.meals.dinner, 'dinner', targetCal * mealCalorieRatios.dinner);

    const calcSum = (itemsList: MealItem[]) => {
      return itemsList.reduce((acc, item) => ({
        calories: acc.calories + item.calories,
        protein: acc.protein + item.protein,
        carbs: acc.carbs + item.carbs,
        fats: acc.fats + item.fats,
      }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
    };

    const bSum = calcSum(sBreakfast);
    const msSum = calcSum(sMorningSnack);
    const lSum = calcSum(sLunch);
    const asSum = calcSum(sAfternoonSnack);
    const dSum = calcSum(sDinner);

    return {
      dayName: day.dayName,
      meals: {
        breakfast: sBreakfast,
        morningSnack: sMorningSnack,
        lunch: sLunch,
        afternoonSnack: sAfternoonSnack,
        dinner: sDinner
      },
      totals: {
        calories: bSum.calories + msSum.calories + lSum.calories + asSum.calories + dSum.calories,
        protein: bSum.protein + msSum.protein + lSum.protein + asSum.protein + dSum.protein,
        carbs: bSum.carbs + msSum.carbs + lSum.carbs + asSum.carbs + dSum.carbs,
        fats: bSum.fats + msSum.fats + lSum.fats + asSum.fats + dSum.fats,
      }
    };
  });
}

export function generateShoppingList(weeklyPlan: WeeklyMealPlan): { name: string; amount: string; category: string }[] {
  const itemsMap: { [foodName: string]: { amountStr: string; kcal: number; category: string } } = {};

  const categorize = (name: string): string => {
    const l = name.toLowerCase();
    if (l.includes("chicken") || l.includes("beef") || l.includes("steak") || l.includes("pork") || l.includes("turkey")) return "Meat & Poultry";
    if (l.includes("salmon") || l.includes("tuna") || l.includes("shrimp") || l.includes("shellfish") || l.includes("cod")) return "Seafood";
    if (l.includes("egg") || l.includes("eggs") || l.includes("yogurt") || l.includes("cheese") || l.includes("feta") || l.includes("butter") || l.includes("dairy")) return "Dairy & Eggs";
    if (l.includes("spinach") || l.includes("broccoli") || l.includes("asparagus") || l.includes("kale") || l.includes("pepper") || l.includes("peppers") || l.includes("zucchini") || l.includes("lettuce") || l.includes("salad") || l.includes("cucumber") || l.includes("tomatoes") || l.includes("tomato")) return "Vegetables";
    if (l.includes("berry") || l.includes("berries") || l.includes("apple") || l.includes("strawberry") || l.includes("strawberries") || l.includes("blueberries") || l.includes("lemon") || l.includes("lime")) return "Fruits";
    if (l.includes("quinoa") || l.includes("rice") || l.includes("chia") || l.includes("flax") || l.includes("hemp") || l.includes("oats") || l.includes("bread") || l.includes("sourdough") || l.includes("wrap") || l.includes("tortilla") || l.includes("couscous") || l.includes("lentil")) return "Grains & Fibers";
    if (l.includes("almond") || l.includes("walnut") || l.includes("walnuts") || l.includes("almonds") || l.includes("nut") || l.includes("nuts") || l.includes("macadamia") || l.includes("peanut")) return "Nuts & Seeds";
    if (l.includes("hummus") || l.includes("tahini") || l.includes("oil") || l.includes("coconut") || l.includes("dressing") || l.includes("chili") || l.includes("sauce")) return "Oils, Sauces & Condiments";
    return "Pantry & Other";
  };

  weeklyPlan.forEach(day => {
    const allMealItems = [
      ...day.meals.breakfast,
      ...day.meals.morningSnack,
      ...day.meals.lunch,
      ...day.meals.afternoonSnack,
      ...day.meals.dinner
    ];

    allMealItems.forEach(item => {
      // Combine ingredients based on base name
      const key = item.name;
      if (!itemsMap[key]) {
        itemsMap[key] = {
          amountStr: item.portion,
          kcal: item.calories,
          category: categorize(item.name)
        };
      } else {
        // Just note that it is featured multiple times in portions
        // For a beautiful display, let's keep track of simple frequency / scaling if we can parse it, or append them
        // In Shopping list we can display portion requirement list
      }
    });
  });

  return Object.keys(itemsMap).map(name => {
    return {
      name,
      amount: itemsMap[name].amountStr,
      category: itemsMap[name].category
    };
  });
}

export function translateLocalMealToArabic(text: string): string {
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
    .replace(/dark chocolate/gi, "شوكولاتة داكنة")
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
