<?php
require __DIR__ . '/db.php';
np_require_method('POST');

$user = np_require_user();
$in = np_body();

$email = trim((string) ($in['email'] ?? ''));
$name = trim((string) ($in['name'] ?? ''));
$waterIntakeMl = (int) ($in['waterIntakeMl'] ?? 0);
$targetL = (float) ($in['targetL'] ?? 2.5);

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $name === '') {
    np_fail('Missing or invalid email and name.');
}
if ($targetL <= 0) {
    $targetL = 2.5;
}

$intakeL = $waterIntakeMl / 1000;
$pct = (int) min(100, round(($intakeL / $targetL) * 100));
$subject = 'Hydration alert: ' . $name . ', time to drink some water';
$html = '<div style="font-family:system-ui,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:18px">'
    . '<h2 style="margin:0 0 6px;color:#0f766e">Time to rehydrate</h2>'
    . '<p style="margin:0 0 14px;color:#334155">Hello ' . htmlspecialchars($name, ENT_QUOTES) . ',</p>'
    . '<p style="margin:0 0 14px;color:#334155">You have logged <strong>' . number_format($intakeL, 2) . ' L</strong> of a '
    . number_format($targetL, 1) . ' L target (' . $pct . '%).</p>'
    . '<p style="margin:0;color:#0f766e;font-weight:700">Grab a glass of water and log it in your dashboard.</p>'
    . '<p style="margin:18px 0 0;font-size:12px;color:#94a3b8">Sent by nutriplaneg AI</p>'
    . '</div>';

$headers = "MIME-Version: 1.0\r\nContent-type: text/html; charset=UTF-8\r\nFrom: nutriplaneg AI <no-reply@" . ($_SERVER['HTTP_HOST'] ?? 'localhost') . ">\r\n";
$sent = false;
if (function_exists('mail')) {
    $sent = @mail($email, $subject, $html, $headers);
}

np_json([
    'success' => true,
    'sent' => (bool) $sent,
    'message' => $sent ? 'Reminder email sent.' : 'Reminder recorded, but the mail server did not accept it.',
    'emailDetails' => [
        'to' => $email,
        'subject' => $subject,
        'html' => $html,
    ],
]);
