<?php
// Shared bootstrap for the NutriPlan AI PHP backend.
// The configuration file lives OUTSIDE the web root (see config.example.php).

declare(strict_types=1);

function np_config(): array
{
    static $cfg = null;
    if ($cfg !== null) {
        return $cfg;
    }
    // Order: account root next to htdocs (production), then php/ dir (local dev).
    $candidates = [
        dirname(__DIR__, 3) . '/nutriplan-config.php', // account root above htdocs
        dirname(__DIR__, 2) . '/nutriplan-config.php',
        dirname(__DIR__) . '/config.local.php',
        __DIR__ . '/config.local.php',
    ];
    foreach ($candidates as $path) {
        if (is_file($path)) {
            $cfg = require $path;
            return $cfg;
        }
    }
    np_fail('Server configuration file is missing.', 500);
}

function np_fail(string $message, int $status = 400, array $extra = []): void
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(array_merge(['success' => false, 'error' => $message], $extra));
    exit;
}

function np_json(array $payload, int $status = 200): void
{
    if (!headers_sent()) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
    }
    echo json_encode($payload);
    exit;
}

function np_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function np_require_method(string ...$methods): void
{
    $m = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
    if (!in_array($m, array_map('strtoupper', $methods), true)) {
        np_fail('Method not allowed.', 405);
    }
}

function np_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $c = np_config();
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $c['db_host'], $c['db_name']);
    try {
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    } catch (Throwable $e) {
        np_fail('Database connection failed.', 500);
    }
    return $pdo;
}

function np_session_start(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $secure,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_name('NPSESSID');
    session_start();
}

function np_current_user(): ?array
{
    np_session_start();
    $uid = $_SESSION['user_id'] ?? null;
    if (!$uid) {
        return null;
    }
    $stmt = np_db()->prepare('SELECT id, email, name, role, account_type, created_at, paid_until, trial_ends_at FROM users WHERE id = ?');
    $stmt->execute([$uid]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function np_require_user(): array
{
    $user = np_current_user();
    if (!$user) {
        np_fail('Not signed in.', 401);
    }
    return $user;
}

// End of the free trial: the promo-code period when a code set one, else 3 days from signup.
function np_trial_end(array $user): string
{
    $now = date('Y-m-d H:i:s');
    if (!empty($user['trial_ends_at'])) {
        return (string) $user['trial_ends_at'];
    }
    return date('Y-m-d H:i:s', strtotime((($user['created_at'] ?? '') ?: $now) . ' +3 days'));
}

function np_require_admin(): array
{
    $user = np_require_user();
    if (($user['role'] ?? '') !== 'admin') {
        np_fail('Admin access required.', 403);
    }
    return $user;
}

function np_setting(string $key, ?string $default = null): ?string
{
    $stmt = np_db()->prepare('SELECT v FROM settings WHERE k = ?');
    $stmt->execute([$key]);
    $v = $stmt->fetchColumn();
    return $v === false ? $default : (string) $v;
}

function np_set_setting(string $key, string $value): void
{
    $stmt = np_db()->prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON DUPLICATE KEY UPDATE v = VALUES(v)');
    $stmt->execute([$key, $value]);
}

function np_ensure_profile(int $userId): array
{
    $stmt = np_db()->prepare('SELECT * FROM profiles WHERE user_id = ?');
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    if ($row) {
        return $row;
    }
    $now = date('Y-m-d H:i:s');
    $ins = np_db()->prepare('INSERT INTO profiles (user_id, updated_at) VALUES (?, ?)');
    $ins->execute([$userId, $now]);
    $stmt->execute([$userId]);
    return $stmt->fetch() ?: [];
}

function np_profile_payload(array $row): array
{
    $dec = static function ($json, $fallback) {
        if ($json === null || $json === '') {
            return $fallback;
        }
        $v = json_decode($json, true);
        return $v === null ? $fallback : $v;
    };
    return [
        'id' => (string) ($row['user_id'] ?? $row['id']),
        'name' => '',
        'createdAt' => $row['updated_at'] ?? null,
        'inputs' => $dec($row['inputs_json'] ?? null, null),
        'calculations' => $dec($row['calculations_json'] ?? null, null),
        'weeklyPlan' => $dec($row['weekly_plan_json'] ?? null, null),
        'aiInsights' => $dec($row['insights_json'] ?? null, []),
        'waterIntakeMl' => (int) ($row['water_intake_ml'] ?? 0),
        'customFoodLogs' => $dec($row['custom_food_logs_json'] ?? null, new stdClass()),
        'paymentStatus' => $row['payment_status'] ?? 'none',
        'selectedPlan' => $row['selected_plan'] ?? null,
        'paymentProofUrl' => $row['payment_proof_url'] ?? null,
        'paymentProofName' => $row['payment_proof_name'] ?? null,
        'paymentSubmittedAt' => $row['payment_submitted_at'] ?? null,
        'trialExpired' => (bool) ($row['trial_expired'] ?? 0),
    ];
}

function np_require_coach(): array
{
    $user = np_require_user();
    if (($user['account_type'] ?? '') !== 'coach') {
        np_fail('Coach account required.', 403);
    }
    return $user;
}

// Seat model: every coach has N clients included in the coach subscription (setting
// coach_included_clients, default 0), plus one seat for each approved "Coach seat" payment.
function np_coach_included(): int
{
    $v = trim((string) np_setting('coach_included_clients', '0'));
    return ($v !== '' && ctype_digit($v)) ? (int) $v : 0;
}

function np_coach_seats(int $coachId): int
{
    $q = np_db()->prepare("SELECT COUNT(*) FROM payments WHERE user_id = ? AND plan = 'Coach seat' AND status = 'approved'");
    $q->execute([$coachId]);
    return np_coach_included() + (int) $q->fetchColumn();
}

function np_coach_seat_price(): ?float
{
    $v = trim((string) np_setting('coach_seat_price', ''));
    return ($v !== '' && is_numeric($v)) ? (float) $v : null;
}


function np_coach_price(): float
{
    $v = trim((string) np_setting('coach_price', '500'));
    return ($v !== '' && is_numeric($v)) ? (float) $v : 500.0;
}

// Add one calendar month, keeping the day of month and clamping to the last day
// of the target month (Jan 31 -> Feb 28/29).
function np_add_month(string $date): string
{
    $d = new DateTime($date);
    $day = (int) $d->format('j');
    $y = (int) $d->format('Y');
    $m = (int) $d->format('n') + 1;
    if ($m > 12) { $m = 1; $y++; }
    $probe = new DateTime(sprintf('%04d-%02d-01 00:00:00', $y, $m));
    $last = (int) $probe->format('t');
    $d->setDate($y, $m, min($day, $last));
    return $d->format('Y-m-d H:i:s');
}

function np_coach_client_count(int $coachId): int
{
    $q = np_db()->prepare("SELECT COUNT(*) FROM coach_clients WHERE coach_id = ? AND status = 'active'");
    $q->execute([$coachId]);
    return (int) $q->fetchColumn();
}

// Monthly coach billing: one invoice = coach price + client price x active clients.
function np_coach_billing(array $coach): array
{
    $db = np_db();
    $id = (int) $coach['id'];
    $now = date('Y-m-d H:i:s');
    $trialEnd = np_trial_end($coach);
    $q = $db->prepare('SELECT paid_until FROM users WHERE id = ?');
    $q->execute([$id]);
    $paidUntil = $q->fetchColumn() ?: null;
    $clients = np_coach_client_count($id);
    $coachPrice = np_coach_price();
    $clientPrice = np_coach_seat_price() ?? 0.0;
    $amount = $coachPrice + $clientPrice * $clients;
    $paidActive = $paidUntil && $paidUntil > $now;
    $trialActive = $trialEnd > $now;
    $eq = $db->prepare("SELECT COUNT(*) FROM payments WHERE user_id = ? AND status = 'approved'");
    $eq->execute([$id]);
    $everPaid = (int) $eq->fetchColumn() > 0;
    $pq = $db->prepare("SELECT id, amount, client_count, period_start, period_end, status, submitted_at FROM payments WHERE user_id = ? AND plan = 'Coach monthly' AND status = 'pending' ORDER BY id DESC LIMIT 1");
    $pq->execute([$id]);
    $pending = $pq->fetch() ?: null;
    return [
        'coachPrice' => $coachPrice,
        'clientPrice' => $clientPrice,
        'clientCount' => $clients,
        'amountDue' => $amount,
        'trialEndsAt' => $trialEnd,
        'trialEndsAtIso' => (new DateTimeImmutable($trialEnd))->format(DateTimeInterface::ATOM),
        'paidUntil' => $paidUntil,
        'active' => (bool) ($paidActive || $trialActive),
        'onTrial' => !$paidActive && $trialActive,
        'everPaid' => $everPaid,
        'dueDate' => $paidActive ? $paidUntil : ($trialActive ? $trialEnd : $now),
        'nextPeriodStart' => $paidActive ? $paidUntil : $now,
        'nextPeriodEnd' => np_add_month($paidActive ? $paidUntil : $now),
        'pendingInvoice' => $pending ? [
            'id' => (int) $pending['id'],
            'amount' => (float) $pending['amount'],
            'clientCount' => (int) $pending['client_count'],
            'periodStart' => $pending['period_start'],
            'periodEnd' => $pending['period_end'],
            'submittedAt' => $pending['submitted_at'],
        ] : null,
    ];
}

function np_user_payload(array $u): array
{
    return [
        'id' => (int) $u['id'],
        'email' => $u['email'],
        'name' => $u['name'],
        'role' => $u['role'],
        'accountType' => $u['account_type'] ?? 'individual',
        'createdAt' => $u['created_at'] ?? null,
    ];
}

// ---- Doctor account (managed patients, same billing shape as the coach) ----

function np_require_doctor(): array
{
    $user = np_require_user();
    if (($user['account_type'] ?? '') !== 'doctor') {
        np_fail('Doctor account required.', 403);
    }
    return $user;
}

function np_doctor_price(): float
{
    $v = trim((string) np_setting('doctor_price', '500'));
    return ($v !== '' && is_numeric($v)) ? (float) $v : 500.0;
}

function np_doctor_patient_price(): float
{
    $v = trim((string) np_setting('doctor_patient_price', '150'));
    return ($v !== '' && is_numeric($v)) ? (float) $v : 150.0;
}

function np_doctor_patient_count(int $doctorId): int
{
    $q = np_db()->prepare("SELECT COUNT(*) FROM coach_clients WHERE coach_id = ? AND owner_type = 'doctor' AND status = 'active'");
    $q->execute([$doctorId]);
    return (int) $q->fetchColumn();
}

// Monthly doctor billing: one invoice = doctor price + patient price x active patients.
function np_doctor_billing(array $doctor): array
{
    $db = np_db();
    $id = (int) $doctor['id'];
    $now = date('Y-m-d H:i:s');
    $trialEnd = np_trial_end($doctor);
    $q = $db->prepare('SELECT paid_until FROM users WHERE id = ?');
    $q->execute([$id]);
    $paidUntil = $q->fetchColumn() ?: null;
    $patients = np_doctor_patient_count($id);
    $doctorPrice = np_doctor_price();
    $patientPrice = np_doctor_patient_price();
    $amount = $doctorPrice + $patientPrice * $patients;
    $paidActive = $paidUntil && $paidUntil > $now;
    $trialActive = $trialEnd > $now;
    $eq = $db->prepare("SELECT COUNT(*) FROM payments WHERE user_id = ? AND status = 'approved'");
    $eq->execute([$id]);
    $everPaid = (int) $eq->fetchColumn() > 0;
    $pq = $db->prepare("SELECT id, amount, client_count, period_start, period_end, status, submitted_at FROM payments WHERE user_id = ? AND plan = 'Doctor monthly' AND status = 'pending' ORDER BY id DESC LIMIT 1");
    $pq->execute([$id]);
    $pending = $pq->fetch() ?: null;
    return [
        'coachPrice' => $doctorPrice,
        'clientPrice' => $patientPrice,
        'clientCount' => $patients,
        'amountDue' => $amount,
        'trialEndsAt' => $trialEnd,
        'trialEndsAtIso' => (new DateTimeImmutable($trialEnd))->format(DateTimeInterface::ATOM),
        'paidUntil' => $paidUntil,
        'active' => (bool) ($paidActive || $trialActive),
        'onTrial' => !$paidActive && $trialActive,
        'everPaid' => $everPaid,
        'dueDate' => $paidActive ? $paidUntil : ($trialActive ? $trialEnd : $now),
        'nextPeriodStart' => $paidActive ? $paidUntil : $now,
        'nextPeriodEnd' => np_add_month($paidActive ? $paidUntil : $now),
        'pendingInvoice' => $pending ? [
            'id' => (int) $pending['id'],
            'amount' => (float) $pending['amount'],
            'clientCount' => (int) $pending['client_count'],
            'periodStart' => $pending['period_start'],
            'periodEnd' => $pending['period_end'],
            'submittedAt' => $pending['submitted_at'],
        ] : null,
    ];
}
