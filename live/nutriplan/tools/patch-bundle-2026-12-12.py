import sys, hashlib, shutil

SRC = '/tmp/nf/live/nutriplan/assets/index-Iy9vD6kB.js'
DST = '/tmp/nf/live/nutriplan/assets/index-NpFree7a.js'

R = [
 # hero: free plan badge, note, start button
 ('start:"ابدأ رحلتك"',
  'start:"ابدأ مجانًا ٧ أيام",freeBadge:"خطة مجانية ٧ أيام",freeNote:"٧ أيام كاملة من غير كارت ومن غير أي دفع."', 1),
 ('start:"Start your journey"',
  'start:"Start free for 7 days",freeBadge:"Free 7-day plan",freeNote:"A full 7 days with no card and no payment."', 1),
 ('children:[y.jsxs("h1",{className:"text-4xl font-bold leading-[1.25]',
  'children:[y.jsx("span",{className:"np-free-badge",children:r.freeBadge}),y.jsxs("h1",{className:"text-4xl font-bold leading-[1.25]', 1),
 ('children:r.see})]})]})',
  'children:r.see})]}),y.jsx("p",{className:"np-free-note",children:r.freeNote})]})', 1),
 # signup form
 ('"Establish Token"', '"New account"', 2),
 ('"Create Patient Profile"', '"Create your account"', 2),
 ('"Register your secure account to establish biological formulas, AI plan compilations, and continuous local session syncing."',
  '"Create your account to get a meal plan that fits you and to follow your day."', 2),
 ('"Define Account Password"', '"Password"', 2),
 ('"Select Primary Physiological Focus Target"', '"Your main goal"', 2),
 ('"Weight Reductions File"', '"Weight loss"', 2),
 ('"Focus on consistent safe caloric deficit goals."', '"A steady, safe calorie deficit."', 2),
 ('"Equilibrium Baseline"', '"Maintain weight"', 2),
 ('"Sustain current structural weight values."', '"Keep the weight you have now."', 2),
 ('"Anabolic Mass Reconstruct"', '"Build muscle"', 2),
 ('"Target compound proteins to reinforce muscle structures."', '"More protein to support muscle."', 2),
 ('"Deconstruct Lipids Core"', '"Fat loss"', 2),
 ('"Mild deficit prioritizing elevated protein levels."', '"A small deficit with more protein."', 2),
 ('"Initialize Onboarding Form"', '"Continue"', 2),
 ('"e.g. Jean-Luc Picard"', '"e.g. Ahmed Mohamed"', 2),
 ('"cap@example.com"', '"name@example.com"', 1),
 ('"Already possess an active profile? "', '"Already have an account? "', 1),
 ('"Already possess an active profile?":"لديك حساب بالفعل؟"', '"Already have an account?":"لديك حساب بالفعل؟"', 1),
 ('"Sign in securely"', '"Sign in"', 2),
 # patient (onboarding) form
 ('"Create Tailored Health Profile"', '"Create your health profile"', 2),
 ('"Provide your current biological baselines. Mifflin-St Jeor calculators will instantly partition your macronutrient thresholds."',
  '"Enter your current details and we will work out the calories and macros your plan is built on."', 2),
 ('"Diagnostic Metrics"', '"Your details"', 2),
 ('"Profile Creator\'s Name"', '"Name"', 2),
 ('"Age (Years)"', '"Age"', 2),
 ('"Body Weight"', '"Weight"', 2),
 ('"Biological Sex"', '"Sex"', 2),
 ('"Lifestyle & Performance Goals"', '"Activity and goal"', 2),
 ('"Continuous Activity Multipliers"', '"Activity level"', 2),
 ('"Target Fitness Core Goal"', '"Your goal"', 2),
 ('"Lifestyle & Dietary Allergens Schema"', '"Diet and allergies"', 2),
 ('"Dietary Archetype"', '"Diet type"', 2),
 ('"Exclusions & Food Allergies"', '"Allergies and foods to avoid"', 2),
 ('"Custom Exclusion / Allergenic Foods"', '"Foods to avoid"', 2),
 ('"Preferred Custom Meals / Dishes"', '"Meals you like"', 2),
 ('"AI Portion Adaptor"', '"Portion sizes"', 2),
 ('"Build Physical Engine"', '"Build my plan"', 2),
 ('"Exit to Dashboard"', '"Back to dashboard"', 2),
]

s = open(SRC, 'rb').read().decode('utf-8')
bad = []
for old, new, n in R:
    c = s.count(old)
    if c != n:
        bad.append((old[:60], c, n))
if bad:
    for b in bad:
        print('COUNT MISMATCH', b)
    sys.exit(1)

for old, new, n in R:
    s = s.replace(old, new)

open(DST, 'wb').write(s.encode('utf-8'))
print('written', DST, len(s))
print('sha256', hashlib.sha256(s.encode()).hexdigest()[:16])
