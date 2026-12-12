<?php
// nutriplaneg - admin screen for promo / trial codes.
// Admin login only. Reachable at /nutriplan/admin-promo-codes.php
declare(strict_types=1);
require __DIR__ . '/api/db.php';
require __DIR__ . '/api/promo-lib.php';

$user = np_current_user();
if (!$user || ($user['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>كودات الدعوة</title></head>'
       . '<body style="font-family:system-ui,Segoe UI,Roboto,sans-serif;padding:40px;color:#334155">'
       . '<h1 style="font-size:20px">كودات الدعوة</h1>'
       . '<p>الصفحة دي للأدمن بس. سجّل دخول بحساب الأدمن الأول · Admin access required.</p>'
       . '<p><a href="/nutriplan/">رجوع للموقع</a></p></body></html>';
    exit;
}

$db = np_db();
$flash = '';
$flashBad = false;

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    if ($action === 'create') {
        $res = np_promo_create($db, [
            'code' => $_POST['code'] ?? '',
            'accountType' => $_POST['accountType'] ?? 'any',
            'days' => $_POST['days'] ?? '',
            'maxUses' => $_POST['maxUses'] ?? '0',
            'expiresAt' => $_POST['expiresAt'] ?? '',
            'note' => $_POST['note'] ?? '',
        ], (int) $user['id']);
        if ($res['ok']) {
            $flash = 'تم إنشاء الكود ' . $res['code'] . ' · Code created';
        } else {
            $flash = $res['ar'] . ' · ' . $res['en'];
            $flashBad = true;
        }
    } elseif ($action === 'toggle') {
        $res = np_promo_set_disabled($db, (int) ($_POST['id'] ?? 0), (string) ($_POST['disabled'] ?? '1') === '1');
        $flash = $res['ok'] ? 'تم تحديث حالة الكود · Code updated' : $res['ar'] . ' · ' . $res['en'];
        $flashBad = !$res['ok'];
    }
}

$codes = np_promo_list($db);
$accounts = np_promo_user_codes($db);
$types = np_promo_types();
$stateAr = [
    'active' => ['شغّال', 'ok'],
    'disabled' => ['متوقف', 'bad'],
    'expired' => ['انتهت صلاحيته', 'warn'],
    'used_up' => ['خلص استخدامه', 'warn'],
];

function ap_h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
?><!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>كودات الدعوة · nutriplaneg</title>
<link rel="stylesheet" href="/nutriplan/doctor/assets/doctor.css">
<style>
  .ap-wrap{max-width:1180px;margin:0 auto;padding:24px 18px 60px}
  .ap-card{background:#fff;border:1px solid #e3ece7;border-radius:18px;padding:18px 20px;margin-bottom:18px;box-shadow:0 10px 30px -24px rgba(15,61,43,.35)}
  .ap-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-top:6px}
  .ap-grid label{display:block;font-size:12px;font-weight:700;color:#4b6b5c;margin-bottom:4px}
  .ap-grid input,.ap-grid select{width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #d7e3dc;border-radius:10px;font-size:14px;font-family:inherit;background:#fff;color:#1f3a2f}
  .ap-submit{margin-top:14px}
  .ap-table{width:100%;border-collapse:collapse;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px -24px rgba(15,61,43,.35)}
  .ap-table th,.ap-table td{padding:9px 11px;border-bottom:1px solid #eef2f0;font-size:13px;text-align:start;vertical-align:top}
  .ap-table th{background:#f6faf7;color:#4b6b5c;font-weight:700;white-space:nowrap}
  .ap-table tr:last-child td{border-bottom:0}
  .ap-chip{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}
  .ap-ok{background:#e6f6ec;color:#1c7a52}
  .ap-bad{background:#fdeceb;color:#8d3226}
  .ap-warn{background:#fdf3e0;color:#8a5a12}
  .ap-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;letter-spacing:.04em}
  .ap-muted{color:#7b8f86;font-size:12px}
  .ap-flash{padding:12px 16px;border-radius:12px;margin-bottom:16px;font-size:14px;font-weight:600}
  .ap-flash.ok{background:#e9f7ef;border:1px solid #bfe6d0;color:#1c6b48}
  .ap-flash.bad{background:#fdeceb;border:1px solid #f6d5d1;color:#8d3226}
  .ap-toggle{background:#f3f7f5;border:1px solid #d7e3dc;border-radius:9px;padding:5px 10px;font-size:12px;font-weight:700;color:#2f5a48;cursor:pointer;font-family:inherit}
</style>
</head>
<body>
<div class="ap-wrap">
  <div class="head">
    <div>
      <h1>كودات الدعوة</h1>
      <p class="lead">اعمل كود، حدد نوع الحساب وعدد الأيام ومرات الاستخدام وتاريخ الانتهاء. التجربة الافتراضية 3 أيام؛ الكود بيخلي التجربة بعدد أيامه هو (من لحظة التفعيل)، ولو الحساب مدفوع بيضيف الأيام على الفترة المدفوعة.</p>
    </div>
    <a class="btn ghost" href="/nutriplan/">رجوع للموقع</a>
  </div>

  <?php if ($flash !== ''): ?>
    <div class="ap-flash <?= $flashBad ? 'bad' : 'ok' ?>"><?= ap_h($flash) ?></div>
  <?php endif; ?>

  <div class="ap-card">
    <h2 style="margin:0 0 4px;font-size:16px">كود جديد</h2>
    <p class="ap-muted" style="margin:0">الكود بحروف إنجليزي وأرقام، 2 لـ 40 حرف. 0 في «أقصى عدد استخدامات» معناها بلا حد.</p>
    <form method="post">
      <input type="hidden" name="action" value="create">
      <div class="ap-grid">
        <div><label for="code">الكود</label><input id="code" name="code" required maxlength="40" placeholder="RAMADAN30" style="text-transform:uppercase"></div>
        <div><label for="accountType">نوع الحساب</label>
          <select id="accountType" name="accountType">
            <?php foreach ($types as $k => $t): ?><option value="<?= ap_h($k) ?>"><?= ap_h($t['ar']) ?></option><?php endforeach; ?>
          </select>
        </div>
        <div><label for="days">عدد الأيام</label><input id="days" name="days" type="number" min="1" max="3650" required value="30"></div>
        <div><label for="maxUses">أقصى عدد استخدامات</label><input id="maxUses" name="maxUses" type="number" min="0" max="1000000" value="0"></div>
        <div><label for="expiresAt">تاريخ الانتهاء (اختياري)</label><input id="expiresAt" name="expiresAt" type="date"></div>
        <div><label for="note">ملاحظة (اختياري)</label><input id="note" name="note" maxlength="160" placeholder="حملة رمضان"></div>
      </div>
      <button class="btn ap-submit" type="submit">إنشئ الكود</button>
    </form>
  </div>

  <div class="ap-card">
    <h2 style="margin:0 0 12px;font-size:16px">الكودات (<?= count($codes) ?>)</h2>
    <?php if (!$codes): ?>
      <div class="empty">مفيش كودات لسه.</div>
    <?php else: ?>
      <table class="ap-table">
        <thead><tr><th>الكود</th><th>نوع الحساب</th><th>الأيام</th><th>الاستخدام</th><th>ينتهي</th><th>الحالة</th><th>اتعمل</th><th>ملاحظة</th><th></th></tr></thead>
        <tbody>
        <?php foreach ($codes as $c): $st = $stateAr[$c['state']] ?? ['?', 'warn']; ?>
          <tr>
            <td class="ap-code"><?= ap_h($c['code']) ?></td>
            <td><?= ap_h($types[$c['accountType']]['ar'] ?? $c['accountType']) ?></td>
            <td><?= (int) $c['days'] ?></td>
            <td><b><?= (int) $c['used'] ?></b> / <?= $c['maxUses'] > 0 ? (int) $c['maxUses'] : 'بلا حد' ?></td>
            <td class="ap-muted"><?= ap_h($c['expiresAt'] !== null && $c['expiresAt'] !== '' ? substr((string) $c['expiresAt'], 0, 10) : '-') ?></td>
            <td><span class="ap-chip ap-<?= $st[1] ?>"><?= ap_h($st[0]) ?></span></td>
            <td class="ap-muted"><?= ap_h(substr((string) $c['createdAt'], 0, 10)) ?></td>
            <td class="ap-muted"><?= ap_h($c['note'] !== null && $c['note'] !== '' ? $c['note'] : '-') ?></td>
            <td>
              <form method="post" style="margin:0">
                <input type="hidden" name="action" value="toggle">
                <input type="hidden" name="id" value="<?= (int) $c['id'] ?>">
                <input type="hidden" name="disabled" value="<?= $c['disabled'] ? '0' : '1' ?>">
                <button class="ap-toggle" type="submit"><?= $c['disabled'] ? 'شغّله' : 'وقفه' ?></button>
              </form>
            </td>
          </tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    <?php endif; ?>
  </div>

  <div class="ap-card">
    <h2 style="margin:0 0 12px;font-size:16px">الحسابات والكود اللي استخدمته (<?= count($accounts) ?>)</h2>
    <table class="ap-table">
      <thead><tr><th>#</th><th>الاسم</th><th>الإيميل</th><th>النوع</th><th>اتعمل</th><th>مدفوع لحد</th><th>تجربة لحد</th><th>الكود المستخدم</th></tr></thead>
      <tbody>
      <?php foreach ($accounts as $a): ?>
        <tr>
          <td class="ap-muted"><?= (int) $a['id'] ?></td>
          <td><b><?= ap_h($a['name']) ?></b></td>
          <td dir="ltr" class="ap-muted"><?= ap_h($a['email']) ?></td>
          <td><?= ap_h($types[$a['account_type'] ?? 'individual']['ar'] ?? (string) ($a['account_type'] ?? '')) ?></td>
          <td class="ap-muted"><?= ap_h(substr((string) $a['created_at'], 0, 10)) ?></td>
          <td class="ap-muted"><?= ap_h(!empty($a['paid_until']) ? substr((string) $a['paid_until'], 0, 10) : '-') ?></td>
          <td class="ap-muted"><?= ap_h(!empty($a['trial_ends_at']) ? substr((string) $a['trial_ends_at'], 0, 10) : '-') ?></td>
          <td><?= $a['codes'] !== null && $a['codes'] !== '' ? '<span class="ap-code">' . ap_h($a['codes']) . '</span>' : '<span class="ap-muted">-</span>' ?></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  </div>
</div>
</body>
</html>
