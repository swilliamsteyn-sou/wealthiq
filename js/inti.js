/* =====================================================================
 * inti.js — Pembantu umum, format angka, komponen UI (toast, modal,
 * laci, konfirmasi), klien API, lapisan data SWR + batch + prefetch,
 * dan sesi. Pola: gas-scale-turbo2 §4.
 * ===================================================================== */
var CFG = window.CONFIG || {};
var APP_VERSI = '1.2.0';

/* ---------- pembantu ---------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function hariIni() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function geserHari(t, n) { var d = keTgl(t); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function keTgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : new Date(); }
function inisial(s) { return String(s || '?').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase() || '?'; }
function simpanLokal(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { } }
function bacaLokal(k, def) { try { var v = localStorage.getItem(k); return v === null ? def : v; } catch (e) { return def; } }

/* ---------- Layar: pembantu tampilan HP ---------- */
var Layar = {
  hp: function () { return window.matchMedia('(max-width: 767px)').matches; },
  /* Kecilkan huruf angka .fit sampai muat (tidak pernah memanjang keluar kartu) */
  fit: function (root) {
    $$('.fit', root).forEach(function (e) {
      e.style.fontSize = ''; var fs = parseFloat(getComputedStyle(e).fontSize) || 16;
      while (e.scrollWidth > e.clientWidth + 0.5 && fs > 11) { fs -= 0.5; e.style.fontSize = fs + 'px'; }
    });
  },
  /* Tabel biasa → kartu bertumpuk di HP (label diambil dari judul kolom) */
  tabel: function (root) {
    $$('.tbl-wadah:not(.jadi-kartu):not(.tbl-tumpuk)', root).forEach(function (w) {
      var t = w.querySelector('table.tbl'); if (!t) return;
      var th = $$('thead th', t).map(function (x) { return x.textContent.replace(/[↑↓↕]/g, '').trim(); });
      $$('tbody tr', t).forEach(function (tr) { $$('td', tr).forEach(function (td, i) { td.setAttribute('data-label', th[i] || ''); }); });
      w.classList.add('tbl-tumpuk');
    });
  },
  siapkan: function (root) { if (!Layar.hp()) return; try { Layar.tabel(root); Layar.fit(root); } catch (e) { console.error(e); } },
  /* Jaring pengaman: layar tidak boleh tergeser ke samping */
  kunciLebar: function () {
    var tahan = function () { if (Layar.hp() && (window.scrollX || document.documentElement.scrollLeft)) window.scrollTo(0, window.scrollY); };
    window.addEventListener('scroll', tahan, { passive: true });
    window.addEventListener('orientationchange', function () { setTimeout(tahan, 200); });
  }
};

/* ---------- format ---------- */
var _nf = {}; function nf(d) { var k = d == null ? 'x' : d; if (!_nf[k]) _nf[k] = new Intl.NumberFormat('id-ID', d == null ? { maximumFractionDigits: 8 } : { minimumFractionDigits: d, maximumFractionDigits: d }); return _nf[k]; }
var _usd = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
var F = {
  rp: function (n, tanda) { n = +n || 0; var s = 'Rp ' + nf(0).format(Math.abs(Math.round(n))); return (n < 0 ? '−' : tanda && n > 0 ? '+' : '') + s; },
  rpR: function (n, tanda) {
    n = +n || 0; var a = Math.abs(n), s;
    if (a >= 1e12) s = nf(2).format(a / 1e12) + ' T'; else if (a >= 1e9) s = nf(2).format(a / 1e9) + ' M'; else if (a >= 1e6) s = nf(1).format(a / 1e6) + ' jt'; else if (a >= 1e3) s = nf(0).format(a / 1e3) + ' rb'; else s = nf(0).format(a);
    return (n < 0 ? '−' : tanda && n > 0 ? '+' : '') + 'Rp ' + s;
  },
  angka: function (n, d) { return nf(d).format(+n || 0); },
  pct: function (n, tanda, d) { n = +n || 0; return (n < 0 ? '−' : tanda && n > 0 ? '+' : '') + nf(d == null ? 2 : d).format(Math.abs(n)) + '%'; },
  uang: function (n, mu, tanda) {
    n = +n || 0;
    if (mu === 'USD') return (n < 0 ? '−' : tanda && n > 0 ? '+' : '') + '$' + _usd.format(Math.abs(n));
    var a = Math.abs(n), d = a > 0 && a < 100 && a % 1 ? 2 : 0;
    return (n < 0 ? '−' : tanda && n > 0 ? '+' : '') + 'Rp ' + nf(d).format(a);
  },
  qty: function (n, satuan) { n = +n || 0; var d = Math.abs(n) >= 1000 ? 0 : Math.abs(n) % 1 ? Math.min(8, (String(n).split('.')[1] || '').length) : 0; return nf(d).format(n) + (satuan ? ' ' + satuan : ''); },
  tgl: function (s) { if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return s || '—'; var d = keTgl(s); return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()] + ' ' + d.getFullYear(); },
  tglPanjang: function (d) { d = d || new Date(); return ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][d.getDay()] + ', ' + d.getDate() + ' ' + ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][d.getMonth()] + ' ' + d.getFullYear(); },
  bulan: function (ym) { var p = String(ym).split('-'); return ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][(+p[1] || 1) - 1] + ' ' + String(p[0]).slice(2); },
  relatif: function (s) {
    if (!s) return 'belum pernah';
    var m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return s;
    var oz = String(bacaLokal('wiq_tz', '+0700')).match(/([+-])(\d{2})(\d{2})/), off = oz ? (oz[1] === '-' ? -1 : 1) * (+oz[2] * 60 + +oz[3]) : 420;
    var d = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - off * 60000, mnt = Math.round((Date.now() - d) / 60000);
    if (mnt < 1) return 'baru saja'; if (mnt < 60) return mnt + ' menit lalu'; if (mnt < 1440) return Math.round(mnt / 60) + ' jam lalu';
    var lok = new Date(d); return F.tgl(lok.getFullYear() + '-' + ('0' + (lok.getMonth() + 1)).slice(-2) + '-' + ('0' + lok.getDate()).slice(-2)) + ' ' + ('0' + lok.getHours()).slice(-2) + ':' + ('0' + lok.getMinutes()).slice(-2);
  }
};
/* Angka gaya Indonesia: koma = desimal, titik = ribuan ("4.150" → 4150, "0,05" → 0.05, "1.234,5" → 1234.5) */
function angkaID(v) {
  var s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, '');
  if (!s) return 0;
  if (s.indexOf(',') > -1 && s.indexOf('.') > -1) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.indexOf(',') > -1) s = (s.match(/,/g) || []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  var x = parseFloat(s); return isFinite(x) ? x : 0;
}
function kelasTanda(n) { return n > 0 ? 'pos' : n < 0 ? 'neg' : 'redup'; }
function pil(pct, d) { var k = pct > 0 ? 'pos' : pct < 0 ? 'neg' : 'net'; return '<span class="pil ' + k + '">' + (pct > 0 ? ik('up', 's') : pct < 0 ? ik('arr-down', 's') : '') + F.pct(Math.abs(pct), false, d) + '</span>'; }
/* ---------- Logo platform: gambar yang diunggah, atau monogram berwarna ---------- */
function monogram(nama) { var w = String(nama || '?').replace(/^(PT|Bank)\s+/i, '').split(/[\s@._-]+/).filter(Boolean); return ((w.length > 1 ? w[0][0] + w[1][0] : (w[0] || '?').slice(0, 2))).toUpperCase(); }
function logoPlat(nama, warna, kelas) {
  var m = Data.ada('master.data', {}), p = m && m.platform.filter(function (x) { return x.nama === nama; })[0], g = p && p.logo;
  return '<span class="logo-plt' + (kelas ? ' ' + kelas : '') + (g ? ' gbr' : '') + '" data-lp="' + esc(nama) + '" style="--w:' + esc((p && p.warna) || warna || '#64748B') + '" aria-hidden="true">' + (g && g.indexOf('data:image/') === 0 ? '<img src="' + esc(g) + '" alt="">' : esc(monogram(nama))) + '</span>';
}
/* Setelah master.data tiba, monogram yang sudah tergambar diganti logo tanpa menggambar ulang halaman */
function segarkanLogo() { $$('[data-lp]:not(.gbr)').forEach(function (x) { var t = document.createElement('template'); t.innerHTML = logoPlat(x.dataset.lp, x.style.getPropertyValue('--w'), x.classList.contains('besar') ? 'besar' : ''); if (t.content.firstChild.classList.contains('gbr')) x.replaceWith(t.content.firstChild); }); }
/* Berkas gambar → persegi 96 px, data URL kecil (≤ 40.000 karakter) */
function kecilkanLogo(file) {
  return new Promise(function (ok, gagal) {
    if (!file || !/^image\//.test(file.type)) return gagal(new Error('Pilih berkas gambar (PNG, JPG, WebP, atau SVG).'));
    var url = URL.createObjectURL(file), im = new Image();
    im.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
    im.onload = function () {
      var iw = im.naturalWidth || 96, ih = im.naturalHeight || 96, hasil = '', ukuran = [96, 72, 48];
      for (var i = 0; i < ukuran.length; i++) {
        var s = ukuran[i], c = document.createElement('canvas'), k = Math.min(s / iw, s / ih); c.width = c.height = s;
        var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (s - iw * k) / 2, (s - ih * k) / 2, iw * k, ih * k);
        hasil = c.toDataURL('image/webp', .9); if (hasil.indexOf('data:image/webp') !== 0) hasil = c.toDataURL('image/png');
        if (hasil.length <= 40000) break;
      }
      URL.revokeObjectURL(url); if (hasil.length > 40000) gagal(new Error('Gambar terlalu rumit. Coba logo yang lebih sederhana.')); else ok(hasil);
    };
    im.src = url;
  });
}
function n(h) { return '<span class="n">' + h + '</span>'; }

/* ---------- bilah muat ---------- */
var Muat = {
  aktif: 0, t: null,
  mulai: function () { var b = $('#bilah-muat'); this.aktif++; if (!b) return; clearTimeout(this.t); b.classList.add('on'); b.style.width = '35%'; setTimeout(function () { if (Muat.aktif) b.style.width = '75%'; }, 400); },
  selesai: function () { var b = $('#bilah-muat'); this.aktif = Math.max(0, this.aktif - 1); if (!b || this.aktif) return; b.style.width = '100%'; this.t = setTimeout(function () { b.classList.remove('on'); b.style.width = '0'; }, 250); }
};

/* ---------- toast ---------- */
function toast(pesan, jenis, ms) {
  jenis = jenis || 'sukses';
  var w = $('#toast-wadah'); if (!w) return;
  var ikon = { sukses: 'check-c', galat: 'alert', info: 'info', peringatan: 'alert' }[jenis] || 'info';
  var t = document.createElement('div'); t.className = 'toast ' + jenis; t.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  t.innerHTML = ik(ikon) + '<div>' + esc(pesan) + '</div><button aria-label="Tutup">' + ik('x', 's') + '</button>';
  var tutup = function () { if (t.parentNode) t.remove(); };
  t.querySelector('button').onclick = tutup;
  w.appendChild(t); while (w.children.length > 4) w.firstChild.remove();
  setTimeout(tutup, ms || (jenis === 'galat' ? 6500 : 3200)); if (t.parentNode) t.addEventListener('click', function (e) { if (!e.target.closest('button')) tutup(); });
}
function toastGalat(er) { toast((er && er.message) || 'Terjadi kesalahan.', 'galat'); }

/* ---------- lapisan (modal & laci) ---------- */
var Lapis = {
  tumpuk: [],
  buka: function (o) {
    var tirai = document.createElement('div'); tirai.className = 'tirai';
    var box = document.createElement('div'); box.className = (o.laci ? 'laci' : 'modal') + (o.lebar ? ' lebar' : '') + (o.kelas ? ' ' + o.kelas : '');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = (o.kepala === false ? '' : '<div class="laci-kepala"><div><h2>' + esc(o.judul || '') + '</h2>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') + '</div><button class="tombol-ikon" data-tutup aria-label="Tutup">' + ik('x') + '</button></div>') +
      '<div class="laci-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="laci-kaki">' + o.kaki + '</div>' : '');
    var fokusLama = document.activeElement;
    var L = { el: box, tirai: tirai, tutup: function (nilai) {
      if (L.ditutup) return; L.ditutup = true; tirai.remove(); box.remove();
      Lapis.tumpuk = Lapis.tumpuk.filter(function (x) { return x !== L; });
      if (!Lapis.tumpuk.length) document.body.classList.remove('kunci');
      if (fokusLama && fokusLama.focus) try { fokusLama.focus(); } catch (e) { }
      if (o.saatTutup) o.saatTutup(nilai);
      if (!Lapis.atas() && Router._tunda) { Router._tunda = false; Router.segarkanDiam(); }
    } };
    tirai.onclick = function () { if (!o.tetap) L.tutup(); };
    box.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) L.tutup(); });
    document.body.appendChild(tirai); document.body.appendChild(box);
    Lapis.tumpuk.push(L); document.body.classList.add('kunci');
    setTimeout(function () { var f = box.querySelector('[autofocus]') || box.querySelector('.laci-isi input:not([type=hidden]):not([type=checkbox]), .laci-isi select, .laci-isi textarea'); if (f && !o.tanpaFokus && !Layar.hp()) f.focus(); }, 30);
    return L;
  },
  atas: function () { return this.tumpuk[this.tumpuk.length - 1]; }
};
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && Lapis.atas()) { Lapis.atas().tutup(); e.stopPropagation(); } });
function konfirmasi(o) {
  return new Promise(function (ok) {
    var L = Lapis.buka({ judul: o.judul || 'Konfirmasi', isi: '<p style="margin:0;color:var(--teks-2)">' + esc(o.pesan || '') + '</p>',
      kaki: '<button class="btn hantu" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'bahaya' : 'utama') + '" data-ya autofocus>' + esc(o.ya || 'Ya, lanjutkan') + '</button>',
      saatTutup: function (v) { ok(v === true); } });
    L.el.querySelector('[data-ya]').onclick = function () { L.tutup(true); };
  });
}
/* Isi form: ambil nilai field [name] dari elemen */
function nilaiForm(root) {
  var o = {};
  $$('[name]', root).forEach(function (f) {
    if (f.type === 'checkbox') { if (f.dataset.multi) { o[f.name] = o[f.name] || []; if (f.checked) o[f.name].push(f.value); } else o[f.name] = f.checked; }
    else if (f.type === 'radio') { if (f.checked) o[f.name] = f.value; }
    else o[f.name] = f.value.trim();
  });
  return o;
}
function tampilGalatForm(root, fields) {
  $$('.galat-field', root).forEach(function (x) { x.remove(); });
  $$('.inp.salah', root).forEach(function (x) { x.classList.remove('salah'); });
  var pertama = null;
  Object.keys(fields || {}).forEach(function (k) {
    var f = root.querySelector('[name="' + k + '"]'); if (!f) return;
    f.classList.add('salah'); var g = document.createElement('div'); g.className = 'galat-field'; g.textContent = fields[k];
    (f.closest('.field') || f.parentNode).appendChild(g);
    if (!pertama) pertama = f;
  });
  if (pertama) pertama.focus();
  return !!pertama;
}
function sibuk(btn, on) { if (!btn) return; btn.classList.toggle('sibuk', !!on); btn.disabled = !!on; }

/* ---------- klien API (POST text/plain tanpa preflight) ---------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.config auth.boot master.data dash.data porto.data pasar.list watch.list trx.list analisis.data riwayat.data lap.data notif.inapp notif.data set.ambil saham.analisa saham.saring kontak.riwayat migrasi.pindai');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action.indexOf('auth.') !== 0) Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch' && !o.tanpaEfek) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false; tandaJaringan(true);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; tandaJaringan(false);
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'));
      });
  },
  hangatkan: function (lingkup) {
    try {
      var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { });
    } catch (e) { }
  }
};
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true, tanpaEfek: true }).catch(function () { }); }, 600);
function tandaJaringan(ok) { document.documentElement.classList.toggle('luring', !ok); }

/* ---------- lapisan data: SWR + dedupe + epoch tulis + batch per tik + prefetch ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; this.simpanSesi(); },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : null; },
  _jaringan: function (a, p, k, latar, paksa) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pp = paksa ? Object.assign({ _fresh: true }, p || {}) : p;
    var pr = this._antre(a, pp, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () {
    try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { }
  }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; delete o[k].tulis; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ---------- sesi ---------- */
var Sesi = {
  uid: 'anon', me: null, boot: null,
  token: function () { return bacaLokal('wiq_token', ''); },
  simpanToken: function (t) { simpanLokal('wiq_token', t); },
  simpan: function (token, me) { API.token = token; this.simpanToken(token); this.me = me; this.uid = me.id; simpanLokal('wiq_uid', me.id); },
  terapkanBoot: function (b) {
    this.boot = b; this.me = b.me; this.uid = b.me.id; simpanLokal('wiq_uid', b.me.id);
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    if (b.app && b.app.clientId) simpanLokal('wiq_cid', b.app.clientId);
    if (b.app && b.app.tz) simpanLokal('wiq_tz', b.app.tz);
  },
  bootTersimpan: function () { try { var uid = bacaLokal('wiq_uid', ''); var s = sessionStorage.getItem('boot_' + uid); if (s) { this.uid = uid; return JSON.parse(s); } } catch (e) { } return null; },
  hapus: function () {
    try { sessionStorage.removeItem('boot_' + this.uid); localStorage.removeItem('wiq_token'); } catch (e) { }
    Data.hapusSemua(); API.token = ''; this.me = null; this.boot = null; HST = {};
  },
  berakhir: function (pesan) {
    if (!this.me && !API.token) return;
    this.hapus(); Shell.keluar(pesan || 'Sesi berakhir. Silakan masuk kembali.');
  },
  owner: function () { return this.me && this.me.peran === 'owner'; }
};
var HST = {};   // state filter per halaman (dibersihkan saat ganti pengguna)
function st(id, def) { if (!HST[id]) HST[id] = JSON.parse(JSON.stringify(def || {})); return HST[id]; }
