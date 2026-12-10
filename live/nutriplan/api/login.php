<?php
require __DIR__ . '/db.php';
np_require_method('POST');

$in = np_body();
$email = strtolower(trim((string) ($in['email'] ?? '')));
$password = (string) ($in['password'] ?? '');

if ($email === '' || $password === '') {
    np_fail('Email and password are required.');
}

np_session_start();
$tries = (int) ($_SESSION['login_tries'] ?? 0);
$last = (int) ($_SESSION['login_last'] ?? 0);
if ($tries >= 8 && (time() - $last) < 300) {
    np_fail('Too many attempts. Try again in a few minutes.', 429);
}

$stmt = np_db()->prepare('SELECT id, email, name, role, account_type, created_at, password_hash FROM users WHERE email = ?');
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
    $_SESSION['login_tries'] = $tries + 1;
    $_SESSION['login_last'] = time();
    np_fail('Email or password is incorrect.', 401);
}

if (password_needs_rehash($user['password_hash'], PASSWORD_DEFAULT)) {
    np_db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($password, PASSWORD_DEFAULT), $user['id']]);
}

$_SESSION['login_tries'] = 0;
session_regenerate_id(true);
$_SESSION['user_id'] = (int) $user['id'];

$profile = np_profile_payload(np_ensure_profile((int) $user['id']));
$profile['name'] = $user['name'];
$profile['createdAt'] = $user['created_at'] ?? $profile['createdAt'];

np_json([
    'success' => true,
    'user' => np_user_payload($user),
    'profile' => $profile,
]);
