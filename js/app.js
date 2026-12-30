/* =====================================================================
 * app.js — Router instan, shell (sidebar, topbar, bilah bawah), layar
 * masuk (Google + akses darurat), boot tanpa menunggu, pencarian Ctrl+K,
 * panel pemberitahuan, tema, prefetch per niat, polling adaptif, PWA.
 * ===================================================================== */

/* ---------- Shell ---------- */
var Shell = {
  tampil: function () {
    $('#layar-masuk').hidden = true; $('#shell').hidden = false;
    this.gambarMenu(); this.gambarProfil();
  },
  gambarMenu: function () {
    var b = Sesi.boot || {}, menu = b.menu || [], grup = '', badge = b.badge || {}, h = '';
    menu.forEach(function (m) {
      if (m.grup !== grup) { if (grup) h += ''; grup = m.grup; if (m.grup !== 'Utama') h += '<div class="nav-grup">' + esc(m.grup) + '</div>'; }
      var bdg = m.id === 'watchlist' && badge.target ? '<span class="bdg emas">' + badge.target + '</span>' : m.id === 'laporan' && badge.jatuhTempo ? '<span class="bdg oranye">' + badge.jatuhTempo + '</span>' : '';
      h += '<a href="#/' + m.id + '" data-menu="' + m.id + '" title="' + esc(m.label) + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span>' + bdg + '</a>';
    });
    $('#nav').innerHTML = h;
    $('#bawah').innerHTML = '<a href="#/dashboard" data-menu="dashboard">' + ik('home') + '<span>Beranda</span></a>' +
      '<a href="#/portofolio" data-menu="portofolio">' + ik('pie') + '<span>Portofolio</span></a>' +
      '<button class="tambah" id="btn-tambah" aria-label="Tambah transaksi">' + ik('plus', 'l') + '</button>' +
      '<a href="#/transaksi" data-menu="transaksi">' + ik('receipt') + '<span>Transaksi</span></a>' +
      '<button class="item" id="btn-lainnya" aria-label="Buka menu">' + ik('grid') + '<span>Menu</span></button>';
    $('#btn-lainnya').onclick = function () { Lembar.buka(); };
    $('#btn-tambah').onclick = function () { FormTrx.buka(); };
    var me = Sesi.me || {};
    $('#kartu-klien').innerHTML = '<span class="ik">' + ik('star', 's') + '</span><div><b>' + (me.peran === 'owner' ? 'Akun Owner' : 'Personal User') + '</b><small>' + (me.darurat ? 'Akses darurat' : 'Data pribadi · aman') + '</small></div>';
    this.tandaiMenu(Router.cur);
  },
  gambarProfil: function () {
    var me = Sesi.me || {};
    $('#avatar').textContent = inisial(me.nama || me.email);
    $('#nama-profil').textContent = me.nama || '—';
    $('#peran-profil').textContent = me.peranLabel || '';
  },
  tandaiMenu: function (id) { $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === id); }); Lembar.tutup(); },
  keluar: function (pesan) {
    Lembar.tutup(); $('#shell').hidden = true; $('#isi').innerHTML = ''; Router.cur = null;
    Masuk.tampil(pesan, 'info');
  }
};

/* ---------- Menu lembar bawah (HP): semua menu, tema, nominal, keluar ---------- */
var Lembar = {
  el: null, tirai: null,
  buka: function () {
    if (this.el) return;
    var b = Sesi.boot || {}, menu = b.menu || [], badge = b.badge || {}, me = Sesi.me || {};
    var samar = document.body.classList.contains('samar'), gelap = document.documentElement.dataset.tema !== 'light';
    var tirai = document.createElement('div'); tirai.className = 'lembar-tirai'; tirai.onclick = function () { Lembar.tutup(); };
    var el = document.createElement('div'); el.className = 'lembar'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Menu');
    el.innerHTML = '<div class="lembar-gagang"></div>' +
      '<div class="lembar-profil"><span class="avatar">' + esc(inisial(me.nama || me.email)) + '</span><div><b>' + esc(me.nama || '—') + '</b><small>' + esc(me.peranLabel || '') + '</small></div><button class="tombol-ikon" data-l="tutup" aria-label="Tutup">' + ik('x') + '</button></div>' +
      '<div class="lembar-grid">' + menu.map(function (m) {
        var bdg = m.id === 'watchlist' && badge.target ? '<span class="bdg emas">' + badge.target + '</span>' : m.id === 'laporan' && badge.jatuhTempo ? '<span class="bdg oranye">' + badge.jatuhTempo + '</span>' : '';
        return '<a href="#/' + m.id + '" class="' + (Router.cur === m.id ? 'aktif' : '') + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span>' + bdg + '</a>';
      }).join('') + '</div>' +
      '<div class="lembar-aksi"><button class="btn" data-l="tema">' + ik(gelap ? 'sun' : 'moon', 's') + (gelap ? 'Mode terang' : 'Mode gelap') + '</button>' +
      '<button class="btn" data-l="samar">' + ik(samar ? 'eye' : 'eye-off', 's') + (samar ? 'Tampilkan nominal' : 'Sembunyikan nominal') + '</button>' +
      '<button class="btn" data-l="segar">' + ik('refresh', 's') + 'Muat ulang data</button>' +
      '<button class="btn" data-l="pasang">' + ik('install', 's') + 'Pasang aplikasi</button></div>' +
      '<button class="btn bahaya-garis" data-l="keluar">' + ik('logout', 's') + 'Keluar</button>';
    el.addEventListener('click', function (e) {
      var l = e.target.closest('[data-l]'), a = e.target.closest('a[href]');
      if (a) { Lembar.tutup(); return; }
      if (!l) return;
      var k = l.dataset.l; Lembar.tutup();
      if (k === 'tema') Tema.ganti();
      if (k === 'samar') aturSamar(!document.body.classList.contains('samar'));
      if (k === 'segar') { Data.hapusSemua(); Router.muatUlang(); toast('Data dimuat ulang dari server.', 'info'); }
      if (k === 'pasang') pasangAplikasi();
      if (k === 'keluar') keluarAkun();
    });
    document.body.appendChild(tirai); document.body.appendChild(el); document.body.classList.add('kunci');
    this.el = el; this.tirai = tirai;
  },
  tutup: function () {
    if (!this.el) return;
    this.el.remove(); this.tirai.remove(); this.el = this.tirai = null;
    if (!Lapis.atas()) document.body.classList.remove('kunci');
  }
};
function keluarAkun() { try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (x) { } Sesi.hapus(); simpanLokal('wiq_uid', ''); Shell.keluar('Anda sudah keluar.'); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') Lembar.tutup(); });

/* ---------- Layar masuk ---------- */
var Masuk = {
  tampil: function (pesan, jenis) {
    $('#layar-masuk').hidden = false; $('#shell').hidden = true;
    this.pesan(pesan, jenis);
    var cid = bacaLokal('wiq_cid', '');
    this.siapkanGoogle(cid);
    API.panggil('auth.config', {}, { diam: true }).then(function (c) {
      if (c.clientId !== cid) { simpanLokal('wiq_cid', c.clientId || ''); Masuk.siapkanGoogle(c.clientId); }
      if (!c.siap) Masuk.pesan('Backend belum disiapkan. Jalankan setupAppEnvironment di Apps Script.', 'galat');
    }).catch(function (er) { Masuk.pesan(er.message, 'galat'); });
    if (location.hash === '#darurat' || !cid) this.bukaDarurat();
  },
  pesan: function (t, jenis) { var p = $('#pesan-masuk'); p.hidden = !t; p.className = 'pesan-masuk ' + (jenis || 'galat'); p.textContent = t || ''; },
  bukaDarurat: function () { $('#form-darurat').hidden = false; $('#btn-darurat-buka').hidden = true; setTimeout(function () { $('#dp').focus(); }, 50); },
  siapkanGoogle: function (cid) {
    var w = $('#g-wadah');
    if (!cid) { w.hidden = true; return; }
    w.hidden = false;
    var gambar = function () {
      try {
        google.accounts.id.initialize({ client_id: cid, callback: function (r) { Masuk.selesai(T('auth.google', { credential: r.credential }, Masuk.opsi())); }, ux_mode: 'popup', auto_select: false });
        google.accounts.id.renderButton($('#g-tombol'), { theme: document.documentElement.dataset.tema === 'light' ? 'outline' : 'filled_black', size: 'large', shape: 'pill', text: 'signin_with', width: Math.min(360, $('#g-tombol').clientWidth || 320), locale: 'id' });
      } catch (e) { Masuk.pesan('Tombol Google gagal dimuat: ' + e.message, 'galat'); }
    };
    if (window.google && google.accounts) return gambar();
    if (!$('#gsi')) { var s = document.createElement('script'); s.id = 'gsi'; s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = gambar; s.onerror = function () { Masuk.pesan('Tidak dapat memuat Login Google. Gunakan akses darurat.', 'galat'); Masuk.bukaDarurat(); }; document.head.appendChild(s); }
  },
  opsi: function () {
    Data.hapusSemua();
    var tujuan = Router.parse().id, d = Halaman[tujuan] || Halaman.dashboard;
    var muat = d.muat ? d.muat(Router.parse().q) : [];
    return { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat).slice(0, 6) };
  },
  selesai: function (janji) {
    var btn = $('#btn-darurat'); sibuk(btn, true); Masuk.pesan('');
    return janji.then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      var boot = res.sesudah && res.sesudah[0];
      var jalan = boot && boot.ok ? Promise.resolve(boot.data) : API.panggil('auth.boot', {});
      return jalan.then(function (b) {
        Sesi.terapkanBoot(b); sibuk(btn, false); $('#dp').value = '';
        if (location.hash === '#darurat' || !location.hash) location.hash = '#/dashboard';
        Aplikasi.mulai();
        if (b.me.darurat) toast('Masuk dengan akses darurat. Ganti kata sandinya di Pengaturan → Keamanan.', 'peringatan', 7000);
      });
    }).catch(function (er) { sibuk(btn, false); Masuk.pesan(er.message, 'galat'); });
  }
};

/* ---------- Aplikasi ---------- */
var Aplikasi = {
  dimulai: false,
  mulai: function () {
    Shell.tampil();
    Router.tampilkan();
    if (this.dimulai) return; this.dimulai = true;
    /* prefetch saat idle: data menu utama */
    setTimeout(function () {
      var daftar = [];
      ['dashboard', 'portofolio', 'transaksi', 'pasar', 'analisis'].forEach(function (id) { var d = Halaman[id]; if (d && d.muat) daftar = daftar.concat(d.muat({})); });
      daftar.push(['notif.inapp', {}]);
      Data.prefetch(daftar);
      Q('master.data', {}).then(segarkanLogo).catch(function () { });
    }, 600);
    Polling.mulai();
    setTimeout(Polling.cek, 1500);
  }
};

/* ---------- Pemberitahuan & polling adaptif ---------- */
var Polling = {
  t: null, aktifTerakhir: Date.now(),
  mulai: function () {
    ['mousemove', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) { window.addEventListener(ev, function () { Polling.aktifTerakhir = Date.now(); }, { passive: true }); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) Polling.cek(); });
    var jadwal = function () { clearTimeout(Polling.t); Polling.t = setTimeout(function () { Polling.cek(); jadwal(); }, Date.now() - Polling.aktifTerakhir > 120000 ? 180000 : 60000); };
    jadwal();
  },
  cek: function () {
    if (document.hidden || !Sesi.me) return;
    Q('notif.inapp', {}, { ttl: 55000 }).then(function (d) { var t = $('#titik-notif'); t.hidden = !d.jumlah; t.textContent = d.jumlah > 9 ? '9+' : d.jumlah; t.classList.toggle('angka', d.jumlah > 0); }).catch(function () { });
  }
};
function panelNotif() {
  var lama = $('.panel-notif'); if (lama) { lama.remove(); return; }
  var p = document.createElement('div'); p.className = 'panel-notif';
  p.innerHTML = '<div class="kepala-p">Pemberitahuan <span class="redup" style="font-weight:400">memuat…</span></div>';
  $('#btn-notif').parentNode.appendChild(p);
  Q('notif.inapp', {}, { ttl: 15000 }).then(function (d) {
    p.innerHTML = '<div class="kepala-p">Pemberitahuan <small class="redup" style="font-weight:400">harga ' + esc(F.relatif(d.hargaTerakhir)) + '</small></div>' +
      (d.item.length ? d.item.map(function (x) { return '<a href="' + esc(x.tautan) + '"><b>' + ik(x.jenis === 'jatuh' ? 'cal' : x.jenis === 'target' ? 'target' : 'alert', 's') + ' ' + esc(x.judul) + '</b><small>' + esc(x.isi) + '</small></a>'; }).join('') : '<div class="kosong" style="padding:26px"><p>Tidak ada pemberitahuan baru.</p></div>');
  }).catch(function (er) { p.innerHTML = '<div class="kosong"><p>' + esc(er.message) + '</p></div>'; });
  setTimeout(function () { document.addEventListener('click', function tutup(e) { if (!p.contains(e.target) && !e.target.closest('#btn-notif')) { p.remove(); document.removeEventListener('click', tutup); } }); }, 0);
}
function menuProfil() {
  var lama = $('.menu-profil'); if (lama) { lama.remove(); return; }
  var me = Sesi.me || {}, m = document.createElement('div'); m.className = 'menu-profil';
  m.innerHTML = '<div class="info"><b>' + esc(me.nama) + '</b><small>' + esc(me.email) + '</small><small>' + esc(me.peranLabel) + '</small></div>' +
    '<a href="#/pengaturan">' + ik('gear', 's') + ' Pengaturan</a><button data-m="tema">' + ik('moon', 's') + ' Ganti tema</button><button data-m="segar">' + ik('refresh', 's') + ' Muat ulang data</button><button data-m="keluar" style="color:var(--merah)">' + ik('logout', 's') + ' Keluar</button>';
  $('#btn-profil').parentNode.appendChild(m);
  m.addEventListener('click', function (e) {
    var b = e.target.closest('[data-m]'); m.remove(); if (!b) return;
    if (b.dataset.m === 'tema') Tema.ganti();
    if (b.dataset.m === 'segar') { Data.hapusSemua(); Router.muatUlang(); toast('Data dimuat ulang dari server.', 'info'); }
    if (b.dataset.m === 'keluar') keluarAkun();
  });
  setTimeout(function () { document.addEventListener('click', function tutup(e) { if (!m.contains(e.target) && !e.target.closest('#btn-profil')) { m.remove(); document.removeEventListener('click', tutup); } }); }, 0);
}

/* ---------- Tema & samaran nominal ---------- */
var Tema = {
  pilihan: function () { return bacaLokal('wiq_tema', (Sesi.boot && Sesi.boot.set && Sesi.boot.set.TEMA_DEFAULT) || 'dark'); },
  terapkan: function (t) {
    simpanLokal('wiq_tema', t);
    var nyata = t === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : t;
    document.documentElement.setAttribute('data-tema', nyata);
    $('meta[name=theme-color]').setAttribute('content', Layar.hp() ? '#0B2A5B' : nyata === 'light' ? '#FFFFFF' : '#0B1A2E');
    var b = $('#btn-tema'); if (b) b.innerHTML = ik(nyata === 'light' ? 'sun' : 'moon');
    if (Router.cur) Router.segarkanDiam();
  },
  ganti: function () { this.terapkan(document.documentElement.dataset.tema === 'light' ? 'dark' : 'light'); }
};
function aturSamar(on) { document.body.classList.toggle('samar', on); simpanLokal('wiq_samar', on ? '1' : '0'); var ic = ik(on ? 'eye-off' : 'eye'); $$('#btn-samar, .js-mata').forEach(function (b) { b.innerHTML = ic; }); }

/* ---------- Pencarian Ctrl+K ---------- */
function bukaPalet() {
  if ($('.palet')) return;
  var L = Lapis.buka({ kepala: false, kelas: 'palet', tanpaFokus: true, isi: '<div class="cari-inp">' + ik('search') + '<input class="inp" id="palet-q" placeholder="Cari kode saham, menu, instrumen, atau aksi…" autocomplete="off"></div><div class="palet-hasil" id="palet-hasil"></div>' });
  L.el.querySelector('.laci-isi').style.padding = '0';
  var inp = $('#palet-q'), hasil = $('#palet-hasil'), pilih = 0, item = [];
  var m = Data.ada('master.data', {}) || {};
  var semua = [];
  ((Sesi.boot && Sesi.boot.menu) || []).forEach(function (x) { semua.push({ grup: 'Menu', label: x.label, ikon: x.ikon, jalan: function () { Router.ke(x.id); } }); });
  semua.push({ grup: 'Aksi', label: 'Tambah transaksi', ikon: 'plus', jalan: function () { FormTrx.buka(); } });
  semua.push({ grup: 'Aksi', label: 'Perbarui harga pasar', ikon: 'refresh', jalan: function () { perbaruiHarga(); } });
  semua.push({ grup: 'Aksi', label: 'Ganti tema terang/gelap', ikon: 'moon', jalan: function () { Tema.ganti(); } });
  semua.push({ grup: 'Aksi', label: 'Sembunyikan/tampilkan nominal', ikon: 'eye', jalan: function () { aturSamar(!document.body.classList.contains('samar')); } });
  (m.instrumen || []).forEach(function (x) { semua.push({ grup: 'Instrumen', label: x.nama, sub: x.kode + ' · ' + x.kategori, ikon: 'layers', jalan: function () { Router.ke('transaksi', { instrumen: x.id }); } }); });
  (m.platform || []).forEach(function (x) { semua.push({ grup: 'Platform', label: x.nama, sub: x.jenis, ikon: 'bank', jalan: function () { Router.ke('portofolio', { platform: x.id }); } }); });
  var gambar = function () {
    var q = inp.value.trim().toLowerCase();
    item = semua.filter(function (x) { return !q || (x.label + ' ' + (x.sub || '')).toLowerCase().indexOf(q) > -1; }).slice(0, 40);
    if (q.length >= 2) EMITEN.cari(q, 12).forEach(function (x) { item.push({ grup: 'Analisa saham BEI', label: x.kode + ' · ' + x.nama, sub: x.sektor, ikon: 'analisa', jalan: function () { Router.ke('saham', { kode: x.kode }); } }); });
    pilih = Math.min(pilih, Math.max(0, item.length - 1));
    var g = '', h = '';
    item.forEach(function (x, i) { if (x.grup !== g) { g = x.grup; h += '<div class="palet-grup">' + esc(g) + '</div>'; } h += '<div class="palet-item' + (i === pilih ? ' aktif' : '') + '" data-i="' + i + '">' + ik(x.ikon, 's') + '<span>' + esc(x.label) + '</span>' + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</div>'; });
    hasil.innerHTML = h || '<div class="kosong" style="padding:24px"><p>Tidak ada hasil.</p></div>';
  };
  var jalankan = function (i) { var x = item[i]; if (!x) return; L.tutup(); x.jalan(); };
  inp.addEventListener('input', function () { pilih = 0; gambar(); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { pilih = Math.min(item.length - 1, pilih + 1); gambar(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { pilih = Math.max(0, pilih - 1); gambar(); e.preventDefault(); }
    if (e.key === 'Enter') { jalankan(pilih); e.preventDefault(); }
  });
  hasil.addEventListener('click', function (e) { var t = e.target.closest('.palet-item'); if (t) jalankan(+t.dataset.i); });
  gambar(); setTimeout(function () { inp.focus(); }, 20);
}
function perbaruiHarga(btn) {
  sibuk(btn, true);
  return T('harga.perbarui', { paksa: true }, { sesudah: Router.muatIni() }).then(function (r) {
    sibuk(btn, false);
    if (r.lewati) toast('Harga baru saja diperbarui.', 'info');
    else toast(r.jumlah + ' harga diperbarui' + (r.galat && r.galat.length ? ', ' + r.galat.length + ' gagal' : '') + '.', r.galat && r.galat.length ? 'peringatan' : 'sukses');
    Router.tampilkan({ diam: true });
  }).catch(function (er) { sibuk(btn, false); toastGalat(er); });
}

/* ---------- PWA ---------- */
var pasangPrompt = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pasangPrompt = e; var b = $('#btn-pasang'); if (b) b.hidden = false; });
window.addEventListener('appinstalled', function () { pasangPrompt = null; var b = $('#btn-pasang'); if (b) b.hidden = true; toast('WEALTHIQ terpasang di perangkat ini.'); });
function pasangAplikasi() {
  if (pasangPrompt) { pasangPrompt.prompt(); pasangPrompt.userChoice.then(function () { pasangPrompt = null; $('#btn-pasang').hidden = true; }); return; }
  Lapis.buka({ judul: 'Pasang di perangkat', isi: '<p><b>Android (Chrome):</b> menu ⋮ → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</p><p><b>iPhone (Safari):</b> tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.</p><p><b>Laptop (Chrome/Edge):</b> ikon pasang di kolom alamat.</p>', kaki: '<button class="btn utama" data-tutup>Mengerti</button>' });
}

/* ---------- Mulai ---------- */
(function init() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(function () { });
  Tema.terapkan(bacaLokal('wiq_tema', 'dark'));
  aturSamar(bacaLokal('wiq_samar', '0') === '1');
  window.addEventListener('hashchange', function () { if (Sesi.me) Router.tampilkan(); });
  var lebarLama = window.innerWidth;
  window.addEventListener('resize', debounce(function () { if (Math.abs(window.innerWidth - lebarLama) < 40) return; lebarLama = window.innerWidth; if (Sesi.me && !Lapis.atas()) Router.tampilkan({ diam: true }); }, 250));
  /* niat: kursor/jari mendekati menu → ambil datanya segera */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.me) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && Sesi.me) { e.preventDefault(); bukaPalet(); }
    if (e.key === 'n' && !e.ctrlKey && !e.metaKey && Sesi.me && !Lapis.atas() && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { FormTrx.buka(); }
  });
  $('#btn-cari').onclick = bukaPalet;
  $('#btn-notif').onclick = panelNotif;
  $('#btn-profil').onclick = menuProfil;
  $('#btn-tema').onclick = function () { Tema.ganti(); };
  $('#btn-samar').onclick = function () { aturSamar(!document.body.classList.contains('samar')); };
  $('#btn-menu-hp').onclick = function () { Lembar.buka(); };
  Layar.kunciLebar();
  $('#btn-pasang').onclick = pasangAplikasi;
  $('#btn-darurat-buka').onclick = function () { Masuk.bukaDarurat(); };
  $('#form-darurat').addEventListener('submit', function (e) { e.preventDefault(); var f = nilaiForm(e.target); Masuk.selesai(T('auth.darurat', { username: f.username, password: $('#dp').value }, Masuk.opsi())); });

  if (!CFG.GAS_API_URL || !/^https?:\/\//.test(CFG.GAS_API_URL)) {
    $('#layar-masuk').hidden = false; $('#btn-darurat-buka').hidden = true; $('#g-wadah').hidden = true;
    Masuk.pesan('Konfigurasi belum lengkap: isi GAS_API_URL di js/config.js dengan URL /exec dari Google Apps Script.', 'galat');
    return;
  }
  API.hangatkan('buka');
  var token = Sesi.token();
  if (!token) return Masuk.tampil();
  API.token = token;
  var bootLama = Sesi.bootTersimpan();
  if (bootLama) {                                              // F5: 0 menunggu
    Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Aplikasi.mulai();
    API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      if (hashData(b.menu) !== hashData(bootLama.menu) || hashData(b.badge) !== hashData(bootLama.badge) || hashData(b.me) !== hashData(bootLama.me)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); Shell.gambarProfil(); }
      else Sesi.terapkanBoot(b);
    }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
  } else {                                                     // buka ulang PWA: boot + data halaman dalam 1 batch
    $('#shell').hidden = false; $('#isi').innerHTML = kerangka();
    Sesi.uid = bacaLokal('wiq_uid', 'anon');
    var muat = Router.muatIni();
    Promise.all([Q('auth.boot', {})].concat(muat.map(function (x) { return Q(x[0], x[1]); }))).then(function (h) {
      Sesi.terapkanBoot(h[0]); Aplikasi.mulai();
    }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); else { $('#shell').hidden = true; Masuk.tampil(er.message, 'galat'); } });
  }
})();
