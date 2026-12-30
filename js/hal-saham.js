/* =====================================================================
 * hal-saham.js — Analisa Saham: direktori seluruh emiten BEI, penyaring
 * IDX80, dan halaman analisa per saham (grafik, skor checklist, laporan
 * keuangan, dividen, skenario harga, catatan). Aturan skor ada di
 * nilaiSaham() dan selalu ditampilkan ke pengguna. Bukan saran investasi.
 * ===================================================================== */
var GRUP_SKOR = [['Valuasi', 15], ['Profitabilitas', 20], ['Pertumbuhan', 15], ['Kesehatan', 15], ['Tren', 15], ['Risiko', 20]];
var GRUP_FUND = { Valuasi: 1, Profitabilitas: 1, Pertumbuhan: 1, Kesehatan: 1 };
function ada(v) { return v !== null && v !== undefined && isFinite(v); }
function hrefSaham(kode, kategori) { return kategori === 'Saham US' ? '#/saham?kode=' + encodeURIComponent(kode) + '&pasar=US' : kategori === 'Saham ID' && EMITEN.ambil(kode) ? '#/saham?kode=' + encodeURIComponent(kode) : ''; }
function tautSaham(isi, kode, kategori) { var h = hrefSaham(kode, kategori); return h ? '<a class="taut-saham" href="' + h + '" title="Analisa saham ini">' + isi + '</a>' : isi; }
function lencanaEmiten(e) { return !e ? '' : EMITEN.lq45(e) ? '<span class="bdg hijau">LQ45</span>' : EMITEN.idx80(e) ? '<span class="bdg biru">IDX80</span>' : EMITEN.hsc(e) ? '<span class="bdg oranye">HSC</span>' : ''; }

/* ---------- Skor: setiap butir lulus (1) / waspada (½) / belum (0); data kosong tidak dihitung ---------- */
function nilaiSaham(d, e) {
  var f = d.fund || {}, t = d.tek, h = d.harga, bank = e && e.sektor === 'Keuangan', us = d.pasar === 'US', butir = [];
  var x = function (grup, bobot, label, v, teks, lulus, waspada, aturan) { butir.push({ grup: grup, bobot: bobot, label: label, ada: ada(v), nilai: ada(v) ? teks : 'data tidak ada', st: !ada(v) ? 'na' : lulus(v) ? 'lulus' : waspada(v) ? 'waspada' : 'belum', aturan: aturan }); };
  var p = function (v, d2) { return ada(v) ? F.pct(v, false, d2 == null ? 1 : d2) : ''; }, k = function (v) { return ada(v) ? F.angka(v, 1) + '×' : ''; };
  if (d.fund) {
    if (ada(f.eps) && f.eps <= 0) x('Valuasi', 2, 'PER', 1, 'rugi, PER tidak berlaku', function () { return false; }, function () { return false; }, 'Perusahaan harus laba');
    else x('Valuasi', 2, 'PER', f.pe, k(f.pe), function (v) { return v < 15; }, function (v) { return v <= 25; }, 'Baik < 15× · waspada 15–25×');
    x('Valuasi', 1, 'PBV', f.pbv, k(f.pbv), function (v) { return v < 3; }, function (v) { return v <= 5; }, 'Baik < 3× · waspada 3–5×');
    x('Valuasi', 1, 'Imbal dividen 12 bulan', d.div.imbal, p(d.div.imbal), function (v) { return v >= 3; }, function (v) { return v > 0; }, 'Baik ≥ 3% · waspada di bawahnya');
    x('Profitabilitas', 2, 'ROE', f.roe, p(f.roe), function (v) { return v >= 15; }, function (v) { return v >= 8; }, 'Baik ≥ 15% · waspada 8–15%');
    x('Profitabilitas', 1, 'Margin laba bersih', f.npm, p(f.npm), function (v) { return v >= 10; }, function (v) { return v >= 3; }, 'Baik ≥ 10% · waspada 3–10%');
    var lb = (f.tahun || []).filter(function (y) { return ada(y.laba); }), rugi = lb.filter(function (y) { return y.laba <= 0; }).length;
    x('Profitabilitas', 1, 'Konsisten laba', lb.length >= 3 ? rugi : null, (lb.length - rugi) + ' dari ' + lb.length + ' tahun laba', function (v) { return v === 0; }, function (v) { return v === 1; }, 'Baik bila semua tahun laba');
    x('Pertumbuhan', 1, 'Pendapatan tahunan', f.g_pendapatan, F.pct(f.g_pendapatan, true, 1), function (v) { return v >= 5; }, function (v) { return v >= 0; }, 'Baik ≥ 5% · waspada 0–5%');
    x('Pertumbuhan', 1, 'Laba bersih tahunan', f.g_laba, F.pct(f.g_laba, true, 1), function (v) { return v >= 5; }, function (v) { return v >= 0; }, 'Baik ≥ 5% · waspada 0–5%');
    if (!bank) {
      x('Kesehatan', 1, 'Utang berbunga / ekuitas', f.der, k(f.der), function (v) { return v <= 1; }, function (v) { return v <= 2; }, 'Baik ≤ 1× · waspada 1–2×');
      var ak = (f.tahun || []).filter(function (y) { return ada(y.ako); }), m = ak.filter(function (y) { return y.ako <= 0; }).length;
      x('Kesehatan', 1, 'Arus kas operasi', ak.length ? m : null, (ak.length - m) + ' dari ' + ak.length + ' tahun positif', function (v) { return v === 0; }, function (v) { return v === 1; }, 'Baik bila semua tahun positif');
    }
  }
  var jr = ada(t.ma200) ? (h / t.ma200 - 1) * 100 : null;
  x('Tren', 2, 'Harga vs rata-rata 200 hari', jr, F.pct(jr, true, 1), function (v) { return v > 0; }, function (v) { return v > -5; }, 'Baik bila di atas MA200');
  x('Tren', 1, 'MA50 vs MA200', ada(t.ma200) && ada(t.ma50) ? t.ma50 / t.ma200 : null, t.ma50 > t.ma200 ? 'MA50 di atas' : 'MA50 di bawah', function (v) { return v > 1; }, function (v) { return v > .98; }, 'Baik bila MA50 di atas MA200');
  x('Tren', 1, 'RSI 14 hari', t.rsi, ada(t.rsi) ? F.angka(t.rsi, 0) + (t.rsi > 70 ? ' (jenuh beli)' : t.rsi < 30 ? ' (jenuh jual)' : '') : '', function (v) { return v >= 40 && v <= 70; }, function (v) { return v >= 25 && v <= 80; }, 'Baik 40–70 · waspada 25–40 atau 70–80');
  if (ada(t.acuan1t)) x('Tren', 1, '1 tahun vs ' + (us ? 'S&P 500' : 'IHSG'), ada(t.r1t) ? t.r1t - t.acuan1t : null, F.pct(t.r1t - t.acuan1t, true, 1) + ' poin', function (v) { return v > 0; }, function (v) { return v > -10; }, 'Baik bila mengungguli indeks');
  var nh = ada(t.nilaiHarian) ? t.nilaiHarian * (d.mu === 'USD' ? (d.kurs || 16000) : 1) : null;
  x('Risiko', 2, 'Nilai transaksi harian', nh, F.rpR(nh), function (v) { return v >= 1e10; }, function (v) { return v >= 1e9; }, 'Baik ≥ Rp 10 M · waspada Rp 1–10 M');
  x('Risiko', 1, 'Gejolak harga setahun', t.volatil, p(t.volatil, 0), function (v) { return v < 35; }, function (v) { return v <= 55; }, 'Baik < 35% · waspada 35–55%');
  x('Risiko', 1, 'Penurunan terdalam 1 tahun', t.turunMaks, p(t.turunMaks, 0), function (v) { return v > -25; }, function (v) { return v > -45; }, 'Baik bila tidak lebih dari −25%');
  if (!us && e) x('Risiko', 2, 'Status indeks BEI', 1, EMITEN.hsc(e) ? 'HSC, dikeluarkan dari IHSG' : EMITEN.idx80(e) ? 'anggota ' + (EMITEN.lq45(e) ? 'LQ45' : 'IDX80') : 'di luar IDX80', function () { return EMITEN.idx80(e); }, function () { return !EMITEN.hsc(e); }, 'Baik bila anggota IDX80; HSC = kepemilikan sangat terkonsentrasi');
  var grup = GRUP_SKOR.map(function (g) {
    var b = butir.filter(function (q) { return q.grup === g[0]; }), a = b.filter(function (q) { return q.ada; }), w = a.reduce(function (s, q) { return s + q.bobot; }, 0);
    return { nama: g[0], bobot: g[1], butir: b, skor: w ? a.reduce(function (s, q) { return s + q.bobot * (q.st === 'lulus' ? 1 : q.st === 'waspada' ? .5 : 0); }, 0) / w * 100 : null };
  });
  var pakai = grup.filter(function (g) { return g.skor !== null; }), tw = pakai.reduce(function (s, g) { return s + g.bobot; }, 0);
  var nF = pakai.filter(function (g) { return GRUP_FUND[g.nama] && g.nama !== 'Valuasi'; }).length;
  return { grup: grup, total: tw ? pakai.reduce(function (s, g) { return s + g.skor * g.bobot; }, 0) / tw : 0, lengkap: nF >= 2 };
}
function labelSkor(s) { return s >= 70 ? ['Kuat', 'hijau'] : s >= 45 ? ['Campuran', 'emas'] : ['Lemah', 'merah']; }
function cincinSkor(s) {
  var w = labelSkor(s), c = 2 * Math.PI * 52;
  return '<svg class="cincin" viewBox="0 0 128 128" role="img" aria-label="Skor ' + Math.round(s) + ' dari 100"><circle cx="64" cy="64" r="52" fill="none" stroke="var(--kartu-3)" stroke-width="12"/><circle cx="64" cy="64" r="52" fill="none" stroke="var(--' + w[1] + ')" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + (c * s / 100).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 64 64)"/><text x="64" y="68" text-anchor="middle" font-size="32" font-weight="700" fill="var(--teks)">' + Math.round(s) + '</text><text x="64" y="86" text-anchor="middle" font-size="11" fill="var(--teks-2)">dari 100</text></svg>';
}
var KODE_IDX80 = EMITEN.semua.filter(EMITEN.idx80).map(function (e) { return e.kode; });
var SARING_P = { kode: KODE_IDX80 };
var BUKAN_SARAN = '<p class="bukan-saran">' + 'Alat bantu belajar dan membandingkan, bukan saran beli atau jual. Data Yahoo Finance bisa tertunda atau keliru; cocokkan dengan laporan resmi di idx.co.id sebelum mengambil keputusan.</p>';

Router.daftar('saham', {
  judul: 'Analisa Saham', kerangka: 'dashboard',
  muat: function (q) { return q && q.kode ? [['saham.analisa', paramSaham(q)]] : []; },
  render: function (ctx) { return ctx.q.kode ? halAnalisa(ctx) : halEmiten(ctx); }
});
function paramSaham(q) { var o = { kode: String(q.kode).toUpperCase() }; if (q.pasar === 'US') o.pasar = 'US'; return o; }

/* ================= DIREKTORI & PENYARING ================= */
function halEmiten(ctx) {
  var S = st('saham', { q: '', saring: 'idx80', sektor: '', n: 40, mode: 'daftar', urut: 'skor', arah: -1, syarat: '' });
  var nHsc = EMITEN.semua.filter(EMITEN.hsc).length, lewat = hariIni() > EMITEN.indeksHabis;
  var pil3 = [['idx80', 'Paling likuid · IDX80 (' + KODE_IDX80.length + ')'], ['lq45', 'LQ45 (45)'], ['', 'Semua emiten (' + EMITEN.semua.length + ')'], ['hsc', 'HSC (' + nHsc + ')']];
  ctx.el.innerHTML = judulKepala('Analisa Saham', 'Cari kode saham BEI, lalu buka analisanya: valuasi, laba, utang, tren harga, dan risiko.', '<div class="seg tetap"><button data-aksi="mode" data-v="daftar" class="' + (S.mode === 'daftar' ? 'aktif' : '') + '">' + ik('search', 's') + ' Daftar emiten</button><button data-aksi="mode" data-v="saring" class="' + (S.mode === 'saring' ? 'aktif' : '') + '">' + ik('filter', 's') + ' Penyaring IDX80</button></div>') +
    (lewat ? '<div class="kotak-info peringatan mb">' + ik('alert', 's') + '<p>Daftar indeks di aplikasi berlaku sampai ' + F.tgl(EMITEN.indeksHabis) + '. BEI kemungkinan sudah mengumumkan susunan baru.</p></div>' : '') + '<div id="saham-isi"></div>';
  var wadah = $('#saham-isi', ctx.el);
  ctx.aksi.mode = function (b) { S.mode = b.dataset.v; Router.tampilkan({ diam: true }); };
  if (S.mode === 'saring') return penyaring(ctx, S, wadah);
  wadah.innerHTML = '<div class="kartu rapat"><div class="filter-trx filter-saham"><div class="cari-inp">' + ik('search', 's') + '<input class="inp" data-cari placeholder="Ketik kode atau nama, mis. BBCA atau telkom" value="' + esc(S.q) + '" autocomplete="off"></div><select class="inp" data-sektor aria-label="Sektor"><option value="">Semua sektor</option>' + EMITEN.sektor.map(function (s) { return '<option' + (S.sektor === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select><div class="chips">' + pil3.map(function (p) { return '<button class="chip' + (S.saring === p[0] ? ' aktif' : '') + '" data-aksi="saring" data-v="' + p[0] + '">' + p[1] + '</button>'; }).join('') + '</div></div><p class="ket-indeks" id="ket-indeks"></p><div id="emiten-daftar"></div></div>' + BUKAN_SARAN;
  var gambar = function () {
    var q = S.q.trim().toLowerCase(), dasar = q ? EMITEN.cari(q, 2000) : EMITEN.semua;
    var rows = dasar.filter(function (e) { return (!S.sektor || e.sektor === S.sektor) && (q || !S.saring || (S.saring === 'idx80' ? EMITEN.idx80(e) : S.saring === 'lq45' ? EMITEN.lq45(e) : EMITEN.hsc(e))); });
    $('#ket-indeks', ctx.el).textContent = q ? 'Hasil dari seluruh emiten: ' + rows.length + ' saham.' :
      S.saring === 'hsc' ? 'Kepemilikan sangat terkonsentrasi (≥ 92,5%) menurut pengumuman BEI ' + EMITEN.hscPer + '. Saham ini dikeluarkan dari IHSG; harganya lebih mudah bergerak ekstrem.' :
      S.saring ? 'Dipilih BEI berdasarkan likuiditas, kapitalisasi, dan fundamental. Berlaku ' + EMITEN.indeksBerlaku + '. Masuk daftar ini tidak berarti pasti menguntungkan.' : 'Seluruh kode yang tercatat di BEI per Desember 2026.';
    $('#emiten-daftar', ctx.el).innerHTML = !rows.length ? kosong('search', 'Kode tidak ditemukan', 'Periksa ejaan atau pilih "Semua sektor".') :
      '<div class="emiten-grid">' + rows.slice(0, S.n).map(function (e) { return '<a class="emiten" href="#/saham?kode=' + e.kode + '"><span class="emiten-kode">' + e.kode + '</span><span class="emiten-nama"><b>' + esc(e.nama) + '</b><small>' + esc(e.sektor) + '</small></span>' + lencanaEmiten(e) + '</a>'; }).join('') + '</div>' +
      (rows.length > S.n ? '<div class="lagi"><button class="btn" data-aksi="lagi">Tampilkan ' + Math.min(60, rows.length - S.n) + ' lagi <span class="redup">(' + S.n + ' dari ' + rows.length + ')</span></button></div>' : '');
  };
  gambar();
  ctx.on('input', '[data-cari]', debounce(function (t) { S.q = t.value; S.n = 40; gambar(); }, 100));
  ctx.on('change', '[data-sektor]', function (t) { S.sektor = t.value; S.n = 40; gambar(); });
  ctx.on('keydown', '[data-cari]', function (t, e) { if (e.key !== 'Enter') return; var h = EMITEN.ambil(t.value.trim()) || EMITEN.cari(t.value, 1)[0]; if (h) Router.ke('saham', { kode: h.kode }); });
  ctx.aksi.saring = function (b) { S.saring = b.dataset.v; S.n = 40; $$('[data-aksi=saring]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); };
  ctx.aksi.lagi = function () { S.n += 60; gambar(); };
  return Promise.resolve();
}

var SYARAT = [['', 'Semua', function () { return true; }], ['naik', 'Tren naik', function (r) { return ada(r.tek.ma200) && r.harga > r.tek.ma200 && r.tek.ma50 > r.tek.ma200; }], ['koreksi', 'RSI di bawah 40', function (r) { return ada(r.tek.rsi) && r.tek.rsi < 40; }], ['dividen', 'Dividen ≥ 4%', function (r) { return r.imbal >= 4; }], ['tenang', 'Gejolak < 35%', function (r) { return ada(r.tek.volatil) && r.tek.volatil < 35; }]];
function penyaring(ctx, S, wadah) {
  var d = Data.ada('saham.saring', SARING_P);
  if (!d) {
    wadah.innerHTML = '<div class="kartu">' + kosong('filter', 'Bandingkan 80 saham IDX80 sekaligus', 'Server mengambil harga 2 tahun terakhir untuk 80 saham, lalu menghitung tren, RSI, gejolak, dan dividen. Biasanya 10–30 detik, hasilnya disimpan 3 jam.', '<button class="btn utama" data-aksi="jalan">' + ik('filter', 's') + ' Jalankan penyaring</button>') + '</div>' + BUKAN_SARAN;
    ctx.aksi.jalan = function (b) { sibuk(b, true); Q('saham.saring', SARING_P).then(function () { if (!ctx.basi()) Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
    return Promise.resolve();
  }
  var semua = d.baris.map(function (r) { var e = EMITEN.ambil(r.kode), n = nilaiSaham({ harga: r.harga, tek: r.tek, mu: 'IDR' }, e); return { kode: r.kode, nama: e ? e.nama : '', e: e, harga: r.harga, pct: r.tek.pct, r1t: r.tek.r1t, ma: ada(r.tek.ma200) ? (r.harga / r.tek.ma200 - 1) * 100 : null, rsi: r.tek.rsi, imbal: r.imbal, spark: r.spark, tek: r.tek, skor: n.total }; });
  var kol = [['kode', 'Saham', 0], ['harga', 'Harga', 1], ['r1t', '1 tahun', 1], ['ma', 'vs MA200', 1], ['rsi', 'RSI', 1], ['imbal', 'Dividen', 1], ['skor', 'Skor harga', 1]];
  wadah.innerHTML = '<div class="kartu rapat"><div class="filter-trx filter-saham"><div class="chips">' + SYARAT.map(function (s) { return '<button class="chip' + (S.syarat === s[0] ? ' aktif' : '') + '" data-aksi="syarat" data-v="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div><select class="inp" data-urut aria-label="Urutkan">' + kol.map(function (k) { return '<option value="' + k[0] + '"' + (S.urut === k[0] ? ' selected' : '') + '>Urut: ' + k[1] + '</option>'; }).join('') + '</select><button class="btn" data-aksi="segar">' + ik('refresh', 's') + ' Ambil ulang</button></div><p class="ket-indeks">Dihitung ' + esc(F.relatif(d.waktu)) + '. Skor di sini hanya dari pergerakan harga dan risiko, belum memeriksa laporan keuangan. Buka sahamnya untuk skor lengkap.' + (d.galat.length ? ' Gagal diambil: ' + esc(d.galat.join(', ')) + '.' : '') + '</p><div id="saring-tbl"></div></div>' + BUKAN_SARAN;
  var gambar = function () {
    var fn = SYARAT.filter(function (s) { return s[0] === S.syarat; })[0][2], a = S.urut === 'kode' ? 1 : -1;
    var rows = semua.filter(fn).sort(function (x, y) { var p = x[S.urut], q = y[S.urut]; if (S.urut === 'kode') return p < q ? -1 : 1; if (!ada(p)) return 1; if (!ada(q)) return -1; return (p - q) * a; });
    var bs = function (r) { var w = labelSkor(r.skor); return '<span class="bdg ' + w[1] + '">' + Math.round(r.skor) + ' · ' + w[0] + '</span>'; }, pc = function (v) { return ada(v) ? '<span class="' + kelasTanda(v) + '">' + F.pct(v, true, 1) + '</span>' : '—'; };
    $('#saring-tbl', ctx.el).innerHTML = !rows.length ? kosong('filter', 'Tidak ada yang memenuhi', 'Pilih syarat lain.') : '<div class="tbl-wadah jadi-kartu"><table class="tbl"><thead><tr>' + kol.map(function (k) { return '<th class="' + (k[2] ? 'k' : '') + '">' + k[1] + '</th>'; }).join('') + '<th>3 bulan</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td class="nm"><a class="taut-saham" href="#/saham?kode=' + r.kode + '"><b>' + r.kode + '</b></a><small>' + esc(r.nama) + '</small></td><td class="k"><b>' + F.uang(r.harga, 'IDR') + '</b><br>' + pc(r.pct) + '</td><td class="k">' + pc(r.r1t) + '</td><td class="k">' + pc(r.ma) + '</td><td class="k">' + (ada(r.rsi) ? F.angka(r.rsi, 0) : '—') + '</td><td class="k">' + (r.imbal > 0 ? F.pct(r.imbal, false, 1) : '—') + '</td><td class="k">' + bs(r) + '</td><td>' + G.spark(r.spark, null, 90, 28) + '</td></tr>'; }).join('') + '</tbody></table><div class="kartu-baris">' + rows.map(function (r) { return '<a class="kb" href="#/saham?kode=' + r.kode + '"><div style="min-width:0"><div class="judul-baris">' + r.kode + ' ' + bs(r) + '</div><div class="sub-baris">1 th ' + pc(r.r1t) + ' · RSI ' + (ada(r.rsi) ? F.angka(r.rsi, 0) : '—') + ' · div ' + (r.imbal > 0 ? F.pct(r.imbal, false, 1) : '—') + '</div></div><div class="kanan"><div class="nilai-baris">' + F.uang(r.harga, 'IDR') + '</div>' + pc(r.pct) + '</div></a>'; }).join('') + '</div></div>';
  };
  gambar();
  ctx.aksi.syarat = function (b) { S.syarat = b.dataset.v; $$('[data-aksi=syarat]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); };
  ctx.on('change', '[data-urut]', function (t) { S.urut = t.value; gambar(); });
  ctx.aksi.segar = function (b) { sibuk(b, true); API.panggil('saham.saring', { kode: KODE_IDX80, _fresh: true }).then(function (r) { Data.isi('saham.saring', SARING_P, r); if (!ctx.basi()) Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
  return Promise.resolve();
}

/* ================= ANALISA PER SAHAM ================= */
function rataBergerak(seri, n) { var o = [], s = 0; seri.forEach(function (x, i) { s += x[1]; if (i >= n) s -= seri[i - n][1]; if (i >= n - 1) o.push([x[0], s / n]); }); return o; }
function halAnalisa(ctx) {
  var P = paramSaham(ctx.q), S = st('saham-d', { p: '1Y' }), e = P.pasar === 'US' ? null : EMITEN.ambil(P.kode);
  return Q('saham.analisa', P, { ttl: 300000 }).catch(function (er) {
    if (er.code === 'AUTH_REQUIRED') throw er;
    return { gagal: er.message || 'Terjadi kesalahan.' };
  }).then(function (d) {
    if (ctx.basi()) return;
    var kembali = '<a class="kembali" href="#/saham">' + ik('left', 's') + ' Semua saham</a>';
    if (d.gagal) { ctx.el.innerHTML = kembali + judulKepala(esc(P.kode), e ? esc(e.nama) : '') + '<div class="kartu">' + kosong('alert', 'Data belum bisa diambil', d.gagal, '<button class="btn utama" data-aksi="ulang">' + ik('refresh', 's') + ' Coba lagi</button>') + '</div>'; ctx.aksi.ulang = function () { Router.muatUlang(); }; return; }
    var f = d.fund, t = d.tek, N = nilaiSaham(d, e), L = labelSkor(N.total), U = function (v) { return F.uang(v, d.mu); }, nama = e ? e.nama : d.nama || d.kode, owner = Sesi.owner(), fx = f.mu === 'USD' ? d.kurs : 1;
    var rp = function (v) { return ada(v) ? F.rpR(v * fx) : '—'; }, adaRasio = f.ada || (d.manual && d.manual.diisi.length);
    var butir = []; N.grup.forEach(function (g) { butir = butir.concat(g.butir); });
    var plus = butir.filter(function (b) { return b.st === 'lulus'; }), minus = butir.filter(function (b) { return b.st === 'belum'; });
    var stat = function (l, v, s) { return '<div><small>' + l + '</small><b>' + v + '</b>' + (s ? '<em>' + s + '</em>' : '') + '</div>'; }, pc = function (v) { return ada(v) ? '<span class="' + kelasTanda(v) + '">' + F.pct(v, true, 1) + '</span>' : '—'; };
    var h = kembali + '<div class="kepala saham-kepala"><div><h1>' + esc(d.kode) + ' ' + lencanaEmiten(e) + '</h1><p>' + esc(nama) + (e ? ' · ' + esc(e.sektor) : '') + '</p></div><div class="saham-harga"><b>' + U(d.harga) + '</b>' + pil(t.pct) + '<small>penutupan ' + F.tgl(d.tanggal) + '</small></div><div class="aksi">' +
      (owner ? (d.dipantau ? '<span class="bdg garis-hijau">' + ik('check', 's') + ' Di watchlist</span>' : '<button class="btn" data-aksi="pantau">' + ik('bookmark', 's') + ' Pantau</button>') + '<button class="btn utama" data-aksi="beli">' + ik('plus', 's') + ' Catat transaksi</button>' : '') + '<button class="btn hantu" data-aksi="segar" title="Ambil data terbaru" aria-label="Ambil data terbaru">' + ik('refresh', 's') + '</button></div></div>';
    if (e && EMITEN.hsc(e)) h += '<div class="kotak-info peringatan mb">' + ik('alert', 's') + '<p><b>Saham HSC.</b> Menurut pengumuman BEI ' + EMITEN.hscPer + ', kepemilikannya sangat terkonsentrasi dan sahamnya dikeluarkan dari IHSG. Harga bisa sulit dipakai sebagai cerminan nilai wajar, dan menjualnya kembali bisa sulit.</p></div>';
    h += '<div class="grid g84 mb"><div class="kartu"><div class="kartu-kepala"><div><h2>Pergerakan Harga</h2></div>' + segPeriode(S.p, 'periode').replace(/<button[^>]*data-p="(1W|ALL)"[^>]*>.*?<\/button>/g, '').replace('</div>', '<button data-aksi="periode" data-p="ALL" class="' + (S.p === 'ALL' ? 'aktif' : '') + '">2Y</button></div>') + '</div><div id="g-saham"></div><div class="legenda-baris" style="margin-top:10px"><span><i style="background:var(--biru)"></i>Harga</span><span><i style="background:var(--emas)"></i>Rata-rata 50 hari</span><span><i style="background:var(--ungu)"></i>Rata-rata 200 hari</span></div></div>' +
      '<div class="kartu skor"><h2>Skor Checklist</h2><div class="skor-atas">' + cincinSkor(N.total) + '<div><span class="bdg ' + L[1] + '">' + L[0] + '</span><p>' + (N.lengkap ? 'Dari ' + butir.filter(function (b) { return b.ada; }).length + ' butir pemeriksaan di bawah.' : '<b>Belum lengkap:</b> laporan keuangan tidak tersedia, jadi skor ini terutama dari harga dan risiko.') + '</p></div></div>' +
      N.grup.map(function (g) { var w = g.skor === null ? 'garis-2' : labelSkor(g.skor)[1]; return '<div class="skor-baris"><span>' + g.nama + '</span><div class="batang-bobot"><i style="width:' + (g.skor || 0) + '%;background:var(--' + w + ')"></i></div><b>' + (g.skor === null ? '—' : Math.round(g.skor)) + '</b></div>'; }).join('') + '</div></div>';
    if (d.posisi.length) h += '<div class="kartu rapat mb"><div class="kartu-kepala"><h2>Posisi Anda</h2></div>' + d.posisi.map(function (x) { return '<div class="ringkas-strip"><div><small>Platform</small><b class="plt-sel">' + logoPlat(x.platform, x.warna) + esc(x.platform) + '</b></div><div><small>Jumlah</small><b>' + F.qty(x.qty, 'lembar') + '</b></div><div><small>Harga rata-rata</small><b class="n">' + U(x.avgAsli) + '</b></div><div><small>Nilai</small><b class="n">' + F.rp(x.nilai) + '</b></div><div><small>Untung/rugi</small><b class="n ' + kelasTanda(x.ur) + '">' + F.rp(x.ur, true) + ' (' + F.pct(x.urPct, true, 1) + ')</b></div><div><small>Bobot portofolio</small><b>' + F.pct(x.bobot, false, 1) + '</b></div></div>'; }).join('') + '</div>';
    var ringkas = function (judul, arr, st2, kosongT) { return '<div class="kartu"><h2 class="' + (st2 === 'lulus' ? 'pos' : 'neg') + '">' + judul + '</h2>' + (arr.length ? '<ul class="poin">' + arr.slice(0, 6).map(function (b) { return '<li><b>' + b.label + '</b> ' + esc(b.nilai) + '</li>'; }).join('') + '</ul>' : '<p class="redup">' + kosongT + '</p>') + '</div>'; };
    h += '<div class="grid g2 mb">' + ringkas('Yang mendukung', plus, 'lulus', 'Belum ada butir yang memenuhi kriteria.') + ringkas('Yang perlu dicermati', minus, 'belum', 'Tidak ada butir yang gagal.') + '</div>';
    h += '<div class="kartu mb"><div class="kartu-kepala"><div><h2>Rincian Checklist</h2><p>Batas angkanya umum dan tidak cocok untuk semua sektor. Bandingkan juga dengan saham sejenis.</p></div></div><div class="cek-grid">' + N.grup.filter(function (g) { return g.butir.length; }).map(function (g) { return '<div class="cek-grup"><h3>' + g.nama + '</h3>' + g.butir.map(function (b) { return '<div class="cek ' + b.st + '"><i>' + ik({ lulus: 'check', waspada: 'alert', belum: 'x', na: 'help' }[b.st], 's') + '</i><div><span>' + b.label + '</span><small>' + b.aturan + '</small></div><b>' + esc(b.nilai) + '</b></div>'; }).join('') + '</div>'; }).join('') + '</div></div>';
    h += '<div class="grid g2 mb"><div class="kartu"><div class="kartu-kepala"><div><h2>Laporan Keuangan</h2><p>' + (f.ada ? 'Laporan per ' + F.tgl(f.per) + (f.mu === 'USD' && d.mu === 'IDR' ? ' · dilaporkan dalam USD, dikonversi kurs ' + F.rp(d.kurs) : '') : 'Data otomatis tidak tersedia' + (owner ? '. Isi rasio dari laporan resmi atau aplikasi broker Anda.' : '.')) + '</p></div>' + (owner ? '<button class="btn kecil" data-aksi="manual">' + ik('edit', 's') + ' Isi manual</button>' : '') + '</div>' + (f.ada && f.tahun.length > 1 ? '<div id="g-fund"></div><div class="legenda-baris" style="margin:8px 0 14px"><span><i style="background:var(--biru)"></i>Pendapatan</span><span><i style="background:var(--hijau)"></i>Laba bersih</span></div>' : '') +
      '<div class="stat-grid">' + (adaRasio ? stat('PER', ada(f.pe) ? F.angka(f.pe, 1) + '×' : '—') + stat('PBV', ada(f.pbv) ? F.angka(f.pbv, 2) + '×' : '—') + stat('EPS', ada(f.eps) ? U(f.eps) : '—') + stat('Nilai buku/lembar', ada(f.bvps) ? U(f.bvps) : '—') + stat('ROE', ada(f.roe) ? F.pct(f.roe, false, 1) : '—') + stat('Margin bersih', ada(f.npm) ? F.pct(f.npm, false, 1) : '—') + (f.ada ? stat('Kapitalisasi pasar', ada(f.kapitalisasi) ? (d.mu === 'USD' ? F.rpR(f.kapitalisasi * d.kurs) : F.rpR(f.kapitalisasi)) : '—') + stat('Laba bersih', rp(f.laba)) + stat('Utang berbunga', rp(f.utang)) : '') : '') + '</div>' + (d.manual && d.manual.diisi.length ? '<p class="redup kecil-ket">Diisi manual: ' + esc(d.manual.diisi.join(', ').replace(/g_/g, 'pertumbuhan ')) + ' (' + esc(F.relatif(d.manual.diperbarui)) + ').</p>' : '') + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h2>Harga & Dividen</h2></div><div class="stat-grid">' + stat('1 bulan', pc(t.r1b)) + stat('3 bulan', pc(t.r3b)) + stat('6 bulan', pc(t.r6b)) + stat('1 tahun', pc(t.r1t)) + stat(d.pasar === 'US' ? 'S&P 500 1 tahun' : 'IHSG 1 tahun', pc(t.acuan1t)) + stat('Beta', ada(t.beta) ? F.angka(t.beta, 2) : '—') + stat('Terendah 52 minggu', U(t.rendah52)) + stat('Tertinggi 52 minggu', U(t.tinggi52)) + stat('RSI', ada(t.rsi) ? F.angka(t.rsi, 0) : '—') + stat('Terendah 60 hari', U(t.support)) + stat('Tertinggi 60 hari', U(t.resisten)) + stat('MACD', t.macd ? (t.macd.hist > 0 ? '<span class="pos">menguat</span>' : '<span class="neg">melemah</span>') : '—') + '</div>' +
      '<h3 class="sub-j">Dividen</h3>' + (d.div.riwayat.length ? '<p class="redup kecil-ket">12 bulan terakhir ' + U(d.div.setahun) + '/lembar, setara ' + F.pct(d.div.imbal, false, 1) + ' dari harga sekarang.</p><div class="daftar">' + d.div.riwayat.slice(0, 5).map(function (x) { return '<div class="baris-div"><span>' + F.tgl(x[0]) + '</span><b>' + U(x[1]) + '</b></div>'; }).join('') + '</div>' : '<p class="redup">Tidak ada dividen dalam 2 tahun terakhir.</p>') + '</div></div>';
    if (ada(f.eps) && f.eps > 0) h += '<div class="kartu mb"><div class="kartu-kepala"><div><h2>Skenario Harga</h2><p>Ubah asumsinya sendiri. Hasilnya hanya hitungan EPS × PER, bukan ramalan.</p></div></div><div class="skenario"><div class="field"><label class="lbl" for="sk-g">Pertumbuhan laba per tahun (%)</label><input class="inp" id="sk-g" inputmode="decimal" value="5"></div><div class="field"><label class="lbl" for="sk-n">Jangka waktu (tahun)</label><input class="inp" id="sk-n" inputmode="numeric" value="3"></div><div class="field"><label class="lbl" for="sk-p">PER di akhir periode</label><input class="inp" id="sk-p" inputmode="decimal" value="' + (ada(f.pe) ? F.angka(f.pe, 1) : 12) + '"></div><div id="sk-hasil" class="sk-hasil" aria-live="polite"></div></div></div>';
    if (owner || (d.manual && d.manual.catatan)) h += '<div class="kartu mb"><div class="kartu-kepala"><h2>Catatan Anda</h2>' + (owner ? '<button class="btn kecil hantu" data-aksi="manual">' + ik('edit', 's') + ' Ubah</button>' : '') + '</div><p style="margin:0;white-space:pre-wrap" class="' + (d.manual && d.manual.catatan ? '' : 'redup') + '">' + esc(d.manual && d.manual.catatan || 'Tulis alasan membeli, harga yang ditunggu, atau kapan akan menjual.') + '</p></div>';
    h += BUKAN_SARAN;
    ctx.el.innerHTML = h;
    var ma50 = rataBergerak(d.seri, 50), ma200 = rataBergerak(d.seri, 200);
    var gambar = function () {
      var s = potongSeri(d.seri, S.p), a = s[0][0], pot = function (x) { return x.filter(function (y) { return y[0] >= a; }); };
      G.area($('#g-saham', ctx.el), [{ nama: 'Harga', data: s, warna: 'var(--biru)' }, { nama: 'MA50', data: pot(ma50), warna: 'var(--emas)', isi: false, tebal: 1.6, putus: true }, { nama: 'MA200', data: pot(ma200), warna: 'var(--ungu)', isi: false, tebal: 1.6, putus: true }].filter(function (x) { return x.data.length; }), { tinggi: Layar.hp() ? 220 : 300, kiri: 56, format: U, formatSumbu: function (v) { return F.angka(v, v < 100 && v % 1 ? 1 : 0); }, label: 'Harga ' + d.kode });
    };
    ctx.nanti(gambar);
    ctx.nanti(function () { var g = $('#g-fund', ctx.el); if (g) G.batang(g, f.tahun.map(function (x) { return x.tahun; }), [{ nama: 'Pendapatan', data: f.tahun.map(function (x) { return (x.pendapatan || 0) * fx; }), warna: 'var(--biru)' }, { nama: 'Laba bersih', data: f.tahun.map(function (x) { return (x.laba || 0) * fx; }), warna: 'var(--hijau)' }], { tinggi: 220 }); });
    ctx.aksi.periode = function (b) { S.p = b.dataset.p; $$('[data-aksi=periode]', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); gambar(); };
    var angkaIn = function (id) { return parseFloat(String($('#' + id, ctx.el).value).replace(',', '.')); };
    var hitung = function () {
      var w = $('#sk-hasil', ctx.el); if (!w) return; var g = angkaIn('sk-g'), n = angkaIn('sk-n'), p = angkaIn('sk-p');
      if (!ada(g) || !(n > 0 && n <= 30) || !(p > 0)) { w.innerHTML = '<p class="redup">Isi semua asumsi dengan angka (1–30 tahun).</p>'; return; }
      var hs = f.eps * Math.pow(1 + g / 100, n) * p, r = (Math.pow(hs / d.harga, 1 / n) - 1) * 100;
      w.innerHTML = '<small>Harga menurut asumsi ini</small><b>' + U(Math.round(hs * 100) / 100) + '</b><span>setara ' + pc(r) + ' per tahun, belum termasuk dividen</span>';
    };
    hitung(); ctx.on('input', '.skenario .inp', hitung);
    ctx.aksi.segar = function (b) { sibuk(b, true); var q = Object.assign({ _fresh: true }, P); API.panggil('saham.analisa', q).then(function (r) { Data.isi('saham.analisa', P, r); if (!ctx.basi()) Router.tampilkan({ diam: true }); toast('Data ' + d.kode + ' diperbarui.'); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
    var pantau = function (wl) { return T('saham.pantau', { kode: P.kode, pasar: P.pasar || '', nama: nama, harga: d.harga, pct: t.pct, watchlist: wl }, { sesudah: [['saham.analisa', P], ['master.data', {}]] }); };
    ctx.aksi.pantau = function (b) { sibuk(b, true); pantau(true).then(function () { toast(d.kode + ' masuk watchlist.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
    ctx.aksi.beli = function (b) { if (d.instrumen_id) return FormTrx.buka({ instrumen_id: d.instrumen_id, mata_uang: d.mu }); sibuk(b, true); pantau(false).then(function (r) { sibuk(b, false); FormTrx.buka({ instrumen_id: r.instrumen_id, mata_uang: d.mu }); }).catch(function (er) { sibuk(b, false); toastGalat(er); }); };
    ctx.aksi.manual = function () { formManual(d, P); };
  });
}
function formManual(d, P) {
  var m = d.manual || { diisi: [] }, v = function (k) { return m.diisi.indexOf(k) > -1 ? String(m[k]).replace('.', ',') : ''; }, bid = function (k, l, ph) { return '<div class="field"><label class="lbl">' + l + '</label><input class="inp" name="' + k + '" inputmode="text" value="' + esc(v(k)) + '" placeholder="' + ph + '"></div>'; };
  var L = Lapis.buka({ judul: 'Rasio & catatan ' + d.kode, sub: 'Kosongkan untuk memakai angka otomatis', lebar: true, isi: '<div class="grid-form">' + bid('eps', 'EPS setahun (' + d.mu + '/lembar)', 'mis. 450') + bid('bvps', 'Nilai buku per lembar (' + d.mu + ')', 'mis. 2.100') + bid('roe', 'ROE (%)', 'mis. 21,5') + bid('npm', 'Margin laba bersih (%)', 'mis. 18') + bid('der', 'Utang / ekuitas (×)', 'mis. 0,8') + bid('g_pendapatan', 'Pertumbuhan pendapatan (%)', 'mis. 7') + bid('g_laba', 'Pertumbuhan laba (%)', 'mis. -3') + '<div class="field penuh"><label class="lbl">Catatan</label><textarea class="inp" name="catatan" rows="4" placeholder="Alasan membeli, harga yang ditunggu, kapan menjual">' + esc(m.catatan || '') + '</textarea></div></div>', kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn utama" data-simpan>Simpan</button>' });
  L.el.querySelector('[data-simpan]').onclick = function () { var btn = this, x = nilaiForm(L.el); x.kode = P.kode; if (P.pasar) x.pasar = P.pasar; sibuk(btn, true); T('saham.catatan', x, { sesudah: [['saham.analisa', P]] }).then(function () { L.tutup(); toast('Tersimpan.'); Router.tampilkan({ diam: true }); }).catch(function (er) { sibuk(btn, false); if (!tampilGalatForm(L.el, er.fields)) toastGalat(er); }); };
}
