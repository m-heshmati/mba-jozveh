/* شمارنده‌ی بازدید (GoatCounter): یک تصویر نامرئی با نشانی و عنوان صفحه می‌خواهد؛ بدون کوکی.
   اگر باز نشود یا کند باشد، صفحه منتظرش نمی‌ماند. */
(function () {
  var HOST = 'm-heshmati.github.io', URL = 'https://m-heshmati.goatcounter.com/count';
  // نسخه‌ی آزمایشی روی کامپیوتر خودمان و مرورگرهای خودکار شمرده نمی‌شوند
  if (location.hostname !== HOST || navigator.webdriver) return;
  function send() {
    var ref = document.referrer.indexOf(location.origin) === 0 ? '' : document.referrer;
    var q = {
      p: location.pathname.replace(/^\/mba-jozveh/, '').replace(/index\.html$/, '') || '/',
      t: document.title, r: ref, s: screen.width + ',' + screen.height + ',' + (window.devicePixelRatio || 1),
      rnd: Math.random().toString(36).slice(2, 8)
    };
    new Image().src = URL + '?' + Object.keys(q).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&');
  }
  // تبی که در پس‌زمینه باز شده، وقتی دیده شد شمرده می‌شود
  if (document.visibilityState !== 'hidden') return send();
  document.addEventListener('visibilitychange', function f() {
    if (document.visibilityState === 'hidden') return;
    document.removeEventListener('visibilitychange', f); send();
  });
})();
