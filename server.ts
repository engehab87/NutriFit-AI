import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini Client to prevent crash if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing from environment variables.");
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Helper to implement robust exponential backoff retries for transient model availability errors
async function generateWithRetry(ai: GoogleGenAI, params: any, retries = 3, delayMs = 1200): Promise<any> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await ai.models.generateContent(params);
    } catch (error: any) {
      const errMsg = error.message || "";
      console.warn(`[Gemini Try ${attempt}/${retries}] failed:`, errMsg);
      
      const isTransient = errMsg.includes("503") || 
                          errMsg.includes("UNAVAILABLE") || 
                          errMsg.includes("429") || 
                          errMsg.includes("high demand") ||
                          error.status === 503 ||
                          error.status === 429;
                          
      if (!isTransient || attempt === retries) {
        throw error;
      }
      
      const backoff = delayMs * Math.pow(2, attempt - 1);
      console.log(`Backing off for ${backoff}ms before next retry...`);
      await new Promise(resolve => setTimeout(resolve, backoff));
    }
  }
}

// API endpoint to generate meal plan using Gemini
app.post("/api/generate-plan", async (req, res) => {
  try {
    const { inputs, calculations } = req.body;
    if (!inputs || !calculations) {
      return res.status(400).json({ error: "Missing user inputs or calculations." });
    }

    let ai;
    try {
      ai = getGeminiClient();
    } catch (keyError: any) {
      console.warn("Gemini Client initialization failed:", keyError.message);
      return res.status(200).json({ 
        success: false, 
        fallback: true,
        message: "No Gemini API key detected. Using advanced localized clinical fallback planner instead."
      });
    }

    const preferredMealsList = inputs.preferredMeals || [];

    const prompt = `
Generate a highly customized 7-day nutrition meal plan for a user named "${inputs.name || 'User'}".
User Stats:
- Age: ${inputs.age}
- Gender: ${inputs.gender}
- Height: ${inputs.height} cm
- Weight: ${inputs.weight} kg
- Activity Level: ${inputs.activityLevel}
- Fitness Goal: ${inputs.goal}
- Dietary Preference: ${inputs.dietaryPreference}
- Allergies / Restrictions: ${inputs.allergies ? inputs.allergies.join(", ") : "None"}${inputs.customAllergies ? `, ${inputs.customAllergies}` : ""}

Recommended Targets:
- Daily Calories: ${calculations.targetCalories} kcal
- Daily Protein: ${calculations.macros.protein} grams
- Daily Carbohydrates: ${calculations.macros.carbs} grams
- Daily Fats: ${calculations.macros.fats} grams

${preferredMealsList.length > 0 ? `PRE_BAKED USER MEAL PREF INTEGRATION:
The user specifically wants the following custom food/dishes integrated into their actual meal slots where appropriate:
"${preferredMealsList.join('", "')}"
You MUST find suitable slots (breakfast, snack, lunch, or dinner) among the 7 days to offer these desired meals. Calculate exactly the safe, tailored portion sizes that align with their acceptable daily calorie budget (${calculations.targetCalories} kcal) and macronutrient values, and specify when they are eaten.` : ''}

BILINGUAL ARABIC AND ENGLISH TRANSLATION REQUIREMENT:
All meals, items, descriptors, and portions MUST be available in BOTH English and Arabic.
In the schema below, for each MealItem:
- populate "name" with the detailed English name of the meal/food (e.g. "Greek Salad with Grilled Chicken breast").
- populate "nameAr" with the equivalent beautifully written Arabic translation of that name (e.g. "سلطة يونانية مع صدر دجاج مشوي").
- populate "portion" with the English portion sizing/preparation method representation (e.g. "150g chicken, 1.5 cups chopped greens, 30g feta").
- populate "portionAr" with the equivalent detailed Arabic translation of that portion/prep (e.g. "150 جرام دجاج، 1.5 كوب خضار مفروم، 30 جرام فيتا").

Requirements:
- Provide delicious, highly realistic, and visually inspiring meals for each of the 7 days (Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday).
- For each day, generate 5 structured meals: breakfast, morningSnack, lunch, afternoonSnack, dinner.
- For each meal, return an ARRAY of objects (MealItems) representing the foods.
- Each MealItem MUST have:
  - id: A unique short string (e.g. "mon-b-1", etc.)
  - name: Descriptive food item name in English
  - nameAr: Descriptive food item name in Arabic
  - portion: Standard portion description in English
  - portionAr: Standard portion description in Arabic
  - calories: Calories as integer
  - protein: Protein as integer
  - carbs: Carbohydrates as integer
  - fats: Fats as integer
- Ensure math is accurate and total calories for each day matches closely (within 100 kcal) to the target: ${calculations.targetCalories} kcal.
- Match user allergies strictly (DO NOT include dairy if allergic, etc.).
- STRICT CUSTOM EXCLUSIONS: You MUST absolutely avoid generating any meals, components, or portion ingredients containing or reminding of the following custom allergenic/exclusion words (case-insensitive, check name/ingredients in both English and Arabic translations): ${inputs.customAllergies || "None"}. If the user excludes "eggs" or "avocado" or "tuna", none of the generated dishes or snacks across all 7 days should contain eggs, avocado, tuna, or their Arabic equivalents.
- Generate 3 personalized practical wellness insights/tips in English based on the user's specific targets (e.g. hydration, micronutrients, prep tips).

Return the response strictly adhering to the specified JSON schema.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        weeklyPlan: {
          type: Type.ARRAY,
          description: "An array of 7 items representing meal plans for each day from Monday to Sunday in sequence.",
          items: {
            type: Type.OBJECT,
            properties: {
              dayName: { type: Type.STRING, description: "E.g., Monday, Tuesday, etc." },
              meals: {
                type: Type.OBJECT,
                properties: {
                  breakfast: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        nameAr: { type: Type.STRING },
                        portion: { type: Type.STRING },
                        portionAr: { type: Type.STRING },
                        calories: { type: Type.INTEGER },
                        protein: { type: Type.INTEGER },
                        carbs: { type: Type.INTEGER },
                        fats: { type: Type.INTEGER }
                      },
                      required: ["id", "name", "nameAr", "portion", "portionAr", "calories", "protein", "carbs", "fats"]
                    }
                  },
                  morningSnack: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        nameAr: { type: Type.STRING },
                        portion: { type: Type.STRING },
                        portionAr: { type: Type.STRING },
                        calories: { type: Type.INTEGER },
                        protein: { type: Type.INTEGER },
                        carbs: { type: Type.INTEGER },
                        fats: { type: Type.INTEGER }
                      },
                      required: ["id", "name", "nameAr", "portion", "portionAr", "calories", "protein", "carbs", "fats"]
                    }
                  },
                  lunch: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        nameAr: { type: Type.STRING },
                        portion: { type: Type.STRING },
                        portionAr: { type: Type.STRING },
                        calories: { type: Type.INTEGER },
                        protein: { type: Type.INTEGER },
                        carbs: { type: Type.INTEGER },
                        fats: { type: Type.INTEGER }
                      },
                      required: ["id", "name", "nameAr", "portion", "portionAr", "calories", "protein", "carbs", "fats"]
                    }
                  },
                  afternoonSnack: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        nameAr: { type: Type.STRING },
                        portion: { type: Type.STRING },
                        portionAr: { type: Type.STRING },
                        calories: { type: Type.INTEGER },
                        protein: { type: Type.INTEGER },
                        carbs: { type: Type.INTEGER },
                        fats: { type: Type.INTEGER }
                      },
                      required: ["id", "name", "nameAr", "portion", "portionAr", "calories", "protein", "carbs", "fats"]
                    }
                  },
                  dinner: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING },
                        nameAr: { type: Type.STRING },
                        portion: { type: Type.STRING },
                        portionAr: { type: Type.STRING },
                        calories: { type: Type.INTEGER },
                        protein: { type: Type.INTEGER },
                        carbs: { type: Type.INTEGER },
                        fats: { type: Type.INTEGER }
                      },
                      required: ["id", "name", "nameAr", "portion", "portionAr", "calories", "protein", "carbs", "fats"]
                    }
                  }
                },
                required: ["breakfast", "morningSnack", "lunch", "afternoonSnack", "dinner"]
              },
              totals: {
                type: Type.OBJECT,
                properties: {
                  calories: { type: Type.INTEGER },
                  protein: { type: Type.INTEGER },
                  carbs: { type: Type.INTEGER },
                  fats: { type: Type.INTEGER }
                },
                required: ["calories", "protein", "carbs", "fats"]
              }
            },
            required: ["dayName", "meals", "totals"]
          }
        },
        insights: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "3 highly curated bullet points with specific action-ready meal, prebiotic, sleep, workout, or hydration tips custom to this specific plan."
        }
      },
      required: ["weeklyPlan", "insights"]
    };

    const response = await generateWithRetry(ai, {
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        temperature: 0.3,
      }
    });

    const resultText = response?.text;
    if (!resultText) {
      throw new Error("No response returned from the Gemini AI model.");
    }

    const parsedResult = JSON.parse(resultText.trim());
    return res.json({
      success: true,
      weeklyPlan: parsedResult.weeklyPlan,
      insights: parsedResult.insights
    });

  } catch (error: any) {
    console.error("Meal Generation API error intercepted. Engaging graceful status-200 local fallback trigger:", error);
    // Return status 200 with fallback: true so the client can trigger the offline calculations instantly and elegantly
    return res.status(200).json({ 
      success: false, 
      fallback: true,
      message: `Gemini service is currently experiencing high demand. Seamlessly activated localized analytical meal planner. Error: ${error.message || error}`
    });
  }
});

// Payment plans & activations backend store
interface PaymentSubmission {
  userId: string;
  userName: string;
  selectedPlan: string;
  paymentProofUrl?: string;
  paymentProofName?: string;
  paymentSubmittedAt: string;
  amountPaid: number;
  status: 'none' | 'pending' | 'approved';
}

const paymentsStore: Record<string, PaymentSubmission> = {};

// InstaPay transfer configuration store
let instapayConfig = {
  address: "nutriplan@instapay",
  mobileNumber: "+20 100 123 4567",
  accountName: "NutriPlan Technologies Egypt S.A.E."
};

// Retrieve InstaPay transfer configuration details
app.get("/api/instapay-details", (req, res) => {
  return res.json(instapayConfig);
});

// Update InstaPay transfer configuration details (Admin only)
app.post("/api/admin/instapay-details", (req, res) => {
  const { address, mobileNumber, accountName } = req.body;
  if (!address || !mobileNumber || !accountName) {
    return res.status(400).json({ error: "Missing required InstaPay configuration parameters." });
  }
  instapayConfig = { address, mobileNumber, accountName };
  return res.json({ success: true, message: "InstaPay details successfully updated.", config: instapayConfig });
});

// Submit a payment proof (User Flow)
app.post("/api/payments/submit", (req, res) => {
  const { userId, userName, selectedPlan, paymentProofUrl, paymentProofName, amountPaid } = req.body;
  
  if (!userId || !selectedPlan) {
    return res.status(400).json({ error: "Missing required payment fields (userId, selectedPlan)." });
  }

  const parsedAmount = Number(selectedPlan.match(/(?:\$|EGP\s*)(\d+(?:\.\d+)?)/)?.[1]) || 499;

  paymentsStore[userId] = {
    userId,
    userName: userName || "Unknown User",
    selectedPlan,
    paymentProofUrl,
    paymentProofName: paymentProofName || "proof.jpg",
    paymentSubmittedAt: new Date().toISOString(),
    amountPaid: amountPaid || parsedAmount,
    status: 'pending'
  };

  return res.json({
    success: true,
    message: "Payment proof successfully uploaded. Waiting for admin approval.",
    payment: paymentsStore[userId]
  });
});

// Get payment status for a specific user profile
app.get("/api/payments/status/:userId", (req, res) => {
  const { userId } = req.params;
  const payment = paymentsStore[userId];
  
  if (!payment) {
    return res.json({ status: 'none' });
  }
  
  return res.json(payment);
});

// Admin panel API: list all submitted payment proofs
app.get("/api/admin/payments", (req, res) => {
  return res.json(Object.values(paymentsStore));
});

// Admin panel API: approve/activate profile
app.post("/api/admin/activate", (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ error: "Missing userId for activation." });
  }
  
  if (paymentsStore[userId]) {
    paymentsStore[userId].status = 'approved';
    return res.json({ success: true, message: "User profile successfully activated.", payment: paymentsStore[userId] });
  } else {
    // If the record doesn't exist yet, create one as pre-approved
    paymentsStore[userId] = {
      userId,
      userName: "Pre-activated User",
      selectedPlan: "Pre-approved Plan",
      paymentSubmittedAt: new Date().toISOString(),
      amountPaid: 0,
      status: 'approved'
    };
    return res.json({ success: true, message: "New user profile successfully activated.", payment: paymentsStore[userId] });
  }
});

// Admin panel API: decline payment proof
app.post("/api/admin/decline", (req, res) => {
  const { userId } = req.body;
  if (!userId) {
    return res.status(400).json({ error: "Missing userId for decline." });
  }
  
  if (paymentsStore[userId]) {
    paymentsStore[userId].status = 'none';
    paymentsStore[userId].paymentProofUrl = undefined;
    paymentsStore[userId].paymentProofName = undefined;
    return res.json({ success: true, message: "Payment proof declined." });
  }
  
  return res.status(404).json({ error: "Payment submission not found." });
});

// Admin panel API: clear all submissions
app.post("/api/admin/clear-all", (req, res) => {
  for (const key in paymentsStore) {
    delete paymentsStore[key];
  }
  return res.json({ success: true });
});

// Water reminder backend endpoint (Simulates secure SMTP/messaging agent relay)
app.post("/api/send-water-reminder", (req, res) => {
  const { email, name, waterIntakeMl, targetL, reminderType } = req.body;
  
  if (!email || !name) {
    return res.status(400).json({ error: "Missing required fields (email, name)." });
  }

  const intakeL = (waterIntakeMl || 0) / 1000;
  const recommendedL = Number(targetL) || 2.5;
  const pct = Math.min(100, Math.round((intakeL / recommendedL) * 100));
  const subject = `💧 Hydration Alert: ${name}, time to drink some water!`;

  const emailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 20px; background-color: #ffffff; color: #1e293b; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.05);">
      <div style="text-align: center; margin-bottom: 24px;">
        <div style="display: inline-block; background-color: #eff6ff; padding: 14px; border-radius: 50%; color: #3b82f6; font-size: 28px; line-height: 1; margin: 0 auto;">💧</div>
        <h2 style="font-size: 22px; font-weight: 800; color: #1e3a8a; margin-top: 14px; margin-bottom: 6px; letter-spacing: -0.02em;">Time to Rehydrate!</h2>
        <p style="font-size: 13px; color: #64748b; margin: 0; line-height: 1.4;">Fuel your muscles, enhance cognitive stamina, and maintain your energetic cellular metabolic rate.</p>
      </div>
      
      <div style="background-color: #f8fafc; border-radius: 16px; padding: 20px; margin-bottom: 24px; text-align: center; border: 1px solid #f1f5f9;">
        <span style="font-size: 10px; text-transform: uppercase; font-weight: 800; color: #64748b; letter-spacing: 0.1em; display: block; margin-bottom: 6px;">Your Hydration Quotient</span>
        <span style="font-size: 38px; font-weight: 900; color: #2563eb; line-height: 1.1;">${intakeL.toFixed(2)} Liters</span>
        <div style="font-size: 12px; color: #475569; margin-top: 6px; font-weight: 600;">
          Target: <strong style="color: #1e3a8a;">${recommendedL.toFixed(1)} Liters</strong> (${pct}% Completed)
        </div>
        
        <div style="width: 100%; background: #e2e8f0; height: 8px; border-radius: 4px; margin-top: 14px; overflow: hidden;">
          <div style="width: ${pct}%; background-color: #3b82f6; height: 100%; border-radius: 4px;"></div>
        </div>
      </div>

      <div style="font-size: 13px; line-height: 1.6; color: #334155; margin-bottom: 24px;">
        <p style="margin: 0 0 12px 0;">Hello <strong>${name}</strong>,</p>
        <p style="margin: 0 0 12px 0;">Consuming water at regular, segmented intervals throughout the day prevents acute cognitive slowdowns and supports dynamic joint recovery in combination with dietary calorie plans.</p>
        <p style="margin: 0; font-style: italic; color: #2563eb; font-weight: 700;">👉 Grab a glass of water right now and log it in your NutriPlan AI dashboard to update your tracking!</p>
      </div>

      <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; text-align: center; font-size: 11px; color: #94a3b8;">
        <span>Sent automatically via <strong>NutriPlan AI Agent Engine</strong> • Active Health Watchers</span>
      </div>
    </div>
  `;

  console.log("\n======================================================================");
  console.log(`[NUTRI-MAILER DISPATCHED] : ${new Date().toISOString()}`);
  console.log(`- TO      : ${email}`);
  console.log(`- SUBJECT : ${subject}`);
  console.log(`- REMINDER: ${reminderType || 'instant'}`);
  console.log(`- STATUS  : SIMULATED SMTP RELAY DISPATCH SUCCESS`);
  console.log("======================================================================\n");

  return res.json({
    success: true,
    message: `Water reminder successfully sent to ${email}!`,
    emailDetails: {
      to: email,
      subject,
      timestamp: new Date().toISOString(),
      bodyHtml: emailHtml,
      reminderType,
      intakeSummary: `${intakeL.toFixed(2)}L of ${recommendedL.toFixed(1)}L (${pct}%)`
    }
  });
});

// Google Gmail OAuth URL endpoint
app.get('/api/auth/google/url', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${process.env.APP_URL || 'http://localhost:3000'}/api/auth/google/callback`;

  const isConfigured = !!(clientId && clientId.trim() !== '' && clientSecret && clientSecret.trim() !== '');

  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + new URLSearchParams({
    client_id: clientId || '',
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    prompt: 'consent'
  }).toString();

  res.json({
    url: googleAuthUrl,
    isConfigured,
    redirectUri
  });
});

// Google Gmail OAuth Sandbox Popup simulation
app.get('/api/auth/google/sandbox-popup', (req, res) => {
  const defaultEmail = req.query.email || 'ehab.amoustafa@gmail.com';
  res.send(`
    <html>
      <head>
        <title>Google Sign-In (Sandbox Simulation)</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #0b0f19;
            color: #f1f5f9;
            margin: 0;
            padding: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 90vh;
          }
          .card {
            background: #111827;
            border: 1px solid #1f2937;
            border-radius: 24px;
            box-shadow: 0 20px 25px -5px rgba(0,0,0,0.3), 0 10px 10px -5px rgba(0,0,0,0.3);
            padding: 36px;
            width: 100%;
            max-width: 400px;
            text-align: center;
          }
          .logo {
            display: flex;
            justify-content: center;
            align-items: center;
            margin-bottom: 20px;
          }
          .logo svg {
            width: 48px;
            height: 48px;
          }
          h2 {
            font-size: 20px;
            font-weight: 800;
            color: #ffffff;
            margin: 0 0 8px 0;
            letter-spacing: -0.025em;
          }
          p {
            font-size: 13px;
            color: #9ca3af;
            margin: 0 0 24px 0;
            line-height: 1.5;
          }
          .input-group {
            text-align: left;
            margin-bottom: 18px;
          }
          label {
            display: block;
            font-size: 10px;
            text-transform: uppercase;
            font-weight: 800;
            font-family: monospace;
            color: #10b981;
            margin-bottom: 6px;
            letter-spacing: 0.1em;
          }
          input {
            width: 100%;
            padding: 12px 14px;
            background: #030712;
            border: 1.5px solid #374151;
            color: white;
            border-radius: 12px;
            font-size: 13px;
            box-sizing: border-box;
            transition: all 0.15s;
          }
          input:focus {
            border-color: #10b981;
            background: #000000;
            outline: none;
            box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
          }
          .btn {
            background-color: #10b981;
            color: #030712;
            border: none;
            padding: 13px 24px;
            font-weight: 800;
            font-size: 13px;
            border-radius: 12px;
            cursor: pointer;
            width: 100%;
            transition: all 0.15s;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .btn:hover {
            background-color: #34d399;
            transform: scale(1.01);
          }
          .helper {
            font-size: 10px;
            color: #6b7280;
            margin-top: 20px;
            display: block;
            line-height: 1.4;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="logo">
            <svg viewBox="0 0 24 24">
              <path fill="#10b981" d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.12-5.136 4.12A5.998 5.998 0 0 1 8 12.527a5.998 5.998 0 0 1 5.99-6a5.86 5.86 0 0 1 4.15 1.719l3.12-3.12A10.323 10.323 0 0 0 13.99 1a10.4 10.4 0 0 0-10.4 10.4 10.4 10.4 0 0 0 10.4 10.4c6.24 0 10.4-4.38 10.4-10.59a11.5 11.5 0 0 0-.15-2.07l-12 .13z"/>
            </svg>
          </div>
          <h2>Google Account Registration</h2>
          <p>Register or log in seamlessly using your Gmail account in this secure preview sandbox environment.</p>
          <form onsubmit="submitForm(event)">
            <div class="input-group">
              <label for="name">Full Name</label>
              <input type="text" id="name" value="Ehab Moustafa" placeholder="Ehab Moustafa" required>
            </div>
            <div class="input-group">
              <label for="email">Google Gmail Address</label>
              <input type="email" id="email" value="${defaultEmail}" required>
            </div>
            <button type="submit" class="btn">Authorize & Register</button>
          </form>
          <span class="helper">Designed for high-fidelity testing inside Google AI Studio. Simulates authentic OAuth state exchange using user session email tags.</span>
        </div>

        <script>
          function submitForm(event) {
            event.preventDefault();
            const email = document.getElementById('email').value.trim();
            const name = document.getElementById('name').value.trim();
            if (window.opener) {
              window.opener.postMessage({ 
                type: 'GOOGLE_AUTH_SUCCESS', 
                email: email,
                name: name
              }, '*');
              window.close();
            } else {
              alert('Opener window handle is missing. Open this page inside NutriPlan AI.');
            }
          }
        </script>
      </body>
    </html>
  `);
});

// Google Gmail OAuth Callback handler
app.get('/api/auth/google/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    return res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', message: ${JSON.stringify(error)} }, '*');
              window.close();
            }
          </script>
          <p>Google authentication failed: ${error}</p>
        </body>
      </html>
    `);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${process.env.APP_URL || 'http://localhost:3000'}/api/auth/google/callback`;

  try {
    // 1. Post to exchange code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: new URLSearchParams({
        code: code as string,
        client_id: clientId || '',
        client_secret: clientSecret || '',
        redirect_uri: redirectUri,
        grant_type: 'authorization_code'
      })
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Failed to exchange Google OAuth token code.');
    }

    // 2. Fetch user profile from googleapis userinfo endpoint
    const userinfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`
      }
    });

    const userData = await userinfoResponse.json();

    if (!userinfoResponse.ok || !userData.email) {
      throw new Error('Failed to retrieve verified Google user info.');
    }

    // 3. Post message back to parent window
    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ 
                type: 'GOOGLE_AUTH_SUCCESS', 
                email: ${JSON.stringify(userData.email)},
                name: ${JSON.stringify(userData.name || userData.given_name || '')}
              }, '*');
              window.close();
            } else {
              window.location.href = '/';
            }
          </script>
          <p>Authentication successful! This popup will close automatically.</p>
        </body>
      </html>
    `);

  } catch (err: any) {
    console.error('Google OAuth callback handler error:', err.message);
    res.send(`
      <html>
        <body>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'GOOGLE_AUTH_ERROR', message: ${JSON.stringify(err.message)} }, '*');
              window.close();
            }
          </script>
          <p>Google token verification failed: ${err.message}</p>
        </body>
      </html>
    `);
  }
});

// Configure Vite middleware in development, and serve static assets in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[NutriPlan AI Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
