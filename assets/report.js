/* دکمه‌ی «گزارش اشتباه» در همه‌ی صفحه‌ها: پیام آماده می‌سازد (صفحه، بخش، جمله‌ی انتخاب‌شده، لینک) و خواننده خودش می‌فرستد. */
(function () {
  // نام کاربری ربات گزارش (کدش در bot/)؛ اگر خالی باشد فقط «کپی» نشان داده می‌شود.
  var BOT = 'MBA_Jozveh_AssistantBot';
  var isSrc = /resources\.html/.test(location.pathname);
  var btn, box, sel = '', sec = null;
  function picked() { return String(window.getSelection ? getSelection() : '').replace(/\s+/g, ' ').trim().slice(0, 300); }
  // نزدیک‌ترین عنوانی که از بالای صفحه رد شده
  function section() {
    var hs = document.querySelectorAll('.md-content h2[id], .md-content h3[id]'), last = null;
    for (var i = 0; i < hs.length; i++) { if (hs[i].getBoundingClientRect().top < 160) last = hs[i]; }
    return last;
  }
  function pageTitle() { var h = document.querySelector('.md-content h1'); return h ? h.textContent.trim() : document.title; }
  function message() {
    var kind = box.querySelector('input[name=rk]:checked').value, note = box.querySelector('textarea').value.trim();
    var l = [kind === 'src' ? '📎 منبع برای جزوه‌های MBA' : '⚠️ گزارش اشتباه در جزوه‌های MBA', 'صفحه: ' + pageTitle()];
    if (sec) l.push('بخش: ' + sec.textContent.trim());
    if (sel && kind !== 'src') l.push('متن: «' + sel + '»');
    l.push((kind === 'src' ? 'منبع: ' : 'توضیح: ') + note);
    l.push(location.href.split('#')[0] + (sec ? '#' + sec.id : ''));
    return l.join('\n');
  }
  // جای صفحه برای ربات؛ تلگرام در start فقط ۶۴ حرف لاتین، عدد، _ و - می‌پذیرد
  function place() {
    var m = location.pathname.match(/(?:(decision|theory|marketing|strategic)\/)?([a-z0-9]+)\.html$/);
    var p = [box.querySelector('input[name=rk]:checked').value, m && m[1] || 'site', m ? m[2] : 'index'].join('-');
    var full = sec ? p + '-' + sec.id : p;
    return /^[\w-]{1,64}$/.test(full) ? full : p;
  }
  function copy(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t);
    var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select();
    var ok = document.execCommand('copy'); a.remove(); return ok ? Promise.resolve() : Promise.reject();
  }
  function close() { box.style.display = 'none'; btn.style.display = ''; btn.focus(); }
  function build() {
    box = document.createElement('div'); box.id = 'rp'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'گزارش اشتباه یا فرستادن منبع');
    box.innerHTML = '<header><b>گزارش اشتباه یا فرستادن منبع</b><button class="x" aria-label="بستن">✕</button></header><div class="in">' +
      '<label><input type="radio" name="rk" value="err" checked> اشتباه دیدم</label> <label><input type="radio" name="rk" value="src"> منبعی دارم</label>' +
      '<div class="where"></div><textarea rows="3" aria-label="توضیح"></textarea><div class="acts"></div><div class="st" role="status"></div></div>';
    document.body.appendChild(box);
    box.querySelector('.x').onclick = close;
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); e.stopPropagation(); });
    var st = box.querySelector('.st'), acts = box.querySelector('.acts');
    function add(label, fn, cls) { var b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.onclick = fn; acts.appendChild(b); }
    if (BOT) add('فرستادن با ربات تلگرام', function () {
      var q = place(), written = !!box.querySelector('textarea').value.trim() || !!sel;
      function go(copied) {
        // tg:// برنامه‌ی تلگرام را مستقیم باز می‌کند، حتی جایی که t.me باز نمی‌شود
        location.href = 'tg://resolve?domain=' + BOT + '&start=' + q;
        st.textContent = 'در تلگرام Start را بزن' + (!written ? ' و توضیح را بنویس. ' : copied ? '، بعد پیام را بچسبان (کپی شده) و بفرست. ' : '؛ پیام کپی نشد، توضیح را همان‌جا بنویس. ');
        var a = document.createElement('a'); a.href = 'https://t.me/' + BOT + '?start=' + q; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'تلگرام باز نشد؟';
        st.appendChild(a);
      }
      if (!written) return go(false);
      copy(message()).then(function () { go(true); }, function () { go(false); });
    });
    add('کپی پیام', function () { copy(message()).then(function () {
      st.textContent = BOT ? 'کپی شد.' : 'کپی شد. حالا در گروه کلاس بفرست.'; }, function () { st.textContent = 'کپی نشد؛ متن را دستی بردار: ' + message(); }); }, BOT ? 'x' : '');
    if (navigator.share) add('اشتراک‌گذاری', function () { navigator.share({ text: message() }).catch(function () {}); }, 'x');
    function kindChanged() { var src = box.querySelector('input[name=rk]:checked').value === 'src';
      box.querySelector('textarea').placeholder = src ? 'چه منبعی داری و مال کدام درس است؟' : 'چه چیزی اشتباه است و درستش چیست؟'; }
    [].forEach.call(box.querySelectorAll('input[name=rk]'), function (r) { r.onchange = kindChanged; });
    box.kindChanged = kindChanged;
  }
  function open(kind) {
    if (!box) build();
    sec = section();
    box.querySelector('input[value=' + kind + ']').checked = true; box.kindChanged();
    var w = box.querySelector('.where'); w.textContent = 'صفحه: ' + pageTitle() + (sec ? ' · بخش: ' + sec.textContent.trim() : '');
    if (sel) { var q = document.createElement('div'); q.textContent = '«' + sel + '»'; w.appendChild(q); }
    box.querySelector('.st').textContent = '';
    box.style.display = 'block'; btn.style.display = 'none'; box.querySelector('textarea').focus();
  }
  btn = document.createElement('button'); btn.id = 'rpb'; btn.type = 'button'; btn.textContent = isSrc ? '📎 فرستادن منبع' : '⚠️ گزارش اشتباه';
  // انتخاب متن با زدن دکمه پاک می‌شود؛ قبلش برش دار
  btn.addEventListener('pointerdown', function () { sel = picked(); });
  btn.addEventListener('click', function (e) { if (e.detail === 0) sel = picked(); open(isSrc ? 'src' : 'err'); });
  document.body.appendChild(btn);
})();
