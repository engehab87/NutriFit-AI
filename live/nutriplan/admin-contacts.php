<?php
// nutriplaneg - admin view of doctor plan pricing requests (doctor_contact_requests).
// Admin login only. Reachable at /nutriplan/admin-contacts.php
declare(strict_types=1);
require __DIR__ . '/api/db.php';

$user = np_current_user();
if (!$user || ($user['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>طلبات أسعار الأطباء</title></head>'
       . '<body style="font-family:system-ui,Segoe UI,Roboto,sans-serif;padding:40px;color:#334155">'
       . '<h1 style="font-size:20px">طلبات أسعار الأطباء</h1>'
       . '<p>الصفحة دي للأدمن بس. سجّل دخول بحساب الأدمن الأول · Admin access required.</p>'
       . '<p><a href="/nutriplan/">رجوع للموقع</a></p></body></html>';
    exit;
}

function ac_h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }

$db = np_db();
$rows = [];
$err = '';
try {
    $rows = $db->query('SELECT id, name, clinic, phone, email, message, mailed, mail_note, created_at FROM doctor_contact_requests ORDER BY id DESC LIMIT 300')->fetchAll(PDO::FETCH_ASSOC);
} catch (Throwable $e) {
    $err = 'مفيش جدول طلبات لسه (محدش بعت طلب).';
}
$new = 0;
foreach ($rows as $r) { if ((string) $r['created_at'] >= date('Y-m-d 00:00:00')) { $new++; } }
?><!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>طلبات أسعار الأطباء · nutriplaneg</title>
<link rel="stylesheet" href="/nutriplan/doctor/assets/doctor.css">
<style>
  .ac-wrap{max-width:1100px;margin:0 auto;padding:24px 18px 60px}
  .ac-table{width:100%;border-collapse:collapse;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px -20px rgba(15,61,43,.35)}
  .ac-table th,.ac-table td{padding:10px 12px;border-bottom:1px solid #eef2f0;font-size:13px;text-align:start;vertical-align:top}
  .ac-table th{background:#f6faf7;color:#4b6b5c;font-weight:700}
  .ac-table tr:last-child td{border-bottom:0}
  .ac-msg{white-space:pre-wrap;color:#475569;max-width:320px}
  .ac-chip{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700}
  .ac-yes{background:#e6f6ec;color:#1c7a52}
  .ac-no{background:#fdeceb;color:#8d3226}
</style>
</head>
<body>
<div class="ac-wrap">
  <div class="head">
    <div>
      <h1>طلبات أسعار خطة الأطباء</h1>
      <p class="lead">كل طلب اتبعت من صفحة «تواصل معنا لأسعار خاصة». <?= $new ?> طلب النهاردة، <?= count($rows) ?> طلب في آخر 300.</p>
    </div>
    <a class="btn ghost" href="/nutriplan/">رجوع للموقع</a>
  </div>
  <?php if ($err !== ''): ?>
    <div class="empty"><?= ac_h($err) ?></div>
  <?php elseif (!$rows): ?>
    <div class="empty">مفيش طلبات لسه.</div>
  <?php else: ?>
    <table class="ac-table">
      <thead><tr><th>#</th><th>التاريخ</th><th>الاسم</th><th>العيادة / المستشفى</th><th>الموبايل</th><th>الإيميل</th><th>الرسالة</th><th>الإيميل اتبعت؟</th></tr></thead>
      <tbody>
      <?php foreach ($rows as $r): ?>
        <tr>
          <td><?= (int) $r['id'] ?></td>
          <td dir="ltr" style="white-space:nowrap"><?= ac_h($r['created_at']) ?></td>
          <td><b><?= ac_h($r['name']) ?></b></td>
          <td><?= ac_h($r['clinic'] !== '' ? $r['clinic'] : '-') ?></td>
          <td dir="ltr" style="white-space:nowrap"><a href="tel:<?= ac_h(preg_replace('/[^0-9+]/', '', (string) $r['phone'])) ?>"><?= ac_h($r['phone']) ?></a></td>
          <td dir="ltr"><?= ac_h($r['email'] !== '' ? $r['email'] : '-') ?></td>
          <td class="ac-msg"><?= ac_h($r['message'] !== '' ? $r['message'] : '-') ?></td>
          <td>
            <?php if ((int) $r['mailed'] === 1): ?>
              <span class="ac-chip ac-yes">اتبعت</span>
            <?php else: ?>
              <span class="ac-chip ac-no">مش اتبعت</span>
              <?php if (!empty($r['mail_note'])): ?><div style="font-size:11px;color:#94a3b8;margin-top:4px"><?= ac_h($r['mail_note']) ?></div><?php endif; ?>
            <?php endif; ?>
          </td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  <?php endif; ?>
</div>
</body>
</html>
