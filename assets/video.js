/* پخش ویدیوی کلاس از روی کامپیوتر خود خواننده. هیچ فایلی آپلود نمی‌شود. */
(function () {
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(n) { return String(n).replace(/\d/g, function (d) { return FA[d]; }); }
  function latin(f) { return f.replace(/[۰-۹]/g, function (d) { return FA.indexOf(d); }); }
  function hms(t) { var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
    return fa((h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0')); }
  // الگوی پیدا کردن فایل هر جلسه در پوشه‌ی ویدیوها
  var COURSES = {
    decision: { name: 'تصمیم‌گیری برای مدیران', match: function (s, f) {
      f = latin(f).toLowerCase();
      if (new RegExp('جلسه\\s*0?' + s + '(?!\\d)').test(f)) return true;
      if (s === 1) return /dm\s*1-1\b/.test(f);
      return new RegExp('dm\\s*' + s + '(?![\\d-])').test(f);
    } },
    theory: { name: 'نظریه‌های سازمان و مدیریت', match: function (s, f) {
      // جلسه‌ی ۷ در سامانه نیست؛ از جلسه‌ی ۸ به بعد شماره‌ی فایل با شماره‌ی جلسه یکی است
      var n = s >= 8 ? s : s - 1, g = latin(f);
      return new RegExp('_' + n + '\\.[a-z0-9]+$', 'i').test(g) || new RegExp('جلسه\\s*0?' + s + '(?!\\d)').test(g);
    } },
    marketing: { name: 'مدیریت بازاریابی', match: function (s, f) {
      var g = latin(f);
      var day = { 2: '1405-08-12', 3: '1405-08-19', 4: '1405-08-26', 5: '1405-09-03', 6: '1405-09-10' }[s];
      return new RegExp('جلسه\\s*0?' + s + '(?!\\d)').test(g) || !!day && g.indexOf(day) >= 0 || new RegExp('_' + (s - 1) + '\\.[a-z0-9]+$', 'i').test(g);
    } },
    strategic: { name: 'مدیریت استراتژیک', match: function (s, f) {
      var g = latin(f);
      return new RegExp('_' + (s - 1) + '\\.[a-z0-9]+$', 'i').test(f) || new RegExp('جلسه\\s*0?' + s + '(?!\\d)').test(g);
    } }
  };
  // مدت ویدیوی هر جلسه به ثانیه؛ فایل را با هر اسمی از روی همین پیدا می‌کنیم (tools/video_info.json)
  var DUR = {"decision": {"1": 4871.86, "2": 4977.001, "3": 4992.548, "4": 4706.72, "5": 4609.485, "6": 4274.892, "7": 4453.532, "8": 4462.173}, "theory": {"1": 9378.923, "2": 7226.11, "3": 11727.689, "4": 5244.72, "5": 5046.735, "6": 3468.157, "7": 415.422, "8": 9942.798}, "marketing": {"1": 5235.704, "2": 6668.064, "3": 6711.985, "4": 7198.392, "5": 5349.673, "6": 4362.282, "7": 3215.751, "8": 4943.329, "9": 6743.736}, "strategic": {"1": 6358.204, "2": 6069.235, "3": 6094.439, "4": 6541.548, "5": 6403.595, "6": 5749.001, "7": 6392.751}};
  var BASE = document.currentScript ? new URL('../', document.currentScript.src).href : './';
  function near(a, b) { return a != null && b != null && Math.abs(a - b) < 3; }
  // این مدت مال کدام جلسه است؟ -> 'course|session' یا null
  function whose(d) {
    for (var c in DUR) for (var s in DUR[c]) if (near(d, DUR[c][s])) return c + '|' + s;
    return null;
  }
  // مدت یک فایل ویدیو (بدون پخش)؛ اگر خوانده نشد null
  function duration(file) {
    return new Promise(function (ok) {
      var v = document.createElement('video'), u = URL.createObjectURL(file), t;
      function done(d) { clearTimeout(t); v.onloadedmetadata = v.onerror = null; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); ok(d); }
      t = setTimeout(function () { done(null); }, 8000);
      v.preload = 'metadata'; v.muted = true;
      v.onloadedmetadata = function () { done(isFinite(v.duration) ? v.duration : null); };
      v.onerror = function () { done(null); };
      v.src = u;
    });
  }
  function sessionName(k) { var p = k.split('|'); return 'جلسه‌ی ' + fa(p[1]) + ' ' + COURSES[p[0]].name; }
  var files = {};          // course|session -> File (در همین بازدید)
  var DB = 'jozveh-video', ST = 'dirs';
  function idb() { return new Promise(function (ok, no) { var r = indexedDB.open(DB, 1);
    r.onupgradeneeded = function () { r.result.createObjectStore(ST); };
    r.onsuccess = function () { ok(r.result); }; r.onerror = no; }); }
  function getDir(c) { return idb().then(function (db) { return new Promise(function (ok) {
    var q = db.transaction(ST).objectStore(ST).get(c); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function putDir(c, h) { return idb().then(function (db) { db.transaction(ST, 'readwrite').objectStore(ST).put(h, c); }).catch(function () {}); }
  var box, vid, cur;
  function panel() {
    if (box) { box.style.display = 'block'; return; }
    box = document.createElement('div'); box.id = 'vp';
    box.innerHTML = '<header><span id="vpt"></span><span><button class="x" id="vpo" title="انتخاب فایل دیگری برای این جلسه">فایل دیگر</button><button class="x" id="vpx" aria-label="بستن">✕</button></span></header><div id="vpb"></div>';
    document.body.appendChild(box);
    box.querySelector('#vpx').onclick = function () { if (vid) vid.pause(); box.style.display = 'none'; };
    box.querySelector('#vpo').onclick = other;
  }
  function body(html) { panel(); var b = box.querySelector('#vpb'); b.innerHTML = html; vid = null; return b; }
  function title(t) { panel(); box.querySelector('#vpt').textContent = t; }
  function play(file) {
    var b = body('<video controls playsinline></video>'); vid = b.querySelector('video');
    vid.src = URL.createObjectURL(file);
    vid.addEventListener('loadedmetadata', function () { vid.currentTime = cur.t; vid.play().catch(function () {}); }, { once: true });
    vid.addEventListener('error', function () { body('<div class="msg">مرورگر نتوانست این فایل را پخش کند. با Chrome یا Edge امتحان کن، یا فایل را با برنامه‌ی ویدیو باز کن و برو به دقیقه‌ی <b>' + hms(cur.t) + '</b>.</div>'); });
  }
  function key() { return cur.c + '|' + cur.s; }
  function guide(t) { return '<a href="' + BASE + 'guide.html" style="color:#9cc2ff">' + t + '</a>'; }
  function useFile(k, f) { files[k] = f; if (k === key()) play(f); }
  // یک یا چند فایل؛ هر کدام از روی مدت (و اگر نشد، اسم) به جلسه‌ی خودش وصل می‌شود
  function pickFile() {
    var k = key(), c = cur.c, s = cur.s;
    var i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'video/*,.mp4,.mkv,.webm';
    i.onchange = function () {
      var list = [].slice.call(i.files); if (!list.length) return;
      body('<div class="msg">دارم فایل‌ها را نگاه می‌کنم…</div>');
      Promise.all(list.map(duration)).then(function (ds) {
        var owner = ds.map(whose);
        owner.forEach(function (o, n) { if (o) files[o] = list[n]; });
        if (key() !== k) return;
        if (files[k] && owner.indexOf(k) >= 0) return play(files[k]);
        var left = list.filter(function (f, n) { return !owner[n]; });
        var hit = left.length === 1 && list.length === 1 ? left[0] : left.filter(function (f) { return COURSES[c].match(s, f.name); })[0];
        if (hit) return useFile(k, hit);
        if (list.length === 1) {
          var b = body('<div class="msg">این فایل به <b>' + sessionName(owner[0]) + '</b> می‌خورد، نه جلسه‌ای که خواستی.</div><div style="padding:0 10px 10px"><button id="vpa">فایل دیگری انتخاب می‌کنم</button><button id="vpb2" class="x">همین را پخش کن</button></div>');
          b.querySelector('#vpa').onclick = pickFile;
          b.querySelector('#vpb2').onclick = function () { useFile(k, list[0]); };
          return;
        }
        ask('بین این فایل‌ها، ویدیوی این جلسه نبود.');
      });
    };
    i.click();
  }
  // ویدیوهای پوشه و زیرپوشه‌هایش (تا دو سطح)
  function listDir(h, depth) {
    depth = depth || 0;
    var out = [], subs = [], it = h.values();
    function step() { return it.next().then(function (r) {
      if (r.done) return subs.reduce(function (p, d) { return p.then(function () { return listDir(d, depth + 1); }).then(function (l) { out = out.concat(l); }, function () {}); }, Promise.resolve()).then(function () { return out; });
      if (r.value.kind === 'file' && /\.(mp4|mkv|webm|m4v)$/i.test(r.value.name)) out.push(r.value);
      else if (r.value.kind === 'directory' && depth < 2) subs.push(r.value);
      return step(); }); }
    return step();
  }
  // اول اسم‌های آشنا، بعد بقیه؛ هر کدام مدتش درست بود همان است
  function findSession(list, c, s) {
    var want = DUR[c] && DUR[c][s], named = list.filter(function (e) { return COURSES[c].match(s, e.name); });
    if (!want) return Promise.resolve(named[0]);
    var order = named.concat(list.filter(function (e) { return named.indexOf(e) < 0; })), spare = [];
    function step(n) {
      if (n >= order.length) return Promise.resolve(spare.length === 1 ? spare[0] : null);
      return order[n].getFile().then(duration, function () { return null; }).then(function (d) {
        if (near(d, want)) return order[n];
        // اسمش می‌خورد و مدتش مال جلسه‌ی دیگری نیست (مثلاً نسخه‌ی کوتاه‌شده)
        if (n < named.length && !whose(d)) spare.push(order[n]);
        return step(n + 1);
      });
    }
    return step(0);
  }
  function remember(k, name) { try { localStorage.setItem('vmap:' + k, name); } catch (e) {} }
  function recall(k) { try { return localStorage.getItem('vmap:' + k); } catch (e) { return null; } }
  function chooseFrom(list, msg) {
    var k = key();
    var b = body('<div class="msg">' + msg + '</div><div class="files"></div><div style="padding:0 10px 10px"><button id="vpd2">📁 پوشه‌ی دیگر</button></div><div class="msg">' + guide('راهنمای ویدیو') + '</div>');
    b.querySelector('#vpd2').onclick = chooseDir;
    var fl = b.querySelector('.files');
    list.forEach(function (e) { var bt = document.createElement('button'); bt.textContent = e.name;
      bt.onclick = function () { remember(k, e.name); e.getFile().then(function (f) { useFile(k, f); }); }; fl.appendChild(bt); });
  }
  function fromDir(h) {
    var k = key(), c = cur.c, s = cur.s;
    return listDir(h).then(function (list) {
      if (key() !== k) return;
      if (!list.length) return chooseFrom(list, 'در این پوشه ویدیویی نبود.');
      var saved = recall(k), old = saved && list.filter(function (e) { return e.name === saved; })[0];
      if (!old) body('<div class="msg">دارم ویدیوی این جلسه را در پوشه پیدا می‌کنم…</div>');
      return (old ? Promise.resolve(old) : findSession(list, c, s)).then(function (hit) {
        if (hit) { remember(k, hit.name); return hit.getFile().then(function (f) { useFile(k, f); }); }
        if (key() === k) chooseFrom(list, 'فایل جلسه‌ی ' + fa(s) + ' را خودم پیدا نکردم. اگر این‌جاست انتخابش کن (فقط یک بار می‌پرسم):');
      });
    });
  }
  // «فایل دیگر»: انتخاب قبلی این جلسه را فراموش کن و دوباره بپرس
  function other() {
    delete files[key()]; try { localStorage.removeItem('vmap:' + key()); } catch (e) {}
    if (!('showDirectoryPicker' in window)) return ask();
    getDir(cur.c).then(function (h) {
      if (!h) return ask();
      return h.requestPermission({ mode: 'read' }).then(function (p) { return p === 'granted' ? listDir(h).then(function (l) { chooseFrom(l, 'کدام فایل مال جلسه‌ی ' + fa(cur.s) + ' است؟'); }) : ask(); });
    }).catch(function () { ask(); });
  }
  function chooseDir() {
    window.showDirectoryPicker({ id: 'jz-' + cur.c, mode: 'read' }).then(function (h) { putDir(cur.c, h); return fromDir(h); }).catch(function (e) { if (!e || e.name !== 'AbortError') ask('این پوشه باز نشد.'); });
  }
  function ask(note) {
    var hasDir = 'showDirectoryPicker' in window;
    var b = body('<div class="msg">' + (typeof note === 'string' ? '<b>' + note + '</b><br>' : '') + 'ویدیوها روی سایت نیستند (خیلی حجیم‌اند). ویدیو از <b>دستگاه خودت</b> پخش می‌شود و هیچ چیزی آپلود نمی‌شود.<br>' +
      (hasDir ? 'یک بار <b>پوشه‌ی ویدیوهای این درس</b> را انتخاب کن؛ از این به بعد هر ▶ خودش جلسه‌ی درست را از همان دقیقه پخش می‌کند.' : 'فایل ویدیوی <b>جلسه‌ی ' + fa(cur.s) + '</b> را انتخاب کن. می‌توانی چند جلسه را با هم انتخاب کنی.') +
      ' ' + guide('راهنمای کامل') + '</div><div style="padding:0 10px 10px">' + (hasDir ? '<button id="vpd">📁 انتخاب پوشه‌ی ویدیوها</button>' : '') + '<button id="vpf">🎬 انتخاب فایل</button></div>');
    if (hasDir) b.querySelector('#vpd').onclick = chooseDir;
    b.querySelector('#vpf').onclick = pickFile;
  }
  function open(c, s, t) {
    cur = { c: c, s: s, t: t };
    title('جلسه‌ی ' + fa(s) + ' · از ' + hms(t));
    var f = files[key()]; if (f) return play(f);
    if (!('showDirectoryPicker' in window)) return ask();
    getDir(c).then(function (h) {
      if (!h) return ask();
      return h.queryPermission({ mode: 'read' }).then(function (p) {
        if (p === 'granted') return fromDir(h);
        return h.requestPermission({ mode: 'read' }).then(function (p2) { return p2 === 'granted' ? fromDir(h) : ask(); });
      });
    }).catch(function () { ask(); });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.ts'); if (!a) return;
    e.preventDefault(); open(a.dataset.c, +a.dataset.s, +a.dataset.t);
  });
})();
