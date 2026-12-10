<?php
require __DIR__ . '/lib.php';

$doctor = d_doctor();
$db = np_db();
$doctorId = (int) $doctor['id'];
$billing = np_doctor_billing($doctor);
$id = (int) ($_GET['id'] ?? $_POST['id'] ?? 0);
$row = d_patient($db, $doctorId, $id);
$patientName = (string) $row['client_name'];
$tab = (string) ($_GET['tab'] ?? 'overview');
$self = d_url('patient.php?id=' . $id);

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $action = (string) ($_POST['action'] ?? '');
    $now = date('Y-m-d H:i:s');
    $data = d_data($row);

    if ($action === 'save_inputs') {
        $name = trim((string) ($_POST['name'] ?? ''));
        if ($name === '') { $name = $patientName; }
        $inputs = [
            'name' => $name,
            'height' => (float) ($_POST['height'] ?? 0),
            'heightUnit' => 'cm',
            'heightFt' => 0,
            'heightIn' => 0,
            'weight' => (float) ($_POST['weight'] ?? 0),
            'weightUnit' => 'kg',
            'age' => (int) ($_POST['age'] ?? 0),
            'gender' => in_array(($_POST['gender'] ?? 'male'), ['male', 'female', 'other'], true) ? $_POST['gender'] : 'male',
            'activityLevel' => (string) ($_POST['activityLevel'] ?? 'sedentary'),
            'goal' => (string) ($_POST['goal'] ?? 'weight-loss'),
            'dietaryPreference' => (string) ($_POST['dietaryPreference'] ?? 'standard'),
            'allergies' => array_values(array_filter(array_map('trim', explode(',', (string) ($_POST['allergies'] ?? ''))))),
            'customAllergies' => (string) ($_POST['customAllergies'] ?? ''),
        ];
        if ($inputs['height'] <= 0 || $inputs['weight'] <= 0 || $inputs['age'] <= 0) {
            d_redirect($self . '&tab=overview', 'الطول والوزن والسن لازم يكونوا أرقام أكبر من صفر.');
        }
        $data['inputs'] = $inputs;
        $data['calculations'] = d_calc($inputs);
        if (empty($data['createdAt'])) { $data['createdAt'] = $now; }
        d_save_data($db, $id, $data, $name);
        d_redirect($self . '&tab=overview', 'تم حفظ بيانات المريض وحساب احتياجه.');
    }

    if ($action === 'add_record') {
        $kind = (string) ($_POST['kind'] ?? 'note');
        if (!in_array($kind, ['lab', 'measurement', 'note'], true)) { $kind = 'note'; }
        $when = (string) ($_POST['recorded_at'] ?? '');
        $when = preg_match('/^\d{4}-\d{2}-\d{2}$/', $when) ? $when : date('Y-m-d');
        $payload = [];
        $title = '';
        if ($kind === 'lab') {
            $payload = [
                'name' => trim((string) ($_POST['lab_name'] ?? '')),
                'value' => trim((string) ($_POST['lab_value'] ?? '')),
                'unit' => trim((string) ($_POST['lab_unit'] ?? '')),
                'ref' => trim((string) ($_POST['lab_ref'] ?? '')),
            ];
            $title = $payload['name'];
            if ($title === '' || $payload['value'] === '') { d_redirect($self . '&tab=medical', 'اكتب اسم التحليل ونتيجته.'); }
        } elseif ($kind === 'measurement') {
            $payload = [
                'weight' => trim((string) ($_POST['m_weight'] ?? '')),
                'height' => trim((string) ($_POST['m_height'] ?? '')),
                'waist' => trim((string) ($_POST['m_waist'] ?? '')),
                'fat' => trim((string) ($_POST['m_fat'] ?? '')),
            ];
            if ($payload['weight'] === '' && $payload['waist'] === '' && $payload['fat'] === '') {
                d_redirect($self . '&tab=medical', 'اكتب قياس واحد على الأقل.');
            }
            $title = 'قياسات الجسم';
        } else {
            $title = mb_substr(trim((string) ($_POST['note_title'] ?? 'ملاحظة')), 0, 160);
            if ($title === '') { $title = 'ملاحظة'; }
        }
        $note = trim((string) ($_POST['note'] ?? ''));
        $db->prepare('INSERT INTO doctor_records (client_id, owner_id, kind, title, payload_json, note, recorded_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
           ->execute([$id, $doctorId, $kind, $title, json_encode($payload, JSON_UNESCAPED_UNICODE), $note !== '' ? $note : null, $when, $now]);
        d_redirect($self . '&tab=medical', 'تم الحفظ في الملف الطبي.');
    }

    if ($action === 'del_record') {
        $rid = (int) ($_POST['rid'] ?? 0);
        $db->prepare('DELETE FROM doctor_records WHERE id = ? AND client_id = ? AND owner_id = ?')->execute([$rid, $id, $doctorId]);
        d_redirect($self . '&tab=medical', 'تم الحذف.');
    }

    if ($action === 'add_visit') {
        $date = (string) ($_POST['visit_date'] ?? '');
        $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ? $date : date('Y-m-d');
        $time = trim((string) ($_POST['visit_time'] ?? ''));
        $time = preg_match('/^\d{2}:\d{2}$/', $time) ? $time : null;
        $reason = mb_substr(trim((string) ($_POST['reason'] ?? '')), 0, 200);
        $notes = trim((string) ($_POST['notes'] ?? ''));
        if ($reason === '') { d_redirect($self . '&tab=visits', 'اكتب سبب الزيارة.'); }
        $status = (string) ($_POST['status'] ?? 'scheduled');
        if (!in_array($status, ['scheduled', 'done'], true)) { $status = 'scheduled'; }
        $db->prepare('INSERT INTO doctor_visits (client_id, owner_id, visit_date, visit_time, reason, notes, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
           ->execute([$id, $doctorId, $date, $time, $reason, $notes !== '' ? $notes : null, $status, $now]);
        d_redirect($self . '&tab=visits', 'تم تسجيل الزيارة.');
    }

    if ($action === 'visit_update') {
        $vid = (int) ($_POST['vid'] ?? 0);
        $status = (string) ($_POST['status'] ?? 'scheduled');
        if (!in_array($status, ['scheduled', 'done', 'canceled'], true)) { $status = 'scheduled'; }
        $notes = trim((string) ($_POST['notes'] ?? ''));
        $db->prepare('UPDATE doctor_visits SET status = ?, notes = ?, updated_at = ? WHERE id = ? AND client_id = ? AND owner_id = ?')
           ->execute([$status, $notes !== '' ? $notes : null, $now, $vid, $id, $doctorId]);
        d_redirect($self . '&tab=visits', 'تم تحديث الزيارة.');
    }

    if ($action === 'del_visit') {
        $vid = (int) ($_POST['vid'] ?? 0);
        $db->prepare('DELETE FROM doctor_visits WHERE id = ? AND client_id = ? AND owner_id = ?')->execute([$vid, $id, $doctorId]);
        d_redirect($self . '&tab=visits', 'تم حذف الزيارة.');
    }

    if ($action === 'gen_plan') {
        if (empty($data['inputs']) || empty($data['calculations'])) {
            d_redirect($self . '&tab=overview', 'كمّل بيانات المريض الأول (طول، وزن، سن، هدف).');
        }
        $note = trim((string) ($_POST['clinical_note'] ?? ''));
        $res = d_generate_plan($data['inputs'], $data['calculations'], $note);
        if (empty($res['ok'])) {
            d_redirect($self . '&tab=plan', (string) ($res['error'] ?? 'حصلت مشكلة في التوليد.'));
        }
        $data['weeklyPlan'] = $res['weeklyPlan'];
        $data['aiInsights'] = $res['insights'];
        $data['clinicalReview'] = ['status' => 'pending', 'note' => $note, 'generatedAt' => $now, 'reviewedAt' => null];
        d_save_data($db, $id, $data, $patientName);
        $msg = !empty($res['fallback'])
            ? 'اتعملت خطة أساسية من احتياج المريض (خدمة التوليد مش راضية ترد دلوقتي). راجعها وعدّل اللي تحبه وبعدها اعتمدها.'
            : 'الخطة اتولدت. راجعها وعدّل اللي تحبه وبعدها اعتمدها.';
        d_redirect($self . '&tab=plan', $msg);
    }

    if ($action === 'save_plan') {
        $plan = is_array($data['weeklyPlan'] ?? null) ? $data['weeklyPlan'] : [];
        $posted = $_POST['items'] ?? [];
        if (is_array($posted) && $plan) {
            foreach ($plan as $di => $day) {
                foreach (['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'] as $meal) {
                    $items = is_array($day['meals'][$meal] ?? null) ? $day['meals'][$meal] : [];
                    $new = [];
                    foreach ($items as $ii => $item) {
                        $in = $posted[$di][$meal][$ii] ?? null;
                        if (!is_array($in)) { $new[] = $item; continue; }
                        if (!empty($in['del'])) { continue; }
                        $item['nameAr'] = trim((string) ($in['name'] ?? $item['nameAr'] ?? ''));
                        $item['portionAr'] = trim((string) ($in['portion'] ?? $item['portionAr'] ?? ''));
                        if (isset($in['calories']) && $in['calories'] !== '') { $item['calories'] = (float) $in['calories']; }
                        if (isset($in['protein']) && $in['protein'] !== '') { $item['protein'] = (float) $in['protein']; }
                        if (isset($in['carbs']) && $in['carbs'] !== '') { $item['carbs'] = (float) $in['carbs']; }
                        if (isset($in['fats']) && $in['fats'] !== '') { $item['fats'] = (float) $in['fats']; }
                        $new[] = $item;
                    }
                    $add = $posted[$di][$meal]['new'] ?? null;
                    if (is_array($add) && trim((string) ($add['name'] ?? '')) !== '') {
                        $new[] = [
                            'id' => 'doc-' . $di . '-' . $meal . '-' . substr(md5((string) microtime(true)), 0, 6),
                            'name' => trim((string) $add['name']),
                            'nameAr' => trim((string) $add['name']),
                            'portion' => trim((string) ($add['portion'] ?? '')),
                            'portionAr' => trim((string) ($add['portion'] ?? '')),
                            'calories' => (float) ($add['calories'] ?? 0),
                            'protein' => (float) ($add['protein'] ?? 0),
                            'carbs' => (float) ($add['carbs'] ?? 0),
                            'fats' => (float) ($add['fats'] ?? 0),
                        ];
                    }
                    $plan[$di]['meals'][$meal] = $new;
                }
                $cal = 0; $pr = 0; $cb = 0; $ft = 0;
                foreach (['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'] as $meal) {
                    foreach ($plan[$di]['meals'][$meal] as $it) {
                        $cal += (float) ($it['calories'] ?? 0);
                        $pr += (float) ($it['protein'] ?? 0);
                        $cb += (float) ($it['carbs'] ?? 0);
                        $ft += (float) ($it['fats'] ?? 0);
                    }
                }
                $plan[$di]['totals'] = ['calories' => (int) round($cal), 'protein' => (int) round($pr), 'carbs' => (int) round($cb), 'fats' => (int) round($ft)];
            }
            $data['weeklyPlan'] = $plan;
        }
        $rev = d_review($data);
        $rev['status'] = !empty($_POST['reviewed']) ? 'reviewed' : 'pending';
        if (!empty($_POST['reviewed'])) { $rev['reviewedAt'] = $now; }
        if (isset($_POST['clinical_note'])) { $rev['note'] = trim((string) $_POST['clinical_note']); }
        $data['clinicalReview'] = $rev;
        d_save_data($db, $id, $data, $patientName);
        d_redirect($self . '&tab=plan', !empty($_POST['reviewed']) ? 'تم حفظ الخطة واعتمادها منك.' : 'تم حفظ تعديلاتك على الخطة.');
    }
}

$data = d_data($row);
$calc = is_array($data['calculations'] ?? null) ? $data['calculations'] : null;
$inputs = is_array($data['inputs'] ?? null) ? $data['inputs'] : [];
$plan = is_array($data['weeklyPlan'] ?? null) ? $data['weeklyPlan'] : [];
$state = d_plan_state($data);
$review = d_review($data);

$recq = $db->prepare('SELECT * FROM doctor_records WHERE client_id = ? AND owner_id = ? ORDER BY recorded_at DESC, id DESC');
$recq->execute([$id, $doctorId]);
$records = $recq->fetchAll();
$labs = array_values(array_filter($records, fn($r) => $r['kind'] === 'lab'));
$meas = array_values(array_filter($records, fn($r) => $r['kind'] === 'measurement'));
$notes = array_values(array_filter($records, fn($r) => $r['kind'] === 'note'));

$visq = $db->prepare('SELECT * FROM doctor_visits WHERE client_id = ? AND owner_id = ? ORDER BY visit_date DESC, visit_time DESC, id DESC');
$visq->execute([$id, $doctorId]);
$visits = $visq->fetchAll();
$upcoming = array_values(array_filter($visits, fn($v) => $v['status'] === 'scheduled'));
$past = array_values(array_filter($visits, fn($v) => $v['status'] !== 'scheduled'));

$stateLabel = ['none' => ['بدون خطة', 'muted'], 'pending' => ['مراجعة مطلوبة', 'warn'], 'reviewed' => ['تمت المراجعة', '']];
$mealAr = ['breakfast' => 'الفطار', 'morningSnack' => 'سناك الصبح', 'lunch' => 'الغدا', 'afternoonSnack' => 'سناك العصر', 'dinner' => 'العشا'];
$dayAr = ['Monday' => 'الاثنين', 'Tuesday' => 'الثلاثاء', 'Wednesday' => 'الأربعاء', 'Thursday' => 'الخميس', 'Friday' => 'الجمعة', 'Saturday' => 'السبت', 'Sunday' => 'الأحد'];
$today = date('Y-m-d');

ob_start();
?>
<div class="head">
  <div>
    <h1><?= d_h($patientName) ?></h1>
    <p class="lead">
      <span class="chip <?= d_h($stateLabel[$state][1]) ?>"><?= d_h($stateLabel[$state][0]) ?></span>
      <?php if ($calc): ?> · هدف <?= d_h((string) $calc['targetCalories']) ?> كالوري · بروتين <?= d_h((string) $calc['macros']['protein']) ?> جم · مياه <?= d_h((string) $calc['waterRecommendation']) ?> لتر<?php endif; ?>
    </p>
  </div>
  <a class="btn ghost" href="<?= d_h(d_url()) ?>">رجوع للمرضى</a>
</div>

<div class="tabs">
  <a class="<?= $tab === 'overview' ? 'on' : '' ?>" href="<?= d_h($self . '&tab=overview') ?>">نظرة عامة</a>
  <a class="<?= $tab === 'medical' ? 'on' : '' ?>" href="<?= d_h($self . '&tab=medical') ?>">الملف الطبي</a>
  <a class="<?= $tab === 'visits' ? 'on' : '' ?>" href="<?= d_h($self . '&tab=visits') ?>">الزيارات</a>
  <a class="<?= $tab === 'plan' ? 'on' : '' ?>" href="<?= d_h($self . '&tab=plan') ?>">الخطة الغذائية</a>
</div>

<?php if ($tab === 'overview'): ?>
<div class="card">
  <h2>بيانات المريض</h2>
  <form method="post" class="stack">
    <input type="hidden" name="id" value="<?= $id ?>">
    <input type="hidden" name="action" value="save_inputs">
    <div class="row">
      <div class="field"><label>الاسم</label><input name="name" value="<?= d_h($patientName) ?>" maxlength="120"></div>
      <div class="field"><label>السن</label><input name="age" type="number" min="1" max="120" value="<?= d_h((string) ($inputs['age'] ?? '')) ?>" required></div>
      <div class="field"><label>النوع</label>
        <select name="gender">
          <option value="male" <?= ($inputs['gender'] ?? 'male') === 'male' ? 'selected' : '' ?>>ذكر</option>
          <option value="female" <?= ($inputs['gender'] ?? '') === 'female' ? 'selected' : '' ?>>أنثى</option>
        </select>
      </div>
    </div>
    <div class="row">
      <div class="field"><label>الطول (سم)</label><input name="height" type="number" step="0.1" min="50" value="<?= d_h((string) ($inputs['height'] ?? '')) ?>" required></div>
      <div class="field"><label>الوزن (كجم)</label><input name="weight" type="number" step="0.1" min="20" value="<?= d_h((string) ($inputs['weight'] ?? '')) ?>" required></div>
      <div class="field"><label>النشاط</label>
        <select name="activityLevel">
          <?php foreach (['sedentary' => 'قليل الحركة', 'lightly-active' => 'نشاط خفيف', 'moderately-active' => 'نشاط متوسط', 'very-active' => 'نشاط عالي', 'athlete' => 'رياضي'] as $k => $v): ?>
            <option value="<?= d_h($k) ?>" <?= ($inputs['activityLevel'] ?? '') === $k ? 'selected' : '' ?>><?= d_h($v) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
    </div>
    <div class="row">
      <div class="field"><label>الهدف</label>
        <select name="goal">
          <?php foreach (['weight-loss' => 'تخسيس', 'fat-loss' => 'حرق دهون', 'weight-maintenance' => 'ثبات الوزن', 'muscle-gain' => 'بناء عضل'] as $k => $v): ?>
            <option value="<?= d_h($k) ?>" <?= ($inputs['goal'] ?? 'weight-loss') === $k ? 'selected' : '' ?>><?= d_h($v) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="field"><label>نظام الأكل</label>
        <select name="dietaryPreference">
          <?php foreach (['standard' => 'عادي', 'vegetarian' => 'نباتي', 'vegan' => 'فيجان', 'keto' => 'كيتو', 'low-carb' => 'قليل الكارب', 'mediterranean' => 'متوسطي'] as $k => $v): ?>
            <option value="<?= d_h($k) ?>" <?= ($inputs['dietaryPreference'] ?? 'standard') === $k ? 'selected' : '' ?>><?= d_h($v) ?></option>
          <?php endforeach; ?>
        </select>
      </div>
      <div class="field"><label>حساسية (بينهم فاصلة)</label><input name="allergies" value="<?= d_h(implode(', ', is_array($inputs['allergies'] ?? null) ? $inputs['allergies'] : [])) ?>" placeholder="ألبان، مكسرات"></div>
    </div>
    <div class="field"><label>ملاحظات غذائية أو ممنوعات</label><input name="customAllergies" value="<?= d_h((string) ($inputs['customAllergies'] ?? '')) ?>" placeholder="مثال: ممنوع سكر مضاف"></div>
    <button class="btn" type="submit">حفظ وحساب الاحتياج</button>
  </form>
  <?php if ($calc): ?>
  <div class="grid stats mt">
    <div class="stat"><b><?= d_h((string) $calc['bmi']) ?></b><span>BMI</span></div>
    <div class="stat"><b><?= d_h((string) $calc['bmr']) ?></b><span>BMR</span></div>
    <div class="stat"><b><?= d_h((string) $calc['tdee']) ?></b><span>TDEE</span></div>
    <div class="stat"><b><?= d_h((string) $calc['targetCalories']) ?></b><span>الهدف اليومي</span></div>
  </div>
  <?php endif; ?>
</div>
<div class="card">
  <h2>آخر حاجة في الملف</h2>
  <?php if (!$records && !$visits): ?>
    <div class="empty">الملف لسه فاضي. ابدأ بتحليل أو قياس أو ملاحظة من تبويب الملف الطبي.</div>
  <?php else: ?>
    <ul class="small muted" style="margin:0;padding-inline-start:18px">
      <?php foreach (array_slice($records, 0, 4) as $r): ?>
        <li><?= d_h(substr((string) $r['recorded_at'], 0, 10)) ?> · <?= $r['kind'] === 'lab' ? 'تحليل' : ($r['kind'] === 'measurement' ? 'قياس' : 'ملاحظة') ?> · <?= d_h((string) $r['title']) ?></li>
      <?php endforeach; ?>
      <?php foreach (array_slice($visits, 0, 3) as $v): ?>
        <li><?= d_h((string) $v['visit_date']) ?> · زيارة · <?= d_h((string) $v['reason']) ?> · <?= $v['status'] === 'done' ? 'تمت' : ($v['status'] === 'canceled' ? 'ملغية' : 'مجدولة') ?></li>
      <?php endforeach; ?>
    </ul>
  <?php endif; ?>
</div>
<?php endif; ?>

<?php if ($tab === 'medical'): ?>
<div class="card">
  <h2>إضافة تحليل</h2>
  <form method="post" class="stack">
    <input type="hidden" name="id" value="<?= $id ?>">
    <input type="hidden" name="action" value="add_record">
    <input type="hidden" name="kind" value="lab">
    <div class="row">
      <div class="field"><label>اسم التحليل</label><input name="lab_name" placeholder="سكر صايم" required></div>
      <div class="field"><label>النتيجة</label><input name="lab_value" placeholder="92" required></div>
      <div class="field"><label>الوحدة</label><input name="lab_unit" placeholder="mg/dL"></div>
      <div class="field"><label>المعدل الطبيعي</label><input name="lab_ref" placeholder="70–100"></div>
      <div class="field"><label>التاريخ</label><input name="recorded_at" type="date" value="<?= d_h($today) ?>"></div>
    </div>
    <div class="field"><label>ملاحظة</label><input name="note" placeholder="اختياري"></div>
    <button class="btn" type="submit">حفظ التحليل</button>
  </form>
</div>
<div class="card">
  <h2>إضافة قياسات جسم</h2>
  <form method="post" class="stack">
    <input type="hidden" name="id" value="<?= $id ?>">
    <input type="hidden" name="action" value="add_record">
    <input type="hidden" name="kind" value="measurement">
    <div class="row">
      <div class="field"><label>الوزن (كجم)</label><input name="m_weight" type="number" step="0.1"></div>
      <div class="field"><label>الطول (سم)</label><input name="m_height" type="number" step="0.1"></div>
      <div class="field"><label>محيط الوسط (سم)</label><input name="m_waist" type="number" step="0.1"></div>
      <div class="field"><label>نسبة الدهون %</label><input name="m_fat" type="number" step="0.1"></div>
      <div class="field"><label>التاريخ</label><input name="recorded_at" type="date" value="<?= d_h($today) ?>"></div>
    </div>
    <div class="field"><label>ملاحظة</label><input name="note" placeholder="اختياري"></div>
    <button class="btn" type="submit">حفظ القياسات</button>
  </form>
</div>
<div class="card">
  <h2>إضافة ملاحظة طبية</h2>
  <form method="post" class="stack">
    <input type="hidden" name="id" value="<?= $id ?>">
    <input type="hidden" name="action" value="add_record">
    <input type="hidden" name="kind" value="note">
    <div class="row">
      <div class="field"><label>العنوان</label><input name="note_title" placeholder="ملاحظة المتابعة" maxlength="160"></div>
      <div class="field"><label>التاريخ</label><input name="recorded_at" type="date" value="<?= d_h($today) ?>"></div>
    </div>
    <div class="field"><label>الملاحظة</label><textarea name="note" rows="3" placeholder="التشخيص، الأدوية، أي حاجة تخص الحالة"></textarea></div>
    <button class="btn" type="submit">حفظ الملاحظة</button>
  </form>
</div>

<div class="card">
  <h2>التحاليل (<?= count($labs) ?>)</h2>
  <?php if (!$labs): ?><div class="empty">مفيش تحاليل مسجلة.</div><?php else: ?>
    <?php foreach ($labs as $r): $p = json_decode((string) $r['payload_json'], true) ?: []; ?>
      <div class="rec">
        <div class="rec-top">
          <div><span class="val"><?= d_h((string) ($p['name'] ?? '')) ?></span> · <?= d_h((string) ($p['value'] ?? '')) ?> <?= d_h((string) ($p['unit'] ?? '')) ?><?php if (!empty($p['ref'])): ?> <span class="muted small">(الطبيعي <?= d_h((string) $p['ref']) ?>)</span><?php endif; ?></div>
          <form method="post" data-confirm="تحذف التحليل ده؟"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="action" value="del_record"><input type="hidden" name="rid" value="<?= (int) $r['id'] ?>"><button class="btn sm danger" type="submit">حذف</button></form>
        </div>
        <div class="date"><?= d_h((string) $r['recorded_at']) ?></div>
        <?php if (!empty($r['note'])): ?><div class="rec-note"><?= d_h((string) $r['note']) ?></div><?php endif; ?>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
<div class="card">
  <h2>القياسات (<?= count($meas) ?>)</h2>
  <?php if (!$meas): ?><div class="empty">مفيش قياسات مسجلة.</div><?php else: ?>
    <?php foreach ($meas as $r): $p = json_decode((string) $r['payload_json'], true) ?: []; ?>
      <div class="rec">
        <div class="rec-top">
          <div class="small">
            <?php if (($p['weight'] ?? '') !== ''): ?><span class="val"><?= d_h((string) $p['weight']) ?> كجم</span><?php endif; ?>
            <?php if (($p['waist'] ?? '') !== ''): ?> · وسط <?= d_h((string) $p['waist']) ?> سم<?php endif; ?>
            <?php if (($p['fat'] ?? '') !== ''): ?> · دهون <?= d_h((string) $p['fat']) ?>%<?php endif; ?>
            <?php if (($p['height'] ?? '') !== ''): ?> · طول <?= d_h((string) $p['height']) ?> سم<?php endif; ?>
          </div>
          <form method="post" data-confirm="تحذف القياس ده؟"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="action" value="del_record"><input type="hidden" name="rid" value="<?= (int) $r['id'] ?>"><button class="btn sm danger" type="submit">حذف</button></form>
        </div>
        <div class="date"><?= d_h((string) $r['recorded_at']) ?></div>
        <?php if (!empty($r['note'])): ?><div class="rec-note"><?= d_h((string) $r['note']) ?></div><?php endif; ?>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
<div class="card">
  <h2>الملاحظات (<?= count($notes) ?>)</h2>
  <?php if (!$notes): ?><div class="empty">مفيش ملاحظات مسجلة.</div><?php else: ?>
    <?php foreach ($notes as $r): ?>
      <div class="rec">
        <div class="rec-top">
          <div class="val"><?= d_h((string) $r['title']) ?></div>
          <form method="post" data-confirm="تحذف الملاحظة دي؟"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="action" value="del_record"><input type="hidden" name="rid" value="<?= (int) $r['id'] ?>"><button class="btn sm danger" type="submit">حذف</button></form>
        </div>
        <div class="date"><?= d_h((string) $r['recorded_at']) ?></div>
        <?php if (!empty($r['note'])): ?><div class="rec-note"><?= d_h((string) $r['note']) ?></div><?php endif; ?>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
<?php endif; ?>

<?php if ($tab === 'visits'): ?>
<div class="card">
  <h2>زيارة جديدة</h2>
  <form method="post" class="stack">
    <input type="hidden" name="id" value="<?= $id ?>">
    <input type="hidden" name="action" value="add_visit">
    <div class="row">
      <div class="field"><label>التاريخ</label><input name="visit_date" type="date" value="<?= d_h($today) ?>" required></div>
      <div class="field"><label>الساعة</label><input name="visit_time" type="time"></div>
      <div class="field"><label>الحالة</label><select name="status"><option value="scheduled">مجدولة</option><option value="done">تمت</option></select></div>
    </div>
    <div class="field"><label>السبب</label><input name="reason" placeholder="متابعة شهرية" maxlength="200" required></div>
    <div class="field"><label>ملاحظات الزيارة</label><textarea name="notes" rows="3" placeholder="الوزن، الضغط، أي تعديل في الخطة"></textarea></div>
    <button class="btn" type="submit">تسجيل الزيارة</button>
  </form>
</div>
<div class="card">
  <h2>الجاية (<?= count($upcoming) ?>)</h2>
  <?php if (!$upcoming): ?><div class="empty">مفيش زيارات مجدولة.</div><?php else: ?>
    <?php foreach ($upcoming as $v): ?>
      <div class="rec">
        <div class="rec-top">
          <div><span class="val"><?= d_h((string) $v['visit_date']) ?><?= $v['visit_time'] ? ' · ' . d_h((string) $v['visit_time']) : '' ?></span> · <?= d_h((string) $v['reason']) ?></div>
          <span class="chip warn">مجدولة</span>
        </div>
        <form method="post" class="mt" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
          <input type="hidden" name="id" value="<?= $id ?>">
          <input type="hidden" name="action" value="visit_update">
          <input type="hidden" name="vid" value="<?= (int) $v['id'] ?>">
          <div style="flex:1;min-width:160px"><label>ملاحظات الزيارة</label><input name="notes" value="<?= d_h((string) ($v['notes'] ?? '')) ?>"></div>
          <div><label>الحالة</label><select name="status"><option value="done">تمت</option><option value="scheduled">مجدولة</option><option value="canceled">ملغية</option></select></div>
          <button class="btn sm" type="submit">تحديث</button>
        </form>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
<div class="card">
  <h2>السابقة (<?= count($past) ?>)</h2>
  <?php if (!$past): ?><div class="empty">مفيش زيارات فاتت.</div><?php else: ?>
    <?php foreach ($past as $v): ?>
      <div class="rec">
        <div class="rec-top">
          <div><span class="val"><?= d_h((string) $v['visit_date']) ?><?= $v['visit_time'] ? ' · ' . d_h((string) $v['visit_time']) : '' ?></span> · <?= d_h((string) $v['reason']) ?></div>
          <div style="display:flex;gap:8px;align-items:center">
            <span class="chip <?= $v['status'] === 'done' ? '' : 'bad' ?>"><?= $v['status'] === 'done' ? 'تمت' : 'ملغية' ?></span>
            <form method="post" data-confirm="تحذف الزيارة دي؟"><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="action" value="del_visit"><input type="hidden" name="vid" value="<?= (int) $v['id'] ?>"><button class="btn sm danger" type="submit">حذف</button></form>
          </div>
        </div>
        <?php if (!empty($v['notes'])): ?><div class="rec-note"><?= d_h((string) $v['notes']) ?></div><?php endif; ?>
      </div>
    <?php endforeach; ?>
  <?php endif; ?>
</div>
<?php endif; ?>

<?php if ($tab === 'plan'): ?>
<div class="card">
  <h2>المراجعة الطبية</h2>
  <?php if ($state === 'reviewed'): ?>
    <p class="small muted">اعتمدتها في <?= d_h((string) ($review['reviewedAt'] ?? '')) ?>. أي تعديل جديد يرجّعها للمراجعة تاني.</p>
  <?php elseif ($state === 'pending'): ?>
    <p class="small muted">الخطة مستنية مراجعتك قبل ما تتفعّل للمريض.</p>
  <?php else: ?>
    <p class="small muted">مفيش خطة لسه. اكتب ملاحظاتك السريرية وولّد خطة من بيانات المريض.</p>
  <?php endif; ?>
  <form method="post" class="stack"<?= $plan ? ' data-confirm="توليد خطة جديدة هيستبدل الخطة الحالية. تكمل؟"' : '' ?>>
    <input type="hidden" name="id" value="<?= $id ?>">
    <input type="hidden" name="action" value="gen_plan">
    <div class="field"><label>ملاحظات سريرية تدخل في التوليد</label><textarea name="clinical_note" rows="3" placeholder="مثال: قلل الصوديوم، زوّد البروتين، ممنوع ألبان"><?= d_h((string) ($review['note'] ?? '')) ?></textarea></div>
    <button class="btn" type="submit"><?= $plan ? 'أعد توليد الخطة' : 'ولّد الخطة' ?></button>
    <div class="hint">التوليد بياخد من 10 لـ 40 ثانية.</div>
  </form>
</div>

<?php if ($plan): ?>
<form method="post" class="stack">
  <input type="hidden" name="id" value="<?= $id ?>">
  <input type="hidden" name="action" value="save_plan">
  <div class="card">
    <h2>خطة 7 أيام — راجع وعدّل</h2>
    <p class="small muted">عدّل الكمية أو السعرات، اشيل صنف، أو ضيف صنف جديد. الإجمالي بيتحسب لوحده.</p>
    <?php foreach ($plan as $di => $day): ?>
      <?php $dn = (string) ($day['dayName'] ?? ''); $tot = $day['totals'] ?? []; ?>
      <details class="day" <?= $di === 0 ? 'open' : '' ?>>
        <summary>
          <span><?= d_h($dayAr[$dn] ?? $dn) ?></span>
          <span class="tot"><?= (int) round((float) ($tot['calories'] ?? 0)) ?> كالوري · <?= (int) round((float) ($tot['protein'] ?? 0)) ?> بروتين</span>
        </summary>
        <?php foreach ($mealAr as $meal => $mealName): ?>
          <div class="meal">
            <h4><?= d_h($mealName) ?></h4>
            <?php $items = is_array($day['meals'][$meal] ?? null) ? $day['meals'][$meal] : []; ?>
            <?php foreach ($items as $ii => $it): ?>
              <div class="item">
                <input name="items[<?= $di ?>][<?= $meal ?>][<?= $ii ?>][name]" value="<?= d_h((string) ($it['nameAr'] ?? $it['name'] ?? '')) ?>" aria-label="الصنف">
                <input name="items[<?= $di ?>][<?= $meal ?>][<?= $ii ?>][portion]" value="<?= d_h((string) ($it['portionAr'] ?? $it['portion'] ?? '')) ?>" aria-label="الكمية">
                <input class="i-cal" name="items[<?= $di ?>][<?= $meal ?>][<?= $ii ?>][calories]" value="<?= d_h((string) round((float) ($it['calories'] ?? 0))) ?>" aria-label="سعرات">
                <input class="i-pr" name="items[<?= $di ?>][<?= $meal ?>][<?= $ii ?>][protein]" value="<?= d_h((string) round((float) ($it['protein'] ?? 0))) ?>" aria-label="بروتين">
                <label class="del small muted" style="display:flex;gap:4px;align-items:center;margin:0"><input type="checkbox" name="items[<?= $di ?>][<?= $meal ?>][<?= $ii ?>][del]" style="width:auto"> حذف</label>
              </div>
            <?php endforeach; ?>
            <div class="item" style="opacity:.85">
              <input name="items[<?= $di ?>][<?= $meal ?>][new][name]" placeholder="+ صنف جديد" aria-label="صنف جديد">
              <input name="items[<?= $di ?>][<?= $meal ?>][new][portion]" placeholder="الكمية" aria-label="كمية الصنف الجديد">
              <input class="i-cal" name="items[<?= $di ?>][<?= $meal ?>][new][calories]" placeholder="سعرات" aria-label="سعرات الصنف الجديد">
              <input class="i-pr" name="items[<?= $di ?>][<?= $meal ?>][new][protein]" placeholder="بروتين" aria-label="بروتين الصنف الجديد">
              <span></span>
            </div>
          </div>
        <?php endforeach; ?>
      </details>
    <?php endforeach; ?>
  </div>
  <div class="card">
    <h2>الاعتماد</h2>
    <div class="field"><label>ملاحظة المراجعة</label><input name="clinical_note" value="<?= d_h((string) ($review['note'] ?? '')) ?>"></div>
    <label class="small" style="display:flex;gap:8px;align-items:center;font-weight:600;color:var(--ink);margin-bottom:12px">
      <input type="checkbox" name="reviewed" value="1" style="width:auto" <?= $state === 'reviewed' ? 'checked' : '' ?>> اعتمدت الخطة دي كطبيب
    </label>
    <button class="btn" type="submit">حفظ الخطة</button>
  </div>
</form>
<?php endif; ?>
<?php endif; ?>
<?php
$body = ob_get_clean();
d_layout($patientName, $doctor, $billing, 'patients', $body);
