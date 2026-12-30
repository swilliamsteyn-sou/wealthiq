/* =====================================================================
 * hal-aktivitas.js — Analisis, Riwayat, Transaksi (+ form laci), Laporan.
 * Filter, cari, urut, dan paginasi dikerjakan di browser → instan.
 * ===================================================================== */
var JENIS_LABEL = { Beli: 'Beli', Jual: 'Jual', Setor: 'Setor', Tarik: 'Tarik', Bunga: 'Bunga', Dividen: 'Dividen', Jatuh_Tempo: 'Jatuh Tempo' };
var KAT_TETAP = { Tabungan: 1, Deposito: 1, Valas: 1 };
function bdgJenis(j) { return '<span class="bdg jenis-bdg-' + j + '">' + esc(JENIS_LABEL[j] || j) + '</span>'; }

/* ================= ANALISIS ================= */
Router.daftar('analisis', {
  judul: 'Analisis', kerangka: 'dashboard',
  muat: function () { return [['analisis.data', {}]]; },
  render: function (ctx) {
    var S = st('analisis', { p: '1Y', urut: 'totalReturn' });
    return Q('analisis.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var periodeHari = (PERIODE.filter(function (x) { return x[0] === S.p; })[0] || [0, 0])[1];
      var batas = periodeHari ? geserHari(hariIni(), -periodeHari) : '0000';
      var seri = potongSeri(d.seri.map(function (x) { return [x[0], x[1], x[2]]; }), S.p);
      var arus = d.arus.filter(function (a) { return a.bulan + '-31' >= batas; });
      var masuk = arus.reduce(function (a, x) { return a + x.masuk; }, 0), keluar = arus.reduce(function (a, x) { return a + x.keluar; }, 0), pend = arus.reduce(function (a, x) { return a + x.pendapatan; }, 0);
      var v0 = seri.length ? seri[0][1] : 0, v1 = seri.length ? seri[seri.length - 1][1] : 0, flow = seri.length > 1 ? masuk - keluar : 0;
      var ret = v0 + flow / 2 > 0 && seri.length > 1 ? (v1 - v0 - flow) / (v0 + flow / 2) * 100 : 0;
      var inst = d.perInstrumen.slice().sort(function (a, b) { return b[S.urut] - a[S.urut]; });
      var terbaik = d.perInstrumen.filter(function (x) { return x.aktif; }).sort(function (a, b) { return b.urPct - a.urPct; });
      var h = judulKepala('Analisis', 'Kinerja investasi, arus kas, dan distribusi aset berdasarkan periode.', segPeriode(S.p, 'periode'));
      h += '<div class="grid g4 mb">' +
        '<div class="kartu kpi"><div class="kpi-atas">Perubahan net worth</div><div class="kpi-nilai n ' + kelasTanda(v1 - v0) + '">' + F.rp(v1 - v0, true) + '</div><div class="kpi-sub">' + (seri.length > 1 ? F.tgl(seri[0][0]) + ' → hari ini' : 'Snapshot harian mulai terkumpul') + '</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas">Return periode (estimasi)</div><div class="kpi-nilai ' + kelasTanda(ret) + '">' + F.pct(ret, true) + '</div><div class="kpi-sub">Sudah dikurangi dana masuk/keluar</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas">Bunga & dividen</div><div class="kpi-nilai n pos">' + F.rp(pend) + '</div><div class="kpi-sub">Dalam periode terpilih</div></div>' +
        '<div class="kartu kpi"><div class="kpi-atas">Instrumen terbaik</div><div class="kpi-nilai" style="font-size:20px">' + esc(terbaik[0] ? terbaik[0].kode || terbaik[0].instrumen : '—') + '</div><div class="kpi-sub">' + (terbaik[0] ? '<span class="pos">' + F.pct(terbaik[0].urPct, true) + '</span> · terlemah ' + esc(terbaik[terbaik.length - 1].kode) + ' <span class="' + kelasTanda(terbaik[terbaik.length - 1].urPct) + '">' + F.pct(terbaik[terbaik.length - 1].urPct, true) + '</span>' : '') + '</div></div></div>';
      h += '<div class="grid g2 mb"><div class="kartu"><div class="kartu-kepala"><div><h2>Modal vs Nilai Pasar</h2><p>Net worth dibanding modal yang disetor</p></div></div><div id="g-mv"></div><div class="legenda-baris" style="margin-top:8px"><span><i style="background:var(--hijau)"></i>Nilai pasar</span><span><i style="background:var(--emas)"></i>Modal</span></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>Untung / Rugi Bulanan</h2><p>' + (d.sumberUr === 'snapshot' ? 'Perubahan nilai di luar dana masuk/keluar' : 'Untung terealisasi + bunga & dividen (snapshot belum cukup)') + '</p></div></div><div id="g-ur"></div></div></div>';
      h += '<div class="grid g84 mb"><div class="kartu"><div class="kartu-kepala"><div><h2>Arus Kas Investasi</h2><p>Dana masuk ke investasi vs dana dicairkan, per bulan</p></div><div class="legenda-baris"><span><i style="background:var(--biru)"></i>Masuk <b class="n">' + F.rpR(masuk) + '</b></span><span><i style="background:var(--emas)"></i>Dicairkan <b class="n">' + F.rpR(keluar) + '</b></span></div></div><div id="g-arus"></div></div>' +
        '<div class="kartu"><div class="kartu-kepala"><div><h2>Distribusi</h2></div><div class="seg"><button data-aksi="dist" data-v="plt" class="' + (S.dist !== 'kat' ? 'aktif' : '') + '">Platform</button><button data-aksi="dist" data-v="kat" class="' + (S.dist === 'kat' ? 'aktif' : '') + '">Jenis</button></div></div><div style="display:grid;justify-items:center;gap:16px"><div id="g-dist" style="width:180px"></div><div class="legenda" id="leg-dist" style="width:100%"></div></div></div></div>';
      h += '<div class="kartu rapat"><div class="kartu-kepala"><div><h2>Performa per Instrumen</h2><p>Termasuk untung terealisasi dan pendapatan</p></div><select class="inp" data-ubah="urut" style="width:auto;height:36px"><option value="totalReturn"' + (S.urut === 'totalReturn' ? ' selected' : '') + '>Urut: total return</option><option value="urPct"' + (S.urut === 'urPct' ? ' selected' : '') + '>Urut: U/R %</option><option value="nilai"' + (S.urut === 'nilai' ? ' selected' : '') + '>Urut: nilai pasar</option></select></div>' +
        '<div class="tbl-wadah jadi-kartu" style="margin-top:14px"><table class="tbl"><thead><tr><th>Instrumen</th><th class="k">Modal</th><th class="k">Nilai pasar</th><th class="k">Belum terealisasi</th><th class="k">Terealisasi</th><th class="k">Bunga/Dividen</th><th class="k">Total return</th><th>90 hari</th></tr></thead><tbody>' +
        inst.map(function (x) { return '<tr><td class="nm"><b>' + esc(x.instrumen) + '</b><small>' + esc(x.platform) + (x.aktif ? '' : ' · tertutup') + '</small></td><td class="k n">' + F.rp(x.modal) + '</td><td class="k n">' + F.rp(x.nilai) + '</td><td class="k n ' + kelasTanda(x.ur) + '">' + F.rp(x.ur, true) + '<br><small>' + F.pct(x.urPct, true) + '</small></td><td class="k n ' + kelasTanda(x.realisasi) + '">' + F.rp(x.realisasi, true) + '</td><td class="k n">' + F.rp(x.pendapatan) + '</td><td class="k n ' + kelasTanda(x.totalReturn) + '"><b>' + F.rp(x.totalReturn, true) + '</b></td><td>' + G.spark(x.spark, null, 90, 26) + '</td></tr>'; }).join('') + '</tbody></table>' +
        '<div class="kartu-baris">' + inst.map(function (x) { return '<div class="kb" data-aksi="kb"><div><div class="judul-baris">' + esc(x.instrumen) + '</div><div class="sub-baris">' + esc(x.platform) + '</div></div><div class="kanan"><div class="nilai-baris n ' + kelasTanda(x.totalReturn) + '">' + F.rp(x.totalReturn, true) + '</div><small class="redup">' + F.pct(x.urPct, true) + '</small></div><div class="kb-detail"><div>Modal<b class="n">' + F.rp(x.modal) + '</b></div><div>Nilai<b class="n">' + F.rp(x.nilai) + '</b></div><div>Terealisasi<b class="n">' + F.rp(x.realisasi, true) + '</b></div><div>Bunga/Dividen<b class="n">' + F.rp(x.pendapatan) + '</b></div></div></div>'; }).join('') + '</div></div></div>';
      ctx.el.innerHTML = h;
      ctx.nanti(function () {
        var mulai = seri.length ? seri[0][0] : hariIni(), modal = [], akhir = null;
        d.seriModal.forEach(function (x) { if (x[0] < mulai) akhir = x[1]; else modal.push(x); });
        if (akhir !== null) modal.unshift([mulai, akhir]); if (modal.length) modal.push([hariIni(), modal[modal.length - 1][1]]);
        G.area($('#g-mv', ctx.el), [{ nama: 'Nilai pasar', data: seri.map(function (x) { return [x[0], x[1]]; }), warna: 'var(--hijau)' }, { nama: 'Modal', data: modal, warna: 'var(--emas)', isi: false, tebal: 1.8 }], { tinggi: 240 });
        var ur = d.urBulanan.filter(function (x) { return x.bulan + '-31' >= batas; }).slice(-24);
        G.batang($('#g-ur', ctx.el), ur.map(function (x) { return x.bulan; }), [{ nama: 'Untung/rugi', data: ur.map(function (x) { return x.nilai; }) }], { posneg: true, formatLabel: F.bulan, tinggi: 240 });
        var a2 = arus.slice(-24);
        G.batang($('#g-arus', ctx.el), a2.map(function (x) { return x.bulan; }), [{ nama: 'Masuk', data: a2.map(function (x) { return x.masuk; }), warna: 'var(--biru)' }, { nama: 'Dicairkan', data: a2.map(function (x) { return x.keluar + x.pendapatan; }), warna: 'var(--emas)' }], { formatLabel: F.bulan, tinggi: 250 });
        gambarDist();
      });
      var gambarDist = function () {
        var src = S.dist === 'kat' ? d.perKategori : d.perPlatform;
        G.donat($('#g-dist', ctx.el), src.map(function (x) { return { label: x.label, nilai: x.nilai, warna: x.warna }; }), { tengah: { judul: S.dist === 'kat' ? 'Jenis' : 'Platform', nilai: String(src.length) } });
        $('#leg-dist', ctx.el).innerHTML = src.map(function (x) { return '<div class="item"><i style="background:' + x.warna + '"></i><span>' + esc(x.label) + '</span><b>' + F.pct(x.pct, false, 1) + '<small class="n">' + F.rpR(x.nilai) + '</small></b></div>'; }).join('');
      };
      ctx.aksi.periode = function (b) { S.p = b.dataset.p; Router.tampilkan({ diam: true }); };
      ctx.aksi.dist = function (b) { S.dist = b.dataset.v; $$('[data-aksi=dist]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambarDist(); };
      ctx.aksi.kb = function (b) { b.classList.toggle('buka'); };
      ctx.on('change', '[data-ubah=urut]', function (t) { S.urut = t.value; Router.tampilkan({ diam: true }); });
    });
  }
});

/* ================= RIWAYAT ================= */
Router.daftar('riwayat', {
  judul: 'Riwayat', kerangka: 'dashboard',
  muat: function () { return [['riwayat.data', {}]]; },
  render: function (ctx) {
    var S = st('riwayat', { tab: 'nw' });
    return Q('riwayat.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var h = judulKepala('Riwayat', 'Histori total kekayaan harian dan catatan aktivitas di aplikasi.');
      h += '<div class="kartu mb"><div class="kartu-kepala"><div><h2>Histori Net Worth</h2><p>' + d.snapshot.length + ' snapshot harian (dibuat otomatis pukul 22.30 dan setiap harga diperbarui)</p></div></div><div id="g-hist"></div></div>';
      h += '<div class="chips mb"><button class="chip' + (S.tab === 'nw' ? ' aktif' : '') + '" data-aksi="tab" data-v="nw">' + ik('cal', 's') + ' Snapshot harian</button><button class="chip' + (S.tab === 'log' ? ' aktif' : '') + '" data-aksi="tab" data-v="log">' + ik('history', 's') + ' Log aktivitas</button></div>';
      if (S.tab === 'nw') {
        var rows = d.snapshot;
        h += '<div class="kartu rapat">' + (!rows.length ? kosong('cal', 'Belum ada snapshot', 'Snapshot pertama dibuat saat harga diperbarui atau pukul 22.30 setiap hari.') :
          '<div class="tbl-wadah jadi-kartu"><table class="tbl"><thead><tr><th>Tanggal</th><th class="k">Net worth</th><th class="k">Perubahan</th><th class="k">Investasi</th><th class="k">Kas & deposito</th><th class="k">Modal</th><th class="k">Untung/rugi</th></tr></thead><tbody>' +
          rows.map(function (s, i) { var prev = rows[i + 1], ch = prev ? s.netWorth - prev.netWorth : 0; return '<tr><td>' + F.tgl(s.tanggal) + '</td><td class="k n"><b>' + F.rp(s.netWorth) + '</b></td><td class="k n ' + kelasTanda(ch) + '">' + (prev ? F.rp(ch, true) + '<br><small>' + F.pct(prev.netWorth ? ch / prev.netWorth * 100 : 0, true) + '</small>' : '—') + '</td><td class="k n">' + F.rp(s.investasi) + '</td><td class="k n">' + F.rp(s.kas) + '</td><td class="k n">' + F.rp(s.modal) + '</td><td class="k n ' + kelasTanda(s.ur) + '">' + F.rp(s.ur, true) + '</td></tr>'; }).join('') + '</tbody></table>' +
          '<div class="kartu-baris">' + rows.map(function (s, i) { var prev = rows[i + 1], ch = prev ? s.netWorth - prev.netWorth : 0; return '<div class="kb"><div><div class="judul-baris">' + F.tgl(s.tanggal) + '</div><div class="sub-baris n">Modal ' + F.rpR(s.modal) + '</div></div><div class="kanan"><div class="nilai-baris n">' + F.rp(s.netWorth) + '</div><small class="n ' + kelasTanda(ch) + '">' + (prev ? F.rp(ch, true) : '') + '</small></div></div>'; }).join('') + '</div></div>') + '</div>';
      } else {
        h += '<div class="kartu rapat">' + (!d.log.length ? kosong('history', 'Belum ada aktivitas', 'Setiap perubahan data akan tercatat di sini.') :
          '<div class="tbl-wadah"><table class="tbl"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Ringkasan</th></tr></thead><tbody>' + d.log.map(function (l) { return '<tr><td style="white-space:nowrap">' + esc(F.relatif(l.waktu)) + '</td><td>' + esc(l.user) + '</td><td><span class="bdg abu">' + esc(l.aksi) + '</span></td><td>' + esc(l.ringkasan) + '</td></tr>'; }).join('') + '</tbody></table></div>') + '</div>';
      }
      ctx.el.innerHTML = h;
      ctx.nanti(function () { G.area($('#g-hist', ctx.el), [{ nama: 'Net worth', data: d.seri.map(function (x) { return [x[0], x[1]]; }), warna: 'var(--hijau)' }, { nama: 'Modal', data: d.seri.map(function (x) { return [x[0], x[2]]; }), warna: 'var(--emas)', isi: false, putus: true, tebal: 1.6 }], { tinggi: 260 }); });
      ctx.aksi.tab = function (b) { S.tab = b.dataset.v; Router.tampilkan({ diam: true }); };
    });
  }
});

/* ================= TRANSAKSI ================= */
var RENTANG = [['30', '30 hari'], ['90', '90 hari'], ['ytd', 'Tahun ini'], ['365', '12 bulan'], ['semua', 'Semua']];
function batasRentang(r) { if (r === 'semua') return ''; if (r === 'ytd') return hariIni().slice(0, 4) + '-01-01'; return geserHari(hariIni(), -(+r)); }
Router.daftar('transaksi', {
  judul: 'Transaksi', kerangka: 'tabel',
  muat: function (q) { return [['trx.list', (q && q.arsip) ? { arsip: true } : {}], ['master.data', {}]]; },
  render: function (ctx) {
    var S = st('transaksi', { rentang: 'semua', platform: '', instrumen: '', jenis: '', q: '', hal: 1 });
    if (ctx.q.instrumen && S._qi !== ctx.q.instrumen) { S.instrumen = ctx.q.instrumen; S._qi = ctx.q.instrumen; S.hal = 1; }
    var arsip = !!ctx.q.arsip;
    return Promise.all([Q('trx.list', arsip ? { arsip: true } : {}), Q('master.data', {})]).then(function (h2) {
      if (ctx.basi()) return;
      var d = h2[0], m = h2[1];
      var h = judulKepala(arsip ? 'Arsip Transaksi' : 'Transaksi', arsip ? 'Transaksi yang diarsipkan tidak dihitung, tetapi tetap tersimpan dan bisa dipulihkan.' : 'Catatan pembelian, penjualan, setoran, penarikan, bunga, dan dividen dari semua platform.',
        (arsip ? '<a class="btn" href="#/transaksi">' + ik('left', 's') + ' Kembali</a>' : '<a class="btn" href="#/transaksi?arsip=1">' + ik('archive', 's') + ' Arsip</a><button class="btn utama tetap" data-aksi="tambah">' + ik('plus', 's') + ' Tambah transaksi</button>'));
      var optP = m.platform.map(function (p) { return '<option value="' + p.id + '"' + (S.platform === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>'; }).join('');
      var optI = m.instrumen.map(function (i) { return '<option value="' + i.id + '"' + (S.instrumen === i.id ? ' selected' : '') + '>' + esc(i.kode + ' — ' + i.nama) + '</option>'; }).join('');
      h += '<div class="kartu rapat"><div class="filter-trx"><select class="inp" data-f="rentang">' + RENTANG.map(function (r) { return '<option value="' + r[0] + '"' + (S.rentang === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select>' +
        '<select class="inp" data-f="platform"><option value="">Semua platform</option>' + optP + '</select><select class="inp" data-f="instrumen"><option value="">Semua instrumen</option>' + optI + '</select>' +
        '<select class="inp" data-f="jenis"><option value="">Semua jenis</option>' + Object.keys(JENIS_LABEL).map(function (j) { return '<option value="' + j + '"' + (S.jenis === j ? ' selected' : '') + '>' + JENIS_LABEL[j] + '</option>'; }).join('') + '</select>' +
        '<div class="cari-inp">' + ik('search', 's') + '<input class="inp" data-f="q" placeholder="Cari instrumen, catatan…" value="' + esc(S.q) + '"></div></div><div id="trx-isi"></div></div>';
      ctx.el.innerHTML = h;
      var PER = 25;
      var gambar = function () {
        var dari = batasRentang(S.rentang), q = S.q.toLowerCase();
        var rows = d.baris.filter(function (t) { return (!dari || t.tanggal >= dari) && (!S.platform || t.platform_id === S.platform) && (!S.instrumen || t.instrumen_id === S.instrumen) && (!S.jenis || t.jenis === S.jenis) && (!q || (t.instrumen + ' ' + t.kode + ' ' + t.platform + ' ' + (t.catatan || '')).toLowerCase().indexOf(q) > -1); });
        var masuk = 0, keluar = 0, pend = 0;
        rows.forEach(function (t) { var v = t.total_idr; if (t.jenis === 'Beli' || t.jenis === 'Setor') masuk += v; else if (t.jenis === 'Bunga' || t.jenis === 'Dividen') pend += v; else keluar += v; });
        var maks = Math.max(1, Math.ceil(rows.length / PER)); S.hal = Math.min(S.hal, maks);
        var hal = rows.slice((S.hal - 1) * PER, S.hal * PER);
        var isi = '<div class="ringkas-strip" style="border-top:1px solid var(--garis)"><div><small>Transaksi</small><b class="num">' + rows.length + '</b></div><div><small>Beli & setor</small><b class="n">' + F.rp(masuk) + '</b></div><div><small>Jual & tarik</small><b class="n">' + F.rp(keluar) + '</b></div><div><small>Bunga & dividen</small><b class="n pos">' + F.rp(pend) + '</b></div></div>';
        if (!rows.length) isi += kosong('receipt', d.baris.length ? 'Tidak ada transaksi yang cocok' : 'Belum ada transaksi', d.baris.length ? 'Ubah filter atau kata kunci pencarian.' : 'Catat transaksi pertama Anda.', !d.baris.length && !arsip ? '<button class="btn utama" data-aksi="tambah">' + ik('plus', 's') + ' Tambah transaksi</button>' : '');
        else {
          isi += '<div class="tbl-wadah jadi-kartu"><table class="tbl"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Platform</th><th>Instrumen</th><th class="k">Jumlah</th><th class="k">Harga</th><th class="k">Biaya</th><th class="k">Total (Rp)</th><th></th></tr></thead><tbody>' +
            hal.map(function (t) {
              return '<tr><td style="white-space:nowrap">' + F.tgl(t.tanggal) + '</td><td>' + bdgJenis(t.jenis) + (t.sumber === 'Impor' ? ' <span class="bdg abu">Impor</span>' : '') + '</td><td><span class="plt-sel">' + logoPlat(t.platform) + esc(t.platform) + '</span></td><td class="nm"><b>' + esc(t.kode) + '</b><small>' + esc(t.instrumen) + (t.jatuh_tempo ? ' · JT ' + F.tgl(t.jatuh_tempo) : '') + '</small></td><td class="k">' + F.qty(t.jumlah, t.jenis === 'Bunga' || t.jenis === 'Dividen' ? '' : t.satuan) + '</td><td class="k n">' + (t.jenis === 'Bunga' || t.jenis === 'Dividen' ? '—' : F.uang(t.harga, t.mata_uang)) + (t.mata_uang === 'USD' ? '<br><small class="redup">kurs ' + F.angka(t.kurs, 0) + '</small>' : '') + '</td><td class="k n">' + (t.biaya ? F.uang(t.biaya, t.mata_uang) : '—') + '</td><td class="k n"><b>' + F.rp(t.total_idr) + '</b></td>' +
                '<td class="aksi-sel">' + (t.bisaUbah ? (arsip ? '<button class="btn kecil" data-aksi="pulihkan" data-id="' + t.id + '">Pulihkan</button>' : '<button class="btn kecil hantu" data-aksi="ubah" data-id="' + t.id + '" title="Ubah">' + ik('edit', 's') + '</button><button class="btn kecil hantu" data-aksi="arsip" data-id="' + t.id + '" title="Arsipkan">' + ik('archive', 's') + '</button>') : '') + '</td></tr>';
            }).join('') + '</tbody></table>' +
            '<div class="kartu-baris">' + hal.map(function (t) { var masuk2 = t.jenis === 'Beli' || t.jenis === 'Setor'; return '<div class="kb" data-aksi="kb"><div style="min-width:0"><div class="judul-baris plt-sel">' + logoPlat(t.platform) + esc(t.platform) + ' · ' + esc(t.kode) + '</div><div class="sub-baris">' + bdgJenis(t.jenis) + ' ' + F.tgl(t.tanggal) + '</div></div><div class="kanan"><div class="nilai-baris n ' + (masuk2 ? 'neg' : 'pos') + '">' + (masuk2 ? '−' : '+') + F.rp(t.total_idr) + '</div><small class="redup">' + F.qty(t.jumlah, t.satuan) + '</small></div><div class="kb-detail"><div>Harga<b class="n">' + F.uang(t.harga, t.mata_uang) + '</b></div><div>Biaya<b class="n">' + F.uang(t.biaya, t.mata_uang) + '</b></div>' + (t.catatan ? '<div style="grid-column:1/-1">Catatan<b>' + esc(t.catatan) + '</b></div>' : '') + (t.bisaUbah ? '<div style="grid-column:1/-1;display:flex;gap:8px">' + (arsip ? '<button class="btn kecil" data-aksi="pulihkan" data-id="' + t.id + '">Pulihkan</button>' : '<button class="btn kecil" data-aksi="ubah" data-id="' + t.id + '">' + ik('edit', 's') + ' Ubah</button><button class="btn kecil" data-aksi="arsip" data-id="' + t.id + '">' + ik('archive', 's') + ' Arsipkan</button>') + '</div>' : '') + '</div></div>'; }).join('') + '</div></div>';
          isi += '<div class="paginasi"><span>Menampilkan ' + ((S.hal - 1) * PER + 1) + '–' + Math.min(rows.length, S.hal * PER) + ' dari ' + rows.length + '</span><div style="display:flex;gap:6px"><button class="btn kecil" data-aksi="hal" data-v="-1"' + (S.hal <= 1 ? ' disabled' : '') + '>' + ik('left', 's') + '</button><span class="num" style="align-self:center">' + S.hal + ' / ' + maks + '</span><button class="btn kecil" data-aksi="hal" data-v="1"' + (S.hal >= maks ? ' disabled' : '') + '>' + ik('right', 's') + '</button></div></div>';
        }
        $('#trx-isi', ctx.el).innerHTML = isi;
      };
      gambar();
      ctx.on('change', 'select[data-f]', function (t) { S[t.dataset.f] = t.value; S.hal = 1; if (t.dataset.f === 'instrumen' && !t.value) S._qi = null; gambar(); });
      ctx.on('input', 'input[data-f=q]', debounce(function (t) { S.q = t.value; S.hal = 1; gambar(); }, 120));
      ctx.aksi.hal = function (b) { S.hal += +b.dataset.v; gambar(); $('#trx-isi', ctx.el).scrollIntoView({ block: 'nearest' }); };
      ctx.aksi.tambah = function () { FormTrx.buka(); };
      ctx.aksi.kb = function (b, e) { if (!e.target.closest('button')) b.classList.toggle('buka'); };
      ctx.aksi.ubah = function (b) { FormTrx.buka(d.baris.filter(function (x) { return x.id === b.dataset.id; })[0]); };
      ctx.aksi.arsip = function (b) {
        var t = d.baris.filter(function (x) { return x.id === b.dataset.id; })[0];
        konfirmasi({ judul: 'Arsipkan transaksi?', pesan: JENIS_LABEL[t.jenis] + ' ' + t.instrumen + ' ' + F.tgl(t.tanggal) + ' tidak akan dihitung lagi. Anda bisa memulihkannya dari menu Arsip.', ya: 'Arsipkan', bahaya: true }).then(function (ya) {
          if (!ya) return;
          T('trx.arsip', { id: t.id }, { sesudah: Router.muatIni() }).then(function () { toast('Transaksi diarsipkan.'); Router.tampilkan({ diam: true }); }).catch(toastGalat);
        });
      };
      ctx.aksi.pulihkan = function (b) { T('trx.arsip', { id: b.dataset.id, pulihkan: true }, { sesudah: Router.muatIni() }).then(function () { toast('Transaksi dipulihkan.'); Router.tampilkan({ diam: true }); }).catch(toastGalat); };
    });
  }
});

/* ---------- Form transaksi (laci) ---------- */
var FormTrx = {
  buka: function (trx) {
    Promise.all([Q('master.data', {}), Q('porto.data', {}).catch(function () { return null; })]).then(function (h) { FormTrx._gambar(trx, h[0], h[1]); }).catch(toastGalat);
  },
  _gambar: function (trx, m, porto) {
    var edit = !!(trx && trx.id), owner = Sesi.owner();
    var v = edit ? trx : Object.assign({ tanggal: hariIni(), jenis: 'Beli', mata_uang: 'IDR', kurs: m.kurs }, trx || {});
    var plat = m.platform.filter(function (p) { return p.status === 'Aktif' || p.id === v.platform_id; });
    var ins = m.instrumen.filter(function (i) { return i.status === 'Aktif' || i.id === v.instrumen_id; });
    var grup = {}; ins.forEach(function (i) { (grup[i.kategori] = grup[i.kategori] || []).push(i); });
    var kelasJ = { Beli: 'j-masuk', Setor: 'j-masuk', Jual: 'j-keluar', Tarik: 'j-keluar', Bunga: 'j-pend', Dividen: 'j-pend', Jatuh_Tempo: 'j-jt' };
    var isi = '<div><span class="lbl">Jenis transaksi</span><div class="jenis-pilih" role="radiogroup">' + Object.keys(JENIS_LABEL).map(function (j) { return '<button type="button" role="radio" data-j="' + j + '" class="' + kelasJ[j] + (v.jenis === j ? ' aktif' : '') + '">' + JENIS_LABEL[j] + '</button>'; }).join('') + '</div><input type="hidden" name="jenis" value="' + v.jenis + '"></div>' +
      '<div class="grid-form"><div class="field"><label class="lbl" for="ft-tgl">Tanggal</label><input class="inp" type="date" id="ft-tgl" name="tanggal" max="' + hariIni() + '" value="' + esc(v.tanggal) + '"></div>' +
      '<div class="field"><span class="lbl">Mata uang</span><div class="seg" style="width:100%;display:grid;grid-template-columns:1fr 1fr"><button type="button" data-mu="IDR" class="' + (v.mata_uang !== 'USD' ? 'aktif' : '') + '">IDR</button><button type="button" data-mu="USD" class="' + (v.mata_uang === 'USD' ? 'aktif' : '') + '">USD</button></div><input type="hidden" name="mata_uang" value="' + (v.mata_uang || 'IDR') + '"></div>' +
      '<div class="field penuh"><label class="lbl" for="ft-plt">Platform ' + (owner ? '<button type="button" class="tautan" data-baru="platform" style="float:right">+ Platform baru</button>' : '') + '</label><select class="inp" id="ft-plt" name="platform_id"><option value="">Pilih platform…</option>' + plat.map(function (p) { return '<option value="' + p.id + '"' + (v.platform_id === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field penuh"><label class="lbl" for="ft-ins">Instrumen ' + (owner ? '<button type="button" class="tautan" data-baru="instrumen" style="float:right">+ Instrumen baru</button>' : '') + '</label><select class="inp" id="ft-ins" name="instrumen_id"><option value="">Pilih instrumen…</option>' + Object.keys(grup).map(function (k) { return '<optgroup label="' + esc(k) + '">' + grup[k].map(function (i) { return '<option value="' + i.id + '"' + (v.instrumen_id === i.id ? ' selected' : '') + '>' + esc(i.kode + ' — ' + i.nama) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select><div class="bantu" id="ft-punya"></div></div>' +
      '<div class="field"><label class="lbl" for="ft-jml" id="lbl-jml">Jumlah</label><input class="inp" id="ft-jml" name="jumlah" inputmode="decimal" placeholder="0" value="' + (v.jumlah != null ? v.jumlah : '') + '"></div>' +
      '<div class="field" id="f-harga"><label class="lbl" for="ft-hrg" id="lbl-hrg">Harga per unit</label><input class="inp" id="ft-hrg" name="harga" inputmode="decimal" placeholder="0" value="' + (v.harga != null && !(v.jenis === 'Bunga' || v.jenis === 'Dividen') ? v.harga : '') + '"><div class="bantu" id="ft-hrg-bantu"></div></div>' +
      '<div class="field"><label class="lbl" for="ft-biaya" id="lbl-biaya">Biaya / fee</label><input class="inp" id="ft-biaya" name="biaya" inputmode="decimal" placeholder="0" value="' + (v.biaya || '') + '"></div>' +
      '<div class="field" id="f-kurs"><label class="lbl" for="ft-kurs">Kurs USD → IDR</label><input class="inp" id="ft-kurs" name="kurs" inputmode="decimal" value="' + (v.kurs && v.mata_uang === 'USD' ? v.kurs : m.kurs) + '"><div class="bantu">Kurs saat transaksi. Kurs hari ini: ' + F.angka(m.kurs, 0) + '</div></div>' +
      '<div class="field penuh" id="f-jt"><label class="lbl" for="ft-jt">Tanggal jatuh tempo</label><input class="inp" type="date" id="ft-jt" name="jatuh_tempo" value="' + esc(v.jatuh_tempo || '') + '"><div class="bantu">Pengingat dikirim H-7, H-1, dan hari H.</div></div>' +
      '<div class="field penuh"><label class="lbl" for="ft-cat">Catatan (opsional)</label><input class="inp" id="ft-cat" name="catatan" maxlength="300" value="' + esc(v.catatan || '') + '"></div></div>' +
      '<div class="total-langsung"><div class="baris"><span>Total (Rp)</span><span id="ft-info"></span></div><b id="ft-total" class="n">Rp 0</b></div>';
    var L = Lapis.buka({ laci: true, judul: edit ? 'Ubah Transaksi' : 'Tambah Transaksi', sub: edit ? 'Perubahan langsung dihitung ulang di portofolio' : 'Catat pergerakan aset Anda', isi: isi, kaki: '<button class="btn" data-tutup>Batal</button><button class="btn utama" data-simpan>' + ik('check', 's') + ' Simpan</button>', tetap: true });
    var el = L.el, $f = function (n) { return el.querySelector('[name="' + n + '"]'); };
    var cariIns = function () { var id = $f('instrumen_id').value; return m.instrumen.filter(function (i) { return i.id === id; })[0]; };
    var angka = angkaID;
    var segarkan = function () {
      var j = $f('jenis').value, I = cariIns() || {}, mu = $f('mata_uang').value, tetap = KAT_TETAP[I.kategori], pend = j === 'Bunga' || j === 'Dividen';
      var tanpaHarga = pend || (tetap && j !== 'Beli' && j !== 'Jual') || (I.kategori === 'Tabungan' || I.kategori === 'Deposito');
      el.querySelector('#f-harga').hidden = tanpaHarga;
      el.querySelector('#f-kurs').hidden = mu !== 'USD';
      el.querySelector('#f-jt').hidden = !(I.kategori === 'Deposito' && (j === 'Setor' || j === 'Beli'));
      el.querySelector('#lbl-jml').textContent = pend ? 'Nominal diterima (' + mu + ')' : tanpaHarga ? 'Nominal (' + (I.satuan || mu) + ')' : 'Jumlah (' + (I.satuan || 'unit') + ')';
      el.querySelector('#lbl-hrg').textContent = 'Harga per ' + (I.satuan || 'unit') + ' (' + mu + ')';
      el.querySelector('#lbl-biaya').textContent = 'Biaya / fee (' + mu + ')';
      var jml = angka($f('jumlah').value), hrg = tanpaHarga ? 1 : angka($f('harga').value), kurs = mu === 'USD' ? angka($f('kurs').value) : 1, biaya = angka($f('biaya').value);
      var total = jml * hrg * kurs, keluarJ = j === 'Jual' || j === 'Tarik' || j === 'Jatuh_Tempo';
      el.querySelector('#ft-total').textContent = F.rp(total + (keluarJ || pend ? -biaya * kurs : biaya * kurs));
      el.querySelector('#ft-info').textContent = (biaya ? (keluarJ || pend ? 'setelah biaya' : 'termasuk biaya') : '') + (mu === 'USD' ? ' · $' + _usd.format(jml * hrg) : '');
      var punya = '';
      if (porto && I.id && $f('platform_id').value) { var p = porto.posisi.filter(function (x) { return x.instrumen_id === I.id && x.platform_id === $f('platform_id').value; })[0]; if (p && p.aktif) punya = 'Dimiliki saat ini: ' + F.qty(p.qty, p.satuan) + (p.tetap ? '' : ' · rata-rata ' + F.uang(p.avgAsli, p.mu)); }
      el.querySelector('#ft-punya').textContent = punya;
      var bantuH = el.querySelector('#ft-hrg-bantu');
      bantuH.textContent = I.kategori === 'Saham ID' ? 'Harga per lembar (1 lot = 100 lembar).' : I.kategori === 'Emas' ? 'Harga per gram.' : '';
    };
    el.querySelector('.jenis-pilih').addEventListener('click', function (e) { var b = e.target.closest('[data-j]'); if (!b) return; $$('[data-j]', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $f('jenis').value = b.dataset.j; segarkan(); });
    $$('[data-mu]', el).forEach(function (b) { b.onclick = function () { $$('[data-mu]', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $f('mata_uang').value = b.dataset.mu; segarkan(); }; });
    $f('instrumen_id').addEventListener('change', function () { var I = cariIns(); if (I && !edit) { var mu = I.mata_uang; $$('[data-mu]', el).forEach(function (x) { x.classList.toggle('aktif', x.dataset.mu === mu); }); $f('mata_uang').value = mu; } segarkan(); });
    el.addEventListener('input', segarkan); $f('platform_id').addEventListener('change', segarkan);
    $$('[data-baru]', el).forEach(function (b) { b.onclick = function () { FormMaster.buka(b.dataset.baru, null, function (id) { L.tutup(); Q('master.data', {}, { paksa: true }).then(function (m2) { var t2 = nilaiForm(el); t2[b.dataset.baru === 'platform' ? 'platform_id' : 'instrumen_id'] = id; if (edit) t2.id = trx.id; FormTrx._gambar(t2, m2, porto); }); }); }; });
    segarkan();
    el.querySelector('[data-simpan]').onclick = function () {
      var btn = this, f = nilaiForm(el), I = cariIns() || {}, galat = {};
      ['jumlah', 'harga', 'biaya', 'kurs'].forEach(function (k) { f[k] = angka(f[k]); });
      if (el.querySelector('#f-harga').hidden) f.harga = 1;
      if (el.querySelector('#f-jt').hidden) f.jatuh_tempo = '';
      if (!f.tanggal) galat.tanggal = 'Tanggal wajib diisi.'; else if (f.tanggal > hariIni()) galat.tanggal = 'Tanggal tidak boleh di masa depan.';
      if (!f.platform_id) galat.platform_id = 'Pilih platform.';
      if (!f.instrumen_id) galat.instrumen_id = 'Pilih instrumen.';
      if (!(f.jumlah > 0)) galat.jumlah = 'Jumlah wajib lebih dari 0.';
      if (!(f.harga > 0)) galat.harga = 'Harga wajib lebih dari 0.';
      if (f.mata_uang === 'USD' && !(f.kurs > 0)) galat.kurs = 'Kurs wajib diisi untuk USD.';
      if (tampilGalatForm(el, galat)) return;
      if (edit) f.id = trx.id;
      sibuk(btn, true);
      T('trx.simpan', f, { sesudah: Router.muatIni().concat(Router.cur !== 'portofolio' ? [['porto.data', {}]] : []).slice(0, 6) }).then(function () {
        L.tutup(); toast(edit ? 'Transaksi diperbarui.' : JENIS_LABEL[f.jenis] + ' ' + (I.kode || '') + ' dicatat.');
        Router.tampilkan({ diam: true });
      }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(el, er.fields)) toastGalat(er); else toast(er.message, 'galat'); });
    };
  }
};

/* ================= LAPORAN ================= */
var DAFTAR_LAP = [
  ['kepemilikan', 'bank', 'Kepemilikan', 'Posisi aset & unit saat ini'],
  ['platform', 'layers', 'Detail Platform', 'Rincian per broker & bank'],
  ['transaksi', 'swap', 'Transaksi', 'Beli, jual, setor, bunga, dividen'],
  ['untung_rugi', 'trend', 'Untung & Rugi', 'Terealisasi & belum terealisasi'],
  ['harga_rata', 'flow', 'Harga Rata-rata vs Pasar', 'Selisih harga beli & harga kini'],
  ['deposito', 'cal-check', 'Deposito & Jatuh Tempo', 'Pokok, bunga, sisa hari'],
  ['kas_valas', 'dollar', 'Tabungan & Valas', 'Saldo kas & mata uang asing'],
  ['net_worth', 'chart', 'Histori Net Worth', 'Perubahan total kekayaan']
];
function formatSel(v, k, row) {
  if (v == null || v === '') return '—';
  switch (k.tipe) {
    case 'idr': return F.rp(v, !!k.warna);
    case 'uang': return F.uang(v, row.mu, !!k.warna);
    case 'persen': return F.pct(v, !!k.warna);
    case 'angka': return typeof v === 'number' ? F.angka(v) : v;
    case 'tanggal': return F.tgl(v);
    default: return String(v);
  }
}
Router.daftar('laporan', {
  judul: 'Laporan', kerangka: 'tabel',
  muat: function (q) { var S = HST.laporan || {}; return [['lap.data', { jenis: (q && q.jenis) || S.jenis || 'kepemilikan' }], ['master.data', {}]]; },
  render: function (ctx) {
    var S = st('laporan', { jenis: 'kepemilikan', rentang: 'semua', kat: '', plt: '', status: '', q: '', urut: '', arah: -1, tampil: 50 });
    if (ctx.q.jenis && ctx.q.jenis !== S.jenis) { S.jenis = ctx.q.jenis; S.urut = ''; S.tampil = 50; }
    return Promise.all([Q('lap.data', { jenis: S.jenis }), Q('master.data', {})]).then(function (h2) {
      if (ctx.basi()) return;
      var d = h2[0], m = h2[1], info = DAFTAR_LAP.filter(function (x) { return x[0] === S.jenis; })[0];
      var adaTgl = d.baris.some(function (b) { return b._tanggal; }), adaKat = d.baris.some(function (b) { return b._kategori; }), adaPlt = d.baris.some(function (b) { return b._platform; });
      var h = judulKepala('Laporan Keuangan', 'Saring, urutkan, lalu unduh ke Excel, PDF, CSV, atau cetak.', '<span class="bdg garis-hijau">' + ik('check-c', 's') + ' Dibuat ' + esc(F.relatif(d.dibuat)) + '</span>');
      h += '<div class="lap-tata"><div><p class="label-kecil">Jenis laporan</p><div class="lap-daftar">' + DAFTAR_LAP.map(function (x) { return '<button class="lap-item' + (x[0] === S.jenis ? ' aktif' : '') + '" data-aksi="jenis" data-v="' + x[0] + '">' + ik(x[1]) + '<span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>'; }).join('') + '</div><p class="redup" style="font-size:12.5px;margin-top:14px">Grafik statistik tersedia di menu <a class="tautan" href="#/analisis">Analisis</a>.</p></div>' +
        '<div class="kartu rapat"><div class="kartu-kepala" style="padding-bottom:16px"><div><h2>' + esc(d.judul) + ' <span class="bdg garis-hijau" style="vertical-align:middle">IDR</span></h2><p id="lap-info"></p></div><div class="ekspor-bar"><button class="btn kecil" data-aksi="xlsx">' + ik('sheet', 's') + ' Excel</button><button class="btn kecil" data-aksi="pdf">' + ik('file', 's') + ' PDF</button><button class="btn kecil" data-aksi="csv">' + ik('csv', 's') + ' CSV</button><button class="btn kecil hantu" data-aksi="cetak">' + ik('printer', 's') + ' Cetak</button></div></div>' +
        '<h2 class="judul-cetak" style="padding:0 0 8px">' + esc(d.judul) + ' — ' + F.tglPanjang() + '</h2>' +
        '<div class="filter-bar">' +
        (adaTgl ? '<div><label class="lbl">Rentang tanggal</label><select class="inp" data-f="rentang">' + RENTANG.map(function (r) { return '<option value="' + r[0] + '"' + (S.rentang === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></div>' : '') +
        (adaKat ? '<div><label class="lbl">Jenis investasi</label><select class="inp" data-f="kat"><option value="">Semua</option>' + m.kategori.map(function (k) { return '<option' + (S.kat === k ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></div>' : '') +
        (adaPlt ? '<div><label class="lbl">Platform</label><select class="inp" data-f="plt"><option value="">Semua</option>' + m.platform.map(function (p) { return '<option value="' + p.id + '"' + (S.plt === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>'; }).join('') + '</select></div>' : '') +
        '<div><label class="lbl">Status</label><select class="inp" data-f="status"><option value="">Semua</option>' + ['Aktif', 'Tertutup', 'Arsip'].map(function (s) { return '<option' + (S.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
        '<div><label class="lbl">Cari</label><div class="cari-inp">' + ik('search', 's') + '<input class="inp" data-f="q" placeholder="Kata kunci…" value="' + esc(S.q) + '"></div></div></div><div id="lap-ring"></div><div id="lap-tbl"></div></div></div>';
      ctx.el.innerHTML = h;
      var hasil = [];
      var saring = function () {
        var dari = batasRentang(S.rentang), q = S.q.toLowerCase();
        hasil = d.baris.filter(function (b) {
          if (adaTgl && dari && b._tanggal && b._tanggal < dari) return false;
          if (S.kat && b._kategori !== S.kat) return false;
          if (S.plt && b._platform !== S.plt) return false;
          if (S.status && b._status !== S.status) return false;
          if (q && !d.kolom.some(function (k) { return String(b[k.k] == null ? '' : b[k.k]).toLowerCase().indexOf(q) > -1; })) return false;
          return true;
        });
        if (S.urut) { var kk = S.urut; hasil.sort(function (a, b) { var x = a[kk], y = b[kk]; if (typeof x === 'number' && typeof y === 'number') return (x - y) * S.arah; return String(x == null ? '' : x).localeCompare(String(y == null ? '' : y)) * S.arah; }); }
        return hasil;
      };
      var gambar = function () {
        saring();
        $('#lap-info', ctx.el).textContent = 'Menampilkan ' + hasil.length + ' dari ' + d.baris.length + ' baris' + (S.urut ? ' · diurutkan' : '');
        var jumlahKol = d.kolom.filter(function (k) { return k.tipe === 'idr' && !/pct|Pct/.test(k.k); });
        var ringH = Object.keys(d.ringkasan || {}).map(function (k) { return '<div><small>' + esc(k) + '</small><b class="n">' + (k.indexOf('Kurs') > -1 ? F.rp(d.ringkasan[k]) : F.rp(d.ringkasan[k], /rugi|return|realisasi/i.test(k))) + '</b></div>'; }).join('');
        if (!ringH && hasil.length && jumlahKol.length && S.jenis !== 'net_worth') ringH = jumlahKol.slice(0, 4).map(function (k) { var tot = hasil.reduce(function (a, b) { return a + (+b[k.k] || 0); }, 0); return '<div><small>Total ' + esc(k.label.toLowerCase()) + '</small><b class="n">' + F.rp(tot) + '</b></div>'; }).join('');
        $('#lap-ring', ctx.el).innerHTML = ringH ? '<div class="ringkas-strip" style="border-bottom:1px solid var(--garis)">' + ringH + '</div>' : '';
        if (!hasil.length) { $('#lap-tbl', ctx.el).innerHTML = kosong('file', 'Tidak ada data', d.baris.length ? 'Tidak ada baris yang cocok dengan filter.' : 'Laporan ini belum memiliki data.'); return; }
        var tampil = hasil.slice(0, S.tampil), kol = d.kolom, utama = kol[0];
        $('#lap-tbl', ctx.el).innerHTML = '<div class="tbl-wadah jadi-kartu"><table class="tbl"><thead><tr>' + kol.map(function (k) { var kanan = /idr|uang|persen|angka/.test(k.tipe); return '<th class="urut' + (kanan ? ' k' : '') + (S.urut === k.k ? ' aktif' : '') + '" data-aksi="urut" data-k="' + k.k + '">' + esc(k.label) + '<span class="panah">' + (S.urut === k.k ? (S.arah > 0 ? '↑' : '↓') : '↕') + '</span></th>'; }).join('') + '</tr></thead><tbody>' +
          tampil.map(function (b) { return '<tr>' + kol.map(function (k, i) { var kanan = /idr|uang|persen|angka/.test(k.tipe), v = b[k.k], cls = (kanan ? 'k ' : '') + (k.warna && typeof v === 'number' ? kelasTanda(v) : '') + (k.tipe === 'idr' || k.tipe === 'uang' ? ' n' : ''); return '<td class="' + cls + '">' + (i === 0 ? '<b>' + esc(formatSel(v, k, b)) + '</b>' : esc(formatSel(v, k, b))) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>' +
          '<div class="kartu-baris">' + tampil.map(function (b) { var k2 = kol.filter(function (k) { return k.tipe === 'idr'; })[0] || kol[1]; return '<div class="kb" data-aksi="kb"><div style="min-width:0"><div class="judul-baris">' + esc(formatSel(b[utama.k], utama, b)) + '</div><div class="sub-baris">' + esc(formatSel(b[kol[1].k], kol[1], b)) + '</div></div><div class="kanan"><div class="nilai-baris n">' + esc(formatSel(b[k2.k], k2, b)) + '</div></div><div class="kb-detail">' + kol.slice(2).map(function (k) { return '<div>' + esc(k.label) + '<b class="' + (k.warna && typeof b[k.k] === 'number' ? kelasTanda(b[k.k]) : '') + '">' + esc(formatSel(b[k.k], k, b)) + '</b></div>'; }).join('') + '</div></div>'; }).join('') + '</div></div>' +
          (hasil.length > S.tampil ? '<div class="paginasi"><span>' + tampil.length + ' dari ' + hasil.length + ' baris ditampilkan</span><button class="btn kecil" data-aksi="lagi">Tampilkan 100 lagi</button></div>' : '');
      };
      gambar();
      ctx.on('change', 'select[data-f]', function (t) { S[t.dataset.f] = t.value; S.tampil = 50; gambar(); });
      ctx.on('input', 'input[data-f=q]', debounce(function (t) { S.q = t.value; S.tampil = 50; gambar(); }, 150));
      ctx.aksi.jenis = function (b) { if (b.dataset.v === S.jenis) return; S.jenis = b.dataset.v; S.urut = ''; S.tampil = 50; S.status = ''; Router.ke('laporan', { jenis: S.jenis }); };
      ctx.aksi.urut = function (b) { var k = b.dataset.k; if (S.urut === k) S.arah *= -1; else { S.urut = k; S.arah = -1; } gambar(); };
      ctx.aksi.lagi = function () { S.tampil += 100; gambar(); };
      ctx.aksi.kb = function (b) { b.classList.toggle('buka'); };
      var subjudul = function () { var f = []; if (adaTgl && S.rentang !== 'semua') f.push(RENTANG.filter(function (r) { return r[0] === S.rentang; })[0][1]); if (S.kat) f.push(S.kat); if (S.plt) f.push((m.platform.filter(function (p) { return p.id === S.plt; })[0] || {}).nama); if (S.status) f.push(S.status); if (S.q) f.push('"' + S.q + '"'); return f.length ? 'Filter: ' + f.join(', ') : 'Semua data'; };
      ctx.aksi.xlsx = function () { Ekspor.unduh(Ekspor.xlsx(d.judul, d.judul, d.kolom, hasil, 'WEALTHIQ · ' + subjudul() + ' · ' + F.tglPanjang() + ' · kurs USD ' + F.angka(d.kurs, 0)), Ekspor.namaBerkas(d.judul, 'xlsx')); toast('Excel diunduh (' + hasil.length + ' baris).'); };
      ctx.aksi.csv = function () { Ekspor.unduh(Ekspor.csv(d.kolom, hasil), Ekspor.namaBerkas(d.judul, 'csv')); toast('CSV diunduh.'); };
      ctx.aksi.cetak = function () { window.print(); };
      ctx.aksi.pdf = function (b) {
        sibuk(b, true);
        var kol = d.kolom.map(function (k) { return { label: k.label, kanan: /idr|uang|persen|angka/.test(k.tipe), warna: !!k.warna }; });
        var baris = hasil.map(function (r) { return d.kolom.map(function (k) { return formatSel(r[k.k], k, r).replace('−', '-'); }); });
        var ring = Object.keys(d.ringkasan || {}).map(function (k) { return [k, k.indexOf('Kurs') > -1 ? F.rp(d.ringkasan[k]) : F.rp(d.ringkasan[k])]; });
        T('lap.pdf', { judul: d.judul, subjudul: subjudul(), kolom: kol, baris: baris, ringkasan: ring }, { tanpaEfek: true, batasMs: 90000 }).then(function (r) {
          sibuk(b, false);
          var L = Lapis.buka({ judul: 'PDF siap', sub: 'Tersimpan di folder Drive "Laporan".', isi: '<p style="margin:0">' + esc(r.nama) + '</p>', kaki: '<a class="btn" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + ik('ext', 's') + ' Buka di Drive</a><a class="btn utama" href="' + esc(r.unduh) + '" target="_blank" rel="noopener">' + ik('download', 's') + ' Unduh</a>' });
          L.el.addEventListener('click', function (e) { if (e.target.closest('a')) setTimeout(function () { L.tutup(); }, 200); });
        }).catch(function (er) { sibuk(b, false); toastGalat(er); });
      };
    });
  }
});
