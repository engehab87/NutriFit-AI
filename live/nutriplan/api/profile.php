<?php
require __DIR__ . '/db.php';

$user = np_require_user();
$userId = (int) $user['id'];
$db = np_db();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $profile = np_profile_payload(np_ensure_profile($userId));
    $profile['name'] = $user['name'];
    $profile['createdAt'] = $user['created_at'] ?? $profile['createdAt'];
    np_json(['success' => true, 'profile' => $profile]);
}

np_require_method('POST');
$in = np_body();
$now = date('Y-m-d H:i:s');
np_ensure_profile($userId);

$sets = [];
$args = [];

$jsonFields = [
    'inputs' => 'inputs_json',
    'calculations' => 'calculations_json',
    'weeklyPlan' => 'weekly_plan_json',
    'aiInsights' => 'insights_json',
    'customFoodLogs' => 'custom_food_logs_json',
];
foreach ($jsonFields as $key => $column) {
    if (array_key_exists($key, $in)) {
        $sets[] = "$column = ?";
        $args[] = json_encode($in[$key]);
    }
}
if (array_key_exists('waterIntakeMl', $in)) {
    $sets[] = 'water_intake_ml = ?';
    $args[] = max(0, (int) $in['waterIntakeMl']);
}
if (array_key_exists('selectedPlan', $in)) {
    $sets[] = 'selected_plan = ?';
    $args[] = $in['selectedPlan'] === null ? null : substr((string) $in['selectedPlan'], 0, 60);
}
if (array_key_exists('trialExpired', $in)) {
    $sets[] = 'trial_expired = ?';
    $args[] = $in['trialExpired'] ? 1 : 0;
}
if (!empty($in['name'])) {
    $db->prepare('UPDATE users SET name = ? WHERE id = ?')->execute([substr((string) $in['name'], 0, 120), $userId]);
}

if ($sets) {
    $sets[] = 'updated_at = ?';
    $args[] = $now;
    $args[] = $userId;
    $db->prepare('UPDATE profiles SET ' . implode(', ', $sets) . ' WHERE user_id = ?')->execute($args);
}

$profile = np_profile_payload(np_ensure_profile($userId));
$profile['name'] = np_current_user()['name'] ?? $user['name'];
$profile['createdAt'] = $user['created_at'] ?? $profile['createdAt'];
np_json(['success' => true, 'profile' => $profile, 'savedAt' => $now]);
