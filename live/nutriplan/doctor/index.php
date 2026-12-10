<?php
require __DIR__ . '/lib.php';

$doctor = d_doctor();
$db = np_db();
$doctorId = (int) $doctor['id'];
$billing = np_doctor_billing($doctor);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    if ($action === 'add') {
        $name = trim((string) ($_POST['name'] ?? ''));
        if ($name === '' || mb_strlen($name) > 120) {
            d_redirect(d_url(), 'اكتب اسم المريض.');
        }
        $now = date('Y-m-d H:i:s');
        $token = bin2hex(random_bytes(16));
        $db->prepare("INSERT INTO coach_clients (coach_id, client_name, client_email, token, status, payment_id, created_at, owner_type) VALUES (?, ?, '', ?, 'active', NULL, ?, 'doctor')")
           ->execute([$doctorId, $name, $token, $now]);
        $id = (int) $db->lastInsertId();
        d_redirect(d_url('patient.php?id=' . $id . '&setup=1'), 'تمت إضافة المريض. كمّل بياناته عشان تقدر تولّد خطته.');
    }
    if ($action === 'remove') {
        $id = (int) ($_POST['id'] ?? 0);
        $db->prepare("UPDATE coach_clients SET status = 'removed', data_json = NULL WHERE id = ? AND coach_id = ? AND owner_type = 'doctor'")
           ->execute([$id, $doctorId]);
        d_redirect(d_url(), 'تم حذف المريض وبياناته.');
    }
    d_redirect(d_url());
}

$rows = d_patients($db, $doctorId);
$patients = [];
$withPlan = 0;
$toReview = 0;
foreach ($rows as $r) {
    $d = d_data($r);
    $state = d_plan_state($d);
    if ($state !== 'none') { $withPlan++; }
    if ($state === 'pending') { $toReview++; }
    $mq = $db->prepare("SELECT payload_json, recorded_at FROM doctor_records WHERE client_id = ? AND kind = 'measurement' ORDER BY recorded_at DESC, id DESC LIMIT 1");
    $mq->execute([(int) $r['id']]);
    $m = $mq->fetch();
    $last = $m ? json_decode((string) $m['payload_json'], true) : null;
    $vq = $db->prepare("SELECT visit_date, visit_time, reason FROM doctor_visits WHERE client_id = ? AND status = 'scheduled' ORDER BY visit_date ASC, visit_time ASC LIMIT 1");
    $vq->execute([(int) $r['id']]);
    $next = $vq->fetch();
    $calc = is_array($d['calculations'] ?? null) ? $d['calculations'] : null;
    $patients[] = [
        'id' => (int) $r['id'],
        'name' => $r['client_name'],
        'state' => $state,
        'calc' => $calc,
        'today' => d_today_log($d),
        'last' => is_array($last) ? $last : null,
        'lastAt' => $m['recorded_at'] ?? null,
        'next' => $next ?: null,
        'hasInputs' => !empty($d['inputs']),
    ];
}

$stateLabel = ['none' => ['بدون خطة', 'muted'], 'pending' => ['مراجعة مطلوبة', 'warn'], 'reviewed' => ['تمت المراجعة', '']];

ob_start();
?>
<div class="head">
  <div>
    <h1>مرضاي</h1>
    <p class="lead">كل مريض بملفه الطبي وزياراته وخطته، في مكان واحد.</p>
  </div>
  <form method="post" class="row" style="align-items:end;gap:8px;grid-template-columns:minmax(160px,1fr) auto">
    <input type="hidden" name="action" value="add">
    <div>
      <label for="name">مريض جديد</label>
      <input id="name" name="name" placeholder="اسم المريض" maxlength="120" required>
    </div>
    <button class="btn" type="submit">إضافة مريض</button>
  </form>
</div>
<?php if (empty($billing['active'])): ?>
  <div class="card">
    <h2>الاشتراك متوقف</h2>
    <p class="muted">مرضاك (<?= count($patients) ?>) وبياناتهم وملفاتهم الطبية كلها محفوظة. جدّد الاشتراك وترجع تشوفهم وتشتغل عليهم عادي.</p>
    <p class="mt"><a class="btn" href="<?= d_h(d_url('billing.php')) ?>">جدّد الاشتراك</a></p>
  </div>
<?php else: ?>
<div class="grid stats" style="margin-bottom:18px">
  <div class="stat"><b><?= count($patients) ?></b><span>مريض</span></div>
  <div class="stat"><b><?= $withPlan ?></b><span>عندهم خطة</span></div>
  <div class="stat"><b><?= $toReview ?></b><span>مستنيين مراجعتك</span></div>
  <div class="stat"><b><?= d_h(number_format((float) $billing['amountDue'], 0)) ?></b><span>فاتورة الشهر (ج.م)</span></div>
</div>
<div class="card">
  <?php if (!$patients): ?>
    <div class="empty">مفيش مرضى لسه. اكتب اسم أول مريض فوق وابدأ.</div>
  <?php else: ?>
  <table class="resp">
    <thead><tr><th>المريض</th><th>الخطة</th><th>أرقام النهاردة</th><th>آخر قياس</th><th>الزيارة الجاية</th><th></th></tr></thead>
    <tbody>
    <?php foreach ($patients as $p): $sl = $stateLabel[$p['state']]; ?>
      <tr>
        <td>
          <div class="pname"><?= d_h($p['name']) ?></div>
          <div class="pmeta"><?= $p['calc'] ? ('هدف ' . d_h((string) $p['calc']['targetCalories']) . ' كالوري · بروتين ' . d_h((string) $p['calc']['macros']['protein']) . ' جم') : 'بيانات الجسم لسه ناقصة' ?></div>
        </td>
        <td><span class="chip <?= d_h($sl[1]) ?>"><?= d_h($sl[0]) ?></span></td>
        <td>
          <div class="nums">
            <span><b><?= $p['today']['calories'] ?></b> سعرات</span>
            <span><b><?= $p['today']['protein'] ?></b> بروتين</span>
            <span><b><?= d_h((string) (round($p['today']['waterMl'] / 100) / 10)) ?></b> لتر مياه</span>
          </div>
        </td>
        <td class="small muted">
          <?php if ($p['last'] && isset($p['last']['weight']) && $p['last']['weight'] !== ''): ?>
            <?= d_h((string) $p['last']['weight']) ?> كجم
            <?php if (!empty($p['lastAt'])): ?><div><?= d_h(substr((string) $p['lastAt'], 0, 10)) ?></div><?php endif; ?>
          <?php else: ?>—<?php endif; ?>
        </td>
        <td class="small muted">
          <?php if ($p['next']): ?>
            <?= d_h((string) $p['next']['visit_date']) ?><?= $p['next']['visit_time'] ? ' · ' . d_h((string) $p['next']['visit_time']) : '' ?>
            <div><?= d_h((string) $p['next']['reason']) ?></div>
          <?php else: ?>—<?php endif; ?>
        </td>
        <td>
          <div class="actions" style="display:flex;gap:6px;flex-wrap:wrap">
            <a class="btn sm" href="<?= d_h(d_url('patient.php?id=' . $p['id'])) ?>">الملف الطبي</a>
            <a class="btn sm ghost" href="<?= d_h(d_url('patient.php?id=' . $p['id'] . '&tab=plan')) ?>">الخطة</a>
          </div>
        </td>
      </tr>
    <?php endforeach; ?>
    </tbody>
  </table>
  <?php endif; ?>
</div>
<?php endif; ?>
<?php
$body = ob_get_clean();
d_layout('مرضاي', $doctor, $billing, 'patients', $body);
