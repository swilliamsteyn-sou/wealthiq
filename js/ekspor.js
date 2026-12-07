/* =====================================================================
 * ekspor.js — Unduh laporan sebagai Excel (.xlsx asli, dibuat di browser
 * tanpa pustaka), CSV, dan cetak. Angka tetap angka di Excel sehingga
 * bisa dijumlah/difilter. Tipe kolom: teks · angka · idr · uang · persen · tanggal
 * ===================================================================== */
var Ekspor = (function () {
  var CRC = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  function zip(berkas) {                                   // ZIP tanpa kompresi (store)
    var bagian = [], pusat = [], off = 0;
    var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; }, u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    berkas.forEach(function (f) {
      var nama = enc.encode(f.nama), data = enc.encode(f.isi), c = crc32(data);
      var lok = [].concat([0x50, 0x4b, 3, 4], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(data.length), u32(data.length), u16(nama.length), u16(0));
      bagian.push(new Uint8Array(lok), nama, data);
      pusat.push(new Uint8Array([].concat([0x50, 0x4b, 1, 2], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(data.length), u32(data.length), u16(nama.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nama);
      off += lok.length + nama.length + data.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0);
    var akhir = new Uint8Array([].concat([0x50, 0x4b, 5, 6], u16(0), u16(0), u16(berkas.length), u16(berkas.length), u32(ukPusat), u32(off), u16(0)));
    return new Blob(bagian.concat(pusat, [akhir]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kolHuruf(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  var GAYA = { teks: 0, angka: 4, idr: 2, uang: 4, persen: 3, tanggal: 0 };

  function xlsx(nama, judul, kolom, baris, info) {
    var rows = [], r = 1, lebar = kolom.map(function (k) { return Math.max(10, String(k.label).length + 2); });
    if (judul) { rows.push('<row r="' + r + '"><c r="A' + r + '" t="inlineStr" s="5"><is><t>' + x(judul) + '</t></is></c></row>'); r++; }
    if (info) { rows.push('<row r="' + r + '"><c r="A' + r + '" t="inlineStr" s="6"><is><t>' + x(info) + '</t></is></c></row>'); r++; }
    if (judul || info) r++;
    var barisKepala = r;
    rows.push('<row r="' + r + '">' + kolom.map(function (k, i) { return '<c r="' + kolHuruf(i) + r + '" t="inlineStr" s="1"><is><t>' + x(k.label) + '</t></is></c>'; }).join('') + '</row>'); r++;
    baris.forEach(function (b) {
      rows.push('<row r="' + r + '">' + kolom.map(function (k, i) {
        var v = b[k.k], ref = kolHuruf(i) + r, num = typeof v === 'number' && isFinite(v);
        if (num && k.tipe !== 'teks' && k.tipe !== 'tanggal') { lebar[i] = Math.max(lebar[i], 14); return '<c r="' + ref + '" s="' + (GAYA[k.tipe] || 4) + '"><v>' + v + '</v></c>'; }
        var s = v == null ? '' : String(v); lebar[i] = Math.min(48, Math.max(lebar[i], s.length + 2));
        return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + x(s) + '</t></is></c>';
      }).join('') + '</row>'); r++;
    });
    var cols = '<cols>' + lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="' + barisKepala + '" topLeftCell="A' + (barisKepala + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + rows.join('') + '</sheetData>' +
      (baris.length ? '<autoFilter ref="A' + barisKepala + ':' + kolHuruf(kolom.length - 1) + (barisKepala + baris.length) + '"/>' : '') + '</worksheet>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="3"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;\\ #,##0"/><numFmt numFmtId="165" formatCode="0.00&quot;%&quot;"/><numFmt numFmtId="166" formatCode="#,##0.########"/></numFmts>' +
      '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0B1A2E"/></patternFill></fill></fills>' +
      '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>' +
      '<cellXfs count="7"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf numFmtId="166" applyNumberFormat="1"/><xf fontId="2" applyFont="1"/><xf fontId="3" applyFont="1"/></cellXfs></styleSheet>';
    var namaSheet = x(String(judul || 'Laporan').replace(/[\\\/\?\*\[\]:]/g, '').slice(0, 31) || 'Laporan');
    return zip([
      { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + namaSheet + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/worksheets/sheet1.xml', isi: sheet },
      { nama: 'xl/styles.xml', isi: styles }
    ]);
  }
  function csv(kolom, baris) {
    var q = function (v) { var s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return new Blob(['﻿' + [kolom.map(function (k) { return q(k.label); }).join(',')].concat(baris.map(function (b) { return kolom.map(function (k) { var v = b[k.k]; return q(typeof v === 'number' ? +v.toFixed(8) : v); }).join(','); })).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }
  function unduh(blob, nama) {
    var a = document.createElement('a'), url = URL.createObjectURL(blob);
    a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function namaBerkas(judul, ext) { return String(judul || 'laporan').replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').toLowerCase() + '-' + hariIni() + '.' + ext; }
  return { xlsx: xlsx, csv: csv, unduh: unduh, namaBerkas: namaBerkas };
})();
