/* =====================================================================
 * hal-pengaturan.js — Pengaturan (platform, instrumen, harga, tampilan,
 * notifikasi WA/Email + CRM kontak, pengguna, keamanan, impor data,
 * sistem) dan halaman Bantuan. Personal User hanya melihat Tampilan.
 * ===================================================================== */
var TAB_SET = [
  ['platform', 'bank', 'Platform', 1], ['instrumen', 'layers', 'Instrumen', 1], ['harga', 'candle', 'Mata Uang & Harga', 1],
  ['tampilan', 'eye', 'Tampilan', 0], ['notifikasi', 'bell', 'Notifikasi', 1], ['pengguna', 'users', 'Pengguna', 1],
  ['keamanan', 'lock', 'Keamanan', 1], ['impor', 'upload', 'Impor Data', 1], ['sistem', 'db', 'Sistem', 1]
];
var PETUNJUK_KODE = { YAHOO: 'Saham Indonesia: BBCA.JK · Saham AS: AAPL · ETF: VOO', COINGECKO: 'ID CoinGecko huruf kecil: bitcoin, ethereum, solana', KURS: 'Otomatis USD', EMAS: 'Otomatis XAU (harga dunia per gram)', TETAP: 'Tidak perlu kode', MANUAL: 'Tidak perlu kode; isi harga manual' };

/* ---------- Form platform & instrumen (modal) ---------- */
var FormMaster = {
  buka: function (jenis, data, setelah) {
    Q('master.data', {}).then(function (m) {
      data = data || {};
      var isi, judul;
      if (jenis === 'platform') {
        judul = data.id ? 'Ubah platform' : 'Platform baru';
        isi = '<div class="grid-form"><div class="field penuh atur-logo"><span id="fm-logo"></span><div><div class="atur-logo-aksi"><label class="btn kecil">' + ik('upload', 's') + ' Unggah logo<input type="file" accept="image/*" id="fm-berkas" class="sr"></label><button type="button" class="btn kecil hantu" id="fm-hapus-logo">Hapus logo</button></div><div class="bantu">PNG, JPG, atau SVG. Otomatis diperkecil. Tanpa logo, dipakai inisial berwarna.</div></div></div><div class="field penuh"><label class="lbl">Nama platform</label><input class="inp" name="nama" value="' + esc(data.nama || '') + '" placeholder="mis. Bibit, Bank BCA, Indodax" autofocus></div>' +
          '<div class="field"><label class="lbl">Jenis</label><select class="inp" name="jenis">' + m.jenisPlatform.map(function (j) { return '<option' + (data.jenis === j ? ' selected' : '') + '>' + j + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label class="lbl">Warna penanda</label><input class="inp" type="color" name="warna" value="' + esc(data.warna || '#10B981') + '" style="padding:4px"></div>' +
          '<div class="field penuh"><label class="lbl">Catatan</label><input class="inp" name="catatan" value="' + esc(data.catatan || '') + '"></div></div>';
      } else {
        judul = data.id ? 'Ubah instrumen' : 'Instrumen baru';
        isi = '<div class="grid-form"><div class="field penuh"><label class="lbl">Nama instrumen</label><input class="inp" name="nama" value="' + esc(data.nama || '') + '" placeholder="mis. Telkom Indonesia, Reksa Dana Pasar Uang" autofocus></div>' +
          '<div class="field"><label class="lbl">Kode / ticker</label><input class="inp" name="kode" value="' + esc(data.kode || '') + '" placeholder="TLKM"></div>' +
          '<div class="field"><label class="lbl">Kategori</label><select class="inp" name="kategori">' + m.kategori.map(function (k) { return '<option' + (data.kategori === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label class="lbl">Satuan</label><input class="inp" name="satuan" value="' + esc(data.satuan || '') + '" placeholder="lembar, gram, unit, Rp"></div>' +
          '<div class="field"><label class="lbl">Mata uang harga</label><select class="inp" name="mata_uang"><option' + (data.mata_uang !== 'USD' ? ' selected' : '') + '>IDR</option><option' + (data.mata_uang === 'USD' ? ' selected' : '') + '>USD</option></select></div>' +
          '<div class="field penuh"><label class="lbl">Sumber harga</label><select class="inp" name="sumber_harga">' + Object.keys(m.sumberHarga).map(function (k) { return '<option value="' + k + '"' + (data.sumber_harga === k ? ' selected' : '') + '>' + esc(m.sumberHarga[k]) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field penuh" id="fm-kode"><label class="lbl">Kode harga</label><input class="inp" name="kode_harga" value="' + esc(data.kode_harga || '') + '"><div class="bantu" id="fm-kode-bantu"></div></div>' +
          '<div class="field" id="fm-manual"><label class="lbl">Harga manual</label><input class="inp" name="harga_manual" inputmode="decimal" value="' + esc(data.harga_manual || '') + '"></div>' +
          '<div class="field" id="fm-bunga"><label class="lbl">Bunga p.a. (%)</label><input class="inp" name="bunga_pa" inputmode="decimal" value="' + esc(data.bunga_pa || '') + '"></div></div>';
      }
      var L = Lapis.buka({ judul: judul, isi: isi, kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
      var el = L.el;
      var logoBaru;                                        // undefined = tidak diubah
      if (jenis === 'platform') {
        var lihat = function () {
          var g = logoBaru === undefined ? data.logo : logoBaru, nm = el.querySelector('[name=nama]').value || 'Baru';
          el.querySelector('#fm-logo').innerHTML = '<span class="logo-plt jumbo' + (g ? ' gbr' : '') + '" style="--w:' + esc(el.querySelector('[name=warna]').value) + '">' + (g ? '<img src="' + esc(g) + '" alt="Logo">' : esc(monogram(nm))) + '</span>';
          el.querySelector('#fm-hapus-logo').hidden = !g;
        };
        lihat(); el.addEventListener('input', lihat);
        el.querySelector('#fm-berkas').onchange = function () { var inp = this; if (!inp.files[0]) return; kecilkanLogo(inp.files[0]).then(function (g) { logoBaru = g; inp.value = ''; lihat(); }).catch(toastGalat); };
        el.querySelector('#fm-hapus-logo').onclick = function () { logoBaru = ''; lihat(); };
      }
      if (jenis === 'instrumen') {
        /* Kategori Saham ID: ketik kode BEI → nama & kode harga terisi sendiri */
        var fk = el.querySelector('[name=kode]'), dl = document.createElement('datalist'); dl.id = 'dl-emiten'; el.appendChild(dl); fk.setAttribute('list', 'dl-emiten'); fk.autocomplete = 'off';
        fk.addEventListener('input', function () {
          if (el.querySelector('[name=kategori]').value !== 'Saham ID') { dl.innerHTML = ''; return; }
          var x = EMITEN.ambil(fk.value.trim());
          dl.innerHTML = x ? '' : EMITEN.cari(fk.value, 15).map(function (e) { return '<option value="' + e.kode + '">' + esc(e.nama) + '</option>'; }).join('');
          if (x && !data.id) { fk.value = x.kode; el.querySelector('[name=nama]').value = x.nama; el.querySelector('[name=kode_harga]').value = x.kode + '.JK'; }
        });
        var segarkan = function () {
          var s = el.querySelector('[name=sumber_harga]').value, k = el.querySelector('[name=kategori]').value;
          el.querySelector('#fm-kode').hidden = ['TETAP', 'MANUAL', 'KURS', 'EMAS'].indexOf(s) > -1;
          el.querySelector('#fm-kode-bantu').textContent = PETUNJUK_KODE[s] || '';
          el.querySelector('#fm-manual').hidden = s !== 'MANUAL';
          el.querySelector('#fm-bunga').hidden = !(k === 'Deposito' || k === 'Tabungan' || k === 'Obligasi');
        };
        el.querySelector('[name=kategori]').addEventListener('change', function () {
          var k = this.value, b = { 'Saham ID': ['lembar', 'IDR', 'YAHOO'], 'Saham US': ['lembar', 'USD', 'YAHOO'], 'Emas': ['gram', 'IDR', 'EMAS'], 'Kripto': ['unit', 'IDR', 'COINGECKO'], 'Valas': ['USD', 'USD', 'KURS'], 'Deposito': ['Rp', 'IDR', 'TETAP'], 'Tabungan': ['Rp', 'IDR', 'TETAP'] }[k];
          if (b && !data.id) { el.querySelector('[name=satuan]').value = b[0]; el.querySelector('[name=mata_uang]').value = b[1]; el.querySelector('[name=sumber_harga]').value = b[2]; }
          segarkan();
        });
        el.querySelector('[name=sumber_harga]').addEventListener('change', segarkan);
        if (!data.id) el.querySelector('[name=kategori]').dispatchEvent(new Event('change')); else segarkan();
      }
      el.querySelector('[data-simpan]').onclick = function () {
        var btn = this, v = nilaiForm(el); if (data.id) v.id = data.id;
        if (logoBaru !== undefined) v.logo = logoBaru;
        sibuk(btn, true);
        T(jenis + '.simpan', v, { sesudah: [['master.data', {}]] }).then(function (r) { L.tutup(); toast((jenis === 'platform' ? 'Platform ' : 'Instrumen ') + v.nama + ' disimpan.'); if (setelah) setelah(r.id); else Router.tampilkan({ diam: true }); })
          .catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(el, er.fields)) toastGalat(er); });
      };
    }).catch(toastGalat);
  }
};

/* ================= PENGATURAN ================= */
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: 'tabel',
  muat: function (q) {
    if (!Sesi.owner()) return [];
    var tab = (q && q.tab) || (HST.pengaturan && HST.pengaturan.tab) || 'platform';
    var base = [['set.ambil', {}], ['master.data', {}]];
    if (tab === 'notifikasi') base.push(['notif.data', {}]);
    return base;
  },
  render: function (ctx) {
    var owner = Sesi.owner(), S = st('pengaturan', { tab: owner ? 'platform' : 'tampilan' });
    if (ctx.q.tab) S.tab = ctx.q.tab;
    if (!owner) S.tab = 'tampilan';
    var tabs = TAB_SET.filter(function (t) { return owner || !t[3]; });
    var nav = '<div class="set-nav" role="tablist">' + tabs.map(function (t) { return '<button role="tab" class="' + (S.tab === t[0] ? 'aktif' : '') + '" data-aksi="tab" data-v="' + t[0] + '">' + ik(t[1], 's') + t[2] + '</button>'; }).join('') + '</div>';
    var kepala = judulKepala('Pengaturan', owner ? 'Kelola platform, instrumen, notifikasi, pengguna, dan keamanan aplikasi.' : 'Atur tampilan aplikasi di perangkat ini.');
    ctx.aksi.tab = function (b) { S.tab = b.dataset.v; Router.ke('pengaturan', { tab: S.tab }); };
    var bungkus = function (isi) { ctx.el.innerHTML = kepala + '<div class="set-tata">' + nav + '<div style="min-width:0;display:grid;gap:20px">' + isi + '</div></div>'; };
    if (S.tab === 'tampilan') { bungkus(tabTampilan(ctx)); return Promise.resolve(); }
    var butuh = [Q('set.ambil', {}), Q('master.data', {})];
    if (S.tab === 'notifikasi') butuh.push(Q('notif.data', {}));
    return Promise.all(butuh).then(function (h) {
      if (ctx.basi()) return;
      var s = h[0], m = h[1], fn = { platform: tabPlatform, instrumen: tabInstrumen, harga: tabHarga, notifikasi: tabNotif, pengguna: tabPengguna, keamanan: tabKeamanan, impor: tabImpor, sistem: tabSistem }[S.tab] || tabPlatform;
      bungkus(fn(ctx, s, m, h[2]));
    });
  }
});
function simpanCepat(aksi, data, pesan, sesudah) { return T(aksi, data, { sesudah: sesudah || Router.muatIni() }).then(function (r) { if (pesan) toast(pesan); Router.tampilkan({ diam: true }); return r; }).catch(function (er) { toastGalat(er); throw er; }); }

function tabPlatform(ctx, s, m) {
  ctx.aksi.baru = function () { FormMaster.buka('platform'); };
  ctx.aksi.ubah = function (b) { FormMaster.buka('platform', m.platform.filter(function (x) { return x.id === b.dataset.id; })[0]); };
  ctx.aksi.status = function (b) { simpanCepat('platform.status', { id: b.dataset.id, status: b.dataset.st }, 'Status platform diubah.'); };
  return '<div class="kartu rapat"><div class="kartu-kepala"><div><h2>Platform & Rekening</h2><p>Broker, bank, aplikasi emas, dan bursa kripto tempat aset Anda disimpan. Tekan ikon pensil untuk mengunggah logonya.</p></div><button class="btn utama kecil" data-aksi="baru">' + ik('plus', 's') + ' Platform baru</button></div>' +
    '<div class="tbl-wadah" style="margin-top:14px"><table class="tbl"><thead><tr><th>Platform</th><th>Jenis</th><th>Status</th><th></th></tr></thead><tbody>' + m.platform.map(function (p) {
      return '<tr><td class="nm" style="display:flex;gap:10px;align-items:center">' + logoPlat(p.nama, p.warna, 'besar') + '<div><b>' + esc(p.nama) + '</b><small>' + esc(p.catatan || '') + '</small></div></td><td>' + esc(p.jenis) + '</td><td>' + (p.status === 'Aktif' ? '<span class="bdg hijau">Aktif</span>' : '<span class="bdg abu">Nonaktif</span>') + '</td><td class="aksi-sel"><button class="btn kecil hantu" data-aksi="ubah" data-id="' + p.id + '">' + ik('edit', 's') + '</button><button class="btn kecil hantu" data-aksi="status" data-id="' + p.id + '" data-st="' + (p.status === 'Aktif' ? 'Nonaktif' : 'Aktif') + '">' + (p.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button></td></tr>';
    }).join('') + '</tbody></table></div></div>';
}
function tabInstrumen(ctx, s, m) {
  var S = st('set-ins', { kat: '' });
  ctx.aksi.baru = function () { FormMaster.buka('instrumen'); };
  ctx.aksi.ubah = function (b) { FormMaster.buka('instrumen', m.instrumen.filter(function (x) { return x.id === b.dataset.id; })[0]); };
  ctx.aksi.status = function (b) { simpanCepat('instrumen.status', { id: b.dataset.id, status: b.dataset.st }, 'Status instrumen diubah.'); };
  ctx.aksi.kat = function (b) { S.kat = b.dataset.v; Router.tampilkan({ diam: true }); };
  var kat = []; m.instrumen.forEach(function (i) { if (kat.indexOf(i.kategori) < 0) kat.push(i.kategori); });
  var rows = m.instrumen.filter(function (i) { return !S.kat || i.kategori === S.kat; });
  return '<div class="kartu rapat"><div class="kartu-kepala"><div><h2>Instrumen Investasi</h2><p>Tambahkan saham, reksa dana, obligasi, atau jenis aset baru tanpa mengubah struktur aplikasi.</p></div><button class="btn utama kecil" data-aksi="baru">' + ik('plus', 's') + ' Instrumen baru</button></div>' +
    '<div class="chips" style="padding:14px 22px 0"><button class="chip' + (!S.kat ? ' aktif' : '') + '" data-aksi="kat" data-v="">Semua (' + m.instrumen.length + ')</button>' + kat.map(function (k) { return '<button class="chip' + (S.kat === k ? ' aktif' : '') + '" data-aksi="kat" data-v="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' +
    '<div class="tbl-wadah" style="margin-top:14px"><table class="tbl"><thead><tr><th>Instrumen</th><th>Kategori</th><th>Sumber harga</th><th>Mata uang</th><th>Status</th><th></th></tr></thead><tbody>' + rows.map(function (i) {
      return '<tr><td class="nm"><b>' + esc(i.kode) + '</b><small>' + esc(i.nama) + '</small></td><td>' + esc(i.kategori) + (i.bunga_pa ? ' <span class="bdg emas">' + F.pct(i.bunga_pa, false, 2) + '</span>' : '') + '</td><td><span class="bdg ' + (i.sumber_harga === 'MANUAL' ? 'emas' : i.sumber_harga === 'TETAP' ? 'abu' : 'garis-hijau') + '">' + esc(i.sumber_harga) + '</span> <small class="redup">' + esc(i.kode_harga || '') + '</small></td><td>' + esc(i.mata_uang) + '</td><td>' + (i.status === 'Aktif' ? '<span class="bdg hijau">Aktif</span>' : '<span class="bdg abu">Nonaktif</span>') + '</td><td class="aksi-sel"><button class="btn kecil hantu" data-aksi="ubah" data-id="' + i.id + '">' + ik('edit', 's') + '</button><button class="btn kecil hantu" data-aksi="status" data-id="' + i.id + '" data-st="' + (i.status === 'Aktif' ? 'Nonaktif' : 'Aktif') + '">' + (i.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button></td></tr>';
    }).join('') + '</tbody></table></div></div>';
}
function tabHarga(ctx, s) {
  var n = s.nilai;
  ctx.aksi.simpan = function (b) { var v = nilaiForm(b.closest('.kartu')); sibuk(b, true); simpanCepat('set.simpan', { nilai: v }, 'Pengaturan harga disimpan.', [['set.ambil', {}]]).catch(function () { sibuk(b, false); }); };
  ctx.aksi.harga = function (b) { perbaruiHarga(b); };
  return '<div class="kartu"><div class="kartu-kepala"><div><h2>Mata Uang & Pembaruan Harga</h2><p>Harga diambil dari Yahoo Finance, CoinGecko, dan open.er-api tanpa kunci API.</p></div><button class="btn kecil" data-aksi="harga">' + ik('refresh', 's') + ' Perbarui sekarang</button></div>' +
    '<div class="grid-form"><div class="field"><label class="lbl">Mata uang dasar</label><select class="inp" name="MATA_UANG_DASAR"><option>IDR</option></select></div>' +
    '<div class="field"><label class="lbl">Kurs USD cadangan</label><input class="inp" name="KURS_USD_IDR" inputmode="decimal" value="' + esc(n.KURS_USD_IDR.nilai) + '"><div class="bantu">Dipakai hanya bila kurs otomatis gagal.</div></div>' +
    '<div class="field"><label class="lbl">Interval pembaruan otomatis (menit)</label><input class="inp" name="INTERVAL_HARGA_MENIT" inputmode="numeric" value="' + esc(n.INTERVAL_HARGA_MENIT.nilai) + '"><div class="bantu">Minimal 5. Pemicu berjalan tiap 15 menit.</div></div>' +
    '<div class="field"><label class="lbl">Ambang peringatan pergerakan net worth (%)</label><input class="inp" name="AMBANG_PERGERAKAN_PCT" inputmode="decimal" value="' + esc(n.AMBANG_PERGERAKAN_PCT.nilai) + '"></div></div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;gap:12px;flex-wrap:wrap"><span class="redup" style="font-size:13px">Terakhir diperbarui: ' + esc(F.relatif(s.sistem.hargaTerakhir)) + '</span><button class="btn utama" data-aksi="simpan">Simpan</button></div></div>' +
    '<div class="kartu"><h3 style="margin:0 0 10px">Panduan kode harga</h3><div class="tbl-wadah"><table class="tbl"><thead><tr><th>Sumber</th><th>Contoh kode</th></tr></thead><tbody>' + Object.keys(PETUNJUK_KODE).map(function (k) { return '<tr><td><b>' + k + '</b><br><small class="redup">' + esc(s.sumberHarga[k]) + '</small></td><td>' + esc(PETUNJUK_KODE[k]) + '</td></tr>'; }).join('') + '</tbody></table></div><div class="kotak-info info" style="margin-top:14px">' + ik('info', 's') + '<p>Harga emas otomatis adalah harga dunia per gram. Harga jual-beli Laku Emas/Bank JAGO biasanya sedikit berbeda; gunakan sumber MANUAL bila ingin memakai harga buyback platform.</p></div></div>';
}
function tabTampilan(ctx) {
  var t = Tema.pilihan(), samar = document.body.classList.contains('samar');
  ctx.aksi.tema = function (b) { Tema.terapkan(b.dataset.v); };
  ctx.on('change', '[data-samar]', function (x) { aturSamar(x.checked); });
  ctx.aksi.pasang = function () { pasangAplikasi(); };
  var h = '<div class="kartu"><div class="kartu-kepala"><div><h2>Tampilan</h2><p>Tersimpan di perangkat ini.</p></div></div>' +
    '<div class="baris-set"><div><b>Tema</b><small>Gelap cocok untuk analisis lama, terang untuk siang hari.</small></div><div class="seg"><button data-aksi="tema" data-v="dark" class="' + (t === 'dark' ? 'aktif' : '') + '">' + ik('moon', 's') + ' Gelap</button><button data-aksi="tema" data-v="light" class="' + (t === 'light' ? 'aktif' : '') + '">' + ik('sun', 's') + ' Terang</button><button data-aksi="tema" data-v="system" class="' + (t === 'system' ? 'aktif' : '') + '">Sistem</button></div></div>' +
    '<div class="baris-set"><div><b>Sembunyikan nominal</b><small>Angka rupiah diburamkan, cocok saat membuka aplikasi di tempat umum. Arahkan kursor untuk melihat.</small></div><label class="saklar"><input type="checkbox" data-samar' + (samar ? ' checked' : '') + '><span></span></label></div>' +
    '<div class="baris-set"><div><b>Pasang sebagai aplikasi</b><small>Buka WEALTHIQ dari layar utama HP atau laptop seperti aplikasi biasa.</small></div><button class="btn kecil" data-aksi="pasang">' + ik('install', 's') + ' Pasang</button></div>' +
    '<div class="baris-set"><div><b>Pintasan keyboard</b><small><kbd>Ctrl</kbd> + <kbd>K</kbd> cari · <kbd>N</kbd> transaksi baru · <kbd>Esc</kbd> tutup jendela</small></div></div></div>';
  if (Sesi.owner()) {
    var nama = ((Sesi.boot || {}).set || {}).NAMA_PEMILIK || '';
    ctx.aksi.simpanNama = function (b) { var v = nilaiForm(b.closest('.kartu')); sibuk(b, true); T('set.simpan', { nilai: v }).then(function () { return API.panggil('auth.boot', {}, { diam: true }); }).then(function (bt) { Sesi.terapkanBoot(bt); toast('Nama disimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
    h += '<div class="kartu"><div class="kartu-kepala"><div><h2>Sapaan & tema bawaan</h2><p>Berlaku untuk semua perangkat.</p></div></div><div class="grid-form"><div class="field"><label class="lbl">Nama pemilik (sapaan dashboard)</label><input class="inp" name="NAMA_PEMILIK" value="' + esc(nama) + '"></div><div class="field"><label class="lbl">Tema bawaan</label><select class="inp" name="TEMA_DEFAULT"><option value="dark">Gelap</option><option value="light"' + ((((Sesi.boot || {}).set || {}).TEMA_DEFAULT) === 'light' ? ' selected' : '') + '>Terang</option></select></div><div class="field penuh"><label class="lbl">Alamat situs (untuk tautan di notifikasi)</label><input class="inp" name="APP_URL" placeholder="https://username.github.io/wealthiq/" value="' + esc((((Sesi.boot || {}).set || {}).APP_URL) || '') + '"></div></div><div style="text-align:right;margin-top:16px"><button class="btn utama" data-aksi="simpanNama">Simpan</button></div></div>';
  }
  return h;
}
function tabNotif(ctx, s, m, n) {
  var EV = Object.keys(n.matriks);
  ctx.aksi.saklar = function (b) {
    var box = b.closest('.kartu'), mat = {};
    EV.forEach(function (k) { mat[k] = { wa: box.querySelector('[data-mw="' + k + '"]').checked, email: box.querySelector('[data-me="' + k + '"]').checked, pesan: n.matriks[k].pesan, subjek: n.matriks[k].subjek }; });
    sibuk(b, true);
    simpanCepat('notif.simpan', { wa: box.querySelector('[name=wa]').checked, email: box.querySelector('[name=email]').checked, jeda: box.querySelector('[name=jeda]').value, matriks: mat }, 'Pengaturan notifikasi disimpan.').catch(function () { sibuk(b, false); });
  };
  ctx.aksi.token = function () {
    var L = Lapis.buka({ judul: 'Token Fonnte', sub: 'Disimpan aman di Script Properties, tidak pernah tampil utuh.', isi: '<div class="field"><label class="lbl">Token perangkat Fonnte</label><input class="inp" name="FONNTE_TOKEN" autocomplete="off" placeholder="' + esc(n.fonnte.ada ? n.fonnte.tampil + ' (kosongkan bila tidak diganti)' : 'Tempel token dari fonnte.com → Device') + '"></div><div class="kotak-info info">' + ik('info', 's') + '<p>Dapatkan token di <b>md.fonnte.com</b> → menu <b>Device</b> → salin <b>Token</b>. Pastikan perangkat WhatsApp sudah terhubung (scan QR).</p></div>', kaki: (n.fonnte.ada ? '<button class="btn hantu" data-hapus style="margin-right:auto;color:var(--merah)">Hapus token</button>' : '') + '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
    var kirim = function (val, btn) { sibuk(btn, true); T('set.rahasia', { nilai: { FONNTE_TOKEN: val } }, { sesudah: [['notif.data', {}]] }).then(function () { L.tutup(); toast('Token Fonnte disimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(L.el, er.fields)) toastGalat(er); }); };
    L.el.querySelector('[data-simpan]').onclick = function () { kirim(L.el.querySelector('[name=FONNTE_TOKEN]').value.trim(), this); };
    var hb = L.el.querySelector('[data-hapus]'); if (hb) hb.onclick = function () { kirim('__HAPUS__', this); };
  };
  ctx.aksi.template = function (b) {
    var k = b.dataset.k, x = n.matriks[k];
    var L = Lapis.buka({ judul: 'Template · ' + x.label, lebar: true, isi: '<div class="field"><label class="lbl">Subjek email</label><input class="inp" name="subjek" value="' + esc(x.subjek) + '"></div><div class="field"><label class="lbl">Isi pesan</label><textarea class="inp" name="pesan" rows="7">' + esc(x.pesan) + '</textarea><div class="bantu">Variabel: {nama} {app} {link} dan variabel khusus kejadian (lihat template bawaan). *tebal* berlaku di WhatsApp.</div></div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan template</button>' });
    L.el.querySelector('[data-simpan]').onclick = function () { var v = nilaiForm(L.el), mat = {}; EV.forEach(function (e) { mat[e] = { wa: n.matriks[e].wa, email: n.matriks[e].email, pesan: e === k ? v.pesan : n.matriks[e].pesan, subjek: e === k ? v.subjek : n.matriks[e].subjek }; }); sibuk(this, true); simpanCepat('notif.simpan', { matriks: mat }, 'Template disimpan.').then(function () { L.tutup(); }); };
  };
  var formKontak = function (k) {
    k = k || { segmen: 'Owner', langganan: '' };
    var lang = String(k.langganan || '').split(',').filter(Boolean);
    var L = Lapis.buka({ judul: k.id ? 'Ubah kontak' : 'Kontak penerima baru', isi: '<div class="grid-form"><div class="field penuh"><label class="lbl">Nama</label><input class="inp" name="nama" value="' + esc(k.nama || '') + '"></div><div class="field"><label class="lbl">No. WhatsApp</label><input class="inp" name="no_wa" inputmode="tel" placeholder="0812…" value="' + esc(k.no_wa || '') + '"></div><div class="field"><label class="lbl">Email</label><input class="inp" name="email" type="email" value="' + esc(k.email || '') + '"></div><div class="field"><label class="lbl">Segmen</label><select class="inp" name="segmen">' + ['Owner', 'Keluarga', 'Penasihat', 'Lainnya'].map(function (x) { return '<option' + (k.segmen === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div><div class="field"><label class="lbl">Tag</label><input class="inp" name="tag" value="' + esc(k.tag || '') + '" placeholder="pasangan, ahli waris"></div>' +
      '<div class="field penuh"><span class="lbl">Kejadian yang diterima (kosong = semua)</span><div style="display:grid;gap:8px">' + EV.filter(function (e) { return e !== 'UJI_NOTIF'; }).map(function (e) { return '<label style="display:flex;gap:8px;align-items:center;font-size:13px"><input type="checkbox" name="langganan" data-multi="1" value="' + e + '"' + (lang.indexOf(e) > -1 ? ' checked' : '') + '> ' + esc(n.matriks[e].label) + '</label>'; }).join('') + '</div></div>' +
      '<div class="field penuh"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="opt_out"' + (k.opt_out ? ' checked' : '') + '> Berhenti berlangganan (opt-out) — tidak dikirimi notifikasi apa pun</label></div><div class="field penuh"><label class="lbl">Catatan</label><input class="inp" name="catatan" value="' + esc(k.catatan || '') + '"></div></div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
    L.el.querySelector('[data-simpan]').onclick = function () { var btn = this, v = nilaiForm(L.el); if (k.id) v.id = k.id; sibuk(btn, true); T('kontak.simpan', v, { sesudah: [['notif.data', {}]] }).then(function () { L.tutup(); toast('Kontak disimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(L.el, er.fields)) toastGalat(er); }); };
  };
  var cariK = function (id) { return n.kontak.filter(function (x) { return x.id === id; })[0]; };
  ctx.aksi.kontakBaru = function () { formKontak(); };
  ctx.aksi.kontakUbah = function (b) { formKontak(cariK(b.dataset.id)); };
  ctx.aksi.kontakStatus = function (b) { simpanCepat('kontak.status', { id: b.dataset.id, status: b.dataset.st }, 'Status kontak diubah.'); };
  ctx.aksi.uji = function (b) { sibuk(b, true); T('notif.uji', { id: b.dataset.id }, { sesudah: [['notif.data', {}]] }).then(function (r) { sibuk(b, false); toast(r.antre + ' pesan uji masuk antrean dan sedang dikirim.'); setTimeout(function () { Data.ambil('notif.data', {}, { paksa: true }).then(function () { Router.tampilkan({ diam: true }); }); }, 4000); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
  ctx.aksi.cekWA = function (b) { sibuk(b, true); T('kontak.cekWA', {}, { sesudah: [['notif.data', {}]] }).then(function (r) { toast(r.diperiksa + ' nomor diperiksa.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
  ctx.aksi.ulang = function (b) { simpanCepat('notif.ulang', {}, 'Notifikasi gagal dijadwalkan ulang.'); };
  ctx.aksi.riwayat = function (b) {
    var k = cariK(b.dataset.id);
    var L = Lapis.buka({ judul: 'Riwayat · ' + k.nama, lebar: true, isi: '<p class="redup">Memuat…</p>', kaki: '<input class="inp" name="ringkasan" placeholder="Catat interaksi manual (telepon, pertemuan)…" style="flex:1"><button class="btn utama" data-catat>Catat</button>' });
    var muat = function () { API.panggil('kontak.riwayat', { id: k.id }, { diam: true }).then(function (r) { L.el.querySelector('.laci-isi').innerHTML = r.baris.length ? '<div class="daftar">' + r.baris.map(function (x) { return '<div class="baris"><span class="ik-bulat">' + ik(x.kanal === 'WA' ? 'wa' : x.kanal === 'EMAIL' ? 'mail' : 'edit') + '</span><div style="min-width:0"><div class="judul-baris" style="white-space:normal">' + esc(x.ringkasan) + '</div><div class="sub-baris">' + esc(x.kanal) + ' · ' + esc(x.arah) + ' · ' + esc(x.oleh) + '</div></div><small class="redup">' + esc(F.relatif(x.tanggal)) + '</small></div>'; }).join('') + '</div>' : kosong('history', 'Belum ada interaksi', 'Pesan yang terkirim dan catatan manual akan tampil di sini.'); }).catch(toastGalat); };
    muat();
    L.el.querySelector('[data-catat]').onclick = function () { var inp = L.el.querySelector('[name=ringkasan]'), btn = this; if (!inp.value.trim()) return; sibuk(btn, true); T('kontak.catat', { id: k.id, ringkasan: inp.value }, { tanpaEfek: true }).then(function () { sibuk(btn, false); inp.value = ''; muat(); }).catch(function (er) { sibuk(btn, false); toastGalat(er); }); };
  };
  var stat = n.statistik;
  var h = '<div class="kartu"><div class="kartu-kepala"><div><h2>Saklar & Kanal</h2><p>Lapis 1: saklar utama per kanal. Lapis 2: pilihan per kejadian.</p></div></div>' +
    '<div class="baris-set"><div><b>' + ik('wa', 's') + ' WhatsApp (Fonnte)</b><small>' + (n.fonnte.ada ? 'Token: ' + esc(n.fonnte.tampil) : 'Token belum diisi') + ' · <button class="tautan" data-aksi="token">' + (n.fonnte.ada ? 'Ganti token' : 'Isi token') + '</button></small></div><label class="saklar"><input type="checkbox" name="wa"' + (n.saklar.wa ? ' checked' : '') + '><span></span></label></div>' +
    '<div class="baris-set"><div><b>' + ik('mail', 's') + ' Email (Gmail)</b><small>Sisa kuota hari ini: ' + n.kuotaEmail + ' email</small></div><label class="saklar"><input type="checkbox" name="email"' + (n.saklar.email ? ' checked' : '') + '><span></span></label></div>' +
    '<div class="baris-set"><div><b>Jeda antar-pesan WhatsApp</b><small>Melindungi nomor dari pemblokiran (2–60 detik).</small></div><input class="inp" name="jeda" inputmode="numeric" value="' + n.saklar.jeda + '" style="width:90px"></div>' +
    '<div class="tbl-wadah" style="margin:10px -22px 0"><table class="tbl"><thead><tr><th>Kejadian</th><th style="text-align:center">WA</th><th style="text-align:center">Email</th><th></th></tr></thead><tbody>' + EV.filter(function (k) { return k !== 'UJI_NOTIF'; }).map(function (k) { var x = n.matriks[k]; return '<tr><td>' + esc(x.label) + '</td><td style="text-align:center"><input type="checkbox" data-mw="' + k + '"' + (x.wa ? ' checked' : '') + '></td><td style="text-align:center"><input type="checkbox" data-me="' + k + '"' + (x.email ? ' checked' : '') + '></td><td class="aksi-sel"><button class="btn kecil hantu" data-aksi="template" data-k="' + k + '">' + ik('edit', 's') + ' Template</button></td></tr>'; }).join('') + '<tr hidden><td><input type="checkbox" data-mw="UJI_NOTIF" checked><input type="checkbox" data-me="UJI_NOTIF" checked></td></tr></tbody></table></div>' +
    '<div style="text-align:right;margin-top:16px"><button class="btn utama" data-aksi="saklar">Simpan pengaturan</button></div></div>';
  h += '<div class="kartu rapat"><div class="kartu-kepala"><div><h2>Kontak Penerima (CRM)</h2><p>Siapa saja yang menerima notifikasi. Opt-out selalu dihormati.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn kecil" data-aksi="cekWA">' + ik('check-c', 's') + ' Cek nomor WA</button><button class="btn utama kecil" data-aksi="kontakBaru">' + ik('plus', 's') + ' Kontak</button></div></div>' +
    (n.kontak.length ? '<div class="tbl-wadah" style="margin-top:14px"><table class="tbl"><thead><tr><th>Nama</th><th>WhatsApp</th><th>Email</th><th>Status</th><th class="k">Pesan</th><th></th></tr></thead><tbody>' + n.kontak.map(function (k) {
      return '<tr><td class="nm"><b>' + esc(k.nama) + '</b><small>' + esc(k.segmen) + (k.tag ? ' · ' + esc(k.tag) : '') + '</small></td><td>' + (k.no_wa ? esc(k.no_wa) + (k.status_wa === 'Terdaftar' ? ' <span class="bdg hijau">WA</span>' : k.status_wa === 'Tidak Terdaftar' ? ' <span class="bdg merah">Bukan WA</span>' : '') : '—') + '</td><td>' + esc(k.email || '—') + '</td><td>' + (k.opt_out ? '<span class="bdg merah">Opt-out</span>' : k.status === 'Aktif' ? '<span class="bdg hijau">Aktif</span>' : '<span class="bdg abu">Nonaktif</span>') + '</td><td class="k">' + k.jumlah_pesan + '</td>' +
        '<td class="aksi-sel"><button class="btn kecil hantu" data-aksi="uji" data-id="' + k.id + '" title="Kirim pesan uji">' + ik('sparkle', 's') + ' Uji</button><button class="btn kecil hantu" data-aksi="riwayat" data-id="' + k.id + '" title="Riwayat">' + ik('history', 's') + '</button><button class="btn kecil hantu" data-aksi="kontakUbah" data-id="' + k.id + '">' + ik('edit', 's') + '</button><button class="btn kecil hantu" data-aksi="kontakStatus" data-id="' + k.id + '" data-st="' + (k.status === 'Aktif' ? 'Nonaktif' : 'Aktif') + '">' + (k.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button></td></tr>';
    }).join('') + '</tbody></table></div>' : kosong('users', 'Belum ada kontak', 'Tambahkan nomor WhatsApp atau email Anda sendiri sebagai penerima.')) + '</div>';
  h += '<div class="kartu rapat"><div class="kartu-kepala"><div><h2>Antrean Pengiriman</h2><p>Antri ' + (stat.Antri || 0) + ' · Terkirim ' + (stat.Terkirim || 0) + ' · Gagal ' + (stat.Gagal || 0) + '</p></div>' + (stat.Gagal ? '<button class="btn kecil" data-aksi="ulang">' + ik('refresh', 's') + ' Kirim ulang yang gagal</button>' : '') + '</div>' +
    (n.antrean.length ? '<div class="tbl-wadah" style="margin-top:14px"><table class="tbl"><thead><tr><th>Waktu</th><th>Kanal</th><th>Tujuan</th><th>Kejadian</th><th>Status</th><th>Respons</th></tr></thead><tbody>' + n.antrean.map(function (a) { return '<tr><td style="white-space:nowrap">' + esc(F.relatif(a.dibuat)) + '</td><td>' + (a.kanal === 'WA' ? ik('wa', 's') : ik('mail', 's')) + '</td><td>' + esc(a.nama || a.tujuan) + '<br><small class="redup">' + esc(a.tujuan) + '</small></td><td><small>' + esc(a.event) + '</small></td><td><span class="bdg ' + ({ Terkirim: 'hijau', Gagal: 'merah', Antri: 'biru', Batal: 'abu' }[a.status] || 'abu') + '">' + esc(a.status) + '</span></td><td><small class="redup">' + esc(a.respon || '') + '</small></td></tr>'; }).join('') + '</tbody></table></div>' : '<div style="padding:0 22px 22px" class="redup">Belum ada notifikasi.</div>') + '</div>';
  return h;
}
function tabPengguna(ctx, s) {
  var form = function (u) {
    u = u || { peran: 'user' };
    var L = Lapis.buka({ judul: u.id ? 'Ubah pengguna' : 'Pengguna baru', isi: '<div class="field"><label class="lbl">Email Google</label><input class="inp" name="email" type="email" value="' + esc(u.email || '') + '"></div><div class="field"><label class="lbl">Nama</label><input class="inp" name="nama" value="' + esc(u.nama || '') + '"></div><div class="field"><label class="lbl">Peran</label><select class="inp" name="peran">' + Object.keys(s.peran).map(function (k) { return '<option value="' + k + '"' + (u.peran === k ? ' selected' : '') + '>' + esc(s.peran[k]) + '</option>'; }).join('') + '</select></div><div class="kotak-info info">' + ik('info', 's') + '<p>Pengguna masuk dengan tombol <b>Masuk dengan Google</b> memakai email ini. Personal User dapat melihat semua data dan mencatat transaksi, tetapi tidak dapat mengubah pengaturan.</p></div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
    L.el.querySelector('[data-simpan]').onclick = function () { var btn = this, v = nilaiForm(L.el); if (u.id) v.id = u.id; sibuk(btn, true); T('pengguna.simpan', v, { sesudah: [['set.ambil', {}]] }).then(function () { L.tutup(); toast('Pengguna disimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(L.el, er.fields)) toastGalat(er); }); };
  };
  ctx.aksi.baru = function () { form(); };
  ctx.aksi.ubah = function (b) { form(s.pengguna.filter(function (x) { return x.id === b.dataset.id; })[0]); };
  ctx.aksi.status = function (b) { simpanCepat('pengguna.status', { id: b.dataset.id, status: b.dataset.st }, 'Status pengguna diubah.', [['set.ambil', {}]]); };
  return '<div class="kartu rapat"><div class="kartu-kepala"><div><h2>Pengguna & Peran</h2><p>Tahap awal untuk penggunaan pribadi; struktur sudah siap untuk multi pengguna.</p></div><button class="btn utama kecil" data-aksi="baru">' + ik('plus', 's') + ' Pengguna</button></div>' +
    '<div class="tbl-wadah" style="margin-top:14px"><table class="tbl"><thead><tr><th>Pengguna</th><th>Peran</th><th>Status</th><th></th></tr></thead><tbody>' + s.pengguna.map(function (u) {
      return '<tr><td class="nm"><b>' + esc(u.nama) + '</b><small>' + esc(u.email) + '</small></td><td>' + (u.peran === 'owner' ? '<span class="bdg emas">' + esc(s.peran[u.peran]) + '</span>' : '<span class="bdg biru">' + esc(s.peran[u.peran]) + '</span>') + '</td><td>' + (u.status === 'Aktif' ? '<span class="bdg hijau">Aktif</span>' : '<span class="bdg abu">Nonaktif</span>') + '</td><td class="aksi-sel"><button class="btn kecil hantu" data-aksi="ubah" data-id="' + u.id + '">' + ik('edit', 's') + '</button>' + (u.id !== (Sesi.me || {}).id ? '<button class="btn kecil hantu" data-aksi="status" data-id="' + u.id + '" data-st="' + (u.status === 'Aktif' ? 'Nonaktif' : 'Aktif') + '">' + (u.status === 'Aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div></div>' +
    '<div class="kartu"><h3 style="margin:0 0 12px">Matriks hak akses</h3><div class="tbl-wadah"><table class="tbl"><thead><tr><th>Fitur</th><th>Owner</th><th>Personal User</th></tr></thead><tbody>' + [['Dashboard, portofolio, laporan', '✓', '✓'], ['Catat transaksi', '✓', '✓'], ['Ubah/arsip transaksi', '✓ semua', 'milik sendiri'], ['Platform & instrumen', '✓', '—'], ['Kurs, harga manual, notifikasi', '✓', '—'], ['Pengguna & keamanan', '✓', '—'], ['Unduh & cetak laporan', '✓', '✓']].map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
}
function tabKeamanan(ctx, s) {
  var g = s.rahasia.GOOGLE_CLIENT_ID;
  ctx.aksi.cid = function (b) { var v = b.closest('.kartu').querySelector('[name=GOOGLE_CLIENT_ID]').value.trim(); if (!v) return toast('Tempel Client ID dulu.', 'peringatan'); sibuk(b, true); T('set.rahasia', { nilai: { GOOGLE_CLIENT_ID: v } }, { sesudah: [['set.ambil', {}]] }).then(function () { simpanLokal('wiq_cid', v); toast('Client ID disimpan. Tombol Masuk dengan Google kini aktif.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); if (!tampilGalatForm(b.closest('.kartu'), er.fields)) toastGalat(er); }); };
  ctx.aksi.sandi = function (b) { var box = b.closest('.kartu'), v = nilaiForm(box); if (v.sandi !== v.ulang) return tampilGalatForm(box, { ulang: 'Kata sandi tidak sama.' }); sibuk(b, true); T('darurat.ganti', { sandi: v.sandi }, { tanpaEfek: true }).then(function () { sibuk(b, false); $$('input', box).forEach(function (x) { x.value = ''; }); toast('Kata sandi akses darurat diganti. Sesi darurat lain telah dicabut.'); }).catch(function (er) { sibuk(b, false); if (!tampilGalatForm(box, er.fields)) toastGalat(er); }); };
  return '<div class="kartu"><div class="kartu-kepala"><div><h2>' + ik('key', 's') + ' Login Google</h2><p>Client ID OAuth dari Google Cloud Console (aman untuk ditampilkan).</p></div>' + (g.ada ? '<span class="bdg hijau">Aktif</span>' : '<span class="bdg abu">Belum diatur</span>') + '</div><div class="field"><label class="lbl">Client ID</label><input class="inp" name="GOOGLE_CLIENT_ID" value="' + esc(g.tampil || '') + '" placeholder="1234567890-abc….apps.googleusercontent.com"></div><div class="bantu">Tambahkan alamat situs ini (' + esc(location.origin) + ') di <b>Authorized JavaScript origins</b>.</div><div style="text-align:right;margin-top:14px"><button class="btn utama" data-aksi="cid">Simpan Client ID</button></div></div>' +
    '<div class="kartu"><div class="kartu-kepala"><div><h2>' + ik('lock', 's') + ' Akses Darurat</h2><p>Nama pengguna <b>' + esc(s.darurat.user) + '</b>. Dikunci 15 menit setelah 5 kali salah.' + (s.darurat.terkunci ? ' <span class="bdg merah">Sedang terkunci</span>' : '') + '</p></div></div><div class="grid-form"><div class="field"><label class="lbl">Kata sandi baru</label><input class="inp" type="password" name="sandi" autocomplete="new-password"></div><div class="field"><label class="lbl">Ulangi kata sandi</label><input class="inp" type="password" name="ulang" autocomplete="new-password"></div></div><div class="bantu">Minimal 10 karakter, berisi huruf dan angka. Lupa? Jalankan <code>resetAksesDarurat</code> di editor Apps Script.</div><div style="text-align:right;margin-top:14px"><button class="btn utama" data-aksi="sandi">Ganti kata sandi</button></div></div>' +
    '<div class="kartu"><h3 style="margin:0 0 10px">' + ik('shield', 's') + ' Cara data Anda dilindungi</h3><ul style="margin:0;padding-left:20px;color:var(--teks-2);display:grid;gap:6px"><li>Token Fonnte, kunci sesi, dan hash sandi hanya disimpan di <b>Script Properties</b>, bukan di spreadsheet atau kode.</li><li>Setiap permintaan diperiksa token sesi bertanda tangan HMAC (berlaku 12 jam, diperbarui otomatis).</li><li>Login Google diverifikasi di server; email harus terdaftar dan aktif.</li><li>Data keuangan di browser hanya disimpan sementara per tab (sessionStorage) dan dihapus saat keluar.</li><li>Hapus transaksi = arsip; data tidak pernah hilang permanen.</li></ul></div>';
}
function tabImpor(ctx, s, m) {
  var S = st('impor', { mode: 'csv' });
  ctx.aksi.mode = function (b) { S.mode = b.dataset.v; Router.tampilkan({ diam: true }); };
  var TARGET = ['tanggal', 'platform', 'instrumen', 'kode', 'kategori', 'jenis', 'jumlah', 'harga', 'biaya', 'mata_uang', 'kurs', 'jatuh_tempo', 'catatan', 'id'];
  var WAJIB = { tanggal: 1, platform: 1, jumlah: 1 };
  var gambarPeta = function (wadah, kolom, peta, sumber) {
    wadah.innerHTML = '<h3 style="margin:18px 0 6px">Pemetaan kolom</h3><p class="bantu" style="margin:0 0 12px">Kolom ditebak otomatis dari nama header. Periksa lalu tekan Pindai.</p><div class="grid-form">' + TARGET.map(function (t) { return '<div class="field"><label class="lbl">' + t + (WAJIB[t] ? ' *' : '') + '</label><select class="inp" data-peta="' + t + '"><option value="">— tidak dipakai —</option>' + kolom.map(function (k) { return '<option' + (peta[t] === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></div>'; }).join('') + '</div>' +
      '<div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap"><button class="btn" data-aksi="pindai">' + ik('search', 's') + ' Pindai (tanpa menulis)</button><button class="btn utama" data-aksi="impor" disabled>' + ik('upload', 's') + ' Impor sekarang</button></div><div id="hasil-impor"></div>';
    ctx._sumber = sumber;
  };
  var ambilPeta = function () { var p = {}; $$('[data-peta]', ctx.el).forEach(function (x) { if (x.value) p[x.dataset.peta] = x.value; }); return p; };
  var jalankan = function (dry, btn) {
    var src = ctx._sumber, payload = Object.assign({ peta: ambilPeta(), dryRun: dry }, src);
    sibuk(btn, true);
    var p = dry ? API.panggil('migrasi.jalankan', payload, { tanpaEfek: true, batasMs: 120000 }) : T('migrasi.jalankan', payload, { batasMs: 240000 });
    p.then(function (r) {
      sibuk(btn, false);
      $('#hasil-impor', ctx.el).innerHTML = '<div class="kotak-info ' + (dry ? 'info' : 'ok') + '" style="margin-top:16px">' + ik(dry ? 'info' : 'check-c', 's') + '<div><p><b>' + (dry ? 'Hasil pindai' : 'Impor selesai') + ':</b> ' + r.tambah + ' baru, ' + r.ubah + ' diubah, ' + r.lewati + ' dilewati dari ' + r.total + ' baris.</p>' + (r.platformBaru.length ? '<p>Platform baru: ' + esc(r.platformBaru.join(', ')) + '</p>' : '') + (r.instrumenBaru.length ? '<p>Instrumen baru: ' + esc(r.instrumenBaru.join(', ')) + '</p>' : '') + (r.galat.length ? '<p>Dilewati karena galat:<br>' + r.galat.map(esc).join('<br>') + '</p>' : '') + '</div></div>';
      var bi = $('[data-aksi=impor]', ctx.el); if (bi) bi.disabled = !(dry && (r.tambah || r.ubah));
      if (!dry) { toast(r.tambah + ' transaksi diimpor.'); Data.hapusSemua(); }
    }).catch(function (er) { sibuk(btn, false); toastGalat(er); });
  };
  ctx.aksi.pindai = function (b) { jalankan(true, b); };
  ctx.aksi.impor = function (b) { konfirmasi({ judul: 'Impor data?', pesan: 'Data akan ditambahkan ke database WEALTHIQ. Sumber tidak diubah. Impor ulang aman (tidak membuat data ganda).', ya: 'Impor' }).then(function (ya) { if (ya) jalankan(false, b); }); };
  ctx.on('change', '#berkas-csv', function (inp) {
    var f = inp.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var rows = parseCSV(String(r.result)); if (rows.length < 2) return toast('CSV kosong atau tidak terbaca.', 'galat');
      var head = rows[0].map(function (x) { return x.trim(); }), data = rows.slice(1).filter(function (x) { return x.join('').trim(); }).map(function (x) { var o = {}; head.forEach(function (h, i) { o[h] = x[i] == null ? '' : x[i]; }); return o; });
      if (data.length > 3000) toast('Hanya 3.000 baris pertama yang diproses per impor.', 'peringatan');
      $('#info-csv', ctx.el).textContent = f.name + ' · ' + data.length + ' baris · ' + head.length + ' kolom';
      gambarPeta($('#peta-wadah', ctx.el), head, tebakPetaKlien(head), { baris: data.slice(0, 3000), kolom: head });
    };
    r.readAsText(f);
  });
  ctx.aksi.bukaSS = function (b) {
    var v = $('[name=sumber]', ctx.el).value.trim(); if (!v) return toast('Tempel ID atau URL spreadsheet lama.', 'peringatan');
    sibuk(b, true);
    API.panggil('migrasi.pindai', { sumber: v }, { batasMs: 90000 }).then(function (r) {
      sibuk(b, false);
      ctx._ss = r;
      $('#pilih-tab', ctx.el).innerHTML = '<label class="lbl" style="margin-top:14px">Tab berisi transaksi di "' + esc(r.judul) + '"</label><select class="inp" id="tab-ss">' + r.tab.map(function (t, i) { return '<option value="' + i + '">' + esc(t.nama) + ' (' + t.baris + ' baris)</option>'; }).join('') + '</select>';
      var pilih = function () { var t = r.tab[+$('#tab-ss', ctx.el).value]; gambarPeta($('#peta-wadah', ctx.el), t.kolom, t.peta, { sumber: v, tab: t.nama }); };
      $('#tab-ss', ctx.el).onchange = pilih; pilih();
    }).catch(function (er) { sibuk(b, false); toastGalat(er); });
  };
  return '<div class="kartu"><div class="kartu-kepala"><div><h2>Impor Data Lama</h2><p>Pindahkan catatan dari spreadsheet lama atau ekspor CSV broker. Sumber hanya dibaca, tidak pernah diubah.</p></div><div class="seg"><button data-aksi="mode" data-v="csv" class="' + (S.mode === 'csv' ? 'aktif' : '') + '">Berkas CSV</button><button data-aksi="mode" data-v="ss" class="' + (S.mode === 'ss' ? 'aktif' : '') + '">Google Sheets lama</button></div></div>' +
    (S.mode === 'csv' ? '<label class="btn" style="cursor:pointer">' + ik('upload', 's') + ' Pilih berkas CSV<input type="file" id="berkas-csv" accept=".csv,text/csv" hidden></label> <span class="redup" id="info-csv" style="margin-left:8px"></span>' :
      '<div class="field"><label class="lbl">ID atau URL spreadsheet lama</label><div style="display:flex;gap:10px"><input class="inp" name="sumber" placeholder="https://docs.google.com/spreadsheets/d/…"><button class="btn" data-aksi="bukaSS">Buka</button></div><div class="bantu">Spreadsheet harus dimiliki atau dibagikan ke akun Google pemilik aplikasi.</div></div><div id="pilih-tab"></div>') +
    '<div id="peta-wadah"></div></div>' +
    '<div class="kartu"><h3 style="margin:0 0 10px">Format yang dikenali</h3><p class="redup" style="margin:0 0 10px">Header boleh berbahasa Indonesia atau Inggris. Minimal kolom: <b>tanggal</b>, <b>platform</b>, <b>instrumen/kode</b>, <b>jumlah</b>. Jenis: beli/buy, jual/sell, setor/deposit, tarik/withdraw, bunga/interest, dividen/dividend.</p><pre class="kode">Tanggal,Platform,Kode,Instrumen,Jenis,Jumlah,Harga,Biaya\n05/01/2025,Stockbit,TLKM,Telkom Indonesia,beli,1000,3100,4650\n12/02/2025,Bank JAGO,USD,Dolar AS (USD),setor,500,1,0</pre><p class="bantu">Tanggal dd/mm/yyyy atau yyyy-mm-dd. Platform/instrumen yang belum ada dibuat otomatis dan kategorinya ditebak (bisa diubah setelahnya).</p></div>';
}
function parseCSV(t) {
  t = t.replace(/^﻿/, ''); var pemisah = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  var rows = [], row = [], cur = '', q = false;
  for (var i = 0; i < t.length; i++) {
    var c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === pemisah) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
function tebakPetaKlien(head) {
  var A = { tanggal: ['tanggal', 'tgl', 'date', 'waktu', 'trade date'], platform: ['platform', 'broker', 'aplikasi', 'bank', 'akun', 'exchange'], instrumen: ['instrumen', 'instrument', 'aset', 'asset', 'nama instrumen', 'nama aset', 'saham', 'nama'], kode: ['kode', 'ticker', 'symbol', 'simbol'], kategori: ['kategori', 'category', 'asset class'], jenis: ['jenis', 'type', 'tipe', 'transaksi', 'side', 'aksi'], jumlah: ['jumlah', 'qty', 'quantity', 'unit', 'lembar', 'gram', 'volume', 'nominal'], harga: ['harga', 'price', 'harga satuan', 'unit price'], biaya: ['biaya', 'fee', 'komisi', 'commission'], mata_uang: ['mata uang', 'currency', 'ccy'], kurs: ['kurs', 'rate', 'fx'], jatuh_tempo: ['jatuh tempo', 'maturity'], catatan: ['catatan', 'keterangan', 'note', 'notes', 'memo'], id: ['id', 'id transaksi', 'transaction id', 'ref'] };
  var norm = function (s) { return String(s).toLowerCase().replace(/[_\-.]+/g, ' ').replace(/\s+/g, ' ').trim(); }, peta = {}, pakai = {};
  Object.keys(A).forEach(function (t) { var c = head.filter(function (h) { return !pakai[h] && A[t].indexOf(norm(h)) > -1; })[0]; if (c) { peta[t] = c; pakai[c] = 1; } });
  return peta;
}
function tabSistem(ctx, s) {
  ctx.aksi.cache = function (b) { sibuk(b, true); T('cache.bersihkan', {}).then(function () { Data.hapusSemua(); toast('Cache server & lokal dibersihkan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
  var pemicu = ['pemicuMenit', 'pemicuHarga', 'pemicuHarian'];
  return '<div class="kartu"><div class="kartu-kepala"><div><h2>Informasi Sistem</h2></div></div>' +
    '<div class="baris-set"><div><b>Versi</b><small>Aplikasi ' + APP_VERSI + ' · Server ' + esc(s.sistem.versi) + ' · respons terakhir ' + API.lastMs + ' ms</small></div></div>' +
    '<div class="baris-set"><div><b>Database</b><small>Google Sheets milik akun pemilik</small></div><a class="btn kecil" href="' + esc(s.sistem.spreadsheetUrl) + '" target="_blank" rel="noopener">' + ik('ext', 's') + ' Buka Sheets</a></div>' +
    '<div class="baris-set"><div><b>Folder Drive</b><small>Laporan PDF & bukti transaksi</small></div><a class="btn kecil" href="' + esc(s.sistem.folderUrl) + '" target="_blank" rel="noopener">' + ik('ext', 's') + ' Buka Drive</a></div>' +
    '<div class="baris-set"><div><b>Pemicu otomatis</b><small>' + pemicu.map(function (p) { return (s.sistem.pemicu.indexOf(p) > -1 ? '✓ ' : '✗ ') + p; }).join(' · ') + '</small></div>' + (pemicu.every(function (p) { return s.sistem.pemicu.indexOf(p) > -1; }) ? '<span class="bdg hijau">Lengkap</span>' : '<span class="bdg merah">Jalankan setupAppEnvironment</span>') + '</div>' +
    '<div class="baris-set"><div><b>Bersihkan cache</b><small>Pakai setelah mengedit data langsung di Google Sheets.</small></div><button class="btn kecil" data-aksi="cache">' + ik('refresh', 's') + ' Bersihkan</button></div></div>' +
    '<div class="kotak-info info">' + ik('info', 's') + '<p>Perubahan langsung di Google Sheets terlihat di aplikasi paling lambat 1 jam, atau segera setelah menekan Bersihkan cache. Pemicu per menit memakai kuota waktu Apps Script (akun gratis ±90 menit/hari); fungsi berhenti cepat bila tidak ada pekerjaan.</p></div>';
}

/* ================= BANTUAN ================= */
Router.daftar('bantuan', {
  judul: 'Bantuan',
  render: function (ctx) {
    var faq = [
      ['Bagaimana cara mencatat saham yang sudah saya miliki sejak lama?', 'Catat sebagai transaksi <b>Beli</b> dengan tanggal dan harga rata-rata dari aplikasi broker. Harga rata-rata, untung/rugi, dan bobot akan dihitung otomatis.'],
      ['Saldo tabungan dan deposito dicatat sebagai apa?', 'Gunakan jenis <b>Setor</b> (nominal rupiah) pada instrumen Tabungan/Deposito. Bunga dicatat dengan jenis <b>Bunga</b> dan otomatis menambah saldo. Isi tanggal jatuh tempo deposito agar pengingat berjalan.'],
      ['Bagaimana mencatat USD di Bank JAGO?', 'Pilih instrumen <b>Dolar AS (USD)</b>, jenis Beli/Setor, mata uang USD, jumlah dalam dolar, dan kurs saat membeli. Selisih kurs terhitung sebagai untung/rugi.'],
      ['Saham AS di Gotrade/Nanovest pecahan bisa?', 'Bisa. Jumlah menerima desimal (mis. 0,25 lembar). Harga dalam USD; isi kurs saat transaksi.'],
      ['Mengapa harga emas berbeda dengan Laku Emas?', 'Harga otomatis adalah harga emas dunia per gram. Platform menetapkan harga jual-beli sendiri. Ubah sumber harga instrumen emas ke MANUAL di menu Pasar bila ingin memakai harga buyback platform.'],
      ['Seberapa sering harga diperbarui?', 'Otomatis setiap 15 menit (bisa diatur) dan setiap kali Anda menekan Perbarui harga. Snapshot net worth harian dibuat pukul 22.30.'],
      ['Saya menghapus transaksi, apakah hilang?', 'Tidak. Transaksi diarsipkan dan bisa dipulihkan dari Transaksi → Arsip.'],
      ['Apakah data saya aman?', 'Data tersimpan di Google Sheets milik Anda sendiri. Akses hanya untuk email terdaftar. Rahasia disimpan di Script Properties, bukan di kode atau spreadsheet.']
    ];
    ctx.el.innerHTML = judulKepala('Bantuan', 'Jawaban singkat untuk pertanyaan yang sering muncul.') +
      '<div class="grid g84"><div style="display:grid;gap:10px">' + faq.map(function (f) { return '<details class="faq"><summary>' + f[0] + '</summary><p>' + f[1] + '</p></details>'; }).join('') + '</div>' +
      '<div style="display:grid;gap:20px;align-content:start"><div class="kartu"><h3 style="margin:0 0 10px">Pintasan</h3><div class="baris-set"><span>Cari apa saja</span><span><kbd>Ctrl</kbd> <kbd>K</kbd></span></div><div class="baris-set"><span>Transaksi baru</span><kbd>N</kbd></div><div class="baris-set"><span>Tutup jendela</span><kbd>Esc</kbd></div></div>' +
      '<div class="kartu"><h3 style="margin:0 0 6px">WEALTHIQ ' + APP_VERSI + '</h3><p class="redup" style="margin:0">Personal Wealth Management System berbasis Google Apps Script & Google Sheets.</p></div></div></div>';
  }
});
