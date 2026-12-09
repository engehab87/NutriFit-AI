export interface UserInputs {
  name: string;
  height: number; // in cm
  heightUnit: 'cm' | 'ft-in';
  heightFt: number;
  heightIn: number;
  weight: number; // in kg
  weightUnit: 'kg' | 'lbs';
  age: number;
  gender: 'male' | 'female';
  activityLevel: 'sedentary' | 'lightly-active' | 'moderately-active' | 'very-active' | 'athlete';
  goal: 'weight-loss' | 'weight-maintenance' | 'muscle-gain' | 'fat-loss';
  dietaryPreference: 'standard' | 'vegetarian' | 'vegan' | 'keto' | 'mediterranean' | 'low-carb';
  allergies: string[]; // 'dairy', 'gluten', 'nuts', 'shellfish', etc.
  customAllergies: string;
  preferredMeals?: string[]; // user custom meals that they want to be scheduled and adapted
}

export interface NutritionCalculations {
  bmi: number;
  bmiStatus: 'Underweight' | 'Normal weight' | 'Overweight' | 'Obese';
  bmr: number; // Basal Metabolic Rate
  tdee: number; // Total Daily Energy Expenditure
  targetCalories: number;
  macros: {
    protein: number; // grams
    carbs: number; // grams
    fats: number; // grams
  };
  waterRecommendation: number; // In Liters
}

export interface MealItem {
  id: string;
  name: string;
  nameAr?: string;
  portion: string;
  portionAr?: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface DailyMealPlan {
  breakfast: MealItem[];
  morningSnack: MealItem[];
  lunch: MealItem[];
  afternoonSnack: MealItem[];
  dinner: MealItem[];
}

export interface DayPlan {
  dayName: string; // "Monday", "Tuesday", etc.
  meals: DailyMealPlan;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
}

export type WeeklyMealPlan = DayPlan[];

export interface UserProfile {
  id: string;
  name: string;
  createdAt: string;
  inputs: UserInputs;
  calculations: NutritionCalculations;
  weeklyPlan: WeeklyMealPlan | null;
  waterIntakeMl: number; // Progress for today
  customFoodLogs: {
    [dateStr: string]: {
      [mealName: string]: MealItem[];
    };
  };
  paymentStatus?: 'none' | 'pending' | 'approved';
  selectedPlan?: string;
  paymentProofUrl?: string;
  paymentProofName?: string;
  paymentSubmittedAt?: string;
  trialExpired?: boolean;
}

export interface UserAccount {
  id: string;
  email: string;
  password?: string;
  role: 'user' | 'admin';
  profileId?: string;
}

