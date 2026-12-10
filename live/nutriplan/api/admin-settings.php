<?php
require __DIR__ . '/db.php';
np_require_admin();
$db = np_db();
if (strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'GET') {
    $coaches = $db->query("SELECT u.id, u.name, u.email, (SELECT COUNT(*) FROM coach_clients cc WHERE cc.coach_id = u.id AND cc.status = 'active') AS used FROM users u WHERE u.account_type = 'coach' ORDER BY u.id")->fetchAll();
    np_json(['success' => true, 'coachSeatPrice' => np_setting('coach_seat_price', ''), 'coachIncludedClients' => np_coach_included(), 'coaches' => $coaches]);
}
np_require_method('POST');
$in = np_body();
if (array_key_exists('coachSeatPrice', $in)) {
    $v = trim((string) $in['coachSeatPrice']);
    if ($v !== '' && !preg_match('/^\d+(\.\d{1,2})?$/', $v)) {
        np_fail('Seat price must be a number, or empty if not decided yet.');
    }
    np_set_setting('coach_seat_price', $v);
}
if (array_key_exists('coachIncludedClients', $in)) {
    $v = trim((string) $in['coachIncludedClients']);
    if (!ctype_digit($v) || (int) $v > 1000) {
        np_fail('Included clients must be a whole number.');
    }
    np_set_setting('coach_included_clients', $v);
}
np_json(['success' => true]);
