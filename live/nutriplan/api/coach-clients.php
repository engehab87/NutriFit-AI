<?php
require __DIR__ . '/db.php';
$coach = np_require_coach();
$npGate = np_coach_billing($coach);
if (empty($npGate['active'])) { np_fail('Your subscription has ended. Renew it from the billing page to open your clients again.', 402); } // np_gate_lapsed
$db = np_db();
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

function np_client_progress(?array $d): array
{
    $calc = is_array($d) ? ($d['calculations'] ?? null) : null;
    $inputs = is_array($d) ? ($d['inputs'] ?? null) : null;
    $today = gmdate('Y-m-d');
    $cal = 0;
    $prot = 0;
    $logs = is_array($d) ? ($d['customFoodLogs'] ?? []) : [];
    if (is_array($logs) && isset($logs[$today]) && is_array($logs[$today])) {
        foreach ($logs[$today] as $items) {
            if (!is_array($items)) { continue; }
            foreach ($items as $it) {
                $cal += (float) ($it['calories'] ?? 0);
                $prot += (float) ($it['protein'] ?? 0);
            }
        }
    }
    $daysLogged = is_array($logs) ? count($logs) : 0;
    return [
        'goal' => is_array($inputs) ? ($inputs['goal'] ?? null) : null,
        'targetCalories' => is_array($calc) ? ($calc['targetCalories'] ?? null) : null,
        'targetProtein' => is_array($calc) ? ($calc['macros']['protein'] ?? null) : null,
        'targetWaterL' => is_array($calc) ? ($calc['waterRecommendation'] ?? null) : null,
        'weightKg' => is_array($inputs) ? ($inputs['weight'] ?? null) : null,
        'hasProfile' => is_array($calc),
        'hasPlan' => is_array($d) && !empty($d['weeklyPlan']),
        'todayCalories' => (int) round($cal),
        'todayProtein' => (int) round($prot),
        'todayWaterMl' => is_array($d) ? (int) ($d['waterIntakeMl'] ?? 0) : 0,
        'daysLogged' => $daysLogged,
    ];
}

function np_coach_list(PDO $db, int $coachId): array
{
    $q = $db->prepare("SELECT id, client_name, status, created_at, data_json FROM coach_clients
        WHERE coach_id = ? AND status IN ('active','pending_seat') ORDER BY created_at ASC, id ASC");
    $q->execute([$coachId]);
    $out = [];
    foreach ($q->fetchAll() as $r) {
        $d = $r['data_json'] ? json_decode($r['data_json'], true) : null;
        $out[] = array_merge([
            'id' => (int) $r['id'],
            'name' => $r['client_name'],
            'status' => $r['status'],
            'createdAt' => $r['created_at'],
        ], np_client_progress(is_array($d) ? $d : null));
    }
    return $out;
}

function np_coach_summary(PDO $db, array $coach): array
{
    $clients = np_coach_list($db, (int) $coach['id']);
    $used = 0;
    $pending = false;
    foreach ($clients as $c) {
        if ($c['status'] === 'pending_seat') { $pending = true; } else { $used++; }
    }
    $seats = np_coach_seats((int) $coach['id']);
    return [
        'success' => true,
        'included' => np_coach_included(),
        'seats' => $seats,
        'used' => $used,
        'freeSeats' => max(0, $seats - $used),
        'seatPrice' => np_coach_seat_price(),
        'seatRequestPending' => $pending,
        'billing' => np_coach_billing($coach),
        'clients' => $clients,
    ];
}

function np_own_client(PDO $db, int $coachId, int $id): array
{
    $q = $db->prepare("SELECT * FROM coach_clients WHERE id = ? AND coach_id = ? AND status IN ('active','pending_seat')");
    $q->execute([$id, $coachId]);
    $row = $q->fetch();
    if (!$row) {
        np_fail('Client not found.', 404);
    }
    return $row;
}

if ($method === 'GET') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id > 0) {
        $row = np_own_client($db, (int) $coach['id'], $id);
        $d = $row['data_json'] ? json_decode($row['data_json'], true) : null;
        np_json(['success' => true, 'client' => ['id' => (int) $row['id'], 'name' => $row['client_name'], 'status' => $row['status'], 'createdAt' => $row['created_at'], 'profile' => is_array($d) ? $d : null]]);
    }
    np_json(np_coach_summary($db, $coach));
}

np_require_method('POST');
$in = np_body();
$action = (string) ($in['action'] ?? 'create');
$coachId = (int) $coach['id'];

if ($action === 'remove') {
    $id = (int) ($in['id'] ?? 0);
    $db->prepare("UPDATE coach_clients SET status = 'removed', data_json = NULL WHERE id = ? AND coach_id = ?")->execute([$id, $coachId]);
    np_json(np_coach_summary($db, $coach));
}

if ($action === 'save') {
    $id = (int) ($in['id'] ?? 0);
    $row = np_own_client($db, $coachId, $id);
    if ($row['status'] !== 'active') {
        np_fail('This client is waiting for seat approval.', 409);
    }
    $p = $in['profile'] ?? null;
    if (!is_array($p)) {
        np_fail('Profile data is required.');
    }
    $keep = [];
    foreach (['name', 'createdAt', 'inputs', 'calculations', 'weeklyPlan', 'aiInsights', 'waterIntakeMl', 'customFoodLogs'] as $k) {
        if (array_key_exists($k, $p)) { $keep[$k] = $p[$k]; }
    }
    $json = json_encode($keep);
    if ($json === false || strlen($json) > 900000) {
        np_fail('Profile data is too large.');
    }
    $name = trim((string) ($keep['name'] ?? ''));
    if ($name === '') { $name = $row['client_name']; }
    $db->prepare('UPDATE coach_clients SET data_json = ?, client_name = ? WHERE id = ?')->execute([$json, mb_substr($name, 0, 120), $id]);
    np_json(['success' => true, 'id' => $id]);
}

// create: a client is added straight away; the monthly invoice covers every active client.
$name = trim((string) ($in['name'] ?? ''));
if ($name === '' || mb_strlen($name) > 120) {
    np_fail('Please enter the client name.');
}
$now = date('Y-m-d H:i:s');
$token = bin2hex(random_bytes(16));
$db->prepare("INSERT INTO coach_clients (coach_id, client_name, client_email, token, status, payment_id, created_at) VALUES (?, ?, '', ?, 'active', NULL, ?)")
   ->execute([$coachId, $name, $token, $now]);
$res = np_coach_summary($db, $coach);
$res['clientId'] = (int) $db->lastInsertId();
np_json($res);
