<?php
require __DIR__ . '/db.php';
require __DIR__ . '/promo-lib.php';
np_require_method('POST');

$in = np_body();
$name = trim((string) ($in['name'] ?? ''));
$email = strtolower(trim((string) ($in['email'] ?? '')));
$password = (string) ($in['password'] ?? '');
$accountType = (string) ($in['accountType'] ?? 'individual');
if (!in_array($accountType, ['individual', 'coach', 'doctor'], true)) {
    $accountType = 'individual';
}

if ($name === '' || mb_strlen($name) > 120) {
    np_fail('Please enter your name.');
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
    np_fail('Please enter a valid email address.');
}
if (strlen($password) < 8) {
    np_fail('Password must be at least 8 characters.');
}

$db = np_db();
$stmt = $db->prepare('SELECT id FROM users WHERE email = ?');
$stmt->execute([$email]);
if ($stmt->fetch()) {
    np_fail('An account with this email already exists.', 409);
}

$now = date('Y-m-d H:i:s');
$promo = null;
try {
    $db->beginTransaction();
    $stmt = $db->prepare('INSERT INTO users (email, password_hash, name, role, account_type, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    $stmt->execute([$email, password_hash($password, PASSWORD_DEFAULT), $name, 'user', $accountType, $now]);
    $userId = (int) $db->lastInsertId();

    if (is_string($in['promoCode'] ?? null) && trim($in['promoCode']) !== '') {
        $promo = np_promo_redeem($db, $userId, $accountType, $in['promoCode']);
        if (!$promo['ok']) {
            if ($db->inTransaction()) { $db->rollBack(); }
            np_fail($promo['en'], 400, ['promoError' => ['code' => $promo['key'], 'en' => $promo['en'], 'ar' => $promo['ar']]]);
        }
    }

    $role = 'user';
    $count = (int) $db->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();
    if ($count === 0 && (int) $db->query('SELECT COUNT(*) FROM users')->fetchColumn() === 1) {
        $db->prepare("UPDATE users SET role = 'admin' WHERE id = ?")->execute([$userId]);
        $role = 'admin';
    }

    np_ensure_profile($userId);
    $db->prepare('UPDATE profiles SET inputs_json = ?, updated_at = ? WHERE user_id = ?')
       ->execute([json_encode(['name' => $name]), $now, $userId]);
    $payload = np_profile_payload(np_ensure_profile($userId));
    $payload['name'] = $name;
    $db->commit();
} catch (Throwable $err) {
    if ($db->inTransaction()) { $db->rollBack(); }
    np_fail('Could not create the account.', 500);
}

np_session_start();
session_regenerate_id(true);
$_SESSION['user_id'] = $userId;

np_json([
    'success' => true,
    'user' => ['id' => $userId, 'email' => $email, 'name' => $name, 'role' => $role, 'accountType' => $accountType],
    'profile' => $payload,
    'promo' => $promo ? ['days' => $promo['days'], 'grantedUntil' => $promo['grantedUntil']] : null,
]);
