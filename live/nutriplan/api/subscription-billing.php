<?php
require __DIR__ . '/db.php';
$user = np_require_user();
$db = np_db();

function np_sub_state(array $user): array
{
    $db = np_db();
    $id = (int) $user['id'];
    $type = (string) ($user['account_type'] ?? 'individual');
    $now = date('Y-m-d H:i:s');
    $trialEnd = np_trial_end($user);
    $q = $db->prepare('SELECT paid_until FROM users WHERE id = ?');
    $q->execute([$id]);
    $paidUntil = $q->fetchColumn() ?: null;
    if ($type === 'coach') {
        $plan = 'Coach monthly';
        $count = np_coach_client_count($id);
        $amount = np_coach_price() + (np_coach_seat_price() ?? 0.0) * $count;
    } else {
        $plan = 'Individual Plan';
        $count = 0;
        $v = trim((string) np_setting('individual_price', '499'));
        $amount = ($v !== '' && is_numeric($v)) ? (float) $v : 499.0;
    }
    $paidActive = $paidUntil && $paidUntil > $now;
    $trialActive = $trialEnd > $now;
    $pq = $db->prepare("SELECT id, amount, client_count, period_start, period_end, submitted_at FROM payments WHERE user_id = ? AND plan = ? AND status = 'pending' ORDER BY id DESC LIMIT 1");
    $pq->execute([$id, $plan]);
    $pending = $pq->fetch() ?: null;
    $start = $paidActive ? $paidUntil : $now;
    return array(
        'accountType' => $type,
        'plan' => $plan,
        'amountDue' => round((float) $amount, 2),
        'clientCount' => (int) $count,
        'paidUntil' => $paidUntil,
        'trialEndsAt' => $trialEnd,
        'trialEndsAtIso' => (new DateTimeImmutable($trialEnd))->format(DateTimeInterface::ATOM),
        'paidActive' => (bool) $paidActive,
        'trialActive' => (bool) $trialActive,
        'active' => (bool) ($paidActive || $trialActive),
        'dueDate' => $paidActive ? $paidUntil : ($trialActive ? $trialEnd : $now),
        'nextPeriodStart' => $start,
        'nextPeriodEnd' => np_add_month($start),
        'pendingInvoice' => $pending ? array(
            'id' => (int) $pending['id'],
            'amount' => (float) $pending['amount'],
            'clientCount' => (int) $pending['client_count'],
            'periodStart' => $pending['period_start'],
            'periodEnd' => $pending['period_end'],
            'submittedAt' => $pending['submitted_at'],
        ) : null,
    );
}

if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    np_json(array('success' => true, 'billing' => np_sub_state($user)));
}

np_require_method('POST');
$in = np_body();
$state = np_sub_state($user);
if (!empty($state['pendingInvoice'])) {
    np_fail('You already have an invoice waiting for review.', 409);
}
$proofName = substr(trim((string) ($in['paymentProofName'] ?? '')), 0, 255);
$proofData = (string) ($in['paymentProofUrl'] ?? '');
if ($proofName === '' && $proofData === '') {
    np_fail('Please attach the transfer receipt.');
}
$storedProof = strlen($proofData) > 0 && strlen($proofData) <= 700000 ? $proofData : null;
$now = date('Y-m-d H:i:s');
$db->prepare("INSERT INTO payments (user_id, plan, amount, proof_url, proof_name, proof_data, status, submitted_at, period_start, period_end, client_count) VALUES (?, ?, ?, NULL, ?, ?, 'pending', ?, ?, ?, ?)")
   ->execute(array((int) $user['id'], $state['plan'], $state['amountDue'], $proofName ?: null, $storedProof, $now, $state['nextPeriodStart'], $state['nextPeriodEnd'], (int) $state['clientCount']));
np_ensure_profile((int) $user['id']);
$db->prepare("UPDATE profiles SET payment_status = 'pending', selected_plan = ?, payment_proof_name = ?, payment_submitted_at = ?, updated_at = ? WHERE user_id = ?")
   ->execute(array($state['plan'], $proofName ?: null, $now, $now, (int) $user['id']));
np_json(array('success' => true, 'billing' => np_sub_state($user)));
