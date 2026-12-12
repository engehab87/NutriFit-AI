<?php
// Apply a promo / trial code to the signed-in account.
require __DIR__ . '/db.php';
require __DIR__ . '/promo-lib.php';
np_require_method('POST');

$user = np_require_user();
$in = np_body();
$res = np_promo_redeem(np_db(), (int) $user['id'], (string) ($user['account_type'] ?? 'individual'), (string) ($in['code'] ?? ''));
if (!$res['ok']) {
    np_fail($res['en'], 400, ['promoError' => ['code' => $res['key'], 'en' => $res['en'], 'ar' => $res['ar']]]);
}
np_json([
    'success' => true,
    'code' => $res['code'],
    'days' => $res['days'],
    'kind' => $res['kind'],
    'grantedUntil' => $res['grantedUntil'],
    'message' => 'Code applied: ' . $res['days'] . ' days added, your access runs to ' . substr((string) $res['grantedUntil'], 0, 10) . '.',
    'messageAr' => 'تم تفعيل الكود: ضفنا ' . $res['days'] . ' يوم، وفترتك لحد ' . substr((string) $res['grantedUntil'], 0, 10) . '.',
]);
