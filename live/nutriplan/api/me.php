<?php
require __DIR__ . '/db.php';
np_require_method('GET');

$user = np_current_user();
if (!$user) {
    np_json(['success' => true, 'user' => null, 'profile' => null]);
}

$profile = np_profile_payload(np_ensure_profile((int) $user['id']));
$profile['name'] = $user['name'];
$profile['createdAt'] = $user['created_at'] ?? $profile['createdAt'];

$payload = [
    'success' => true,
    'user' => np_user_payload($user),
    'profile' => $profile,
];
if (($user['account_type'] ?? '') === 'coach') {
    $payload['billing'] = np_coach_billing($user);
}
np_json($payload);
