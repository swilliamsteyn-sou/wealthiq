/* =====================================================================
 * router.js — Router instan berbasis hash: skeleton hanya bila > 90 ms,
 * penjaga seq (respons basi dibuang), segarkan diam (posisi gulir tetap),
 * event didelegasikan per halaman. Dimuat sebelum berkas halaman.
 * ===================================================================== */
/* ---------- Router ---------- */
var Halaman = {};
var Router = {
  seq: 0, cur: null,
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = (location.hash || '#/dashboard').slice(2), bagian = h.split('?'), q = {};
    (bagian[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
    return { id: bagian[0] || 'dashboard', q: q };
  },
  ke: function (id, q) { var s = '#/' + id + (q ? '?' + Object.keys(q).filter(function (k) { return q[k] !== '' && q[k] != null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&') : ''); if (location.hash === s) Router.tampilkan(); else location.hash = s; },
  muatIni: function () { var r = this.parse(), d = Halaman[r.id]; return d && d.muat ? d.muat(r.q) : []; },
  tampilkan: function (o) {
    o = o || {};
    var r = this.parse(); if (!Halaman[r.id]) r.id = 'dashboard';
    var def = Halaman[r.id], seq = ++this.seq, wadah = $('#isi'), gulir = window.scrollY, ganti = this.cur !== r.id;
    this.cur = r.id; Shell.tandaiMenu(r.id);
    document.title = (def.judul || 'WEALTHIQ') + ' · WEALTHIQ';
    var el = document.createElement('div'); el.className = 'isi-hal';
    var ctx = {
      el: el, q: r.q, id: r.id, nantiFn: [], aksi: {},
      basi: function () { return seq !== Router.seq; },
      nanti: function (fn) { this.nantiFn.push(fn); },
      on: function (tipe, sel, fn) { el.addEventListener(tipe, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(t, e); }); }
    };
    el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi]'); if (t && el.contains(t) && ctx.aksi[t.dataset.aksi]) { e.preventDefault(); ctx.aksi[t.dataset.aksi](t, e); } });
    var tSkel = setTimeout(function () { if (!ctx.basi() && !o.diam) { wadah.innerHTML = kerangka(def.kerangka); } }, 90);
    var jalan;
    try { jalan = Promise.resolve(def.render(ctx)); } catch (e) { jalan = Promise.reject(e); }
    return jalan.then(function () {
      clearTimeout(tSkel); if (ctx.basi()) return;
      wadah.replaceChildren(el); wadah.classList.remove('meredup');
      Layar.siapkan(el);
      if (!o.diam) el.classList.add('masuk-anim');
      if (ganti && !o.diam) window.scrollTo(0, 0); else window.scrollTo(0, gulir);
      ctx.nantiFn.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    }).catch(function (er) {
      clearTimeout(tSkel); if (ctx.basi()) return;
      wadah.classList.remove('meredup');
      if (er && er.code === 'AUTH_REQUIRED') return;
      wadah.innerHTML = '<div class="galat-hal kartu"><div class="kosong"><div class="ik-kosong">' + ik('alert', 'l') + '</div><h3>Data belum bisa dimuat</h3><p>' + esc((er && er.message) || 'Terjadi kesalahan.') + '</p><button class="btn utama" onclick="Router.tampilkan()">' + ik('refresh', 's') + ' Coba lagi</button></div></div>';
      console.error(er);
    });
  },
  segarkanDiam: debounce(function () { if (!Lapis.atas()) Router.tampilkan({ diam: true }); else Router._tunda = true; }, 120),
  muatUlang: function () { $('#isi').classList.add('meredup'); return Router.tampilkan({ diam: true }); }
};
function kerangka(jenis) {
  var b = function (h, w, extra) { return '<div class="skel" style="height:' + h + 'px;width:' + (w || '100%') + ';' + (extra || '') + '"></div>'; };
  var kepala = '<div class="kepala"><div style="width:min(420px,70%)">' + b(32, '60%') + b(14, '80%', 'margin-top:10px') + '</div></div>';
  if (jenis === 'tabel') return kepala + '<div class="kartu">' + [1, 2, 3, 4, 5, 6, 7].map(function () { return b(36, '100%', 'margin:10px 0'); }).join('') + '</div>';
  return kepala + '<div class="grid g4 mb">' + [1, 2, 3, 4].map(function () { return '<div class="kartu">' + b(14, '50%') + b(30, '80%', 'margin-top:22px') + b(12, '40%', 'margin-top:22px') + '</div>'; }).join('') + '</div><div class="grid g84"><div class="kartu">' + b(260) + '</div><div class="kartu">' + b(260) + '</div></div>';
}

