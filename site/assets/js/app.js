(function () {
  var hint = document.querySelector('.lang-hint');
  if (hint) {
    var key = 'bc-lang-hint-dismissed';
    var seen = false;
    try {
      seen = window.localStorage.getItem(key) === '1';
    } catch (e) {
      seen = true;
    }
    var prefersZh = /^zh/i.test(navigator.language || '');
    if (prefersZh && !seen) {
      hint.classList.add('on');
    }
    var close = hint.querySelector('button');
    if (close) {
      close.addEventListener('click', function () {
        hint.classList.remove('on');
        try {
          window.localStorage.setItem(key, '1');
        } catch (e) {
          /* storage blocked */
        }
      });
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      var id = link.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (target) {
        target.setAttribute('tabindex', '-1');
        setTimeout(function () {
          target.focus({ preventScroll: true });
        }, 300);
      }
    });
  });
})();
