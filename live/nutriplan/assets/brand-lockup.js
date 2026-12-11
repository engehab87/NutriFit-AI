/* nutriplaneg - swaps the text wordmark in the header for the logo lockup.
   The React bundle renders <span class="np-brand">nutriplaneg</span>; we keep
   that text node untouched (React owns it) and paint the lockup on top of it. */
(function () {
  var BASE = '/nutriplan/assets/';
  var LOCKUP = 'logo-horizontal.svg';

  function apply() {
    var els = document.querySelectorAll('.np-brand');
    if (!els.length) return;
    var src = BASE + LOCKUP;
    var h = window.innerWidth < 640 ? 24 : 30;
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-lockup') !== '1') {
        el.setAttribute('data-lockup', '1');
        el.setAttribute('aria-label', 'nutriplaneg');
        el.style.fontSize = '0';
        el.style.lineHeight = '0';
        el.style.display = 'inline-flex';
        el.style.alignItems = 'center';
      }
      var img = el.querySelector('img.np-lockup');
      if (!img) {
        img = document.createElement('img');
        img.className = 'np-lockup';
        img.alt = '';
        img.decoding = 'async';
        img.style.display = 'block';
        img.style.width = 'auto';
        el.appendChild(img);
      }
      if (img.getAttribute('src') !== src) img.src = src;
      if (img.style.height !== h + 'px') img.style.height = h + 'px';
    }
  }

  var timer = null;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = null; apply(); }, 80);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
  window.addEventListener('load', apply);
  window.addEventListener('resize', schedule);
  try {
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(apply, 1200);
})();
