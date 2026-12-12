<?php
// nutriplaneg - doctor plan: "contact us for special pricing" request form.
// Public page (no sign-in needed). Stores every request in doctor_contact_requests
// and tries to email a1htat@mail.instinct.com. No price and no phone number is
// shown on this page.
declare(strict_types=1);
require dirname(__DIR__) . '/api/db.php';

const DC_NOTIFY_EMAIL = 'a1htat@mail.instinct.com';

function dc_ensure_table(PDO $db): void
{
    $db->exec("CREATE TABLE IF NOT EXISTS doctor_contact_requests (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(120) NOT NULL,
        clinic VARCHAR(160) NOT NULL DEFAULT '',
        phone VARCHAR(40) NOT NULL DEFAULT '',
        email VARCHAR(190) NOT NULL DEFAULT '',
        message TEXT NULL,
        lang VARCHAR(5) NOT NULL DEFAULT 'ar',
        mailed TINYINT(1) NOT NULL DEFAULT 0,
        mail_note VARCHAR(255) NULL,
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        KEY idx_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

function dc_h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }

$ok = false;
$error = '';
$old = ['name' => '', 'clinic' => '', 'phone' => '', 'email' => '', 'message' => ''];

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $old['name'] = trim((string) ($_POST['name'] ?? ''));
    $old['clinic'] = trim((string) ($_POST['clinic'] ?? ''));
    $old['phone'] = trim((string) ($_POST['phone'] ?? ''));
    $old['email'] = trim((string) ($_POST['email'] ?? ''));
    $old['message'] = trim((string) ($_POST['message'] ?? ''));
    $hp = trim((string) ($_POST['website'] ?? ''));

    if (mb_strlen($old['name']) > 120) { $old['name'] = mb_substr($old['name'], 0, 120); }
    if (mb_strlen($old['clinic']) > 160) { $old['clinic'] = mb_substr($old['clinic'], 0, 160); }
    if (mb_strlen($old['phone']) > 40) { $old['phone'] = mb_substr($old['phone'], 0, 40); }
    if (mb_strlen($old['email']) > 190) { $old['email'] = mb_substr($old['email'], 0, 190); }
    if (mb_strlen($old['message']) > 2000) { $old['message'] = mb_substr($old['message'], 0, 2000); }

    if ($hp !== '') {
        // Bot filled the hidden field: answer like a normal success, store nothing.
        $ok = true;
    } elseif ($old['name'] === '' || $old['phone'] === '') {
        $error = 'اكتب اسمك ورقم الموبايل على الأقل.';
    } else {
        try {
            $db = np_db();
            dc_ensure_table($db);
            $now = date('Y-m-d H:i:s');
            $ins = $db->prepare('INSERT INTO doctor_contact_requests (name, clinic, phone, email, message, lang, mailed, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)');
            $ins->execute([$old['name'], $old['clinic'], $old['phone'], $old['email'], $old['message'], 'ar', $now]);
            $id = (int) $db->lastInsertId();

            $lines = [
                'الاسم: ' . $old['name'],
                'العيادة / المستشفى: ' . ($old['clinic'] !== '' ? $old['clinic'] : '-'),
                'الموبايل: ' . $old['phone'],
                'الإيميل: ' . ($old['email'] !== '' ? $old['email'] : '-'),
                '',
                'الرسالة:',
                ($old['message'] !== '' ? $old['message'] : '-'),
                '',
                'رقم الطلب: #' . $id . ' - ' . $now . ' (Africa/Cairo)',
            ];
            $plain = "طلب أسعار خطة الأطباء - nutriplaneg\n\n" . implode("\n", $lines) . "\n";
            $html = '<div style="font-family:system-ui,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:18px" dir="rtl">'
                . '<h2 style="margin:0 0 4px;color:#0f766e">طلب أسعار خطة الأطباء</h2>'
                . '<p style="margin:0 0 16px;color:#64748b;font-size:13px">nutriplaneg - doctor plan pricing request</p>'
                . '<table style="width:100%;border-collapse:collapse;font-size:14px;color:#334155">'
                . '<tr><td style="padding:6px 0;color:#64748b">الاسم</td><td style="padding:6px 0;font-weight:700">' . dc_h($old['name']) . '</td></tr>'
                . '<tr><td style="padding:6px 0;color:#64748b">العيادة / المستشفى</td><td style="padding:6px 0">' . dc_h($old['clinic'] !== '' ? $old['clinic'] : '-') . '</td></tr>'
                . '<tr><td style="padding:6px 0;color:#64748b">الموبايل</td><td style="padding:6px 0;font-weight:700" dir="ltr">' . dc_h($old['phone']) . '</td></tr>'
                . '<tr><td style="padding:6px 0;color:#64748b">الإيميل</td><td style="padding:6px 0" dir="ltr">' . dc_h($old['email'] !== '' ? $old['email'] : '-') . '</td></tr>'
                . '</table>'
                . '<p style="margin:16px 0 6px;color:#64748b;font-size:13px">الرسالة</p>'
                . '<div style="padding:12px 14px;background:#f6faf7;border:1px solid #e2ece6;border-radius:12px;font-size:14px;color:#334155;white-space:pre-wrap">' . dc_h($old['message'] !== '' ? $old['message'] : '-') . '</div>'
                . '<p style="margin:18px 0 0;font-size:12px;color:#94a3b8">#' . $id . ' - ' . dc_h($now) . '</p>'
                . '</div>';

            $host = (string) ($_SERVER['HTTP_HOST'] ?? 'sheryhamza.rf.gd');
            $headers = "MIME-Version: 1.0\r\n"
                . "Content-type: text/html; charset=UTF-8\r\n"
                . "From: nutriplaneg <no-reply@" . $host . ">\r\n"
                . "Reply-To: " . ($old['email'] !== '' && filter_var($old['email'], FILTER_VALIDATE_EMAIL) ? $old['email'] : DC_NOTIFY_EMAIL) . "\r\n";
            $subject = 'طلب أسعار خطة الأطباء - ' . $old['name'];

            $mailed = false;
            $note = 'mail() unavailable';
            if (function_exists('mail')) {
                $err = '';
                set_error_handler(function ($no, $str) use (&$err) { $err = (string) $str; return true; });
                $mailed = @mail(DC_NOTIFY_EMAIL, $subject, $html, $headers);
                restore_error_handler();
                $note = $mailed ? 'accepted by mail()' : ('mail() failed: ' . ($err !== '' ? $err : 'returned false'));
                if (mb_strlen($note) > 250) { $note = mb_substr($note, 0, 250); }
            }
            $db->prepare('UPDATE doctor_contact_requests SET mailed = ?, mail_note = ? WHERE id = ?')
               ->execute([$mailed ? 1 : 0, $note, $id]);
            $ok = true;
        } catch (Throwable $e) {
            $error = 'حصلت مشكلة واحنا بنحفظ الطلب. جرّب تاني بعد لحظة.';
        }
    }
}
?><!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>تواصل معنا لأسعار خاصة · nutriplaneg</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/nutriplan/doctor/assets/doctor.css">
<style>
  .dc-en{font-size:12px;color:#94a3b8;font-weight:500}
  .dc-ok{padding:18px 20px;border-radius:16px;background:#eef7f1;border:1px solid #cfe6d9;color:#1f6b4a;margin-bottom:16px}
  .dc-ok b{display:block;font-size:17px;margin-bottom:4px}
  .dc-ok span{display:block;font-size:14px;line-height:1.7}
  .dc-ok .dc-en-line{margin-top:8px;color:#3d6b56}
</style>
</head>
<body>
<div class="auth" style="max-width:640px">
  <a class="brand" href="/nutriplan/"><img class="brand-lockup" src="/nutriplan/assets/logo-arabic.svg" alt="nutriplaneg" style="height:64px;width:auto;display:block"> <span class="brand-tag">طبيب</span></a>
  <div class="card">
    <h1>تواصل معنا لأسعار خاصة</h1>
    <p class="lead">خطة الأطباء والمستشفيات بتتسعّر على قد الاستخدام، فبنحددها معاك. سيب بياناتك وفريق nutriplaneg هيكلمك.</p>
    <p class="small muted" style="margin-top:-6px">Contact us for special pricing. Leave your details and the nutriplaneg team will get back to you.</p>

    <?php if ($ok): ?>
      <div class="dc-ok">
        <b>تم إرسال طلبك ✅</b>
        <span>وصلنا طلبك، وفريق nutriplaneg هيكلمك على الرقم اللي كتبته في أقرب وقت.</span>
        <span class="dc-en-line">Thanks - we have your request. The nutriplaneg team will contact you on the number you gave us.</span>
      </div>
      <a class="btn ghost" href="/nutriplan/" style="width:100%;justify-content:center">رجوع للموقع · Back to the site</a>
    <?php else: ?>
      <?php if ($error !== ''): ?><div class="flash" style="background:#fdeceb;border-color:#f6d5d1;color:#8d3226"><?= dc_h($error) ?></div><?php endif; ?>
      <form method="post" class="stack" novalidate>
        <input type="text" name="website" value="" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px;height:0;width:0;opacity:0" aria-hidden="true">
        <div class="field">
          <label for="name">الاسم <span class="dc-en">· Name</span></label>
          <input id="name" name="name" required maxlength="120" value="<?= dc_h($old['name']) ?>">
        </div>
        <div class="field">
          <label for="clinic">العيادة أو المستشفى <span class="dc-en">· Clinic or hospital</span></label>
          <input id="clinic" name="clinic" maxlength="160" value="<?= dc_h($old['clinic']) ?>">
        </div>
        <div class="field">
          <label for="phone">الموبايل <span class="dc-en">· Phone</span></label>
          <input id="phone" name="phone" type="tel" required maxlength="40" dir="ltr" value="<?= dc_h($old['phone']) ?>">
        </div>
        <div class="field">
          <label for="email">الإيميل <span class="dc-en">· Email</span></label>
          <input id="email" name="email" type="email" maxlength="190" dir="ltr" value="<?= dc_h($old['email']) ?>">
        </div>
        <div class="field">
          <label for="message">رسالة قصيرة <span class="dc-en">· Short message</span></label>
          <textarea id="message" name="message" rows="4" maxlength="2000" style="width:100%;padding:12px 14px;border-radius:12px;border:1px solid #dbe5de;font-family:inherit;font-size:15px"><?= dc_h($old['message']) ?></textarea>
        </div>
        <button class="btn" type="submit" style="width:100%;justify-content:center">ابعت الطلب · Send request</button>
        <p class="small muted" style="text-align:center;margin:0">مش هتظهر أي أسعار هنا. بنتفق على السعر معاك على طول.</p>
      </form>
    <?php endif; ?>
    <p class="small muted mt"><a href="/nutriplan/doctor/signup.php">إنشاء حساب طبيب</a> · <a href="/nutriplan/doctor/login.php">دخول الأطباء</a></p>
  </div>
</div>
</body>
</html>
