<?php
require __DIR__ . '/db.php';
np_require_method('GET');

$user = np_require_user();
$targetId = (int) $user['id'];
if (!empty($_GET['user_id'])) {
    $requested = (int) $_GET['user_id'];
    if ($requested !== $targetId) {
        if (($user['role'] ?? '') !== 'admin') {
            np_fail('Not allowed.', 403);
        }
        $targetId = $requested;
    }
}

$db = np_db();
$stmt = $db->prepare('SELECT payment_status, selected_plan, payment_proof_name, payment_submitted_at FROM profiles WHERE user_id = ?');
$stmt->execute([$targetId]);
$row = $stmt->fetch() ?: [];

np_json([
    'success' => true,
    'userId' => $targetId,
    'status' => $row['payment_status'] ?? 'none',
    'selectedPlan' => $row['selected_plan'] ?? null,
    'paymentProofName' => $row['payment_proof_name'] ?? null,
    'paymentSubmittedAt' => $row['payment_submitted_at'] ?? null,
]);
