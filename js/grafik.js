/* =====================================================================
 * grafik.js — Grafik SVG buatan sendiri (tanpa pustaka/CDN):
 * area/garis waktu dengan tooltip, donat interaktif, batang (grup &
 * positif/negatif), dan sparkline. Lebar mengikuti wadah saat digambar.
 * ===================================================================== */
var G = (function () {
  var NS = 'http://www.w3.org/2000/svg', uid = 0;
  function ms(t) { return keTgl(t).getTime(); }
  function langkahRapi(rentang, n) {
    var kasar = rentang / Math.max(1, n), p = Math.pow(10, Math.floor(Math.log10(kasar || 1))), r = kasar / p;
    return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * p;
  }
  function skalaY(min, max, n) {
    if (min === max) { var d = Math.abs(min) * .1 || 1; min -= d; max += d; }
    var pad = (max - min) * .08; min -= pad; max += pad;
    var step = langkahRapi(max - min, n || 4), a = Math.floor(min / step) * step, b = Math.ceil(max / step) * step, t = [];
    for (var v = a; v <= b + step / 2; v += step) t.push(+v.toFixed(10));
    return { min: a, max: b, ticks: t };
  }
  function labelTgl(t, rentangHari) {
    var d = keTgl(t), b = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][d.getMonth()];
    return rentangHari > 400 ? b + ' ' + String(d.getFullYear()).slice(2) : rentangHari > 60 ? b + ' ' + String(d.getFullYear()).slice(2) : d.getDate() + ' ' + b;
  }
  function tipPos(wadah, tip, x, y) {
    var w = wadah.clientWidth, tw = tip.offsetWidth / 2;
    tip.style.left = Math.max(tw, Math.min(w - tw, x)) + 'px'; tip.style.top = y + 'px';
  }

  /* Area / garis waktu. seri: [{nama, data:[[tgl, nilai]], warna, isi, putus}] */
  function area(wadah, seri, o) {
    o = o || {}; wadah.classList.add('grafik'); wadah.innerHTML = '';
    var W = Math.max(260, wadah.clientWidth || 600), H = o.tinggi || 260, kiri = o.kiri == null ? 64 : o.kiri, kanan = 12, atas = 12, bawah = 28;
    var semua = []; seri.forEach(function (s) { s.data.forEach(function (p) { semua.push(p); }); });
    if (!semua.length) { wadah.innerHTML = '<div class="kosong" style="padding:40px 0"><p>Belum ada data untuk periode ini.</p></div>'; return; }
    var xs = semua.map(function (p) { return ms(p[0]); }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    if (x0 === x1) { x0 -= 86400000 * 3; x1 += 86400000 * 3; }
    var ys = semua.map(function (p) { return p[1]; }), sy = skalaY(Math.min.apply(null, ys), Math.max.apply(null, ys), o.ticks || 4);
    var X = function (t) { return kiri + (ms(t) - x0) / (x1 - x0) * (W - kiri - kanan); };
    var Y = function (v) { return atas + (1 - (v - sy.min) / (sy.max - sy.min)) * (H - atas - bawah); };
    var fmt = o.format || function (v) { return F.rpR(v); };
    var id = 'g' + (++uid), svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik') + '"><defs>';
    seri.forEach(function (s, i) { svg += '<linearGradient id="' + id + 'g' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + s.warna + '" stop-opacity=".32"/><stop offset="100%" stop-color="' + s.warna + '" stop-opacity="0"/></linearGradient>'; });
    svg += '</defs><g class="kisi">';
    sy.ticks.forEach(function (t) { svg += '<line x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + Y(t) + '" y2="' + Y(t) + '"/>'; });
    svg += '</g><g class="sumbu">';
    if (kiri > 0) sy.ticks.forEach(function (t) { svg += '<text x="' + (kiri - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + esc(o.formatSumbu ? o.formatSumbu(t) : F.rpR(t).replace('Rp ', '')) + '</text>'; });
    var hari = (x1 - x0) / 86400000, nLbl = Math.max(2, Math.min(7, Math.floor((W - kiri) / 90)));
    for (var i = 0; i < nLbl; i++) { var tt = x0 + (x1 - x0) * i / (nLbl - 1), d = new Date(tt), s = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); svg += '<text x="' + X(s) + '" y="' + (H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === nLbl - 1 ? 'end' : 'middle') + '">' + labelTgl(s, hari) + '</text>'; }
    svg += '</g>';
    seri.forEach(function (s, i) {
      if (!s.data.length) return;
      var d = s.data.map(function (p, j) { return (j ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ');
      if (s.isi !== false && s.data.length > 1) svg += '<path d="' + d + ' L' + X(s.data[s.data.length - 1][0]).toFixed(1) + ' ' + (H - bawah) + ' L' + X(s.data[0][0]).toFixed(1) + ' ' + (H - bawah) + 'Z" fill="url(#' + id + 'g' + i + ')"/>';
      svg += '<path d="' + d + '" fill="none" stroke="' + s.warna + '" stroke-width="' + (s.tebal || 2.2) + '" stroke-linejoin="round" stroke-linecap="round"' + (s.putus ? ' stroke-dasharray="5 5"' : '') + '/>';
      var akhir = s.data[s.data.length - 1];
      if (!s.putus) svg += '<circle cx="' + X(akhir[0]) + '" cy="' + Y(akhir[1]) + '" r="4" fill="' + s.warna + '" stroke="var(--kartu)" stroke-width="2"/>';
    });
    svg += '<g class="sorot" style="display:none"><line y1="' + atas + '" y2="' + (H - bawah) + '" stroke="var(--garis-2)" stroke-dasharray="3 3"/>' + seri.map(function (s) { return '<circle r="4.5" fill="' + s.warna + '" stroke="var(--kartu)" stroke-width="2"/>'; }).join('') + '</g>';
    svg += '<rect class="tangkap" x="' + kiri + '" y="0" width="' + (W - kiri - kanan) + '" height="' + H + '" fill="transparent"/></svg>';
    wadah.innerHTML = svg + '<div class="tip" hidden></div>';
    var root = wadah.querySelector('svg'), sorot = root.querySelector('.sorot'), garis = sorot.querySelector('line'), titik = sorot.querySelectorAll('circle'), tip = wadah.querySelector('.tip');
    var utama = seri.reduce(function (a, s) { return s.data.length > a.data.length ? s : a; }, seri[0]);
    function gerak(ev) {
      var r = root.getBoundingClientRect(), cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) * (W / r.width);
      var t = x0 + (cx - kiri) / (W - kiri - kanan) * (x1 - x0), best = null;
      utama.data.forEach(function (p) { var dd = Math.abs(ms(p[0]) - t); if (!best || dd < best.d) best = { d: dd, p: p }; });
      if (!best) return;
      var tg = best.p[0], html = '<span class="redup">' + F.tgl(tg) + '</span>';
      sorot.style.display = ''; garis.setAttribute('x1', X(tg)); garis.setAttribute('x2', X(tg));
      seri.forEach(function (s, i) {
        var q = null; s.data.forEach(function (p) { if (ms(p[0]) <= ms(tg) && (!q || ms(p[0]) > ms(q[0]))) q = p; });
        if (!q) { titik[i].setAttribute('cx', -99); return; }
        titik[i].setAttribute('cx', X(tg)); titik[i].setAttribute('cy', Y(q[1]));
        html += '<div class="baris"><i style="background:' + s.warna + '"></i>' + esc(s.nama || '') + '&nbsp;<b class="n">' + fmt(q[1]) + '</b></div>';
      });
      tip.hidden = false; tip.innerHTML = html; tipPos(wadah, tip, X(tg) * (r.width / W), Math.max(16, Y(best.p[1]) * (r.height / H)));
    }
    function keluar() { sorot.style.display = 'none'; tip.hidden = true; }
    var tangkap = root.querySelector('.tangkap');
    tangkap.addEventListener('mousemove', gerak); tangkap.addEventListener('mouseleave', keluar);
    tangkap.addEventListener('touchstart', gerak, { passive: true }); tangkap.addEventListener('touchmove', gerak, { passive: true }); tangkap.addEventListener('touchend', function () { setTimeout(keluar, 1500); });
  }

  /* Donat. items: [{label, nilai, warna}] ; o.tengah: {judul, nilai} */
  function donat(wadah, items, o) {
    o = o || {}; wadah.classList.add('grafik');
    var S = o.ukuran || 180, r = S / 2 - 14, c = 2 * Math.PI * r, total = items.reduce(function (a, x) { return a + Math.max(0, x.nilai); }, 0);
    if (!total) { wadah.innerHTML = '<svg width="' + S + '" height="' + S + '" viewBox="0 0 ' + S + ' ' + S + '"><circle cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + r + '" fill="none" stroke="var(--kartu-2)" stroke-width="22"/></svg>'; return; }
    var off = 0, celah = items.length > 1 ? Math.min(3, c * .006) : 0;
    var svg = '<svg width="100%" viewBox="0 0 ' + S + ' ' + S + '" style="max-width:' + S + 'px" role="img" aria-label="' + esc(o.label || 'Komposisi') + '"><g transform="rotate(-90 ' + S / 2 + ' ' + S / 2 + ')">';
    items.forEach(function (x, i) {
      var p = Math.max(0, x.nilai) / total, len = Math.max(0, p * c - celah);
      svg += '<circle data-i="' + i + '" cx="' + S / 2 + '" cy="' + S / 2 + '" r="' + r + '" fill="none" stroke="' + x.warna + '" stroke-width="22" stroke-dasharray="' + len.toFixed(2) + ' ' + (c - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '" style="cursor:pointer;transition:stroke-width .15s"/>';
      off += p * c;
    });
    var t = o.tengah || { judul: 'Total', nilai: '100%' };
    svg += '</g><text x="50%" y="46%" text-anchor="middle" fill="var(--teks-2)" font-size="12" class="dj">' + esc(t.judul) + '</text><text x="50%" y="58%" text-anchor="middle" fill="var(--teks)" font-size="' + (o.besarNilai || 18) + '" font-weight="700" class="dn n">' + esc(t.nilai) + '</text></svg>';
    wadah.innerHTML = svg;
    var dj = wadah.querySelector('.dj'), dn = wadah.querySelector('.dn');
    $$('circle[data-i]', wadah).forEach(function (el) {
      var x = items[+el.dataset.i];
      el.addEventListener('mouseenter', function () { el.setAttribute('stroke-width', 28); dj.textContent = x.label; dn.textContent = F.pct(x.nilai / total * 100, false, 1); });
      el.addEventListener('mouseleave', function () { el.setAttribute('stroke-width', 22); dj.textContent = t.judul; dn.textContent = t.nilai; });
    });
  }

  /* Batang. label: ['2026-01', …]; seri: [{nama, data:[…], warna}] ; o.posneg: warna hijau/merah per nilai */
  function batang(wadah, label, seri, o) {
    o = o || {}; wadah.classList.add('grafik'); wadah.innerHTML = '';
    if (!label.length) { wadah.innerHTML = '<div class="kosong" style="padding:40px 0"><p>Belum ada data untuk periode ini.</p></div>'; return; }
    var W = Math.max(260, wadah.clientWidth || 600), H = o.tinggi || 240, kiri = 56, kanan = 8, atas = 10, bawah = 28;
    var vals = []; seri.forEach(function (s) { vals = vals.concat(s.data); }); vals.push(0);
    var sy = skalaY(Math.min.apply(null, vals), Math.max.apply(null, vals), 4);
    if (Math.min.apply(null, vals) >= 0) { sy.min = 0; sy.ticks = sy.ticks.filter(function (t) { return t >= 0; }); }   // semua positif: sumbu mulai dari 0
    var Y = function (v) { return atas + (1 - (v - sy.min) / (sy.max - sy.min)) * (H - atas - bawah); };
    var lebarGrup = (W - kiri - kanan) / label.length, lb = Math.max(3, Math.min(28, lebarGrup * .7 / seri.length));
    var svg = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><g class="kisi">';
    sy.ticks.forEach(function (t) { svg += '<line x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + Y(t) + '" y2="' + Y(t) + '"/>'; });
    svg += '</g><g class="sumbu">';
    sy.ticks.forEach(function (t) { svg += '<text x="' + (kiri - 8) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + esc(F.rpR(t).replace('Rp ', '')) + '</text>'; });
    var tiap = Math.ceil(label.length / Math.max(1, Math.floor((W - kiri) / 54)));
    label.forEach(function (l, i) { if (i % tiap === 0) svg += '<text x="' + (kiri + lebarGrup * (i + .5)) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(o.formatLabel ? o.formatLabel(l) : l) + '</text>'; });
    svg += '</g><line x1="' + kiri + '" x2="' + (W - kanan) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--garis-2)"/>';
    label.forEach(function (l, i) {
      var x0 = kiri + lebarGrup * i + (lebarGrup - lb * seri.length - 2 * (seri.length - 1)) / 2;
      seri.forEach(function (s, j) {
        var v = s.data[i] || 0, y = Y(Math.max(0, v)), h = Math.abs(Y(v) - Y(0)), warna = o.posneg ? (v >= 0 ? 'var(--hijau)' : 'var(--merah)') : s.warna;
        svg += '<rect x="' + (x0 + j * (lb + 2)).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + lb.toFixed(1) + '" height="' + Math.max(v ? 1.5 : 0, h).toFixed(1) + '" rx="' + Math.min(4, lb / 3) + '" fill="' + warna + '"/>';
      });
      svg += '<rect class="zona" data-i="' + i + '" x="' + (kiri + lebarGrup * i) + '" y="0" width="' + lebarGrup + '" height="' + H + '" fill="transparent"/>';
    });
    svg += '</svg>';
    wadah.innerHTML = svg + '<div class="tip" hidden></div>';
    var tip = wadah.querySelector('.tip'), root = wadah.querySelector('svg');
    $$('.zona', wadah).forEach(function (z) {
      var tampil = function () {
        var i = +z.dataset.i, r = root.getBoundingClientRect(), html = '<span class="redup">' + esc(o.formatLabel ? o.formatLabel(label[i]) : label[i]) + '</span>';
        seri.forEach(function (s) { var v = s.data[i] || 0; html += '<div class="baris"><i style="background:' + (o.posneg ? (v >= 0 ? 'var(--hijau)' : 'var(--merah)') : s.warna) + '"></i>' + esc(s.nama) + '&nbsp;<b class="n">' + F.rp(v, o.posneg) + '</b></div>'; });
        tip.hidden = false; tip.innerHTML = html; tipPos(wadah, tip, (kiri + lebarGrup * (i + .5)) * (r.width / W), 40);
      };
      z.addEventListener('mouseenter', tampil); z.addEventListener('touchstart', tampil, { passive: true });
      z.addEventListener('mouseleave', function () { tip.hidden = true; });
    });
  }

  /* Sparkline sebagai string SVG */
  function spark(arr, warna, w, h) {
    w = w || 96; h = h || 32;
    if (!arr || arr.length < 2) return '<svg width="' + w + '" height="' + h + '" aria-hidden="true"><line x1="0" x2="' + w + '" y1="' + h / 2 + '" y2="' + h / 2 + '" stroke="var(--garis-2)" stroke-dasharray="3 3"/></svg>';
    var mn = Math.min.apply(null, arr), mx = Math.max.apply(null, arr), r = mx - mn || 1;
    warna = warna || (arr[arr.length - 1] >= arr[0] ? 'var(--hijau)' : 'var(--merah)');
    var pts = arr.map(function (v, i) { return (i / (arr.length - 1) * (w - 2) + 1).toFixed(1) + ',' + (h - 3 - (v - mn) / r * (h - 6)).toFixed(1); }).join(' ');
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + warna + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }
  return { area: area, donat: donat, batang: batang, spark: spark };
})();
