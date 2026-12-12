/* nutriplaneg - promo / trial code entry.
   Adds a code field to the signup form and to the payment screen, and applies the code
   through /nutriplan/api/promo-redeem.php. Nothing here changes prices or plans. */
(function () {
  var REDEEM = '/nutriplan/api/promo-redeem.php';
  var ME = '/nutriplan/api/me.php';
  var PENDING = 'np_promo_pending';
  var meUser = null, meChecked = 0, pollTimer = null, pollCount = 0, host = null, busy = false, hidden = false;

  function isAr() {
    var l = (document.documentElement.lang || '').toLowerCase();
    if (l) return l.indexOf('ar') === 0;
    return (document.documentElement.dir || '').toLowerCase() === 'rtl';
  }
  function T(ar, en) { return isAr() ? ar : en; }

  function pending() { try { return localStorage.getItem(PENDING) || ''; } catch (e) { return ''; } }
  function setPending(v) { try { if (v) localStorage.setItem(PENDING, v); else localStorage.removeItem(PENDING); } catch (e) {} }

  function toast(msg, ok) {
    var t = document.getElementById('np-promo-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'np-promo-toast';
      t.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:100000;max-width:min(460px,calc(100% - 24px));padding:12px 16px;border-radius:14px;font-size:13px;font-weight:700;line-height:1.7;box-shadow:0 12px 34px rgba(15,61,43,.22);direction:' + (isAr() ? 'rtl' : 'ltr') + ';text-align:start';
      document.body.appendChild(t);
    }
    t.style.background = ok ? '#e9f7ef' : '#fdeceb';
    t.style.border = '1px solid ' + (ok ? '#bfe6d0' : '#f6d5d1');
    t.style.color = ok ? '#1c6b48' : '#8d3226';
    t.textContent = msg;
    t.style.display = 'block';
    clearTimeout(t._npT);
    t._npT = setTimeout(function () { t.style.display = 'none'; }, 9000);
  }

  function redeem(code) {
    return fetch(REDEEM, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code })
    }).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, j: j }; })
        .catch(function () { return { status: r.status, j: null }; });
    }).then(function (res) {
      if (res.j && res.j.success === true) {
        return { ok: true, ar: res.j.messageAr || '', en: res.j.message || '' };
      }
      var e = (res.j && res.j.promoError) || {};
      return {
        ok: false,
        permanent: res.status === 400,
        ar: e.ar || 'الكود مش مقبول.',
        en: e.en || 'That code was not accepted.'
      };
    }).catch(function () {
      return { ok: false, permanent: false, ar: 'مش قادر أوصل للسيرفر، جرّب تاني.', en: 'Could not reach the server, try again.' };
    });
  }

  /* ---------- signup field ---------- */
  function signupForm() {
    var forms = document.querySelectorAll('form');
    for (var i = 0; i < forms.length; i++) {
      var f = forms[i];
      // the signup form has a name field too; the login form (email + password) must not get one
      if (f.querySelector('input[type=password]') && f.querySelector('input[type=email]') && f.querySelector('input[type=text]')) return f;
    }
    return null;
  }

  function injectSignup() {
    var form = signupForm();
    if (!form) return;
    if (form.querySelector('#np-promo-signup')) return;
    var btn = null;
    var kids = form.querySelectorAll('button');
    for (var i = 0; i < kids.length; i++) { if (kids[i].type === 'submit' || (kids[i].textContent || '').trim()) { btn = kids[i]; } }
    var box = document.createElement('div');
    box.id = 'np-promo-signup';
    box.style.cssText = 'margin-top:2px';
    box.innerHTML =
      '<label style="display:block;font-size:10px;font-weight:900;letter-spacing:.05em;text-transform:uppercase;color:#94a3b8;margin-bottom:6px">' +
      T('كود الدعوة (اختياري)', 'PROMO CODE (OPTIONAL)') + '</label>' +
      '<input id="np-promo-signup-input" type="text" dir="ltr" autocomplete="off" maxlength="40" placeholder="PROMO CODE" ' +
      'style="width:100%;box-sizing:border-box;padding:10px 14px;font-size:12px;font-weight:700;border-radius:12px;border:1px solid #e2e8f0;background:#f8fafc;color:#0f172a">' +
      '<div id="np-promo-signup-msg" style="font-size:11px;line-height:1.6;margin-top:6px;color:#64748b">' +
      T('لو معاك كود، فترتك التجريبية بتبقى بعدد أيام الكود بدل 3 أيام.', 'If you have a code, your free trial runs for the code\'s days instead of 3.') + '</div>';
    if (btn && btn.parentNode === form) { form.insertBefore(box, btn); } else { form.appendChild(box); }
    form.addEventListener('submit', function () {
      var inp = document.getElementById('np-promo-signup-input');
      var code = inp ? String(inp.value || '').replace(/\s+/g, '').trim() : '';
      if (code) { setPending(code); pollAfterSignup(); }
    }, true);
  }

  function signupMsg(text, bad) {
    var m = document.getElementById('np-promo-signup-msg');
    if (!m) return;
    m.textContent = text;
    m.style.color = bad ? '#b3261e' : '#1c7a52';
    m.style.fontWeight = '700';
  }

  /* After the account exists the session is live, so the code is applied to it. */
  function pollAfterSignup() {
    if (pollTimer) return;
    pollCount = 0;
    pollTimer = setInterval(function () {
      pollCount++;
      if (pollCount > 25) { clearInterval(pollTimer); pollTimer = null; return; }
      fetch(ME, { credentials: 'include', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.user) {
          clearInterval(pollTimer); pollTimer = null;
          meUser = j.user; meChecked = Date.now();
          var code = pending();
          if (code) applyPending(code);
        }
      }).catch(function () {});
    }, 1200);
  }

  function applyPending(code) {
    redeem(code).then(function (res) {
      if (res.ok) {
        setPending('');
        signupMsg(isAr() ? res.ar : res.en, false);
        toast(isAr() ? res.ar : res.en, true);
      } else {
        if (res.permanent) setPending('');
        signupMsg(isAr() ? res.ar : res.en, true);
        toast(isAr() ? res.ar : res.en, false);
      }
    });
  }

  /* ---------- payment screen ---------- */
  function paymentScreen() {
    var ins = document.querySelectorAll('input[type=file]');
    for (var i = 0; i < ins.length; i++) {
      var p = ins[i];
      for (var k = 0; k < 14 && p; k++) {
        if ((p.innerText || '').indexOf('إنستاباي') >= 0) return true;
        p = p.parentElement;
      }
    }
    return false;
  }

  function buildHost() {
    if (host) return host;
    host = document.createElement('div');
    host.id = 'np-promo-host';
    host.style.cssText = 'position:fixed;top:80px;left:12px;z-index:9999;width:min(340px,calc(100% - 24px));display:none';
    host.innerHTML =
      '<div style="background:#fff;border:1px solid #cfe6d8;border-radius:14px;box-shadow:0 10px 30px rgba(20,60,40,.16);padding:12px 14px;direction:' + (isAr() ? 'rtl' : 'ltr') + ';text-align:start;font-size:13px;color:#3f5d51">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">' +
      '<div style="font-weight:800;color:#1f4d3a">' + T('عندك كود دعوة؟', 'Have a promo code?') + '</div>' +
      '<button id="np-promo-close" type="button" aria-label="close" style="border:0;background:transparent;color:#7b8f86;font-size:17px;line-height:1;cursor:pointer;padding:0 2px">&#215;</button></div>' +
      '<div style="display:flex;gap:8px">' +
      '<input id="np-promo-billing-input" type="text" dir="ltr" autocomplete="off" maxlength="40" placeholder="PROMO CODE" ' +
      'style="flex:1;min-width:0;padding:9px 12px;border:1px solid #d7e3dc;border-radius:10px;font-size:13px;font-weight:700;color:#1f3a2f">' +
      '<button id="np-promo-billing-btn" type="button" style="border:0;border-radius:10px;background:#2f7d5d;color:#fff;font-weight:800;font-size:13px;padding:9px 14px;cursor:pointer">' +
      T('فعّل', 'Apply') + '</button></div>' +
      '<div id="np-promo-billing-msg" style="font-size:12px;line-height:1.6;margin-top:7px;color:#5b7268">' +
      T('الكود بيحدد فترتك بعدد أيامه بدل 3 أيام، مرة واحدة لكل حساب.', 'A code sets your trial to its own days instead of 3, once per account.') + '</div>' +
      '</div>';
    document.body.appendChild(host);
    host.querySelector('#np-promo-close').onclick = function () {
      hidden = true;
      host.style.display = 'none';
    };
    host.querySelector('#np-promo-billing-btn').onclick = function () {
      if (busy) return;
      var inp = document.getElementById('np-promo-billing-input');
      var msg = document.getElementById('np-promo-billing-msg');
      var btn = document.getElementById('np-promo-billing-btn');
      var code = inp ? String(inp.value || '').replace(/\s+/g, '').trim() : '';
      if (!code) { msg.textContent = T('اكتب الكود الأول.', 'Enter the code first.'); msg.style.color = '#b3261e'; return; }
      busy = true; btn.disabled = true; btn.style.opacity = '.6';
      msg.textContent = T('بنتأكد من الكود...', 'Checking the code...'); msg.style.color = '#5b7268';
      redeem(code).then(function (res) {
        busy = false; btn.disabled = false; btn.style.opacity = '1';
        if (res.ok) {
          msg.textContent = isAr() ? res.ar : res.en;
          msg.style.color = '#1c7a52'; msg.style.fontWeight = '700';
          toast(isAr() ? res.ar : res.en, true);
          setTimeout(function () { location.reload(); }, 1800);
        } else {
          msg.textContent = isAr() ? res.ar : res.en;
          msg.style.color = '#b3261e'; msg.style.fontWeight = '700';
        }
      });
    };
    return host;
  }

  function tick() {
    if (hidden) return;
    if (!meUser) { host && (host.style.display = 'none'); return; }
    if ((meUser.role || '') === 'admin') { host && (host.style.display = 'none'); return; }
    if (!paymentScreen()) { host && (host.style.display = 'none'); return; }
    buildHost().style.display = 'block';
  }

  function refreshMe() {
    if (Date.now() - meChecked < 6000) return;
    meChecked = Date.now();
    fetch(ME, { credentials: 'include', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      meUser = (j && j.user) ? j.user : null;
      tick();
    }).catch(function () {});
  }

  function boot() {
    injectSignup();
    refreshMe();
    if (pending()) {
      fetch(ME, { credentials: 'include', cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (j && j.user && pending()) applyPending(pending());
      }).catch(function () {});
    }
    setInterval(function () { injectSignup(); refreshMe(); tick(); }, 1500);
  }

  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', boot); } else { boot(); }
})();
