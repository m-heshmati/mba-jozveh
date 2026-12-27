/* دکمه‌ی «گزارش اشتباه» در همه‌ی صفحه‌ها: پیام آماده می‌سازد (صفحه، بخش، جمله‌ی انتخاب‌شده، لینک) و خواننده خودش می‌فرستد. */
(function () {
  // راه ارتباطی عمومی؛ تا وقتی خالی است فقط «کپی» نشان داده می‌شود. مثال: telegram: 'username'
  var CONTACT = { telegram: '' };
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
    if (CONTACT.telegram) add('فرستادن در تلگرام', function () {
      window.open('https://t.me/' + CONTACT.telegram + '?text=' + encodeURIComponent(message()), '_blank', 'noopener');
      st.textContent = 'تلگرام باز شد؛ پیام را آن‌جا بفرست.';
    });
    add('کپی پیام', function () { copy(message()).then(function () {
      st.textContent = CONTACT.telegram ? 'کپی شد.' : 'کپی شد. حالا در گروه کلاس بفرست.'; }, function () { st.textContent = 'کپی نشد؛ متن را دستی بردار: ' + message(); }); }, CONTACT.telegram ? 'x' : '');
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
