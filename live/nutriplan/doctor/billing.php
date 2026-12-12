<?php
require __DIR__ . '/lib.php';

$doctor = d_doctor();
$db = np_db();
$doctorId = (int) $doctor['id'];
$billing = np_doctor_billing($doctor);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    if ($action === 'promo') {
        $r = np_promo_redeem($db, $doctorId, 'doctor', (string) ($_POST['promo_code'] ?? ''));
        d_redirect(d_url('billing.php'), $r['ok']
            ? 'تم تفعيل الكود ' . $r['code'] . ': ضفنا ' . $r['days'] . ' يوم، وفترتك لحد ' . substr((string) $r['grantedUntil'], 0, 10) . '.'
            : 'الكود مش مقبول: ' . $r['ar']);
    }
    if ($action === 'submit') {
        if (!empty($billing['pendingInvoice'])) {
            d_redirect(d_url('billing.php'), 'عندك فاتورة مستنية المراجعة بالفعل.');
        }
        $proofName = substr(trim((string) ($_POST['proof_name'] ?? '')), 0, 255);
        $proofData = (string) ($_POST['proof_data'] ?? '');
        if ($proofName === '' || strpos($proofData, 'data:image/') !== 0) {
            d_redirect(d_url('billing.php'), 'ارفع صورة إيصال التحويل.');
        }
        if (strlen($proofData) > 700000) {
            d_redirect(d_url('billing.php'), 'صورة الإيصال كبيرة. صوّرها بجودة أقل وجرب تاني.');
        }
        $now = date('Y-m-d H:i:s');
        $db->prepare("INSERT INTO payments (user_id, plan, amount, proof_url, proof_name, proof_data, status, submitted_at, period_start, period_end, client_count)
            VALUES (?, 'Doctor monthly', ?, NULL, ?, ?, 'pending', ?, ?, ?, ?)")
           ->execute([$doctorId, (float) $billing['amountDue'], $proofName, $proofData, $now, $billing['nextPeriodStart'], $billing['nextPeriodEnd'], (int) $billing['clientCount']]);
        d_redirect(d_url('billing.php'), 'تم إرسال الإيصال. الفاتورة مستنية موافقة الإدارة.');
    }
}

$payq = $db->prepare("SELECT id, amount, status, note, submitted_at, reviewed_at, period_start, period_end, client_count FROM payments WHERE user_id = ? AND plan = 'Doctor monthly' ORDER BY id DESC LIMIT 12");
$payq->execute([$doctorId]);
$history = $payq->fetchAll();

$instapay = [
    'address' => np_setting('instapay_address', 'nutriplan@instapay'),
    'mobile' => np_setting('instapay_mobile', ''),
    'name' => np_setting('instapay_account_name', 'NutriPlan AI'),
];
$statusAr = ['pending' => 'مستنية المراجعة', 'approved' => 'مقبولة', 'declined' => 'مرفوضة'];

ob_start();
?>
<div class="head">
  <div>
    <h1>الفاتورة الشهرية</h1>
    <p class="lead">اشتراك الطبيب + مرضاك في فاتورة واحدة كل شهر، وإيصال واحد.</p>
  </div>
  <a class="btn ghost" href="<?= d_h(d_url()) ?>">رجوع للمرضى</a>
</div>

<div class="card">
  <div style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;align-items:flex-start">
    <div>
      <div class="muted small">المطلوب للفترة <?= d_h(substr((string) $billing['nextPeriodStart'], 0, 10)) ?> → <?= d_h(substr((string) $billing['nextPeriodEnd'], 0, 10)) ?></div>
      <div class="money"><?= d_h(number_format((float) $billing['amountDue'], 0)) ?> ج.م</div>
      <div class="small muted"><a href="/nutriplan/doctor/contact.php" style="color:#0f766e;font-weight:700">تواصل معنا لأسعار خاصة</a></div>
    </div>
    <div>
      <?php if (!empty($billing['paidUntil']) && $billing['paidUntil'] > date('Y-m-d H:i:s')): ?>
        <span class="chip">مدفوع لحد <?= d_h(substr((string) $billing['paidUntil'], 0, 10)) ?></span>
      <?php elseif (!empty($billing['onTrial'])): ?>
        <span class="chip warn">تجربة مجانية لحد <?= d_h(substr((string) $billing['trialEndsAt'], 0, 10)) ?></span>
      <?php else: ?>
        <span class="chip bad">الاشتراك متوقف</span>
      <?php endif; ?>
    </div>
  </div>
</div>

<div class="card">
  <h2>عندك كود دعوة؟</h2>
  <p class="small muted">الكود بيحدد فترتك بعدد أيامه بدل 3 أيام، مرة واحدة لكل حساب. لو اشتراكك مدفوع، الأيام بتتضاف على الفترة المدفوعة.</p>
  <form method="post" class="stack">
    <input type="hidden" name="action" value="promo">
    <div class="field">
      <label for="promo_code">كود الدعوة</label>
      <input id="promo_code" name="promo_code" maxlength="40" autocomplete="off" dir="ltr" placeholder="PROMO CODE" required>
    </div>
    <button class="btn ghost" type="submit">فعّل الكود</button>
  </form>
</div>

<?php if (!empty($billing['pendingInvoice'])): $pi = $billing['pendingInvoice']; ?>
<div class="card">
  <h2>فاتورة مستنية المراجعة</h2>
  <p class="muted small">أرسلت إيصال <?= d_h(number_format((float) $pi['amount'], 0)) ?> ج.م في <?= d_h(substr((string) $pi['submittedAt'], 0, 16)) ?>. أول ما تتقبل، حسابك وكل مرضاك يتجددوا شهر كامل.</p>
</div>
<?php else: ?>
<div class="card">
  <h2>تحويل إنستاباي</h2>
  <p class="small muted">حوّل <?= d_h(number_format((float) $billing['amountDue'], 0)) ?> ج.م على:</p>
  <ul class="small" style="margin:0 0 12px;padding-inline-start:18px">
    <li>إنستاباي: <b><?= d_h((string) $instapay['address']) ?></b></li>
    <?php if ((string) $instapay['mobile'] !== ''): ?><li>رقم: <b><?= d_h((string) $instapay['mobile']) ?></b></li><?php endif; ?>
    <li>الاسم: <b><?= d_h((string) $instapay['name']) ?></b></li>
  </ul>
  <form method="post" class="stack">
    <input type="hidden" name="action" value="submit">
    <input type="hidden" name="proof_data" id="proof_data">
    <input type="hidden" name="proof_name" id="proof_name">
    <div class="field">
      <label for="receiptFile">صورة إيصال التحويل</label>
      <input id="receiptFile" type="file" accept="image/*">
      <div class="hint" id="receiptHint">صورة واضحة للتحويل، أقل من 700 كيلوبايت.</div>
    </div>
    <button class="btn" type="submit" id="paySubmit">أرسل الإيصال للمراجعة</button>
  </form>
</div>
<?php endif; ?>

<div class="card">
  <h2>سجل الفواتير</h2>
  <?php if (!$history): ?>
    <div class="empty">مفيش فواتير لسه.</div>
  <?php else: ?>
    <table class="resp">
      <thead><tr><th>التاريخ</th><th>المبلغ</th><th>الفترة</th><th>المرضى</th><th>الحالة</th></tr></thead>
      <tbody>
      <?php foreach ($history as $p): ?>
        <tr>
          <td class="small"><?= d_h(substr((string) $p['submitted_at'], 0, 16)) ?></td>
          <td class="small"><?= d_h(number_format((float) $p['amount'], 0)) ?> ج.م</td>
          <td class="small"><?= d_h(substr((string) ($p['period_start'] ?? ''), 0, 10)) ?> → <?= d_h(substr((string) ($p['period_end'] ?? ''), 0, 10)) ?></td>
          <td class="small"><?= (int) ($p['client_count'] ?? 0) ?></td>
          <td><span class="chip <?= $p['status'] === 'approved' ? '' : ($p['status'] === 'declined' ? 'bad' : 'warn') ?>"><?= d_h($statusAr[$p['status']] ?? $p['status']) ?></span></td>
        </tr>
      <?php endforeach; ?>
      </tbody>
    </table>
  <?php endif; ?>
</div>
<?php
$body = ob_get_clean();
d_layout('الفاتورة', $doctor, $billing, 'billing', $body);
