<?php
require __DIR__ . '/lib.php';

np_session_start();
$me = np_current_user();
if ($me && ($me['account_type'] ?? '') === 'doctor') { header('Location: ' . d_url()); exit; }

$error = '';
$old = ['name' => '', 'email' => ''];
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $name = trim((string) ($_POST['name'] ?? ''));
    $email = strtolower(trim((string) ($_POST['email'] ?? '')));
    $password = (string) ($_POST['password'] ?? '');
    $promo = (string) ($_POST['promo_code'] ?? '');
    $old = ['name' => $name, 'email' => $email];
    if ($name === '' || mb_strlen($name) > 120) {
        $error = 'اكتب اسمك.';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
        $error = 'اكتب إيميل صح.';
    } elseif (strlen($password) < 8) {
        $error = 'الباسورد 8 حروف على الأقل.';
    } else {
        $db = np_db();
        $q = $db->prepare('SELECT id FROM users WHERE email = ?');
        $q->execute([$email]);
        if ($q->fetch()) {
            $error = 'فيه حساب بالإيميل ده بالفعل.';
        } else {
            $now = date('Y-m-d H:i:s');
            $db->prepare("INSERT INTO users (email, password_hash, name, role, account_type, created_at) VALUES (?, ?, ?, 'user', 'doctor', ?)")
               ->execute([$email, password_hash($password, PASSWORD_DEFAULT), $name, $now]);
            $uid = (int) $db->lastInsertId();
            np_ensure_profile($uid);
            $db->prepare('UPDATE profiles SET inputs_json = ?, updated_at = ? WHERE user_id = ?')
               ->execute([json_encode(['name' => $name], JSON_UNESCAPED_UNICODE), $now, $uid]);
            session_regenerate_id(true);
            $_SESSION['user_id'] = $uid;
            $msg = 'تم إنشاء حساب الطبيب. التجربة المجانية 3 أيام.';
            if ($promo !== '') {
                $r = np_promo_redeem($db, $uid, 'doctor', $promo);
                if ($r['ok']) {
                    $msg .= ' الكود ' . $r['code'] . ' أضاف ' . $r['days'] . ' يوم، وفترتك لحد ' . substr((string) $r['grantedUntil'], 0, 10) . '.';
                } else {
                    $msg .= ' بس الكود مش مقبول: ' . $r['ar'];
                }
            }
            d_redirect(d_url(), $msg);
        }
    }
}
?><!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>حساب طبيب · nutriplaneg</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= d_h(d_url('assets/doctor.css')) ?>">
</head>
<body>
<div class="auth" style="max-width:620px">
  <a class="brand" href="/nutriplan/"><img class="brand-lockup" src="/nutriplan/assets/logo-arabic.svg" alt="nutriplaneg" style="height:64px;width:auto;display:block"> <span class="brand-tag">طبيب</span></a>
  <div class="card">
    <h1>حساب طبيب</h1>
    <p class="lead">تدير مرضاك بنفسك، وتضيف لكل مريض ملف طبي وزيارات، وتراجع خطته قبل ما تتفعّل.</p>
    <div class="plan on" style="margin-bottom:18px">
      <div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap">
        <h2 style="margin:0">خطة الطبيب</h2>
        <div class="price" style="font-size:16px;color:#0f766e">تواصل معنا لأسعار خاصة</div>
      </div>
      <ul>
        <li>ملف طبي لكل مريض: تحاليل، قياسات، ملاحظات</li>
        <li>زيارات بمواعيد وأسباب وملاحظات</li>
        <li>مراجعة وتعديل وإعادة توليد الخطة</li>
        <li>تجربة مجانية 3 أيام</li>
      </ul>
      <a class="btn ghost" href="/nutriplan/doctor/contact.php" style="margin-top:14px;width:100%;justify-content:center">تواصل معنا لأسعار خاصة · Contact us for special pricing</a>
    </div>
    <?php if ($error !== ''): ?><div class="flash" style="background:#fdeceb;border-color:#f6d5d1;color:#8d3226"><?= d_h($error) ?></div><?php endif; ?>
    <form method="post" class="stack">
      <div class="field"><label for="name">الاسم</label><input id="name" name="name" required maxlength="120" value="<?= d_h($old['name']) ?>"></div>
      <div class="field"><label for="email">الإيميل</label><input id="email" name="email" type="email" required value="<?= d_h($old['email']) ?>"></div>
      <div class="field"><label for="password">الباسورد</label><input id="password" name="password" type="password" required minlength="8" autocomplete="new-password"></div>
      <div class="field"><label for="promo_code">كود الدعوة (اختياري)</label><input id="promo_code" name="promo_code" maxlength="40" autocomplete="off" dir="ltr" placeholder="PROMO CODE"><div class="hint">لو معاك كود، فترتك التجريبية بتبقى بعدد أيام الكود بدل 3 أيام.</div></div>
      <button class="btn" type="submit" style="width:100%;justify-content:center">أنشئ حساب الطبيب</button>
    </form>
    <p class="small muted mt">عندك حساب؟ <a href="<?= d_h(d_url('login.php')) ?>">دخول الأطباء</a></p>
  </div>
</div>
</body>
</html>
