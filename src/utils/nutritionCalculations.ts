import { UserInputs, NutritionCalculations } from '../types';

export function calculateNutrition(inputs: UserInputs): NutritionCalculations {
  // Convert units to metric if needed
  let weightKg = inputs.weight;
  if (inputs.weightUnit === 'lbs') {
    weightKg = inputs.weight * 0.45359237;
  }

  let heightCm = inputs.height;
  if (inputs.heightUnit === 'ft-in') {
    heightCm = (inputs.heightFt * 12 + inputs.heightIn) * 2.54;
  }

  // Calculate BMI
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);

  let bmiStatus: 'Underweight' | 'Normal weight' | 'Overweight' | 'Obese' = 'Normal weight';
  if (bmi < 18.5) {
    bmiStatus = 'Underweight';
  } else if (bmi < 25) {
    bmiStatus = 'Normal weight';
  } else if (bmi < 30) {
    bmiStatus = 'Overweight';
  } else {
    bmiStatus = 'Obese';
  }

  // Calculate BMR using Mifflin-St Jeor Equation
  let bmr = 0;
  if (inputs.gender === 'male') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * inputs.age + 5;
  } else if (inputs.gender === 'female') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * inputs.age - 161;
  } else {
    // Other / Neutral (average)
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * inputs.age - 78;
  }

  // Calculate TDEE using Activity Multipliers
  let activityMultiplier = 1.2;
  switch (inputs.activityLevel) {
    case 'sedentary':
      activityMultiplier = 1.2;
      break;
    case 'lightly-active':
      activityMultiplier = 1.375;
      break;
    case 'moderately-active':
      activityMultiplier = 1.55;
      break;
    case 'very-active':
      activityMultiplier = 1.725;
      break;
    case 'athlete':
      activityMultiplier = 1.9;
      break;
  }

  const tdee = bmr * activityMultiplier;

  // Calculate target calories based on goal
  let targetCalories = tdee;
  switch (inputs.goal) {
    case 'weight-loss':
      targetCalories = tdee - 500;
      break;
    case 'fat-loss':
      targetCalories = tdee - 350;
      break;
    case 'weight-maintenance':
      targetCalories = tdee;
      break;
    case 'muscle-gain':
      targetCalories = tdee + 300;
      break;
  }

  // Apply healthy floors
  const safetyFloor = inputs.gender === 'female' ? 1200 : 1500;
  if (targetCalories < safetyFloor) {
    targetCalories = safetyFloor;
  }

  // Calculate macro splits: Protein (4 kcal/g), Carbs (4 kcal/g), Fat (9 kcal/g)
  let pPct = 0.30;
  let cPct = 0.40;
  let fPct = 0.30;

  // Adjust ratios based on dietary preference and fitness goal
  if (inputs.dietaryPreference === 'keto') {
    pPct = 0.25;
    cPct = 0.05;
    fPct = 0.70;
  } else if (inputs.dietaryPreference === 'low-carb') {
    pPct = 0.35;
    cPct = 0.15;
    fPct = 0.50;
  } else if (inputs.dietaryPreference === 'mediterranean') {
    pPct = 0.25;
    cPct = 0.45;
    fPct = 0.30;
  } else {
    // Standard, Vegetarian, Vegan with Goal adjustments
    if (inputs.goal === 'muscle-gain') {
      pPct = 0.30;
      cPct = 0.50;
      fPct = 0.20;
    } else if (inputs.goal === 'weight-loss' || inputs.goal === 'fat-loss') {
      pPct = 0.35;
      cPct = 0.35;
      fPct = 0.30;
    }
  }

  const proteinGrams = Math.round((targetCalories * pPct) / 4);
  const carbsGrams = Math.round((targetCalories * cPct) / 4);
  const fatsGrams = Math.round((targetCalories * fPct) / 9);

  // Water Intake recommendation: Active lifestyle requires more water
  let waterLiters = weightKg * 0.033;
  if (inputs.activityLevel === 'lightly-active') waterLiters += 0.4;
  else if (inputs.activityLevel === 'moderately-active') waterLiters += 0.8;
  else if (inputs.activityLevel === 'very-active') waterLiters += 1.2;
  else if (inputs.activityLevel === 'athlete') waterLiters += 1.5;

  return {
    bmi: Math.round(bmi * 10) / 10,
    bmiStatus,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetCalories: Math.round(targetCalories),
    macros: {
      protein: proteinGrams,
      carbs: carbsGrams,
      fats: fatsGrams,
    },
    waterRecommendation: Math.round(waterLiters * 10) / 10,
  };
}
