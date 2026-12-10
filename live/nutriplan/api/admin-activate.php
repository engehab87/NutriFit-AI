<?php
require __DIR__ . '/db.php';
np_require_admin();
np_require_method('POST');

$in = np_body();
$userId = (int) ($in['userId'] ?? $in['user_id'] ?? 0);
$wantPay = (int) ($in['paymentId'] ?? 0);
if ($userId <= 0) {
    np_fail('userId is required.');
}

$db = np_db();
$now = date('Y-m-d H:i:s');
if ($wantPay > 0) {
    $stmt = $db->prepare("SELECT id, plan, period_start, period_end FROM payments WHERE user_id = ? AND id = ? AND status = 'pending'");
    $stmt->execute([$userId, $wantPay]);
} else {
    $stmt = $db->prepare("SELECT id, plan, period_start, period_end FROM payments WHERE user_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1");
    $stmt->execute([$userId]);
}
$payRow = $stmt->fetch();
$paymentId = $payRow ? (int) $payRow['id'] : 0;
$isSeat = $payRow && $payRow['plan'] === 'Coach seat';
$isMonthly = $payRow && in_array($payRow['plan'], ['Coach monthly', 'Doctor monthly'], true);
if ($paymentId > 0) {
    $db->prepare("UPDATE payments SET status = 'approved', reviewed_at = ? WHERE id = ?")->execute([$now, $paymentId]);
}

if ($isMonthly) {
    // Renew the coach for one more month, starting from the later of now and the current paid_until.
    $q = $db->prepare('SELECT paid_until FROM users WHERE id = ?');
    $q->execute([$userId]);
    $paidUntil = $q->fetchColumn() ?: null;
    $start = ($paidUntil && $paidUntil > $now) ? $paidUntil : $now;
    $end = np_add_month($start);
    $db->prepare('UPDATE payments SET period_start = ?, period_end = ?, reviewed_at = ? WHERE id = ?')->execute([$start, $end, $now, $paymentId]);
    $db->prepare('UPDATE users SET paid_until = ? WHERE id = ?')->execute([$end, $userId]);
    np_ensure_profile($userId);
    $db->prepare("UPDATE profiles SET payment_status = 'approved', trial_expired = 0, updated_at = ? WHERE user_id = ?")->execute([$now, $userId]);
    np_json(['success' => true, 'message' => 'Subscription renewed until ' . $end, 'paidUntil' => $end]);
}

if ($isSeat) {
    $db->prepare("UPDATE coach_clients SET status = 'active' WHERE payment_id = ? AND status = 'pending_seat'")->execute([$paymentId]);
    np_json(['success' => true, 'message' => 'Coach seat approved.']);
}
np_ensure_profile($userId);
$db->prepare("UPDATE profiles SET payment_status = 'approved', trial_expired = 0, updated_at = ? WHERE user_id = ?")->execute([$now, $userId]);

np_json(['success' => true, 'message' => 'Payment approved and account activated.']);
