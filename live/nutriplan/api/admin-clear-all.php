<?php
require __DIR__ . '/db.php';
np_require_admin();
np_require_method('POST');

$db = np_db();
$db->exec('DELETE FROM payments');
$db->exec("UPDATE profiles SET payment_status = 'none', selected_plan = NULL, payment_proof_url = NULL, payment_proof_name = NULL, payment_submitted_at = NULL");

np_json(['success' => true, 'message' => 'All payment records cleared.']);
