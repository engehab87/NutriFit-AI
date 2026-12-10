<?php
require __DIR__ . '/db.php';
np_require_admin();
np_require_method('GET');

$db = np_db();
$rows = $db->query(
    'SELECT p.id, p.user_id, p.plan, p.amount, p.proof_name, (p.proof_data IS NOT NULL) AS has_proof, p.status, p.note, p.submitted_at, p.reviewed_at, p.period_start, p.period_end, p.client_count, u.email, u.name
     FROM payments p JOIN users u ON u.id = p.user_id
     ORDER BY (p.status = "pending") DESC, p.id DESC
     LIMIT 200'
)->fetchAll(PDO::FETCH_ASSOC);

$out = [];
foreach ($rows as $r) {
    $out[] = [
        'id' => (string) $r['id'],
        'userId' => (string) $r['user_id'],
        'userName' => $r['name'],
        'userEmail' => $r['email'],
        'selectedPlan' => $r['plan'],
        'amountPaid' => $r['amount'] !== null ? (float) $r['amount'] : null,
        'status' => $r['status'],
        'proofName' => $r['proof_name'],
        'hasProof' => (bool) $r['has_proof'],
        'note' => $r['note'],
        'submittedAt' => $r['submitted_at'],
        'reviewedAt' => $r['reviewed_at'],
        'periodStart' => $r['period_start'],
        'periodEnd' => $r['period_end'],
        'clientCount' => $r['client_count'] !== null ? (int) $r['client_count'] : null,
    ];
}

np_json($out);
