<?php
require __DIR__ . '/lib.php';

np_session_start();
$me = np_current_user();
if ($me && ($me['account_type'] ?? '') === 'doctor') { header('Location: ' . d_url()); exit; }

$error = '';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $email = strtolower(trim((string) ($_POST['email'] ?? '')));
    $password = (string) ($_POST['password'] ?? '');
    if ($email === '' || $password === '') {
        $error = 'اكتب الإيميل والباسورد.';
    } else {
        $q = np_db()->prepare('SELECT id, account_type, password_hash FROM users WHERE email = ?');
        $q->execute([$email]);
        $u = $q->fetch();
        if (!$u || !password_verify($password, (string) $u['password_hash'])) {
            $error = 'الإيميل أو الباسورد غلط.';
        } elseif (($u['account_type'] ?? '') !== 'doctor') {
            $error = 'الحساب ده مش حساب طبيب. ادخل من صفحة الموقع الأساسية.';
        } else {
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $u['id'];
            d_redirect(d_url(), 'أهلًا بيك.');
        }
    }
}
?><!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>دخول الأطباء · nutriplaneg</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= d_h(d_url('assets/doctor.css')) ?>">
</head>
<body>
<div class="auth">
  <a class="brand" href="/nutriplan/"><img class="brand-lockup" src="/nutriplan/assets/logo-arabic.svg" alt="nutriplaneg" style="height:64px;width:auto;display:block"> <span class="brand-tag">طبيب</span></a>
  <div class="card">
    <h1>دخول الأطباء</h1>
    <p class="lead">ادخل بحساب الطبيب بتاعك عشان تشوف مرضاك وملفاتهم الطبية.</p>
    <?php if ($error !== ''): ?><div class="flash" style="background:#fdeceb;border-color:#f6d5d1;color:#8d3226"><?= d_h($error) ?></div><?php endif; ?>
    <form method="post" class="stack">
      <div class="field"><label for="email">الإيميل</label><input id="email" name="email" type="email" required autocomplete="username"></div>
      <div class="field"><label for="password">الباسورد</label><input id="password" name="password" type="password" required autocomplete="current-password"></div>
      <button class="btn" type="submit" style="width:100%;justify-content:center">دخول</button>
    </form>
    <p class="small muted mt">معندكش حساب طبيب؟ <a href="<?= d_h(d_url('signup.php')) ?>">أنشئ حساب طبيب</a></p>
    <p class="small muted">حساب فردي أو مدرب؟ <a href="/nutriplan/">ادخل من الموقع الأساسي</a></p>
  </div>
</div>
</body>
</html>
