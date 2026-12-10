<?php
require __DIR__ . '/db.php';
np_require_method('POST');

$user = np_require_user();
$in = np_body();
$plan = substr(trim((string) ($in['selectedPlan'] ?? $in['plan'] ?? '')), 0, 60);
$amount = isset($in['amountPaid']) && is_numeric($in['amountPaid']) ? (float) $in['amountPaid'] : null;
$proofName = substr(trim((string) ($in['paymentProofName'] ?? '')), 0, 255);
$proofData = (string) ($in['paymentProofUrl'] ?? '');
// Keep the receipt image only when it is small enough for a shared MySQL quota.
$storedProof = strlen($proofData) > 0 && strlen($proofData) <= 700000 ? $proofData : null;

if ($plan === '') {
    np_fail('Choose a plan before submitting.');
}

$now = date('Y-m-d H:i:s');
$db = np_db();
$db->prepare('INSERT INTO payments (user_id, plan, amount, proof_url, proof_name, proof_data, status, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
   ->execute([(int) $user['id'], $plan, $amount, null, $proofName ?: null, $storedProof, 'pending', $now]);
$paymentId = (int) $db->lastInsertId();

np_ensure_profile((int) $user['id']);
$db->prepare("UPDATE profiles SET payment_status = 'pending', selected_plan = ?, payment_proof_url = ?, payment_proof_name = ?, payment_submitted_at = ?, updated_at = ? WHERE user_id = ?")
   ->execute([$plan, $storedProof ? 'stored' : null, $proofName ?: null, $now, $now, (int) $user['id']]);

np_json(['success' => true, 'paymentId' => $paymentId, 'status' => 'pending', 'message' => 'Payment submitted for review.']);
