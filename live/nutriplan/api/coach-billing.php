<?php
require __DIR__ . '/db.php';
$coach = np_require_coach();
$db = np_db();

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    np_json(['success' => true, 'billing' => np_coach_billing($coach)]);
}

np_require_method('POST');
$in = np_body();
if (($in['action'] ?? 'submit') !== 'submit') {
    np_fail('Unknown action.');
}
$billing = np_coach_billing($coach);
if (!empty($billing['pendingInvoice'])) {
    np_fail('You already have an invoice waiting for review.', 409);
}
$proofName = substr(trim((string) ($in['paymentProofName'] ?? '')), 0, 255);
$proofData = (string) ($in['paymentProofUrl'] ?? '');
if ($proofName === '' && $proofData === '') {
    np_fail('Please attach the transfer receipt.');
}
$storedProof = strlen($proofData) > 0 && strlen($proofData) <= 700000 ? $proofData : null;
$now = date('Y-m-d H:i:s');
$amount = (float) $billing['amountDue'];
$start = $billing['nextPeriodStart'];
$end = $billing['nextPeriodEnd'];
$db->prepare("INSERT INTO payments (user_id, plan, amount, proof_url, proof_name, proof_data, status, submitted_at, period_start, period_end, client_count)
    VALUES (?, 'Coach monthly', ?, NULL, ?, ?, 'pending', ?, ?, ?, ?)")
   ->execute([(int) $coach['id'], $amount, $proofName ?: null, $storedProof, $now, $start, $end, (int) $billing['clientCount']]);
np_json(['success' => true, 'paymentId' => (int) $db->lastInsertId(), 'billing' => np_coach_billing($coach)]);
