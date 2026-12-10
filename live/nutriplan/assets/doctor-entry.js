(function () {
  var DOC = '/nutriplan/doctor/';

  // A signed-in doctor always lands in the doctor area.
  try {
    fetch('/nutriplan/api/me.php', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d.user && d.user.accountType === 'doctor') { window.location.replace(DOC); }
      })
      .catch(function () {});
  } catch (e) {}

  var ARROW = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right h-4 w-4 rotate-180" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>';


  // A deleted, blocked or demoted account must not keep a signed-in screen.
  // The server already re-reads the user row on every request (np_current_user),
  // so when it reports nobody signed in while the app still shows a signed-in
  // shell, the shell is stale client state: drop it once and reload.
  try {
    fetch('/nutriplan/api/me.php', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var signedInUI = /تسجيل الخروج/.test(document.body.innerText || '');
        var serverUser = !!(d && d.user);
        if (serverUser) { try { sessionStorage.removeItem('np-auth-reload'); } catch (e) {} return; }
        var done = false;
        try { done = sessionStorage.getItem('np-auth-reload') === '1'; } catch (e) {}
        if (signedInUI && !done) {
          try { sessionStorage.setItem('np-auth-reload', '1'); } catch (e) {}
          window.location.reload();
        }
      })
      .catch(function () {});
  } catch (e) {}

  var STETH = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5" aria-hidden="true"><path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6 6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3"></path><path d="M8 15v1a6 6 0 0 0 6 6 6 6 0 0 0 6-6v-4"></path><circle cx="20" cy="10" r="2"></circle></svg>';

  // Same markup as the coach plan card, so it sits in the row as a peer.
  function cardHTML() {
    return '<div class="np-card flex flex-col p-8" data-np-doc="card">'
      + '<div class="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">' + STETH + '</div>'
      + '<h3 class="text-2xl font-bold">طبيب</h3>'
      + '<p class="mt-1 text-lg font-semibold text-emerald-600">500 جنيه / شهر + 150 جنيه لكل مريض</p>'
      + '<p class="mt-3 flex-1 text-[15px] leading-7 text-slate-500">للأطباء: ملف طبي لكل مريض فيه التحاليل والقياسات والملاحظات، وزيارات بمواعيد، ومراجعة الخطة قبل ما تتفعّل. المريض لا يحتاج حسابًا.</p>'
      + '<a href="' + DOC + 'signup.php" class="mt-8 inline-flex items-center gap-2 self-start rounded-full border border-emerald-500 px-6 py-3 font-semibold text-emerald-600 hover:bg-emerald-50">ابدأ كطبيب' + ARROW + '</a>'
      + '</div>';
  }

  // Third option in the signup plan picker, styled like its two buttons.
  function pickHTML() {
    return '<a href="' + DOC + 'signup.php" data-np-doc="pick" class="rounded-2xl border p-4 text-start transition-all border-slate-200 bg-white hover:border-emerald-300">'
      + '<span class="block text-sm font-bold text-slate-900">طبيب</span>'
      + '<span class="block text-xs text-slate-500 mt-1">إدارة مرضاك وملف طبي لكل مريض. 500 جنيه شهريًا، و150 جنيه لكل مريض</span>'
      + '</a>';
  }

  function starts(el, t) { return !!(el && el.textContent && el.textContent.trim().indexOf(t) === 0); }

  function hasCardChild(grid) {
    for (var i = 0; i < grid.children.length; i++) {
      if (grid.children[i].classList && grid.children[i].classList.contains('np-card')) { return true; }
    }
    return false;
  }

  function hasButtonChild(grid) {
    for (var i = 0; i < grid.children.length; i++) {
      if (grid.children[i].tagName === 'BUTTON') { return true; }
    }
    return false;
  }

  // The two plan cards on the landing page: div.np-card siblings inside one grid.
  function injectCard() {
    if (document.querySelector('[data-np-doc="card"]')) { return; }
    var grids = document.querySelectorAll('div.grid');
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i];
      if (g.children.length !== 2 || !hasCardChild(g)) { continue; }
      var txt = g.textContent || '';
      if (txt.indexOf('فردي') === -1 || txt.indexOf('مدرب') === -1) { continue; }
      g.insertAdjacentHTML('beforeend', cardHTML());
      g.classList.add('np-doc3', 'np-doc3-card');
      return;
    }
  }

  // The account-type picker on the signup page: two option BUTTONS inside one grid.
  function injectPick() {
    if (document.querySelector('[data-np-doc="pick"]')) { return; }
    var grids = document.querySelectorAll('div.grid');
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i];
      if (g.children.length !== 2 || !hasButtonChild(g)) { continue; }
      var a = g.children[0], b = g.children[1];
      if (!((starts(a, 'فردي') && starts(b, 'مدرب')) || (starts(b, 'فردي') && starts(a, 'مدرب')))) { continue; }
      g.insertAdjacentHTML('beforeend', pickHTML());
      g.classList.add('np-doc3', 'np-doc3-pick');
      return;
    }
  }

  function style() {
    if (document.getElementById('np-doc-style')) { return; }
    var s = document.createElement('style');
    s.id = 'np-doc-style';
    s.textContent = '.np-doc3{grid-template-columns:repeat(2,minmax(0,1fr))!important}'
      + '.np-doc3-card{grid-template-columns:minmax(0,1fr)!important}'
      + '@media (min-width:768px){.np-doc3,.np-doc3-card{grid-template-columns:repeat(3,minmax(0,1fr))!important}}'
      + '@media (max-width:767px){.np-doc3-pick>[data-np-doc=pick]{grid-column:1/-1}}';
    document.head.appendChild(s);
  }

  function inject() {
    try { injectCard(); injectPick(); } catch (e) {}
  }

  var timer = null;
  function boot() {
    style();
    inject();
    // React re-renders wipe inserted nodes, so keep watching and also re-check on a slow timer.
    var mo = new MutationObserver(function () { inject(); });
    mo.observe(document.body, { childList: true, subtree: true });
    if (!timer) { timer = setInterval(inject, 700); }
    window.addEventListener('popstate', inject);
    window.addEventListener('hashchange', inject);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
