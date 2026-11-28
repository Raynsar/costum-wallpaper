/* Pegboard Wallpaper — logika widget
   - Data disimpan di localStorage (key: STORE_KEY), tetap ada habis restart.
   - Jam & pomodoro di-update sekali per detik, dan berhenti total saat
     wallpaper ga keliatan (tab hidden / Lively pause).
   - Tambah ?demo di URL buat lihat contoh data tanpa nyimpen apa pun. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var DEMO = /[?&]demo\b/.test(location.search);

  /* ================= tanggal ================= */
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
    'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function today() { return ymd(new Date()); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function dayOfYear(d) { return Math.round((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1; }
  function isoWeek(d) {
    var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    var day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - y0) / 864e5 + 1) / 7);
  }

  /* ================= penyimpanan =================
     Struktur data (schema 1):
     {
       schema: 1,
       events: [{                 // jadwal; bentuknya sengaja mirip Google Calendar
         id, title,               //   title  <-> summary
         date: 'YYYY-MM-DD',      //   date   <-> start.date / tanggal dari start.dateTime
         start: 'HH:MM' | null,   //   null = seharian (allDay)
         end:   'HH:MM' | null,
         allDay: bool,
         source: 'local' | 'google',
         externalId: null | string,  // id event di Google, buat sinkron nanti
         updatedAt: ISO string
       }],
       todos: [{ id, text, date: 'YYYY-MM-DD', done, doneOn: 'YYYY-MM-DD' | null, createdAt }],
       notes: [{ id, text }, { id, text }],
       terminal: { host, status, quote },
       pomodoro: { preset, log: { 'YYYY-MM-DD': { sessions, minutes } }, run },
       polaroid: { image: dataURL JPEG | null, file: 'photos/x.jpg' | null, livelyFile, caption }
     } */
  var STORE_KEY = 'pegboard-wallpaper';
  var SCHEMA = 1;

  function defaults() {
    return {
      schema: SCHEMA,
      events: [],
      todos: [],
      notes: [{ id: 'note1', text: '' }, { id: 'note2', text: '' }],
      terminal: {
        host: 'dev@desk',
        status: 'fokus: kerjain yang paling penting dulu',
        quote: 'klik di sini, tulis quote versi lo sendiri.'
      },
      pomodoro: { preset: 0, log: {}, run: null },
      polaroid: { image: null, file: null, livelyFile: null, caption: 'ship it' }
    };
  }

  function migrate(d) {
    var base = defaults();
    var out = Object.assign({}, base, d);
    out.terminal = Object.assign({}, base.terminal, d.terminal || {});
    out.pomodoro = Object.assign({}, base.pomodoro, d.pomodoro || {});
    out.polaroid = Object.assign({}, base.polaroid, d.polaroid || {});
    if (!Array.isArray(out.events)) out.events = [];
    if (!Array.isArray(out.todos)) out.todos = [];
    if (!Array.isArray(out.notes) || out.notes.length < 2) out.notes = base.notes;
    out.schema = SCHEMA;
    return out;
  }

  function load() {
    if (DEMO) return demoData();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      return raw ? migrate(JSON.parse(raw)) : defaults();
    } catch (e) { return defaults(); }
  }

  var saveTimer = null;
  function saveNow() {
    if (DEMO) return;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage penuh/diblok */ }
  }
  function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 250); }

  function cleanup() {
    var cutoff = addDays(today(), -30);
    data.todos = data.todos.filter(function (t) { return !(t.done && t.doneOn && t.doneOn < cutoff); });
    var logCut = addDays(today(), -60);
    Object.keys(data.pomodoro.log).forEach(function (k) { if (k < logCut) delete data.pomodoro.log[k]; });
  }

  var data = load();
  cleanup();

  /* ================= filter ketikan dobel =================
     Di Lively mode input "Keyboard", tiap tombol bisa nyampe dua kali
     (diteruskan Lively + diterima langsung jendela WebView), jadi "a" jadi "aa".
     Duplikatnya datang cuma selang beberapa ms; jari manusia ga mungkin nekan
     tombol yang sama secepat itu, dan tahan-tombol (auto-repeat) dikecualikan. */
  var DUP_MS = 30;
  var lastKey = { k: '', t: -1e9 }, lastInput = { k: '', t: -1e9 };
  window.addEventListener('keydown', function (e) {
    if (e.isComposing || e.repeat) return;
    // bandingin e.key aja: event terusan Lively bisa bawa e.code yang beda/kosong
    var now = performance.now(), k = e.key;
    if (k === lastKey.k && now - lastKey.t < DUP_MS) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    lastKey = { k: k, t: now };
  }, true);
  // lapis kedua: kalau duplikatnya lolos sebagai aksi edit (ketik, hapus, enter, undo)
  window.addEventListener('beforeinput', function (e) {
    if (e.isComposing || e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') return;
    var now = performance.now(), k = e.inputType + '|' + (e.data || '');
    if (k === lastInput.k && now - lastInput.t < DUP_MS) {
      e.preventDefault();
      return;
    }
    lastInput = { k: k, t: now };
  }, true);

  /* Akses data jadwal lewat sini aja, biar nanti sinkron Google Calendar
     cukup nambah adapter yang manggil Events.upsert() tanpa ngubah UI. */
  var Events = {
    forDate: function (date) {
      return data.events.filter(function (e) { return e.date === date; })
        .sort(function (a, b) { return (a.start || '').localeCompare(b.start || ''); });
    },
    add: function (o) {
      data.events.push({
        id: uid(), title: o.title, date: o.date, start: o.start || null, end: o.end || null,
        allDay: !o.start, source: 'local', externalId: null, updatedAt: new Date().toISOString()
      });
      save();
    },
    upsert: function (ev) {
      var i = data.events.findIndex(function (e) { return ev.externalId && e.externalId === ev.externalId; });
      ev.updatedAt = new Date().toISOString();
      if (i >= 0) data.events[i] = Object.assign(data.events[i], ev);
      else data.events.push(Object.assign({ id: uid() }, ev));
      save();
    },
    remove: function (id) {
      data.events = data.events.filter(function (e) { return e.id !== id; });
      save();
    }
  };

  /* ================= jam ================= */
  var lastDay = today();
  function renderClock(now) {
    $('#clockHM').textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
    $('#clockS').textContent = ':' + pad(now.getSeconds());
    $('#clockDay').textContent = HARI[now.getDay()];
    $('#clockDate').textContent = now.getDate() + ' ' + BULAN[now.getMonth()] + ' ' + now.getFullYear();
    $('#clockSub').textContent = 'minggu ke-' + isoWeek(now) + ' · hari ke-' + dayOfYear(now);

    var t = ymd(now);
    if (t !== lastDay) {           // ganti hari: segarkan semua yang bergantung tanggal
      if (selected === lastDay) selected = t;
      view = new Date(now.getFullYear(), now.getMonth(), 1);
      lastDay = t;
      renderCalendar(); renderTodos(); renderPomo(); renderTerminal();
    }
  }

  /* ================= kalender + jadwal ================= */
  var view = new Date(); view.setDate(1);
  var selected = today();

  function renderCalendar() {
    var t = today();
    $('#calTitle').textContent = BULAN[view.getMonth()] + ' ' + view.getFullYear();
    var first = new Date(view.getFullYear(), view.getMonth(), 1);
    var start = new Date(first);
    start.setDate(1 - ((first.getDay() + 6) % 7));   // minggu mulai Senin
    var marked = {};
    data.events.forEach(function (e) { marked[e.date] = true; });

    var grid = $('#calGrid');
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 42; i++) {
      var d = new Date(start); d.setDate(start.getDate() + i);
      var key = ymd(d);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'day';
      b.textContent = d.getDate();
      b.dataset.date = key;
      if (d.getMonth() !== view.getMonth()) b.classList.add('out');
      if (key === t) b.classList.add('today');
      if (key === selected) b.classList.add('sel');
      if (marked[key]) b.classList.add('has');
      frag.appendChild(b);
    }
    grid.textContent = '';
    grid.appendChild(frag);
    renderAgenda();
  }

  function renderAgenda() {
    var d = parseYmd(selected);
    var label = HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3);
    $('#agendaDate').textContent = selected === today() ? label + ' · hari ini' : label;

    var list = $('#agendaList');
    list.textContent = '';
    var items = Events.forDate(selected);
    if (!items.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'kosong. tambah agenda di bawah.';
      list.appendChild(li);
      return;
    }
    items.forEach(function (e) {
      var li = document.createElement('li');
      li.className = 'agenda-item';
      var tm = document.createElement('span'); tm.className = 't'; tm.textContent = e.start || 'seharian';
      var tt = document.createElement('span'); tt.textContent = e.title;
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'icon-btn'; del.textContent = '×';
      del.dataset.id = e.id; del.setAttribute('aria-label', 'Hapus agenda');
      li.append(tm, tt, del);
      list.appendChild(li);
    });
  }

  $('#calGrid').addEventListener('click', function (ev) {
    var b = ev.target.closest('.day');
    if (!b) return;
    selected = b.dataset.date;
    var d = parseYmd(selected);
    if (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear()) {
      view = new Date(d.getFullYear(), d.getMonth(), 1);
    }
    renderCalendar();
  });
  $('#calPrev').addEventListener('click', function () { view.setMonth(view.getMonth() - 1); renderCalendar(); });
  $('#calNext').addEventListener('click', function () { view.setMonth(view.getMonth() + 1); renderCalendar(); });
  $('#calToday').addEventListener('click', function () {
    var n = new Date(); view = new Date(n.getFullYear(), n.getMonth(), 1); selected = today(); renderCalendar();
  });
  $('#agendaList').addEventListener('click', function (ev) {
    var b = ev.target.closest('.icon-btn');
    if (b) { Events.remove(b.dataset.id); renderCalendar(); }
  });
  $('#agendaForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var title = $('#agendaTitle').value.trim();
    if (!title) { $('#agendaTitle').focus(); return; }
    Events.add({ title: title, date: selected, start: $('#agendaTime').value || null });
    $('#agendaTitle').value = '';
    $('#agendaTime').value = '';
    renderCalendar();
  });

  /* ================= to-do ================= */
  function visibleTodos() {
    var t = today();
    return data.todos.filter(function (x) {
      return x.date === t || (x.date < t && (!x.done || x.doneOn === t));   // yang belum beres kebawa ke hari ini
    });
  }

  function renderTodos() {
    var d = new Date();
    $('#todoDate').textContent = d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3);
    var t = today();
    var list = $('#todoList');
    list.textContent = '';
    var items = visibleTodos();
    if (!items.length) {
      var li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'belum ada tugas buat hari ini.';
      list.appendChild(li);
    }
    items.forEach(function (x) {
      var li = document.createElement('li');
      li.className = 'todo-item' + (x.done ? ' done' : '');
      li.dataset.id = x.id;
      var chk = document.createElement('button');
      chk.type = 'button'; chk.className = 'check';
      chk.setAttribute('aria-label', x.done ? 'Tandai belum selesai' : 'Tandai selesai');
      chk.innerHTML = '<svg viewBox="0 0 12 12"><path d="M2 6.5 L5 9 L10 3"/></svg>';
      var tx = document.createElement('span'); tx.className = 'text'; tx.textContent = x.text;
      tx.title = 'klik dua kali buat edit';
      li.append(chk, tx);
      if (x.date < t) {
        var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = 'tertunda';
        li.appendChild(tag);
      }
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'icon-btn'; del.textContent = '×';
      del.setAttribute('aria-label', 'Hapus tugas');
      li.appendChild(del);
      list.appendChild(li);
    });
    renderProgress();
    renderTerminal();
  }

  function findTodo(id) { return data.todos.find(function (x) { return x.id === id; }); }

  $('#todoList').addEventListener('click', function (ev) {
    var li = ev.target.closest('.todo-item');
    if (!li) return;
    var item = findTodo(li.dataset.id);
    if (!item) return;
    if (ev.target.closest('.check')) {
      item.done = !item.done;
      item.doneOn = item.done ? today() : null;
      save(); renderTodos();
    } else if (ev.target.closest('.icon-btn')) {
      data.todos = data.todos.filter(function (x) { return x !== item; });
      save(); renderTodos();
    }
  });
  $('#todoList').addEventListener('dblclick', function (ev) {
    var tx = ev.target.closest('.text');
    if (!tx) return;
    var item = findTodo(tx.parentNode.dataset.id);
    bindEditOnce(tx, function () { return item.text; }, function (v) { item.text = v; save(); }, renderTodos);
  });
  $('#todoForm').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var v = $('#todoInput').value.trim();
    if (!v) return;
    data.todos.push({ id: uid(), text: v, date: today(), done: false, doneOn: null, createdAt: new Date().toISOString() });
    $('#todoInput').value = '';
    save(); renderTodos();
    var l = $('#todoList'); l.scrollTop = l.scrollHeight;
  });

  /* ================= progres ================= */
  function sessionsToday() { return data.pomodoro.log[today()] || { sessions: 0, minutes: 0 }; }

  function renderProgress() {
    var list = visibleTodos();
    var done = list.filter(function (x) { return x.done; }).length;
    var total = list.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    $('#progCount').textContent = done + '/' + total;
    $('#progPct').textContent = pct + '%';
    $('#progBar').style.width = pct + '%';
    var msg;
    if (!total) msg = 'belum ada tugas. tambahin satu dulu.';
    else if (done === 0) msg = 'mulai dari yang paling kecil.';
    else if (pct < 50) msg = 'udah jalan, lanjut pelan-pelan.';
    else if (pct < 100) msg = 'dikit lagi.';
    else msg = 'beres semua. istirahat dulu.';
    $('#progMsg').textContent = msg;
    var s = sessionsToday();
    $('#progFoot').textContent = 'fokus · ' + s.sessions + ' sesi · ' + s.minutes + ' menit';
  }

  /* ================= pomodoro ================= */
  var PRESETS = [[25, 5], [50, 10], [15, 3]];
  var pomo = { mode: 'focus', remaining: 0, endsAt: null };

  function dur(mode) { return PRESETS[data.pomodoro.preset % PRESETS.length][mode === 'focus' ? 0 : 1] * 60000; }
  function persistPomo() { data.pomodoro.run = { mode: pomo.mode, endsAt: pomo.endsAt, remaining: pomo.remaining }; save(); }

  (function initPomo() {
    var r = data.pomodoro.run;
    pomo.mode = (r && r.mode) || 'focus';
    if (r && r.endsAt) pomo.endsAt = r.endsAt;
    else pomo.remaining = (r && r.remaining > 0) ? r.remaining : dur(pomo.mode);
  })();

  function remainingNow(now) { return pomo.endsAt ? Math.max(0, pomo.endsAt - now) : pomo.remaining; }

  function completePomo() {
    if (pomo.mode === 'focus') {
      var t = today();
      var s = data.pomodoro.log[t] || { sessions: 0, minutes: 0 };
      s.sessions += 1;
      s.minutes += PRESETS[data.pomodoro.preset % PRESETS.length][0];
      data.pomodoro.log[t] = s;
    }
    pomo.mode = pomo.mode === 'focus' ? 'break' : 'focus';
    pomo.endsAt = null;
    pomo.remaining = dur(pomo.mode);
    persistPomo();
    ding();
    renderProgress(); renderTerminal();
  }

  function tickPomo(now) {
    if (pomo.endsAt && pomo.endsAt <= now) completePomo();
    renderPomo(now);
  }

  function renderPomo(now) {
    now = now || Date.now();
    var rem = remainingNow(now);
    var secs = Math.ceil(rem / 1000);
    $('#pomoTime').textContent = pad(Math.floor(secs / 60)) + ':' + pad(secs % 60);
    var running = !!pomo.endsAt;
    var card = $('#pomodoro');
    card.classList.toggle('running', running);
    $('#pomoMode').textContent = pomo.mode === 'focus' ? 'fokus' : 'istirahat';
    $('#pomoMode').classList.toggle('on', running);
    var p = PRESETS[data.pomodoro.preset % PRESETS.length];
    $('#pomoPreset').textContent = p[0] + '/' + p[1];
    $('#pomoStart').textContent = running ? 'jeda' : (rem < dur(pomo.mode) ? 'lanjut' : 'mulai');
    $('#pomoLine').style.width = (100 - rem / dur(pomo.mode) * 100) + '%';
    var n = sessionsToday().sessions;
    $('#pomoCount').textContent = n;
    var dots = $('#pomoDots');
    if (dots.dataset.n !== String(n)) {
      dots.dataset.n = n;
      dots.textContent = '';
      for (var i = 0; i < 8; i++) {
        var dot = document.createElement('i');
        if (i < n) dot.className = 'on';
        dots.appendChild(dot);
      }
    }
  }

  $('#pomoStart').addEventListener('click', function () {
    var now = Date.now();
    if (pomo.endsAt) { pomo.remaining = remainingNow(now); pomo.endsAt = null; }
    else { pomo.endsAt = now + pomo.remaining; }
    persistPomo(); renderPomo(now);
  });
  $('#pomoReset').addEventListener('click', function () {
    pomo.endsAt = null; pomo.remaining = dur(pomo.mode); persistPomo(); renderPomo();
  });
  $('#pomoSkip').addEventListener('click', function () {
    pomo.mode = pomo.mode === 'focus' ? 'break' : 'focus';
    pomo.endsAt = null; pomo.remaining = dur(pomo.mode); persistPomo(); renderPomo();
  });
  $('#pomoPreset').addEventListener('click', function () {
    if (pomo.endsAt) return;   // ga bisa ganti durasi pas lagi jalan
    data.pomodoro.preset = (data.pomodoro.preset + 1) % PRESETS.length;
    pomo.remaining = dur(pomo.mode); persistPomo(); renderPomo();
  });

  function ding() {
    var card = $('#pomodoro');
    card.classList.add('ding');
    setTimeout(function () { card.classList.remove('ding'); }, 1500);
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      var ctx = new Ctx();
      [0, 0.22].forEach(function (t) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
        o.connect(g).connect(ctx.destination);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
      });
      setTimeout(function () { ctx.close(); }, 800);
    } catch (e) { /* audio ga tersedia, cukup kilat di kartu */ }
  }

  /* ================= sticky note ================= */
  Array.prototype.forEach.call(document.querySelectorAll('textarea[data-note]'), function (ta) {
    var i = Number(ta.dataset.note);
    ta.value = data.notes[i].text || '';
    ta.addEventListener('input', function () { data.notes[i].text = ta.value; save(); });
  });

  /* ================= terminal ================= */
  function bindEditOnce(el, get, set, after) {
    el.contentEditable = 'plaintext-only';
    el.spellcheck = false;
    el.focus();
    var r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
    var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    function key(e) {
      if (e.key === 'Enter') { e.preventDefault(); el.blur(); }
      if (e.key === 'Escape') { el.textContent = get(); el.blur(); }
    }
    function done() {
      el.removeEventListener('keydown', key);
      el.removeEventListener('blur', done);
      el.contentEditable = 'false';
      var v = el.textContent.trim();
      if (v) set(v);
      if (after) after(); else el.textContent = get();
    }
    el.addEventListener('keydown', key);
    el.addEventListener('blur', done);
  }

  function bindTermEdit(id, field) {
    var el = $(id);
    el.title = 'klik buat edit';
    el.addEventListener('click', function () {
      if (el.isContentEditable) return;
      bindEditOnce(el, function () { return data.terminal[field]; },
        function (v) { data.terminal[field] = v; save(); }, renderTerminal);
    });
  }
  bindTermEdit('#termHost', 'host');
  bindTermEdit('#termStatus', 'status');
  bindTermEdit('#termQuote', 'quote');

  function renderTerminal() {
    var tm = data.terminal;
    if (!$('#termHost').isContentEditable) $('#termHost').textContent = tm.host;
    if (!$('#termStatus').isContentEditable) $('#termStatus').textContent = tm.status;
    if (!$('#termQuote').isContentEditable) $('#termQuote').textContent = tm.quote;
    Array.prototype.forEach.call(document.querySelectorAll('.term-body .h'), function (h) { h.textContent = tm.host; });
    var d = new Date();
    $('#termDate').textContent = HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3) +
      ' ' + d.getFullYear() + ' · hari ke-' + dayOfYear(d);
    var list = visibleTodos();
    var done = list.filter(function (x) { return x.done; }).length;
    $('#termStat').textContent = done + ' selesai · ' + (list.length - done) + ' sisa · ' +
      sessionsToday().sessions + ' sesi fokus';
  }

  /* ================= polaroid =================
     Sumber foto (yang terakhir dipilih yang dipakai):
     - Ctrl+V foto/file yang udah di-copy (jalan di Lively & browser), atau klik
       bingkai / drag & drop (browser biasa aja) -> dikecilin ke JPEG 480px,
       disimpan sebagai data.polaroid.image.
     - Lively: klik kanan wallpaper > Customise > "Foto polaroid". Lively nyalin
       file ke folder photos/ dan manggil livelyPropertyListener -> disimpan
       sebagai path di data.polaroid.file. */
  var polaroidEl = $('#polaroid'), polaroidImg = $('#polaroidImg');
  var IN_LIVELY = !!(window.chrome && window.chrome.webview);   // Lively pakai WebView2

  function renderPolaroid() {
    var img = data.polaroid.image || data.polaroid.file;
    polaroidImg.hidden = !img;
    if (img) polaroidImg.src = img; else polaroidImg.removeAttribute('src');
    $('.photo-empty').style.display = img ? 'none' : '';
    $('#polaroidClear').hidden = !img;
    if (!$('#polaroidCaption').isContentEditable) $('#polaroidCaption').textContent = data.polaroid.caption;
  }

  function setPolaroidFile(file) {
    if (!file || !/^image\//.test(file.type)) return;
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      var MAX = 480, s = Math.min(1, MAX / Math.max(im.width, im.height));
      var c = document.createElement('canvas');
      c.width = Math.round(im.width * s);
      c.height = Math.round(im.height * s);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      data.polaroid.image = c.toDataURL('image/jpeg', 0.82);
      data.polaroid.file = null;
      saveNow();
      renderPolaroid();
    };
    im.onerror = function () { URL.revokeObjectURL(url); };
    im.src = url;
  }

  function imageFrom(list) {
    for (var i = 0; list && i < list.length; i++) {
      var f = list[i].kind === 'file' ? list[i].getAsFile() : list[i];
      if (f && /^image\//.test(f.type)) return f;
    }
    return null;
  }

  var hintTimer = null;
  function polaroidHint() {
    var h = $('#polaroidHint');
    h.hidden = false;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () { h.hidden = true; }, 5000);
  }

  $('#polaroidPhoto').addEventListener('click', function (e) {
    if (e.target.closest('#polaroidClear')) return;
    if (IN_LIVELY) polaroidHint();          // dialog file ga bisa kebuka dari wallpaper Lively
    else $('#polaroidFile').click();
  });

  // dipanggil Lively tiap wallpaper dimuat & tiap setting Customise diubah
  window.livelyPropertyListener = function (name, val) {
    if (name !== 'polaroidPhoto' || typeof val !== 'string' || !val) return;
    var path = val.replace(/\\/g, '/');
    if (path === data.polaroid.livelyFile) return;   // pilihan lama, jangan timpa foto hasil paste
    data.polaroid.livelyFile = path;
    data.polaroid.file = path;
    data.polaroid.image = null;
    saveNow();
    renderPolaroid();
  };
  $('#polaroidFile').addEventListener('change', function (e) {
    setPolaroidFile(e.target.files[0]);
    e.target.value = '';
  });
  $('#polaroidClear').addEventListener('click', function () {
    data.polaroid.image = null; data.polaroid.file = null; saveNow(); renderPolaroid();
  });
  document.addEventListener('paste', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;   // lagi ngetik
    var f = e.clipboardData && (imageFrom(e.clipboardData.files) || imageFrom(e.clipboardData.items));
    if (f) { e.preventDefault(); setPolaroidFile(f); }
  });
  ['dragenter', 'dragover'].forEach(function (n) {
    polaroidEl.addEventListener(n, function (e) { e.preventDefault(); polaroidEl.classList.add('drop'); });
  });
  ['dragleave', 'drop'].forEach(function (n) {
    polaroidEl.addEventListener(n, function () { polaroidEl.classList.remove('drop'); });
  });
  polaroidEl.addEventListener('drop', function (e) {
    e.preventDefault();
    setPolaroidFile(imageFrom(e.dataTransfer && e.dataTransfer.files));
  });
  // file kelepas di luar bingkai: jangan sampe browser buka gambarnya & ninggalin wallpaper
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  $('#polaroidCaption').title = 'klik buat ganti caption';
  $('#polaroidCaption').addEventListener('click', function () {
    var el = this;
    if (el.isContentEditable) return;
    bindEditOnce(el, function () { return data.polaroid.caption; },
      function (v) { data.polaroid.caption = v.slice(0, 24); save(); }, renderPolaroid);
  });

  /* ================= backup =================
     Lively (WebView2) ga ngizinin download file, jadi backup utamanya lewat
     panel teks: salin JSON-nya, atau tempel JSON lama lalu "terapkan".
     Tombol "unduh .json" & "dari file" tetap ada buat dipakai di browser biasa. */
  var modal = $('#backupModal'), bkText = $('#backupText'), bkMsg = $('#backupMsg');

  function openBackup(mode) {
    bkMsg.textContent = '';
    if (mode === 'export') {
      $('#backupHelp').textContent = 'Ini semua data wallpaper. Klik "salin", lalu simpan di tempat aman (Notepad, Notes, dll).';
      bkText.value = JSON.stringify(data, null, 2);
    } else {
      $('#backupHelp').textContent = 'Tempel teks backup di sini, lalu klik "terapkan". Data sekarang bakal diganti.';
      bkText.value = '';
    }
    modal.hidden = false;
    bkText.focus();
    if (mode === 'export') bkText.select();
  }
  function closeBackup() { modal.hidden = true; bkText.value = ''; }

  function applyBackup(text) {
    try {
      var obj = JSON.parse(text);
      if (!obj || typeof obj !== 'object' || !('schema' in obj)) throw new Error('bukan backup');
      data = migrate(obj);
      saveNow();
      location.reload();
    } catch (e) { bkMsg.textContent = 'teks backup ga valid.'; }
  }

  $('#btnExport').addEventListener('click', function () { openBackup('export'); });
  $('#btnImport').addEventListener('click', function () { openBackup('import'); });
  $('#bkClose').addEventListener('click', closeBackup);
  $('#bkApply').addEventListener('click', function () {
    if (!bkText.value.trim()) { bkMsg.textContent = 'tempel teks backup dulu.'; bkText.focus(); return; }
    applyBackup(bkText.value);
  });
  $('#bkCopy').addEventListener('click', function () {
    var text = bkText.value;
    function fallback() {
      bkText.focus(); bkText.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      bkMsg.textContent = ok ? 'tersalin.' : 'gagal nyalin, pilih teksnya lalu Ctrl+C.';
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { bkMsg.textContent = 'tersalin.'; }, fallback);
    } else fallback();
  });
  $('#bkDownload').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pegboard-backup-' + today() + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    bkMsg.textContent = 'kalau ga ada file kedownload, pakai "salin".';
  });
  $('#bkFile').addEventListener('click', function () { $('#fileImport').click(); });
  $('#fileImport').addEventListener('change', function (ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { bkText.value = rd.result; applyBackup(rd.result); };
    rd.readAsText(f);
    ev.target.value = '';
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) closeBackup(); });

  /* ================= anjing pixel ================= */
  var dogEl = $('#dog');
  window.PixelDog.render(dogEl, { px: 4 });

  /* ================= scheduler + pause ================= */
  var tickTimer = null, dogTimer = null;
  var pause = { hidden: document.hidden, lively: false };

  function tick() {
    var now = new Date();
    renderClock(now);
    tickPomo(now.getTime());
    tickTimer = setTimeout(tick, 1000 - (Date.now() % 1000) + 15);   // pas di pergantian detik
  }

  function scheduleDog() {
    dogTimer = setTimeout(function () {
      var cls = Math.random() < 0.65 ? 'blink' : 'wag';
      dogEl.classList.remove('blink', 'wag');
      void dogEl.offsetWidth;   // restart animasi
      dogEl.classList.add(cls);
      setTimeout(function () { dogEl.classList.remove(cls); }, 1400);
      scheduleDog();
    }, 5000 + Math.random() * 9000);
  }

  function applyPause() {
    var paused = pause.hidden || pause.lively;
    document.body.classList.toggle('paused', paused);
    clearTimeout(tickTimer); clearTimeout(dogTimer);
    tickTimer = dogTimer = null;
    if (!paused) { tick(); scheduleDog(); }
  }

  document.addEventListener('visibilitychange', function () { pause.hidden = document.hidden; applyPause(); });

  // dipanggil Lively Wallpaper waktu wallpaper di-pause/lanjut (mis. ada app fullscreen)
  window.livelyWallpaperPlaybackChanged = function (d) {
    try {
      var o = typeof d === 'string' ? JSON.parse(d) : d;
      pause.lively = !!o.IsPaused;
      applyPause();
    } catch (e) { /* abaikan */ }
  };

  /* ================= skala layar ================= */
  var stage = $('#stage');
  function fit() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'translate(-50%, -50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('beforeunload', saveNow);

  /* ================= data demo ================= */
  function demoData() {
    var d = defaults(), t = today();
    d.events = [
      { id: 'e1', title: 'standup tim', date: t, start: '09:00', end: null, allDay: false, source: 'local', externalId: null, updatedAt: '' },
      { id: 'e2', title: 'review PR wallpaper', date: t, start: '14:30', end: null, allDay: false, source: 'local', externalId: null, updatedAt: '' },
      { id: 'e3', title: 'olahraga sore', date: t, start: '17:00', end: null, allDay: false, source: 'local', externalId: null, updatedAt: '' },
      { id: 'e4', title: 'deadline konten', date: addDays(t, 3), start: null, end: null, allDay: true, source: 'local', externalId: null, updatedAt: '' }
    ];
    d.todos = [
      { id: 't1', text: 'beresin layout wallpaper', date: t, done: true, doneOn: t },
      { id: 't2', text: 'baca dokumentasi Lively', date: t, done: true, doneOn: t },
      { id: 't3', text: 'rapihin folder proyek', date: addDays(t, -1), done: false, doneOn: null },
      { id: 't4', text: 'balas email klien', date: t, done: false, doneOn: null },
      { id: 't5', text: 'jalan sore 20 menit', date: t, done: false, doneOn: null }
    ];
    d.notes[0].text = 'ide konten:\n- before/after setup meja\n- tips fokus 25 menit';
    d.notes[1].text = 'beli:\n- kabel usb-c\n- kopi';
    d.pomodoro.log[t] = { sessions: 2, minutes: 50 };
    return d;
  }

  /* ================= mulai ================= */
  fit();
  renderCalendar();
  renderTodos();
  renderPomo();
  renderPolaroid();
  applyPause();
})();
