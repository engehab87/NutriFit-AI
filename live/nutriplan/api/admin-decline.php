<?php
require __DIR__ . '/db.php';
np_require_admin();
np_require_method('POST');

$in = np_body();
$userId = (int) ($in['userId'] ?? $in['user_id'] ?? 0);
$wantPay = (int) ($in['paymentId'] ?? 0);
$note = substr(trim((string) ($in['note'] ?? '')), 0, 255);
if ($userId <= 0) {
    np_fail('userId is required.');
}

$db = np_db();
$now = date('Y-m-d H:i:s');
if ($wantPay > 0) {
    $stmt = $db->prepare("SELECT id, plan FROM payments WHERE user_id = ? AND id = ? AND status = 'pending'");
    $stmt->execute([$userId, $wantPay]);
} else {
    $stmt = $db->prepare("SELECT id, plan FROM payments WHERE user_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1");
    $stmt->execute([$userId]);
}
$payRow = $stmt->fetch();
$paymentId = $payRow ? (int) $payRow['id'] : 0;
$isSeat = $payRow && $payRow['plan'] === 'Coach seat';
if ($paymentId > 0) {
    $db->prepare("UPDATE payments SET status = 'declined', note = ?, reviewed_at = ? WHERE id = ?")->execute([$note ?: null, $now, $paymentId]);
}

if ($isSeat) {
    $db->prepare("UPDATE coach_clients SET status = 'removed' WHERE payment_id = ? AND status = 'pending_seat'")->execute([$paymentId]);
    np_json(['success' => true, 'message' => 'Coach seat declined.']);
}
$db->prepare("UPDATE profiles SET payment_status = 'none', updated_at = ? WHERE user_id = ?")->execute([$now, $userId]);

np_json(['success' => true, 'message' => 'Payment declined.']);
