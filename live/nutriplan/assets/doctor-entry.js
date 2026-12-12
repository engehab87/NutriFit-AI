(function () {
  var DOC = '/nutriplan/doctor/';
  var CONTACT = '/nutriplan/doctor/contact.php';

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

  // Doctor plan has no published price: the card shows the contact line and the
  // contact action opens the pricing-request form. No phone number is shown.
  var T = {
    ar: {
      title: 'طبيب',
      line: 'تواصل معنا لأسعار خاصة',
      desc: 'للأطباء: ملف طبي لكل مريض فيه التحاليل والقياسات والملاحظات، وزيارات بمواعيد، ومراجعة الخطة قبل ما تتفعّل. المريض لا يحتاج حسابًا.',
      contact: 'تواصل معنا',
      signup: 'أو ابدأ كطبيب',
      pickDesc: 'إدارة مرضاك وملف طبي لكل مريض. تواصل معنا لأسعار خاصة.'
    },
    en: {
      title: 'Doctor',
      line: 'Contact us for special pricing',
      desc: 'For doctors: a medical file for every patient with labs, measurements and notes, scheduled visits, and plan review before it goes live. Patients need no account.',
      contact: 'Contact us',
      signup: 'or start as a doctor',
      pickDesc: 'Manage your patients with a medical file for each one. Contact us for special pricing.'
    }
  };

  function lang() {
    var root = document.querySelector('.np-page');
    var dir = root ? root.getAttribute('dir') : (document.documentElement.getAttribute('dir') || '');
    if (dir === 'ltr') { return 'en'; }
    if (dir === 'rtl') { return 'ar'; }
    // Pages without a dir (the signup card, for one): use the language switch, then the page text.
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].textContent || '').trim();
      if (t === 'English') { return 'ar'; }
      if (t === '\u0627\u0644\u0639\u0631\u0628\u064a\u0629') { return 'en'; }
    }
    var sample = (document.body.innerText || '').slice(0, 400);
    return /[\u0600-\u06FF]/.test(sample) ? 'ar' : 'en';
  }

  // Same markup as the coach plan card, so it sits in the row as a peer.
  function cardHTML(l) {
    var t = T[l];
    var arrow = ARROW.replace('rotate-180', l === 'ar' ? 'rotate-180' : '');
    return '<div class="np-card flex flex-col p-8" data-np-doc="card" data-np-lang="' + l + '">'
      + '<div class="mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">' + STETH + '</div>'
      + '<h3 class="text-2xl font-bold">' + t.title + '</h3>'
      + '<p class="mt-1 text-lg font-semibold text-emerald-600">' + t.line + '</p>'
      + '<p class="mt-3 flex-1 text-[15px] leading-7 text-slate-500">' + t.desc + '</p>'
      + '<a href="' + CONTACT + '" class="mt-8 inline-flex items-center gap-2 self-start rounded-full bg-emerald-500 px-6 py-3 font-semibold text-white hover:bg-emerald-600">' + t.contact + arrow + '</a>'
      + '<a href="' + DOC + 'signup.php" class="mt-3 inline-flex items-center gap-1 self-start text-sm font-semibold text-emerald-600 hover:text-emerald-700">' + t.signup + '</a>'
      + '</div>';
  }

  // Third option in the signup plan picker, styled like its two buttons.
  function pickHTML(l) {
    var t = T[l];
    return '<a href="' + DOC + 'signup.php" data-np-doc="pick" data-np-lang="' + l + '" class="rounded-2xl border p-4 text-start transition-all border-slate-200 bg-white hover:border-emerald-300">'
      + '<span class="block text-sm font-bold text-slate-900">' + t.title + '</span>'
      + '<span class="block text-xs text-slate-500 mt-1">' + t.pickDesc + '</span>'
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
  // A grid counts when it is the two-card row, or when it already holds our card.
  function findCardGrid(l) {
    var ar = (l === 'ar');
    var grids = document.querySelectorAll('div.grid');
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i];
      if (g.querySelector(':scope > [data-np-doc="card"]')) { return g; }
      if (g.children.length !== 2 || !hasCardChild(g)) { continue; }
      var txt = g.textContent || '';
      var match = ar
        ? (txt.indexOf('فردي') !== -1 && txt.indexOf('مدرب') !== -1)
        : (txt.indexOf('Individual') !== -1 && txt.indexOf('Coach') !== -1);
      if (match) { return g; }
    }
    return null;
  }

  function injectCard(l) {
    var g = findCardGrid(l);
    if (!g) { return; }
    var el = g.querySelector(':scope > [data-np-doc="card"]');
    if (el) {
      if (el.getAttribute('data-np-lang') === l) { return; }
      el.parentNode.removeChild(el);
    }
    g.insertAdjacentHTML('beforeend', cardHTML(l));
    g.classList.add('np-doc3', 'np-doc3-card');
  }

  // The account-type picker on the signup page: two option BUTTONS inside one grid.
  function findPickGrid(l) {
    var ar = (l === 'ar');
    var first = ar ? 'فردي' : 'Individual';
    var second = ar ? 'مدرب' : 'Coach';
    var grids = document.querySelectorAll('div.grid');
    for (var i = 0; i < grids.length; i++) {
      var g = grids[i];
      if (g.querySelector(':scope > [data-np-doc="pick"]')) { return g; }
      if (g.children.length !== 2 || !hasButtonChild(g)) { continue; }
      var a = g.children[0], b = g.children[1];
      if ((starts(a, first) && starts(b, second)) || (starts(b, first) && starts(a, second))) { return g; }
    }
    return null;
  }

  function injectPick(l) {
    var g = findPickGrid(l);
    if (!g) { return; }
    var el = g.querySelector(':scope > [data-np-doc="pick"]');
    if (el) {
      if (el.getAttribute('data-np-lang') === l) { return; }
      el.parentNode.removeChild(el);
    }
    g.insertAdjacentHTML('beforeend', pickHTML(l));
    g.classList.add('np-doc3', 'np-doc3-pick');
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
    try {
      var l = lang();
      injectCard(l);
      injectPick(l);
    } catch (e) {}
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
