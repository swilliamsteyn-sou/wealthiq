/* =====================================================================
 * hal-utama.js — Halaman Dashboard, Portofolio, Pasar, Watchlist.
 * Setiap halaman mendeklarasikan datanya di muat(q) dengan kunci yang
 * sama persis dengan yang dipakai render → prefetch & cache selalu kena.
 * ===================================================================== */
var IKON_KAT = { 'Saham ID': 'trend', 'Saham US': 'globe', 'Emas': 'gem', 'Kripto': 'btc', 'Valas': 'dollar', 'Deposito': 'piggy', 'Tabungan': 'wallet', 'Reksa Dana': 'layers', 'Obligasi': 'file', 'Lainnya': 'sparkle' };
var WARNA_KAT = { 'Saham ID': '#10B981', 'Saham US': '#3B82F6', 'Emas': '#D4AF37', 'Kripto': '#8B5CF6', 'Valas': '#64748B', 'Deposito': '#F59E0B', 'Tabungan': '#06B6D4', 'Reksa Dana': '#EC4899', 'Obligasi': '#14B8A6', 'Lainnya': '#94A3B8' };
function ikKat(kat, warna) { var w = warna || WARNA_KAT[kat] || '#94A3B8'; return '<span class="ik-bulat" style="color:' + w + ';background:color-mix(in srgb,' + w + ' 14%, transparent)">' + ik(IKON_KAT[kat] || 'sparkle') + '</span>'; }
function kosong(ikon, judul, pesan, cta) { return '<div class="kosong"><div class="ik-kosong">' + ik(ikon, 'l') + '</div><h3>' + esc(judul) + '</h3><p>' + esc(pesan) + '</p>' + (cta || '') + '</div>'; }
function sapaan() { var h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }
var PERIODE = [['1W', 7], ['1M', 30], ['3M', 90], ['6M', 180], ['1Y', 365], ['ALL', 0]];
function potongSeri(seri, kode) { var p = PERIODE.filter(function (x) { return x[0] === kode; })[0]; if (!p || !p[1]) return seri; var batas = geserHari(hariIni(), -p[1]); var s = seri.filter(function (x) { return x[0] >= batas; }); if (!s.length && seri.length) s = seri.slice(-1); return s; }
function segPeriode(aktif, aksi) { return '<div class="seg" role="group" aria-label="Periode">' + PERIODE.map(function (p) { return '<button data-aksi="' + aksi + '" data-p="' + p[0] + '" class="' + (p[0] === aktif ? 'aktif' : '') + '">' + (p[0] === 'ALL' ? 'Semua' : p[0]) + '</button>'; }).join('') + '</div>'; }
function judulKepala(judul, sub, aksi) { return '<div class="kepala"><div><h1>' + judul + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="aksi">' + aksi + '</div>' : '') + '</div>'; }

/* ================= DASHBOARD ================= */
var _idSpark = 0;
/* Sparkline berisi area (kartu Net Worth di HP) */
function sparkArea(arr, warna) {
  if (!arr || arr.length < 2) return '';
  var w = 300, h = 72, mn = Math.min.apply(null, arr), mx = Math.max.apply(null, arr), rg = mx - mn || 1, id = 'sa' + (++_idSpark);
  var garis = arr.map(function (v, i) { return (i ? 'L' : 'M') + (i / (arr.length - 1) * w).toFixed(1) + ' ' + (h - 6 - (v - mn) / rg * (h - 18)).toFixed(1); }).join(' ');
  return '<svg class="kh-spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + warna + ';stop-opacity:.32"/><stop offset="1" style="stop-color:' + warna + ';stop-opacity:0"/></linearGradient></defs>' +
    '<path d="' + garis + ' L' + w + ' ' + h + ' L0 ' + h + 'Z" fill="url(#' + id + ')"/><path d="' + garis + '" fill="none" style="stroke:' + warna + '" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>';
}
function ubin(warna, ikon, label, nilai, sub) { return '<div class="ubin ubin-' + warna + '"><div class="ubin-kepala"><span class="ubin-ik">' + ik(ikon) + '</span><span>' + label + '</span></div><div class="ubin-nilai n fit">' + nilai + '</div><div class="ubin-sub">' + sub + '</div></div>'; }

Router.daftar('dashboard', {
  judul: 'Dashboard', kerangka: 'dashboard',
  muat: function () { return [['dash.data', {}]]; },
  render: function (ctx) {
    var S = st('dashboard', { p: '1Y' });
    return Q('dash.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var HP = Layar.hp();
      var r = d.ringkasan, me = Sesi.me || {}, set = (Sesi.boot && Sesi.boot.set) || {};
      var nama = me.peran === 'owner' && set.NAMA_PEMILIK && (set.NAMA_PEMILIK !== 'Owner' || me.darurat) ? set.NAMA_PEMILIK : (me.nama || 'Owner');
      var h = judulKepala(sapaan() + ', ' + esc(nama.split(' ')[0]), esc(F.tglPanjang()) + ' &nbsp;•&nbsp; <span class="sinkron">Harga ' + esc(F.relatif(d.hargaTerakhir)) + '</span>',
        '<button class="btn" data-aksi="harga">' + ik('refresh', 's') + ' Perbarui harga</button><a class="btn" href="#/laporan">' + ik('download', 's') + ' Laporan</a><button class="btn utama tetap" data-aksi="tambah">' + ik('plus', 's') + ' Transaksi</button>');
      ctx.aksi.tambah = function () { FormTrx.buka(); };
      ctx.aksi.harga = function (b) { perbaruiHarga(b); };
      if (!d.jumlahPosisi) {
        ctx.el.innerHTML = h + '<div class="kartu">' + kosong('wallet', 'Belum ada aset tercatat', 'Mulai dengan mencatat saldo atau pembelian pertama Anda. Platform dan instrumen umum sudah disiapkan.', '<button class="btn utama" data-aksi="tambah">' + ik('plus', 's') + ' Catat transaksi pertama</button>' + (Sesi.owner() ? ' <a class="btn" href="#/pengaturan?tab=impor">' + ik('upload', 's') + ' Impor dari spreadsheet / CSV</a>' : '')) + '</div>';
        return;
      }
      var p7 = d.perubahan7, p30 = d.perubahan30;
      /* ----- blok yang dipakai desktop & HP ----- */
      var peringatan = r.tanpaHarga ? '<div class="kotak-info peringatan' + (HP ? '' : ' mb') + '">' + ik('alert', 's') + '<p>' + r.tanpaHarga + ' posisi belum punya harga pasar, sementara dinilai dengan harga rata-rata. <a class="tautan" href="#/pasar">Lihat di Pasar</a></p></div>' : '';
      var blokPasar = '<div class="kartu' + (HP ? '' : ' mb') + '"><div class="kartu-kepala"><div><h2>' + ik('candle', 's') + ' Market Watch</h2></div><a class="tautan" href="#/pasar">Lihat semua</a></div>' +
        (d.pasar.length ? '<div class="strip">' + d.pasar.map(function (m) { return '<div class="mini" title="' + esc(m.nama) + '"><b>' + esc(m.kode) + '</b><span class="' + kelasTanda(m.pct) + '" style="font-size:12px;font-weight:600;text-align:right">' + F.pct(m.pct, true) + '</span><span class="h">' + F.uang(m.harga, m.mu) + '</span><span class="sp">' + G.spark(m.spark, null, 170, 30) + '</span></div>'; }).join('') + '</div>' : '<p class="redup" style="margin:0">Tambahkan instrumen ke <a class="tautan" href="#/watchlist">Watchlist</a> untuk memantaunya di sini.</p>') + '</div>';
      var blokTerbaru = '<div class="kartu"><div class="kartu-kepala"><h2>Transaksi Terbaru</h2><a class="tautan" href="#/transaksi">Lihat semua</a></div><div class="daftar">' + (d.trxTerbaru.length ? d.trxTerbaru.map(function (t) { var masuk = t.jenis === 'Beli' || t.jenis === 'Setor'; return '<div class="baris">' + ikKat(t.kategori) + '<div style="min-width:0"><div class="judul-baris">' + esc(t.platform) + ' · ' + esc(t.kode || t.instrumen) + '</div><div class="sub-baris">' + esc(t.jenis.replace('_', ' ')) + ' ' + F.qty(t.jumlah, t.jenis === 'Bunga' || t.jenis === 'Dividen' ? '' : t.satuan) + ' · ' + F.tgl(t.tanggal) + '</div></div><div class="nilai-baris n ' + (masuk ? 'neg' : 'pos') + '">' + (masuk ? '−' : '+') + F.rp(t.total) + '</div></div>'; }).join('') : '<p class="redup">Belum ada transaksi.</p>') + '</div></div>';
      var blokTeratas = '<div class="kartu"><div class="kartu-kepala"><h2>Kepemilikan Teratas</h2><a class="tautan" href="#/portofolio">Lihat semua</a></div>' + d.teratas.map(function (t) { return '<div style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px"><span class="judul-baris">' + esc(t.instrumen) + '</span><span class="redup num">' + F.pct(t.bobot, false, 1) + '</span></div><div style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px" class="redup"><span class="plt-sel">' + logoPlat(t.platform) + esc(t.platform) + '</span><span class="n">' + F.rp(t.nilai) + '</span></div><div class="batang-bobot"><i style="width:' + Math.min(100, t.bobot) + '%;background:' + t.warna + '"></i></div></div>'; }).join('') + '</div>';
      var blokJT = '<div class="kartu"><div class="kartu-kepala"><h2>Jatuh Tempo Terdekat</h2><a class="tautan" href="#/laporan?jenis=deposito">Jadwal</a></div><div class="daftar">' + (d.jatuhTempo.length ? d.jatuhTempo.map(function (j) { return '<div class="baris">' + logoPlat(j.platform, null, 'besar') + '<div style="min-width:0"><div class="judul-baris">' + esc(j.platform) + '</div><div class="sub-baris n">' + esc(j.instrumen) + ' · ' + F.rpR(j.pokok) + '</div></div><span class="bdg ' + (j.sisaHari <= 7 ? 'oranye' : 'emas') + '">' + (j.sisaHari === 0 ? 'Hari ini' : j.sisaHari + ' hari') + '</span></div>'; }).join('') : '<p class="redup">Tidak ada deposito jatuh tempo dalam 45 hari.</p>') + '</div></div>';
      var blokAlok = '<div class="kartu"><div class="kartu-kepala"><div><h2>Alokasi Aset</h2><p>Berdasarkan ' + (S.alok === 'plt' ? 'platform' : 'jenis') + '</p></div><div class="seg"><button data-aksi="alok" data-v="kat" class="' + (S.alok !== 'plt' ? 'aktif' : '') + '">Jenis</button><button data-aksi="alok" data-v="plt" class="' + (S.alok === 'plt' ? 'aktif' : '') + '">Platform</button></div></div><div class="donat-wadah"><div id="g-alok"></div><div class="legenda" id="leg-alok"></div></div></div>';
      var blokPerf = '<div class="kartu"><div class="kartu-kepala"><div><h2>Performa Portofolio</h2><p>Perkembangan net worth & modal</p></div>' + segPeriode(S.p, 'periode') + '</div><div id="g-perf"></div><div class="legenda-baris" style="margin-top:10px"><span><i style="background:var(--hijau)"></i>Net worth</span><span><i style="background:var(--emas)"></i>Modal</span></div></div>';

      if (!HP) {
        h += '<div class="grid g4 mb">' +
          '<div class="kartu kpi"><div class="kpi-atas">Nilai Investasi<span class="kpi-ik">' + ik('bars') + '</span></div><div class="kpi-nilai n">' + F.rp(r.investasi) + '</div><div class="kpi-sub">' + (p7.ada ? pil(p7.pct) + ' 7 hari' : 'Saham, emas, kripto & lainnya') + '</div></div>' +
          '<div class="kartu kpi"><div class="kpi-atas">Total Untung/Rugi<span class="kpi-ik">' + ik(r.totalReturn >= 0 ? 'trend' : 'trend-down') + '</span></div><div class="kpi-nilai n ' + kelasTanda(r.totalReturn) + '">' + F.rp(r.totalReturn, true) + '</div><div class="kpi-sub"><span class="' + kelasTanda(r.totalReturnPct) + '">' + F.pct(r.totalReturnPct, true) + '</span> dari modal aktif</div></div>' +
          '<div class="kartu kpi"><div class="kpi-atas">Kas & Deposito<span class="kpi-ik emas">' + ik('wallet') + '</span></div><div class="kpi-nilai n">' + F.rp(r.kas + r.deposito) + '</div><div class="kpi-sub"><span class="n">Deposito ' + F.rpR(r.deposito) + '</span></div></div>' +
          '<div class="kartu kpi utama-kpi"><div class="kpi-atas">Net Worth<span class="kpi-ik">' + ik('shield') + '</span></div><div class="kpi-nilai n">' + F.rp(r.netWorth) + '</div><div class="kpi-sub">' + (p30.ada ? '<span class="n ' + kelasTanda(p30.nilai) + '">' + F.rp(p30.nilai, true) + '</span> 30 hari' : 'Pendapatan bulan ini <span class="n">' + F.rpR(d.pendapatanBulanIni) + '</span>') + '</div></div></div>';
        h += peringatan;
        h += '<div class="grid g84 mb">' + blokPerf.replace('<div class="kartu">', '<div class="kartu">') + blokAlok + '</div>';
        h += blokPasar + '<div class="grid g3">' + blokTerbaru + blokTeratas + blokJT + '</div>';
      } else {
        /* ----- HP: sapaan + kartu Net Worth + ubin ringkas + aksi cepat + kartu ----- */
        ctx.el.classList.add('dash-hp');
        var naik = !p30.ada || p30.pct >= 0, seri30 = potongSeri(d.seri.map(function (x) { return [x[0], x[1]]; }), '1M').map(function (x) { return x[1]; });
        var mata = ik(document.body.classList.contains('samar') ? 'eye-off' : 'eye');
        h = '<div class="hero-hp"><div class="sapa"><div><small>' + sapaan() + ',</small><b>' + esc(nama.split(' ')[0]) + ' 👋</b></div><button class="avatar" data-aksi="akun" aria-label="Menu akun">' + esc(inisial(nama)) + '</button></div>' +
          '<div class="kartu-hero"><div class="kh-atas"><span>Total Kekayaan Bersih</span><button class="tombol-ikon js-mata" data-aksi="mata" aria-label="Sembunyikan atau tampilkan nominal">' + mata + '</button></div>' +
          '<div class="kh-nilai n fit">' + F.rp(r.netWorth) + '</div>' +
          '<div class="kh-sub">' + (p30.ada ? pil(p30.pct) + '<span>30 hari</span><span class="n ' + kelasTanda(p30.nilai) + '">' + F.rp(p30.nilai, true) + '</span>' : '<span>Pendapatan bulan ini <b class="n">' + F.rpR(d.pendapatanBulanIni) + '</b></span>') + '</div>' +
          sparkArea(seri30, naik ? 'var(--hijau)' : 'var(--merah)') + '</div></div>' +
          '<div class="blok-hp">' +
          '<div class="ubin-grid" style="margin-top:0">' +
            ubin('biru', 'bars', 'Investasi', F.rp(r.investasi), p7.ada ? pil(p7.pct) + '7 hari' : 'Saham, emas, kripto') +
            ubin(r.totalReturn >= 0 ? 'hijau' : 'merah', r.totalReturn >= 0 ? 'trend' : 'trend-down', 'Untung/Rugi', F.rp(r.totalReturn, true), '<span class="' + kelasTanda(r.totalReturnPct) + '">' + F.pct(r.totalReturnPct, true) + '</span> dari modal') +
            ubin('emas', 'wallet', 'Kas & Deposito', F.rp(r.kas + r.deposito), 'Deposito <span class="n">' + F.rpR(r.deposito) + '</span>') +
            ubin('hijau', 'piggy', 'Bunga & Dividen', F.rp(d.pendapatanBulanIni), 'Bulan ini') +
          '</div>' +
          '<div class="aksi-cepat"><button data-aksi="tambah"><span class="bulat">' + ik('plus') + '</span>Transaksi</button><button data-aksi="harga"><span class="bulat">' + ik('refresh') + '</span>Harga</button><a href="#/laporan"><span class="bulat">' + ik('file') + '</span>Laporan</a><a href="#/pasar"><span class="bulat">' + ik('candle') + '</span>Pasar</a></div>' +
          '<p class="redup" style="margin:-6px 0 0;text-align:center;font-size:12px">Harga diperbarui ' + esc(F.relatif(d.hargaTerakhir)) + '</p>' +
          peringatan + blokAlok + blokPerf + blokPasar + blokTerbaru + blokTeratas + blokJT + '</div>';
      }
      ctx.el.innerHTML = h;
      var gambarPerf = function () {
        var nilai = potongSeri(d.seri.map(function (x) { return [x[0], x[1]]; }), S.p);
        var mulai = nilai.length ? nilai[0][0] : hariIni(), modal = [], akhir = null;
        d.seriModal.forEach(function (x) { if (x[0] < mulai) akhir = x[1]; else modal.push(x); });
        if (akhir !== null) modal.unshift([mulai, akhir]);
        if (modal.length) modal.push([hariIni(), modal[modal.length - 1][1]]);
        G.area($('#g-perf', ctx.el), [{ nama: 'Net worth', data: nilai, warna: 'var(--hijau)' }, { nama: 'Modal', data: modal, warna: 'var(--emas)', isi: false, putus: true, tebal: 1.6 }], { tinggi: HP ? 200 : 280, kiri: HP ? 52 : 64, label: 'Performa portofolio' });
      };
      var gambarAlok = function () {
        var src = S.alok === 'plt' ? d.perPlatform : d.alokasi;
        G.donat($('#g-alok', ctx.el), src.map(function (a) { return { label: a.label, nilai: a.nilai, warna: a.warna }; }), { tengah: { judul: 'Total', nilai: F.rpR(r.netWorth).replace('Rp ', '') }, besarNilai: 16 });
        $('#leg-alok', ctx.el).innerHTML = src.slice(0, 7).map(function (a) { return '<div class="item"><i style="background:' + a.warna + '"></i><span>' + esc(a.label) + '</span><b>' + F.pct(a.pct, false, 1) + '<small class="n">' + F.rpR(a.nilai) + '</small></b></div>'; }).join('');
      };
      ctx.nanti(gambarPerf); ctx.nanti(gambarAlok);
      ctx.aksi.periode = function (b) { S.p = b.dataset.p; $$('[data-aksi=periode]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarPerf(); };
      ctx.aksi.alok = function (b) { S.alok = b.dataset.v; $$('[data-aksi=alok]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarAlok(); };
      ctx.aksi.akun = function () { Lembar.buka(); };
      ctx.aksi.mata = function () { aturSamar(!document.body.classList.contains('samar')); };
    });
  }
});

/* ================= PORTOFOLIO ================= */
Router.daftar('portofolio', {
  judul: 'Portofolio', kerangka: 'dashboard',
  muat: function () { return [['porto.data', {}]]; },
  render: function (ctx) {
    var S = st('portofolio', { grup: 'platform', tampil: 'grid', tutup: false, urut: 'nilai', arah: -1 });
    if (ctx.q.platform) { S.grup = 'platform'; S.fokus = ctx.q.platform; }
    return Q('porto.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var r = d.ringkasan;
      var semua = d.posisi.filter(function (p) { return S.tutup ? true : p.aktif; });
      if (S.fokus) semua = semua.filter(function (p) { return p.platform_id === S.fokus; });
      var h = judulKepala('Portofolio', 'Kepemilikan lintas saham, emas, kripto, valas, deposito, dan tabungan.',
        '<label class="redup" style="font-size:13px">Kelompok</label><select class="inp" data-ubah="grup" style="width:auto;height:36px"><option value="platform"' + (S.grup === 'platform' ? ' selected' : '') + '>Platform</option><option value="kategori"' + (S.grup === 'kategori' ? ' selected' : '') + '>Jenis aset</option></select>' +
        '<div class="seg tetap"><button data-aksi="tampil" data-v="grid" class="' + (S.tampil === 'grid' ? 'aktif' : '') + '">' + ik('grid', 's') + ' Kartu</button><button data-aksi="tampil" data-v="tabel" class="' + (S.tampil === 'tabel' ? 'aktif' : '') + '">' + ik('table', 's') + ' Tabel</button></div>');
      h += '<div class="kartu rapat mb"><div class="ringkas-strip"><div><small>Net worth</small><b class="n">' + F.rp(r.netWorth) + '</b></div><div><small>Modal aktif</small><b class="n">' + F.rp(r.modal) + '</b></div><div><small>Belum terealisasi</small><b class="n ' + kelasTanda(r.ur) + '">' + F.rp(r.ur, true) + ' <span style="font-size:13px">(' + F.pct(r.urPct, true) + ')</span></b></div><div><small>Terealisasi</small><b class="n ' + kelasTanda(r.realisasi) + '">' + F.rp(r.realisasi, true) + '</b></div><div><small>Bunga & dividen</small><b class="n pos">' + F.rp(r.pendapatan) + '</b></div><div><small>Kurs USD</small><b class="num">' + F.rp(d.kurs) + '</b></div></div></div>';
      h += '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:16px"><label style="display:inline-flex;gap:8px;align-items:center;font-size:13px" class="redup"><span class="saklar"><input type="checkbox" data-ubah="tutup"' + (S.tutup ? ' checked' : '') + '><span></span></span> Tampilkan posisi tertutup</label>' + (S.fokus ? '<span class="chip aktif" data-aksi="hapusFokus">' + esc((semua[0] || {}).platform || 'Platform') + ' ' + ik('x', 's') + '</span>' : '') + '<span class="redup" style="margin-left:auto;font-size:13px">' + semua.length + ' posisi</span></div>';
      if (!semua.length) { ctx.el.innerHTML = h + '<div class="kartu">' + kosong('pie', 'Belum ada kepemilikan', 'Catat pembelian atau setoran pertama untuk melihat portofolio.', '<button class="btn utama" data-aksi="tambah">' + ik('plus', 's') + ' Tambah transaksi</button>') + '</div>'; }
      else if (S.tampil === 'grid') {
        var grup = {}, urutan = [];
        semua.forEach(function (p) { var k = S.grup === 'platform' ? p.platform : p.kategori; if (!grup[k]) { grup[k] = []; urutan.push(k); } grup[k].push(p); });
        urutan.forEach(function (k) {
          var g = grup[k], tot = g.reduce(function (a, p) { return a + p.nilai; }, 0), warna = S.grup === 'platform' ? g[0].warnaPlatform : g[0].warna;
          h += '<div class="grup-judul">' + (S.grup === 'platform' ? logoPlat(k, warna) : '<i style="background:' + warna + '"></i>') + esc(k) + '<small class="n">' + F.rp(tot) + ' · ' + F.pct(r.netWorth ? tot / r.netWorth * 100 : 0, false, 1) + '</small></div><div class="grid-aset">';
          g.forEach(function (p) {
            var bdg = !p.aktif ? '<span class="bdg abu">Tertutup</span>' : p.kategori === 'Deposito' && p.bungaPa ? '<span class="bdg emas">Bunga ' + F.pct(p.bungaPa, false, 1) + ' p.a.</span>' : p.tetap ? '<span class="bdg abu">Saldo</span>' : '<span class="pil ' + (p.ur >= 0 ? 'pos' : 'neg') + '">' + F.pct(p.urPct, true, 1) + ' (' + F.rpR(p.ur, true) + ')</span>';
            h += '<div class="kartu aset"><div class="aset-atas">' + ikKat(p.kategori, p.warna) + '<div style="min-width:0"><div class="judul-baris">' + tautSaham(esc(p.instrumen), p.kode, p.kategori) + '</div><div class="sub-baris">' + esc(S.grup === 'platform' ? p.kategori : p.platform) + (p.tanpaHarga ? ' · <span style="color:var(--emas)">tanpa harga pasar</span>' : '') + '</div></div>' + bdg + '</div>' +
              '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="lbl-kecil">' + (p.aktif ? 'Nilai pasar' : 'Untung/rugi terealisasi') + '</div><div class="besar n ' + (p.aktif ? '' : kelasTanda(p.realisasi)) + '">' + (p.aktif ? F.rp(p.nilai) : F.rp(p.realisasi, true)) + '</div></div>' + (p.tetap ? '' : G.spark(p.spark, null, 96, 36)) + '</div>' +
              '<div class="aset-kaki"><div><div class="lbl-kecil">Jumlah</div><div class="num">' + F.qty(p.qty, p.satuan) + '</div></div><div><div class="lbl-kecil">' + (p.tetap ? 'Modal' : 'Harga rata-rata') + '</div><div class="num n">' + (p.tetap ? F.rp(p.modal) : F.uang(p.avgAsli, p.mu)) + '</div></div>' + (p.tetap ? '' : '<div><div class="lbl-kecil">Harga pasar</div><div class="num">' + F.uang(p.hargaAsli, p.mu) + '</div></div>') + '</div></div>';
          });
          h += '</div>';
        });
      } else {
        var kol = [['instrumen', 'Instrumen', 0], ['qty', 'Jumlah', 1], ['avg', 'Harga rata-rata', 1], ['harga', 'Harga pasar', 1], ['nilai', 'Nilai pasar', 1], ['ur', 'Untung/rugi', 1], ['bobot', 'Bobot', 1]];
        var rows = semua.slice().sort(function (a, b) { var x = a[S.urut], y = b[S.urut]; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * S.arah; });
        h += '<div class="kartu rapat"><div class="tbl-wadah jadi-kartu"><table class="tbl"><thead><tr>' + kol.map(function (k) { return '<th class="urut' + (k[2] ? ' k' : '') + (S.urut === k[0] ? ' aktif' : '') + '" data-aksi="urut" data-k="' + k[0] + '">' + k[1] + '<span class="panah">' + (S.urut === k[0] ? (S.arah > 0 ? '↑' : '↓') : '↕') + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
          rows.map(function (p) { return '<tr><td class="nm"><b>' + esc(p.instrumen) + '</b><small class="plt-sel">' + logoPlat(p.platform, p.warnaPlatform) + esc(p.platform) + ' · ' + esc(p.kategori) + '</small></td><td class="k">' + F.qty(p.qty, p.satuan) + '</td><td class="k n">' + F.uang(p.avgAsli, p.mu) + '</td><td class="k">' + F.uang(p.hargaAsli, p.mu) + '</td><td class="k n"><b>' + F.rp(p.nilai) + '</b></td><td class="k n ' + kelasTanda(p.ur) + '">' + F.rp(p.ur, true) + '<br><small>' + F.pct(p.urPct, true) + '</small></td><td class="k">' + F.pct(p.bobot, false, 1) + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<div class="kartu-baris">' + rows.map(function (p) { return '<div class="kb" data-aksi="buka-kb"><div><div class="judul-baris">' + esc(p.instrumen) + '</div><div class="sub-baris">' + esc(p.platform) + ' · ' + F.qty(p.qty, p.satuan) + '</div></div><div class="kanan"><div class="nilai-baris n">' + F.rp(p.nilai) + '</div><div class="n ' + kelasTanda(p.ur) + '" style="font-size:12.5px">' + F.rp(p.ur, true) + ' (' + F.pct(p.urPct, true, 1) + ')</div></div><div class="kb-detail"><div>Harga rata-rata<b class="n">' + F.uang(p.avgAsli, p.mu) + '</b></div><div>Harga pasar<b>' + F.uang(p.hargaAsli, p.mu) + '</b></div><div>Modal<b class="n">' + F.rp(p.modal) + '</b></div><div>Bobot<b>' + F.pct(p.bobot, false, 1) + '</b></div></div></div>'; }).join('') + '</div></div></div>';
      }
      ctx.el.innerHTML = h;
      ctx.on('change', '[data-ubah]', function (t) { if (t.dataset.ubah === 'grup') S.grup = t.value; if (t.dataset.ubah === 'tutup') S.tutup = t.checked; Router.tampilkan({ diam: true }); });
      ctx.aksi.tampil = function (b) { S.tampil = b.dataset.v; Router.tampilkan({ diam: true }); };
      ctx.aksi.urut = function (b) { var k = b.dataset.k; if (S.urut === k) S.arah *= -1; else { S.urut = k; S.arah = k === 'instrumen' ? 1 : -1; } Router.tampilkan({ diam: true }); };
      ctx.aksi.hapusFokus = function () { S.fokus = null; Router.ke('portofolio'); };
      ctx.aksi['buka-kb'] = function (b) { b.classList.toggle('buka'); };
      ctx.aksi.tambah = function () { FormTrx.buka(); };
    });
  }
});

/* ================= PASAR ================= */
Router.daftar('pasar', {
  judul: 'Pasar', kerangka: 'tabel',
  muat: function () { return [['pasar.list', {}]]; },
  render: function (ctx) {
    var S = st('pasar', { q: '', kat: '' });
    return Q('pasar.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var kat = []; d.baris.forEach(function (b) { if (kat.indexOf(b.kategori) < 0) kat.push(b.kategori); });
      var h = judulKepala('Pasar', 'Harga terkini instrumen yang Anda pantau. Diperbarui otomatis setiap ' + esc(((Sesi.boot || {}).set || {}).INTERVAL_HARGA_MENIT || 15) + ' menit.',
        '<span class="bdg garis-hijau">' + ik('clock', 's') + ' ' + esc(F.relatif(d.hargaTerakhir)) + '</span><button class="btn utama tetap" data-aksi="harga">' + ik('refresh', 's') + ' Perbarui harga</button>');
      if (d.galat && Sesi.owner()) h += '<div class="kotak-info peringatan mb">' + ik('alert', 's') + '<p>Sebagian harga gagal diambil: ' + esc(d.galat) + '. Periksa kode harga di Pengaturan → Instrumen, atau isi harga manual.</p></div>';
      h += '<div class="grid g3 mb"><div class="kartu kpi" style="min-height:0"><div class="kpi-atas">Kurs USD/IDR<span class="kpi-ik biru">' + ik('dollar') + '</span></div><div class="kpi-nilai num">' + F.rp(d.kurs) + '</div><div class="kpi-sub">' + pil(d.kursPct) + ' ' + esc(F.relatif(d.kursWaktu)) + '</div></div>' +
        '<div class="kartu kpi" style="min-height:0"><div class="kpi-atas">Emas dunia / gram<span class="kpi-ik emas">' + ik('gem') + '</span></div><div class="kpi-nilai num">' + (d.emas ? F.rp(d.emas.harga) : '—') + '</div><div class="kpi-sub">' + (d.emas ? pil(d.emas.pct) + ' spot internasional, belum termasuk selisih jual-beli' : 'Tambahkan instrumen emas bersumber EMAS') + '</div></div>' +
        '<div class="kartu kpi" style="min-height:0"><div class="kpi-atas">Instrumen dipantau<span class="kpi-ik">' + ik('layers') + '</span></div><div class="kpi-nilai num">' + d.baris.length + '</div><div class="kpi-sub">' + d.baris.filter(function (b) { return b.sumber === 'MANUAL'; }).length + ' manual · ' + d.baris.filter(function (b) { return !b.ada; }).length + ' belum ada harga</div></div></div>';
      h += '<div class="kartu rapat"><div class="filter-trx"><div class="cari-inp">' + ik('search', 's') + '<input class="inp" data-cari placeholder="Cari kode atau nama…" value="' + esc(S.q) + '"></div><div class="chips"><button class="chip' + (!S.kat ? ' aktif' : '') + '" data-aksi="kat" data-v="">Semua</button>' + kat.map(function (k) { return '<button class="chip' + (S.kat === k ? ' aktif' : '') + '" data-aksi="kat" data-v="' + esc(k) + '">' + esc(k) + '</button>'; }).join('') + '</div></div><div id="pasar-tbl"></div></div>';
      ctx.el.innerHTML = h;
      var gambar = function () {
        var q = S.q.toLowerCase(), rows = d.baris.filter(function (b) { return (!S.kat || b.kategori === S.kat) && (!q || (b.nama + ' ' + b.kode).toLowerCase().indexOf(q) > -1); });
        $('#pasar-tbl', ctx.el).innerHTML = !rows.length ? kosong('search', 'Tidak ditemukan', 'Coba kata kunci lain.') :
          '<div class="tbl-wadah jadi-kartu"><table class="tbl"><thead><tr><th>Instrumen</th><th>Sumber</th><th class="k">Harga</th><th class="k">Perubahan</th><th>30 hari</th><th>Diperbarui</th>' + (Sesi.owner() ? '<th></th>' : '') + '</tr></thead><tbody>' +
          rows.map(function (b) { return '<tr><td class="nm" style="display:flex;gap:12px;align-items:center">' + ikKat(b.kategori) + '<div><b>' + tautSaham(esc(b.kode), b.kode, b.kategori) + '</b><small>' + esc(b.nama) + '</small></div></td><td>' + (b.sumber === 'MANUAL' ? '<span class="bdg emas">Manual</span>' : b.tetap ? '<span class="bdg abu">Tetap</span>' : '<span class="bdg garis-hijau">' + esc(b.sumber) + '</span>') + '</td><td class="k"><b>' + (b.ada ? F.uang(b.harga, b.mu) : '—') + '</b>' + (b.mu === 'USD' && b.ada ? '<br><small class="redup">' + F.rp(b.idr) + '</small>' : '') + '</td><td class="k">' + (b.tetap ? '—' : pil(b.pct)) + '</td><td>' + (b.tetap ? '' : G.spark(b.spark, null, 90, 28)) + '</td><td class="redup" style="font-size:12.5px">' + (b.tetap ? '—' : esc(F.relatif(b.waktu))) + '</td>' + (Sesi.owner() ? '<td class="aksi-sel">' + (!b.tetap ? '<button class="btn kecil hantu" data-aksi="manual" data-id="' + b.id + '" title="Isi harga manual">' + ik('edit', 's') + '</button>' : '') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table>' +
          '<div class="kartu-baris">' + rows.map(function (b) { return '<div class="kb"><div style="display:flex;gap:10px;align-items:center;min-width:0">' + ikKat(b.kategori) + '<div style="min-width:0"><div class="judul-baris">' + tautSaham(esc(b.kode), b.kode, b.kategori) + '</div><div class="sub-baris">' + esc(b.nama) + '</div></div></div><div class="kanan"><div class="nilai-baris">' + (b.ada ? F.uang(b.harga, b.mu) : '—') + '</div>' + (b.tetap ? '' : pil(b.pct)) + '</div></div>'; }).join('') + '</div></div>';
      };
      gambar();
      ctx.on('input', '[data-cari]', debounce(function (t) { S.q = t.value; gambar(); }, 120));
      ctx.aksi.kat = function (b) { S.kat = b.dataset.v; $$('[data-aksi=kat]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); };
      ctx.aksi.harga = function (b) { perbaruiHarga(b); };
      ctx.aksi.manual = function (b) {
        var x = d.baris.filter(function (y) { return y.id === b.dataset.id; })[0];
        var L = Lapis.buka({ judul: 'Harga manual · ' + x.kode, sub: 'Instrumen akan memakai harga yang Anda isi (sumber MANUAL).', isi: '<div class="field"><label class="lbl">Harga per ' + esc(x.satuan) + ' (' + esc(x.mu) + ')</label><input class="inp" name="harga" inputmode="decimal" value="' + (x.ada ? x.harga : '') + '"></div><div class="kotak-info info">' + ik('info', 's') + '<p>Cocok untuk harga buyback emas Laku Emas, reksa dana, atau aset tanpa API.</p></div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
        L.el.querySelector('[data-simpan]').onclick = function () { var btn = this, v = nilaiForm(L.el); sibuk(btn, true); T('harga.manual', { instrumen_id: x.id, harga: v.harga }, { sesudah: [['pasar.list', {}]] }).then(function () { L.tutup(); toast('Harga ' + x.kode + ' disimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(L.el, er.fields)) toastGalat(er); }); };
      };
    });
  }
});

/* ================= WATCHLIST ================= */
Router.daftar('watchlist', {
  judul: 'Watchlist', kerangka: 'tabel',
  muat: function () { return [['watch.list', {}]]; },
  render: function (ctx) {
    return Q('watch.list', {}).then(function (d) {
      if (ctx.basi()) return;
      var h = judulKepala('Watchlist', 'Pantau instrumen favorit dan pasang target harga. Notifikasi dikirim saat target tersentuh.', '<button class="btn utama tetap" data-aksi="tambah">' + ik('plus', 's') + ' Tambah</button>');
      if (!d.baris.length) h += '<div class="kartu">' + kosong('bookmark', 'Watchlist masih kosong', 'Tambahkan instrumen yang ingin Anda pantau beserta target harga atas/bawah.', '<button class="btn utama" data-aksi="tambah">' + ik('plus', 's') + ' Tambah instrumen pertama</button>') + '</div>';
      else h += '<div class="grid-aset">' + d.baris.map(function (w) {
        var st2 = w.status === 'atas' ? '<span class="bdg hijau">' + ik('target', 's') + ' Target atas</span>' : w.status === 'bawah' ? '<span class="bdg merah">' + ik('target', 's') + ' Target bawah</span>' : '<span class="bdg abu">Dipantau</span>';
        return '<div class="kartu aset"><div class="aset-atas">' + ikKat(w.kategori) + '<div style="min-width:0"><div class="judul-baris">' + tautSaham(esc(w.kode), w.kode, w.kategori) + '</div><div class="sub-baris">' + esc(w.nama) + '</div></div>' + st2 + '</div><div style="display:flex;justify-content:space-between;align-items:flex-end"><div><div class="besar">' + (w.ada ? F.uang(w.harga, w.mu) : '—') + '</div>' + pil(w.pct) + '</div>' + G.spark(w.spark, null, 110, 40) + '</div>' +
          '<div class="aset-kaki"><div><div class="lbl-kecil">Target bawah</div><div class="num">' + (w.target_bawah ? F.uang(w.target_bawah, w.mu) : '—') + '</div></div><div><div class="lbl-kecil">Target atas</div><div class="num">' + (w.target_atas ? F.uang(w.target_atas, w.mu) : '—') + '</div></div></div>' +
          '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn kecil hantu" data-aksi="ubah" data-id="' + w.id + '">' + ik('edit', 's') + ' Ubah</button><button class="btn kecil hantu" data-aksi="hapus" data-id="' + w.id + '">' + ik('trash', 's') + ' Hapus</button></div></div>';
      }).join('') + '</div>';
      ctx.el.innerHTML = h;
      var form = function (w) {
        Q('master.data', {}).then(function (m) {
          var opsi = m.instrumen.filter(function (i) { return i.status === 'Aktif' && i.sumber_harga !== 'TETAP'; }).map(function (i) { return '<option value="' + i.id + '"' + (w && w.instrumen_id === i.id ? ' selected' : '') + '>' + esc(i.kode + ' — ' + i.nama) + '</option>'; }).join('');
          var L = Lapis.buka({ judul: w ? 'Ubah target' : 'Tambah ke watchlist', isi: '<div class="field"><label class="lbl">Instrumen</label><select class="inp" name="instrumen_id"' + (w ? ' disabled' : '') + '><option value="">Pilih…</option>' + opsi + '</select></div><div class="grid-form"><div class="field"><label class="lbl">Target bawah (opsional)</label><input class="inp" name="target_bawah" inputmode="decimal" value="' + (w && w.target_bawah || '') + '"></div><div class="field"><label class="lbl">Target atas (opsional)</label><input class="inp" name="target_atas" inputmode="decimal" value="' + (w && w.target_atas || '') + '"></div></div><div class="field"><label class="lbl">Catatan</label><input class="inp" name="catatan" value="' + esc(w && w.catatan || '') + '"></div><p class="bantu">Target memakai mata uang harga instrumen (USD untuk saham AS).</p>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
          L.el.querySelector('[data-simpan]').onclick = function () {
            var btn = this, v = nilaiForm(L.el); if (w) { v.id = w.id; v.instrumen_id = w.instrumen_id; }
            sibuk(btn, true);
            T('watch.simpan', v, { sesudah: [['watch.list', {}]] }).then(function () { L.tutup(); toast('Watchlist disimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(L.el, er.fields)) toastGalat(er); });
          };
        }).catch(toastGalat);
      };
      ctx.aksi.tambah = function () { form(null); };
      ctx.aksi.ubah = function (b) { form(d.baris.filter(function (x) { return x.id === b.dataset.id; })[0]); };
      ctx.aksi.hapus = function (b) { konfirmasi({ judul: 'Hapus dari watchlist?', pesan: 'Instrumen tidak dihapus, hanya berhenti dipantau.', ya: 'Hapus', bahaya: true }).then(function (ya) { if (!ya) return; T('watch.hapus', { id: b.dataset.id }, { sesudah: [['watch.list', {}]] }).then(function () { toast('Dihapus dari watchlist.'); Router.tampilkan({ diam: true }); }).catch(toastGalat); }); };
    });
  }
});
