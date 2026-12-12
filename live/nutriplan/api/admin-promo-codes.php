<?php
// Admin: list and create promo / trial codes.
require __DIR__ . '/db.php';
require __DIR__ . '/promo-lib.php';
$admin = np_require_admin();
$db = np_db();

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    np_json([
        'success' => true,
        'codes' => np_promo_list($db),
        'accounts' => np_promo_user_codes($db),
        'redemptions' => np_promo_redemptions($db),
    ]);
}

np_require_method('POST');
$in = np_body();
$action = (string) ($in['action'] ?? 'create');

if ($action === 'create') {
    $res = np_promo_create($db, $in, (int) $admin['id']);
    if (!$res['ok']) {
        np_fail($res['en'], 400, ['promoError' => ['code' => $res['key'], 'en' => $res['en'], 'ar' => $res['ar']]]);
    }
    np_json(['success' => true, 'id' => $res['id'], 'code' => $res['code'], 'codes' => np_promo_list($db)]);
}

if ($action === 'set-disabled') {
    $res = np_promo_set_disabled($db, (int) ($in['id'] ?? 0), !empty($in['disabled']));
    if (!$res['ok']) {
        np_fail($res['en'], 400, ['promoError' => ['code' => $res['key'], 'en' => $res['en'], 'ar' => $res['ar']]]);
    }
    np_json(['success' => true, 'codes' => np_promo_list($db)]);
}

np_fail('Unknown action.');
