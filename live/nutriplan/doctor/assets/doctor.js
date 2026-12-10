(function () {
  document.querySelectorAll('form[data-confirm]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      if (!window.confirm(f.getAttribute('data-confirm'))) { e.preventDefault(); }
    });
  });

  function recalc(day) {
    var cal = 0, pr = 0;
    day.querySelectorAll('.item').forEach(function (row) {
      cal += parseFloat(row.querySelector('.i-cal').value || '0') || 0;
      pr += parseFloat(row.querySelector('.i-pr').value || '0') || 0;
    });
    var out = day.querySelector('.tot');
    if (out) { out.textContent = Math.round(cal) + ' كالوري · ' + Math.round(pr) + ' بروتين'; }
  }
  document.querySelectorAll('.day').forEach(function (day) {
    day.addEventListener('input', function (e) {
      if (e.target.classList.contains('i-cal') || e.target.classList.contains('i-pr')) { recalc(day); }
    });
  });

  var file = document.getElementById('receiptFile');
  var hint = document.getElementById('receiptHint');
  var submit = document.getElementById('paySubmit');
  if (file) {
    if (submit) { submit.disabled = true; }
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) { return; }
      if (f.size > 700 * 1024) {
        if (hint) { hint.textContent = 'الصورة كبيرة (' + Math.round(f.size / 1024) + ' كيلوبايت). صوّرها بجودة أقل.'; }
        if (submit) { submit.disabled = true; }
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var d = document.getElementById('proof_data');
        var n = document.getElementById('proof_name');
        if (d) { d.value = String(reader.result || ''); }
        if (n) { n.value = f.name; }
        if (hint) { hint.textContent = 'جاهزة للإرسال: ' + f.name; }
        if (submit) { submit.disabled = false; }
      };
      reader.readAsDataURL(f);
    });
  }
})();
