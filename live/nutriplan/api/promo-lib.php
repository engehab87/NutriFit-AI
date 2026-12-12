<?php
// nutriplaneg - promo / trial codes.
// Shared logic: the admin screen, the signed-in redeem endpoint and the doctor pages all use this.
declare(strict_types=1);

function np_promo_types(): array
{
    return [
        'any' => ['en' => 'Any account', 'ar' => 'أي حساب'],
        'individual' => ['en' => 'Individual', 'ar' => 'فردي'],
        'coach' => ['en' => 'Coach', 'ar' => 'مدرب'],
        'doctor' => ['en' => 'Doctor', 'ar' => 'طبيب'],
    ];
}

function np_promo_normalize(string $code): string
{
    $code = (string) preg_replace('/\s+/u', '', trim($code));
    return mb_strtoupper($code, 'UTF-8');
}

// Every rejection reason in English and Arabic.
function np_promo_msg(string $key, string $accountType = ''): array
{
    $types = np_promo_types();
    $label = $types[$accountType] ?? $types['any'];
    switch ($key) {
        case 'promo_empty':
            return ['Enter a promo code.', 'اكتب كود الدعوة.'];
        case 'promo_invalid':
            return ['This code is not valid.', 'الكود غير صحيح.'];
        case 'promo_disabled':
            return ['This code is no longer active.', 'الكود ده متوقف.'];
        case 'promo_expired':
            return ['This code has expired.', 'الكود ده انتهت صلاحيته.'];
        case 'promo_type':
            return [
                'This code is only for ' . $label['en'] . ' accounts.',
                'الكود ده مخصص لحسابات ' . $label['ar'] . ' بس.',
            ];
        case 'promo_used_up':
            return ['This code has reached its maximum number of uses.', 'الكود ده وصل للحد الأقصى للاستخدام.'];
        case 'promo_already':
            return ['You have already used this code.', 'انت استخدمت الكود ده قبل كده.'];
        case 'promo_bad_code':
            return ['Use letters and numbers only, 2 to 40 characters.', 'الكود بحروف وأرقام بس، من 2 لـ 40 حرف.'];
        case 'promo_bad_days':
            return ['Days must be a whole number from 1 to 3650.', 'عدد الأيام لازم رقم صحيح من 1 لـ 3650.'];
        case 'promo_bad_uses':
            return ['Maximum uses must be a whole number, 0 means unlimited.', 'أقصى عدد استخدامات لازم رقم صحيح، و0 معناها بلا حد.'];
        case 'promo_bad_expiry':
            return ['Expiry must be a date (YYYY-MM-DD) or empty.', 'تاريخ الانتهاء لازم يكون تاريخ صحيح أو فاضي.'];
        case 'promo_duplicate':
            return ['This code already exists.', 'الكود ده موجود بالفعل.'];
        case 'promo_bad_type':
            return ['Choose an account type.', 'اختار نوع الحساب.'];
        case 'promo_error':
            return ['The code could not be applied.', 'مقدرناش نفعّل الكود.'];
    }
    return ['Something went wrong.', 'حصل خطأ.'];
}

function np_promo_fail(string $key, string $accountType = ''): array
{
    $m = np_promo_msg($key, $accountType);
    return ['ok' => false, 'key' => $key, 'en' => $m[0], 'ar' => $m[1]];
}

function np_promo_used(PDO $db, int $codeId): int
{
    $q = $db->prepare('SELECT COUNT(*) FROM promo_redemptions WHERE code_id = ?');
    $q->execute([$codeId]);
    return (int) $q->fetchColumn();
}

// active | disabled | expired | used_up
function np_promo_state(array $row, int $used): string
{
    if ((int) ($row['disabled'] ?? 0) === 1) {
        return 'disabled';
    }
    $exp = (string) ($row['expires_at'] ?? '');
    if ($exp !== '' && substr($exp, 0, 10) < date('Y-m-d')) {
        return 'expired';
    }
    $max = (int) ($row['max_uses'] ?? 0);
    if ($max > 0 && $used >= $max) {
        return 'used_up';
    }
    return 'active';
}

// Grant the code's days to one user. On a paid account the days are added to the paid
// period. Otherwise the code sets the trial to its own number of days, counted from now.
function np_promo_grant(PDO $db, int $userId, array $codeRow): array
{
    $days = (int) $codeRow['days'];
    $now = date('Y-m-d H:i:s');
    $q = $db->prepare('SELECT created_at, paid_until, trial_ends_at FROM users WHERE id = ?');
    $q->execute([$userId]);
    $u = $q->fetch() ?: ['created_at' => $now, 'paid_until' => null, 'trial_ends_at' => null];
    $paid = (string) ($u['paid_until'] ?? '');
    if ($paid !== '' && $paid > $now) {
        $kind = 'paid';
        $base = $paid;
    } else {
        $kind = 'trial';
        $base = $now;
    }
    $until = date('Y-m-d H:i:s', strtotime($base . ' +' . $days . ' days'));
    if ($kind === 'paid') {
        $db->prepare('UPDATE users SET paid_until = ? WHERE id = ?')->execute([$until, $userId]);
    } else {
        $db->prepare('UPDATE users SET trial_ends_at = ? WHERE id = ?')->execute([$until, $userId]);
    }
    np_ensure_profile($userId);
    $db->prepare('UPDATE profiles SET trial_expired = 0, updated_at = ? WHERE user_id = ?')->execute([$now, $userId]);
    $db->prepare('INSERT INTO promo_redemptions (code_id, user_id, code, days, kind, granted_until, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
       ->execute([(int) $codeRow['id'], $userId, (string) $codeRow['code'], $days, $kind, $until, $now]);
    return ['kind' => $kind, 'days' => $days, 'grantedUntil' => $until, 'from' => $base];
}

// Validate a code for one user and apply it. Never grants anything unless every check passes.
function np_promo_redeem(PDO $db, int $userId, string $accountType, string $raw): array
{
    $norm = np_promo_normalize($raw);
    if ($norm === '') {
        return np_promo_fail('promo_empty');
    }
    $ownTx = !$db->inTransaction();
    if ($ownTx) {
        $db->beginTransaction();
    }
    $fail = static function (string $key, string $type = '') use ($db, $ownTx): array {
        if ($ownTx && $db->inTransaction()) {
            $db->rollBack();
        }
        return np_promo_fail($key, $type);
    };
    try {
        $q = $db->prepare('SELECT * FROM promo_codes WHERE code = ? FOR UPDATE');
        $q->execute([$norm]);
        $row = $q->fetch();
        if (!$row) {
            return $fail('promo_invalid');
        }
        $state = np_promo_state($row, np_promo_used($db, (int) $row['id']));
        if ($state === 'disabled') {
            return $fail('promo_disabled');
        }
        if ($state === 'expired') {
            return $fail('promo_expired');
        }
        if ($state === 'used_up') {
            return $fail('promo_used_up');
        }
        $want = (string) $row['account_type'];
        if ($want !== 'any' && $want !== $accountType) {
            return $fail('promo_type', $want);
        }
        $q = $db->prepare('SELECT id FROM promo_redemptions WHERE code_id = ? AND user_id = ?');
        $q->execute([(int) $row['id'], $userId]);
        if ($q->fetch()) {
            return $fail('promo_already');
        }
        $grant = np_promo_grant($db, $userId, $row);
        if ($ownTx) {
            $db->commit();
        }
        return array_merge(['ok' => true, 'code' => (string) $row['code'], 'accountType' => $want], $grant);
    } catch (Throwable $e) {
        if ($ownTx && $db->inTransaction()) {
            $db->rollBack();
        }
        return np_promo_fail('promo_error');
    }
}

// Admin: create one code.
function np_promo_create(PDO $db, array $in, ?int $adminId = null): array
{
    $code = np_promo_normalize((string) ($in['code'] ?? ''));
    if (!preg_match('/^[A-Z0-9][A-Z0-9_-]{1,39}$/', $code)) {
        return np_promo_fail('promo_bad_code');
    }
    $type = (string) ($in['accountType'] ?? 'any');
    if (!isset(np_promo_types()[$type])) {
        return np_promo_fail('promo_bad_type');
    }
    $days = trim((string) ($in['days'] ?? ''));
    if (!ctype_digit($days) || (int) $days < 1 || (int) $days > 3650) {
        return np_promo_fail('promo_bad_days');
    }
    $uses = trim((string) ($in['maxUses'] ?? ''));
    if ($uses === '') {
        $uses = '0';
    }
    if (!ctype_digit($uses) || (int) $uses > 1000000) {
        return np_promo_fail('promo_bad_uses');
    }
    $exp = trim((string) ($in['expiresAt'] ?? ''));
    if ($exp !== '') {
        $d = DateTime::createFromFormat('Y-m-d', $exp);
        if (!$d || $d->format('Y-m-d') !== $exp) {
            return np_promo_fail('promo_bad_expiry');
        }
    }
    $note = mb_substr(trim((string) ($in['note'] ?? '')), 0, 160);
    $q = $db->prepare('SELECT id FROM promo_codes WHERE code = ?');
    $q->execute([$code]);
    if ($q->fetch()) {
        return np_promo_fail('promo_duplicate');
    }
    $db->prepare('INSERT INTO promo_codes (code, account_type, days, max_uses, expires_at, disabled, note, created_at, created_by) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)')
       ->execute([
           $code,
           $type,
           (int) $days,
           (int) $uses,
           $exp !== '' ? $exp : null,
           $note !== '' ? $note : null,
           date('Y-m-d H:i:s'),
           $adminId,
       ]);
    return ['ok' => true, 'id' => (int) $db->lastInsertId(), 'code' => $code];
}

function np_promo_set_disabled(PDO $db, int $id, bool $disabled): array
{
    $q = $db->prepare('SELECT id FROM promo_codes WHERE id = ?');
    $q->execute([$id]);
    if (!$q->fetch()) {
        return np_promo_fail('promo_invalid');
    }
    $db->prepare('UPDATE promo_codes SET disabled = ? WHERE id = ?')->execute([$disabled ? 1 : 0, $id]);
    return ['ok' => true];
}

// Admin list: codes with their use counts and state.
function np_promo_list(PDO $db): array
{
    $rows = $db->query('SELECT * FROM promo_codes ORDER BY id DESC LIMIT 300')->fetchAll();
    $out = [];
    foreach ($rows as $r) {
        $used = np_promo_used($db, (int) $r['id']);
        $out[] = [
            'id' => (int) $r['id'],
            'code' => (string) $r['code'],
            'accountType' => (string) $r['account_type'],
            'days' => (int) $r['days'],
            'maxUses' => (int) $r['max_uses'],
            'used' => $used,
            'expiresAt' => $r['expires_at'],
            'disabled' => (int) $r['disabled'],
            'note' => $r['note'],
            'createdAt' => $r['created_at'],
            'state' => np_promo_state($r, $used),
        ];
    }
    return $out;
}

// Admin list: every account with the code(s) it used.
function np_promo_user_codes(PDO $db, int $limit = 300): array
{
    $sql = 'SELECT u.id, u.name, u.email, u.account_type, u.created_at, u.paid_until, u.trial_ends_at,'
         . ' (SELECT GROUP_CONCAT(r.code ORDER BY r.id SEPARATOR ", ") FROM promo_redemptions r WHERE r.user_id = u.id) AS codes,'
         . ' (SELECT MAX(r.granted_until) FROM promo_redemptions r WHERE r.user_id = u.id) AS code_until'
         . ' FROM users u ORDER BY u.id DESC LIMIT ' . (int) $limit;
    return $db->query($sql)->fetchAll();
}

// Admin list: individual redemptions (who used what, when).
function np_promo_redemptions(PDO $db, int $limit = 200): array
{
    $sql = 'SELECT r.id, r.code, r.days, r.kind, r.granted_until, r.created_at, u.id AS user_id, u.name, u.email, u.account_type'
         . ' FROM promo_redemptions r JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT ' . (int) $limit;
    return $db->query($sql)->fetchAll();
}
