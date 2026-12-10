<?php
require __DIR__ . '/db.php';
np_require_admin();
np_require_method('GET');
$id = (int) ($_GET['id'] ?? 0);
$q = np_db()->prepare('SELECT proof_data FROM payments WHERE id = ?');
$q->execute([$id]);
$data = $q->fetchColumn();
if (!$data || strpos((string) $data, 'data:image/') !== 0) {
    np_fail('No receipt image was stored for this payment.', 404);
}
np_json(['success' => true, 'image' => $data]);
