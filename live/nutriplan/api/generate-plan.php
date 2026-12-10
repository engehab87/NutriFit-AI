<?php
require __DIR__ . '/db.php';
np_require_method('POST');

$user = np_require_user();
$in = np_body();
$inputs = $in['inputs'] ?? null;
$calculations = $in['calculations'] ?? null;
if (!is_array($inputs) || !is_array($calculations)) {
    np_fail('Missing profile inputs or calculations.');
}

$cfg = np_config();
$apiKey = trim((string) ($cfg['gemini_api_key'] ?? ''));
$model = 'gemini-3.5-flash-lite'; set_time_limit(110);

if ($apiKey === '') {
    np_json([
        'success' => false,
        'fallback' => true,
        'error' => 'Gemini API key is not configured on the server.',
    ]);
}

$prompt = "You are a clinical nutrition engine. Build a 7-day meal plan.\n"
    . "Client profile (JSON): " . json_encode(['inputs' => $inputs, 'calculations' => $calculations]) . "\n"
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
$response = false; $status = 0; $curlError = '';
foreach (['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.5-flash-lite'] as $try) {
    $model = $try;
    $url = 'https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent?key=' . rawurlencode($apiKey);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $body,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 35,
        CURLOPT_CONNECTTIMEOUT => 10,
    ]);
    $response = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);
    if ($response !== false && $status < 400) { break; }
}

if ($response === false || $status >= 400) {
    np_json([
        'success' => false,
        'fallback' => true,
        'error' => 'Gemini request failed.',
        'status' => $status,
        'detail' => $curlError !== '' ? $curlError : substr((string) $response, 0, 500),
    ]);
}

$decoded = json_decode($response, true);
$text = $decoded['candidates'][0]['content']['parts'][0]['text'] ?? '';
$text = trim($text);
if (strpos($text, '```') !== false) {
    $text = preg_replace('/^```[a-zA-Z]*\s*|\s*```$/', '', $text);
}
$plan = json_decode($text, true);
if (!is_array($plan) || !isset($plan['weeklyPlan']) || !is_array($plan['weeklyPlan']) || count($plan['weeklyPlan']) !== 7) {
    np_json([
        'success' => false,
        'fallback' => true,
        'error' => 'Gemini returned an unusable plan.',
        'finishReason' => $decoded['candidates'][0]['finishReason'] ?? null,
        'days' => is_array($plan) && isset($plan['weeklyPlan']) && is_array($plan['weeklyPlan']) ? count($plan['weeklyPlan']) : null,
        'jsonError' => json_last_error_msg(),
        'textLength' => strlen($text),
        'usage' => $decoded['usageMetadata'] ?? null,
        'detail' => substr($text, -200),
    ]);
}

$now = date('Y-m-d H:i:s');
$db = np_db();
$db->prepare('INSERT INTO plans (user_id, source, plan_json, insights_json, created_at) VALUES (?, ?, ?, ?, ?)')
   ->execute([(int) $user['id'], 'gemini', json_encode($plan['weeklyPlan']), json_encode($plan['insights'] ?? []), $now]);
$db->prepare('UPDATE profiles SET weekly_plan_json = ?, insights_json = ?, updated_at = ? WHERE user_id = ?')
   ->execute([json_encode($plan['weeklyPlan']), json_encode($plan['insights'] ?? []), $now, (int) $user['id']]);

np_json([
    'success' => true,
    'source' => 'gemini',
    'model' => $model,
    'weeklyPlan' => $plan['weeklyPlan'],
    'insights' => $plan['insights'] ?? [],
]);
