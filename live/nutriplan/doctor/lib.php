<?php
// nutriplaneg - doctor area bootstrap and shared helpers.
declare(strict_types=1);
require dirname(__DIR__) . '/api/db.php';
require dirname(__DIR__) . '/api/promo-lib.php';

function d_h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
function d_url(string $p = ''): string { return '/nutriplan/doctor/' . $p; }

function d_doctor(): array
{
    $u = np_current_user();
    if (!$u) { header('Location: ' . d_url('login.php')); exit; }
    if (($u['account_type'] ?? '') !== 'doctor') { header('Location: /nutriplan/'); exit; }
    return $u;
}

function d_flash(?string $msg = null): ?string
{
    np_session_start();
    if ($msg !== null) { $_SESSION['d_flash'] = $msg; return null; }
    $m = $_SESSION['d_flash'] ?? null;
    unset($_SESSION['d_flash']);
    return $m;
}

function d_redirect(string $to, string $msg = ''): void
{
    if ($msg !== '') { d_flash($msg); }
    header('Location: ' . $to);
    exit;
}

function d_patients(PDO $db, int $doctorId): array
{
    $q = $db->prepare("SELECT * FROM coach_clients WHERE coach_id = ? AND owner_type = 'doctor' AND status IN ('active','pending_seat') ORDER BY created_at ASC, id ASC");
    $q->execute([$doctorId]);
    return $q->fetchAll();
}

function d_patient(PDO $db, int $doctorId, int $id): array
{
    $q = $db->prepare("SELECT * FROM coach_clients WHERE id = ? AND coach_id = ? AND owner_type = 'doctor' AND status IN ('active','pending_seat')");
    $q->execute([$id, $doctorId]);
    $row = $q->fetch();
    if (!$row) { http_response_code(404); echo 'Patient not found.'; exit; }
    return $row;
}

function d_data(array $row): array
{
    $d = $row['data_json'] ? json_decode((string) $row['data_json'], true) : null;
    return is_array($d) ? $d : [];
}

function d_save_data(PDO $db, int $id, array $data, string $name): void
{
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if ($json === false || strlen($json) > 900000) { return; }
    $db->prepare('UPDATE coach_clients SET data_json = ?, client_name = ? WHERE id = ?')
       ->execute([$json, mb_substr($name, 0, 120), $id]);
}

// Same formulas the app uses (Mifflin-St Jeor, activity multipliers, macro splits).
function d_calc(array $i): array
{
    $weight = (float) ($i['weight'] ?? 0);
    $height = (float) ($i['height'] ?? 0);
    $age = (float) ($i['age'] ?? 0);
    $gender = (string) ($i['gender'] ?? 'male');
    $h = $height / 100;
    $bmi = $h > 0 ? $weight / ($h * $h) : 0;
    if ($bmi < 18.5) { $status = 'Underweight'; }
    elseif ($bmi < 25) { $status = 'Normal weight'; }
    elseif ($bmi < 30) { $status = 'Overweight'; }
    else { $status = 'Obese'; }
    if ($gender === 'female') { $bmr = 10 * $weight + 6.25 * $height - 5 * $age - 161; }
    elseif ($gender === 'male') { $bmr = 10 * $weight + 6.25 * $height - 5 * $age + 5; }
    else { $bmr = 10 * $weight + 6.25 * $height - 5 * $age - 78; }
    $mult = ['sedentary' => 1.2, 'lightly-active' => 1.375, 'moderately-active' => 1.55, 'very-active' => 1.725, 'athlete' => 1.9][(string) ($i['activityLevel'] ?? 'sedentary')] ?? 1.2;
    $tdee = $bmr * $mult;
    $goal = (string) ($i['goal'] ?? 'weight-loss');
    $target = ['weight-loss' => $tdee - 500, 'fat-loss' => $tdee - 350, 'weight-maintenance' => $tdee, 'muscle-gain' => $tdee + 300][$goal] ?? $tdee;
    $floor = $gender === 'female' ? 1200 : 1500;
    if ($target < $floor) { $target = $floor; }
    $pPct = 0.30; $cPct = 0.40; $fPct = 0.30;
    $diet = (string) ($i['dietaryPreference'] ?? 'standard');
    if ($diet === 'keto') { $pPct = 0.25; $cPct = 0.05; $fPct = 0.70; }
    elseif ($diet === 'low-carb') { $pPct = 0.35; $cPct = 0.15; $fPct = 0.50; }
    elseif ($diet === 'mediterranean') { $pPct = 0.25; $cPct = 0.45; $fPct = 0.30; }
    else {
        if ($goal === 'muscle-gain') { $pPct = 0.30; $cPct = 0.50; $fPct = 0.20; }
        elseif ($goal === 'weight-loss' || $goal === 'fat-loss') { $pPct = 0.35; $cPct = 0.35; $fPct = 0.30; }
    }
    $water = $weight * 0.033;
    $act = (string) ($i['activityLevel'] ?? 'sedentary');
    if ($act === 'lightly-active') { $water += 0.4; }
    elseif ($act === 'moderately-active') { $water += 0.8; }
    elseif ($act === 'very-active') { $water += 1.2; }
    elseif ($act === 'athlete') { $water += 1.5; }
    return [
        'bmi' => round($bmi, 1),
        'bmiStatus' => $status,
        'bmr' => (int) round($bmr),
        'tdee' => (int) round($tdee),
        'targetCalories' => (int) round($target),
        'macros' => [
            'protein' => (int) round(($target * $pPct) / 4),
            'carbs' => (int) round(($target * $cPct) / 4),
            'fats' => (int) round(($target * $fPct) / 9),
        ],
        'waterRecommendation' => round($water, 1),
    ];
}

// Clinical review state for the plan: pending | reviewed
function d_review(array $data): array
{
    $r = $data['clinicalReview'] ?? null;
    return is_array($r) ? $r : [];
}

function d_plan_state(array $data): string
{
    $hasPlan = !empty($data['weeklyPlan']);
    $rev = d_review($data);
    if (!$hasPlan) { return 'none'; }
    return ($rev['status'] ?? '') === 'reviewed' ? 'reviewed' : 'pending';
}

function d_today_log(array $data): array
{
    $today = gmdate('Y-m-d');
    $cal = 0.0; $prot = 0.0;
    $logs = $data['customFoodLogs'] ?? [];
    if (is_array($logs) && isset($logs[$today]) && is_array($logs[$today])) {
        foreach ($logs[$today] as $items) {
            if (!is_array($items)) { continue; }
            foreach ($items as $it) {
                $cal += (float) ($it['calories'] ?? 0);
                $prot += (float) ($it['protein'] ?? 0);
            }
        }
    }
    return ['calories' => (int) round($cal), 'protein' => (int) round($prot), 'waterMl' => (int) ($data['waterIntakeMl'] ?? 0)];
}

function d_generate_plan(array $inputs, array $calculations, string $clinicalNote = ''): array
{
    $cfg = np_config();
    $apiKey = trim((string) ($cfg['gemini_api_key'] ?? ''));
    if ($apiKey === '') { return ['ok' => false, 'error' => 'مفتاح Gemini مش متظبط على السيرفر.']; }
    $extra = trim($clinicalNote) !== ''
        ? "Clinical instructions from the supervising doctor (follow them strictly): " . $clinicalNote . "\n"
        : '';
    $prompt = "You are a clinical nutrition engine. Build a 7-day meal plan.\n"
        . "Client profile (JSON): " . json_encode(['inputs' => $inputs, 'calculations' => $calculations], JSON_UNESCAPED_UNICODE) . "\n"
        . $extra
        . "Rules: exactly 7 days, day names Monday..Sunday in order; every day has breakfast, morningSnack, lunch, afternoonSnack, dinner; "
        . "1-3 items per meal; respect dietary preference, allergies and the custom exclusions text; "
        . "keep each day's totals within 5% of targetCalories and macros; use realistic portions; "
        . "give every item a stable id string, an Arabic name (nameAr) and Arabic portion (portionAr) alongside English; "
        . "numbers are plain numbers (no units, no strings).\n"
        . "Reply with JSON only, no markdown, shaped exactly as:\n"
        . '{"weeklyPlan":[{"dayName":"Monday","meals":{"breakfast":[{"id":"mon-b1","name":"","nameAr":"","portion":"","portionAr":"","calories":0,"protein":0,"carbs":0,"fats":0}],"morningSnack":[],"lunch":[],"afternoonSnack":[],"dinner":[]},"totals":{"calories":0,"protein":0,"carbs":0,"fats":0}}],"insights":["...","...","..."]}';
    $body = json_encode([
        'contents' => [['role' => 'user', 'parts' => [['text' => $prompt]]]],
        'generationConfig' => ['temperature' => 0.6, 'responseMimeType' => 'application/json', 'maxOutputTokens' => 16384],
    ]);
    set_time_limit(120);
    $response = false; $status = 0; $curlError = '';
    foreach (['gemini-3.5-flash-lite', 'gemini-3.5-flash'] as $model) {
        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent?key=' . rawurlencode($apiKey);
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 18,
            CURLOPT_CONNECTTIMEOUT => 10,
        ]);
        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);
        if ($response !== false && $status < 400) { break; }
    }
    if ($response === false || $status >= 400) {
        return d_base_plan_result($calculations);
    }
    $decoded = json_decode((string) $response, true);
    $text = trim((string) ($decoded['candidates'][0]['content']['parts'][0]['text'] ?? ''));
    if (strpos($text, '```') !== false) { $text = preg_replace('/^```[a-zA-Z]*\s*|\s*```$/', '', $text); }
    $plan = d_parse_plan($text);
    if ($plan === null) {
        return d_base_plan_result($calculations);
    }
    return ['ok' => true, 'weeklyPlan' => $plan['weeklyPlan'], 'insights' => $plan['insights'] ?? []];
}

function d_base_plan_result(array $calculations): array
{
    return [
        'ok' => true,
        'weeklyPlan' => d_fallback_plan($calculations),
        'insights' => [
            'دي خطة أساسية مبنية على احتياج المريض المحسوب، راجعها وعدّل اللي تحبه قبل ما تعتمدها.',
            'وزّع الأكل على 3 وجبات و2 سناك، واشرب المية على مدار اليوم.',
            'راجع التحاليل والملاحظات الطبية قبل اعتمادها.',
        ],
        'fallback' => true,
    ];
}

function d_parse_plan(string $text): ?array
{
    $plan = json_decode($text, true);
    if (!is_array($plan) || !isset($plan['weeklyPlan']) || !is_array($plan['weeklyPlan']) || count($plan['weeklyPlan']) !== 7) {
        return null;
    }
    return $plan;
}

function d_gemini_call(string $apiKey, string $body, array $models, int $timeout = 40): array
{
    $status = 0; $curlError = '';
    foreach ($models as $model) {
        $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent?key=' . rawurlencode($apiKey);
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $body,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => $timeout,
            CURLOPT_CONNECTTIMEOUT => 10,
        ]);
        $response = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);
        if ($response === false || $status >= 400) { continue; }
        $decoded = json_decode((string) $response, true);
        $text = trim((string) ($decoded['candidates'][0]['content']['parts'][0]['text'] ?? ''));
        if (strpos($text, '```') !== false) { $text = preg_replace('/^```[a-zA-Z]*\s*|\s*```$/', '', $text); }
        $plan = d_parse_plan($text);
        if ($plan !== null) { return ['ok' => true, 'plan' => $plan]; }
    }
    return ['ok' => false, 'status' => $status, 'error' => $curlError];
}

// Deterministic base plan, used when the generator will not return usable JSON.
function d_fallback_plan(array $calculations): array
{
    $target = max(1200, (int) ($calculations['targetCalories'] ?? 1800));
    $lib = [
        'breakfast' => [
            [['oats', 'شوفان باللبن', '40 g', '40 جم', 150, 5, 27, 3], ['milk', 'لبن قليل الدسم', '200 ml', '200 مل', 120, 7, 10, 4], ['banana', 'موزة', '1 وسط', '1 وسط', 105, 1, 27, 0]],
            [['eggs', 'بيض مسلوق', '2 بيضة', '2 بيضة', 155, 13, 1, 11], ['baladi', 'عيش بلدي', '2 شريحة', '2 شريحة', 160, 6, 30, 2], ['salad', 'خيار وطماطم', 'طبق صغير', 'طبق صغير', 30, 1, 6, 0]],
            [['foul', 'فول مدمس', 'كوباية', 'كوباية', 220, 13, 33, 3], ['baladi', 'عيش بلدي', 'شريحة', 'شريحة', 80, 3, 15, 1], ['greens', 'جرجير وخس', 'طبق صغير', 'طبق صغير', 20, 1, 3, 0]],
        ],
        'morningSnack' => [
            [['apple', 'تفاحة', '1 وسط', '1 وسط', 95, 0, 25, 0]],
            [['yogurt', 'زبادي يوناني', '150 g', '150 جم', 130, 12, 6, 5]],
            [['almonds', 'لوز', '20 g', '20 جم', 120, 4, 4, 10]],
        ],
        'lunch' => [
            [['chicken', 'صدور فراخ مشوية', '150 g', '150 جم', 248, 46, 0, 5], ['rice', 'أرز مسلوق', 'كوباية', 'كوباية', 205, 4, 45, 0], ['veg', 'خضار سوتيه', 'طبق', 'طبق', 90, 3, 12, 3]],
            [['beef', 'لحمة مشوية', '120 g', '120 جم', 250, 34, 0, 12], ['potato', 'بطاطس مسلوقة', '1 وسط', '1 وسط', 160, 4, 37, 0], ['salad', 'سلطة خضرا', 'طبق', 'طبق', 60, 2, 8, 2]],
            [['fish', 'سمك مشوي', '150 g', '150 جم', 230, 34, 0, 9], ['bulgur', 'برغل', 'كوباية', 'كوباية', 200, 6, 40, 1], ['veg', 'خضار مطبوخة', 'طبق', 'طبق', 80, 3, 11, 2]],
        ],
        'afternoonSnack' => [
            [['cottage', 'جبنة قريش', '100 g', '100 جم', 98, 11, 3, 4]],
            [['fruit', 'فاكهة موسم', 'حصة', 'حصة', 80, 1, 20, 0]],
            [['hummus', 'حمص', '3 ملاعق', '3 ملاعق', 120, 6, 12, 6]],
        ],
        'dinner' => [
            [['tuna', 'تونة في ماء', 'علبة', 'علبة', 110, 25, 0, 1], ['baladi', 'عيش بلدي', 'شريحة', 'شريحة', 80, 3, 15, 1], ['salad', 'سلطة خضرا', 'طبق', 'طبق', 60, 2, 8, 2]],
            [['cottage', 'جبنة قريش بالخيار', 'طبق', 'طبق', 110, 12, 4, 4], ['baladi', 'عيش بلدي', 'شريحة', 'شريحة', 80, 3, 15, 1], ['veg', 'خضار طازة', 'طبق', 'طبق', 40, 1, 8, 0]],
            [['chicken', 'فراخ مشوية', '120 g', '120 جم', 200, 37, 0, 4], ['veg', 'خضار سوتيه', 'طبق', 'طبق', 90, 3, 12, 3], ['yogurt', 'زبادي', '100 g', '100 جم', 60, 5, 5, 2]],
        ],
    ];
    $days = [['Monday', 'الاتنين'], ['Tuesday', 'الثلاثاء'], ['Wednesday', 'الأربعاء'], ['Thursday', 'الخميس'], ['Friday', 'الجمعة'], ['Saturday', 'السبت'], ['Sunday', 'الأحد']];
    $mealKeys = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'];
    $out = [];
    foreach ($days as $di => $d) {
        $meals = [];
        foreach ($mealKeys as $mi => $meal) {
            $variants = $lib[$meal];
            $items = $variants[($di + $mi) % count($variants)];
            $meals[$meal] = [];
            foreach ($items as $ii => $it) {
                $meals[$meal][] = [
                    'id' => strtolower(substr($d[0], 0, 3)) . '-' . $meal . '-' . ($ii + 1),
                    'name' => $it[0], 'nameAr' => $it[1], 'portion' => $it[2], 'portionAr' => $it[3],
                    'calories' => $it[4], 'protein' => $it[5], 'carbs' => $it[6], 'fats' => $it[7],
                ];
            }
        }
        $sum = 0;
        foreach ($meals as $its) { foreach ($its as $it) { $sum += $it['calories']; } }
        $f = $sum > 0 ? $target / $sum : 1;
        $tot = ['calories' => 0, 'protein' => 0, 'carbs' => 0, 'fats' => 0];
        foreach ($meals as $mk => $its) {
            foreach ($its as $ik => $it) {
                foreach (['calories', 'protein', 'carbs', 'fats'] as $k) {
                    $it[$k] = (int) round($it[$k] * $f);
                    $tot[$k] += $it[$k];
                }
                $meals[$mk][$ik] = $it;
            }
        }
        $out[] = ['dayName' => $d[0], 'dayNameAr' => $d[1], 'meals' => $meals, 'totals' => $tot];
    }
    return $out;
}

function d_layout(string $title, array $doctor, array $billing, string $active, string $body): void
{
    $name = (string) ($doctor['name'] ?? '');
    $flash = d_flash();
    $trial = !empty($billing['onTrial']);
    ?><!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= d_h($title) ?> · nutriplaneg</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= d_h(d_url('assets/doctor.css')) ?>">
</head>
<body>
<header class="topbar">
  <div class="wrap topbar-in">
    <a class="brand" href="<?= d_h(d_url()) ?>"><img class="brand-lockup" src="/nutriplan/assets/logo-horizontal.svg" alt="nutriplaneg" style="height:26px;width:auto;display:block"> <span class="brand-tag">طبيب</span></a>
    <nav class="nav">
      <a class="<?= $active === 'patients' ? 'on' : '' ?>" href="<?= d_h(d_url()) ?>">مرضاي</a>
      <a class="<?= $active === 'billing' ? 'on' : '' ?>" href="<?= d_h(d_url('billing.php')) ?>">الفاتورة</a>
      <a href="<?= d_h(d_url('logout.php')) ?>">خروج</a>
    </nav>
  </div>
</header>
<?php if ($trial || empty($billing['active'])): ?>
<div class="banner <?= empty($billing['active']) ? 'warn' : '' ?>">
  <div class="wrap">
    <?php if (empty($billing['active'])): ?>
      الاشتراك متوقف. المرضى وبياناتهم محفوظين، وجدّد من صفحة الفاتورة عشان ترجع تشوفهم.
    <?php else: ?>
      تجربة مجانية لحد <?= d_h(substr((string) $billing['trialEndsAt'], 0, 10)) ?>.
      <a href="<?= d_h(d_url('billing.php')) ?>">اشترك دلوقتي</a>
    <?php endif; ?>
  </div>
</div>
<?php endif; ?>
<main class="wrap main">
<?php if ($flash): ?><div class="flash"><?= d_h($flash) ?></div><?php endif; ?>
<?= $body ?>
</main>
<footer class="wrap foot">nutriplaneg · حساب طبيب — <?= d_h($name) ?></footer>
<script src="<?= d_h(d_url('assets/doctor.js')) ?>"></script>
</body>
</html><?php
}
