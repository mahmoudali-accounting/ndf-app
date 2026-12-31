/* قارئ XLSX خفيف: ZIP + XML بدون أي مكتبات خارجية */
(function (global) {
  'use strict';

  function u16(d, o) { return d[o] | (d[o + 1] << 8); }
  function u32(d, o) { return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0; }

  function readZip(d) {
    var n = d.length, eocd = -1;
    for (var i = n - 22; i >= 0 && i > n - 70000; i--) {
      if (d[i] === 0x50 && d[i + 1] === 0x4b && d[i + 2] === 0x05 && d[i + 3] === 0x06) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف مش ZIP صالح (مش XLSX؟)');
    var count = u16(d, eocd + 10), cdOff = u32(d, eocd + 16), entries = {}, p = cdOff;
    for (var k = 0; k < count; k++) {
      if (u32(d, p) !== 0x02014b50) throw new Error('ZIP: ترويسة مركزية غير متوقعة');
      var method = u16(d, p + 10), csize = u32(d, p + 20);
      var nlen = u16(d, p + 28), elen = u16(d, p + 30), clen = u16(d, p + 32);
      var lho = u32(d, p + 42);
      var name = new TextDecoder('utf-8').decode(d.subarray(p + 46, p + 46 + nlen));
      entries[name] = { method: method, csize: csize, lho: lho };
      p += 46 + nlen + elen + clen;
    }
    return entries;
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') throw new Error('NO_DEFLATE');
    var st = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(st).arrayBuffer());
  }

  async function entryBytes(d, entries, name) {
    var e = entries[name];
    if (!e) return null;
    var p = e.lho;
    if (u32(d, p) !== 0x04034b50) throw new Error('ZIP: ترويسة محلية غير متوقعة');
    var start = p + 30 + u16(d, p + 26) + u16(d, p + 28);
    var raw = d.subarray(start, start + e.csize);
    if (e.method === 0) return raw;
    if (e.method !== 8) throw new Error('ZIP: طريقة ضغط غير مدعومة ' + e.method);
    return await inflateRaw(raw);
  }

  async function entryText(d, entries, name) {
    var b = await entryBytes(d, entries, name);
    return b ? new TextDecoder('utf-8').decode(b) : null;
  }

  function decodeEntities(s) {
    if (s.indexOf('&') < 0) return s;
    return s.replace(/&(#x?[0-9a-fA-F]+|amp|lt|gt|quot|apos);/g, function (m, e) {
      if (e === 'amp') return '&'; if (e === 'lt') return '<'; if (e === 'gt') return '>';
      if (e === 'quot') return '"'; if (e === 'apos') return "'";
      if (e.charAt(0) === '#') {
        var code = e.charAt(1) === 'x' || e.charAt(1) === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return isNaN(code) ? m : String.fromCodePoint(code);
      }
      return m;
    });
  }

  function attrs(tag) {
    var out = {}, re = /([\w:.-]+)\s*=\s*"([^"]*)"/g, m;
    while ((m = re.exec(tag))) out[m[1]] = decodeEntities(m[2]);
    return out;
  }

  function colIndex(ref) {
    var s = String(ref || '').replace(/[^A-Z]/g, ''), n = 0;
    for (var i = 0; i < s.length; i++) n = n * 26 + (s.charCodeAt(i) - 64);
    return n - 1;
  }

  function parseSharedStrings(xml) {
    var out = [];
    if (!xml) return out;
    var re = /<si\b[^>]*>([\s\S]*?)<\/si>/g, m;
    while ((m = re.exec(xml))) {
      var inner = m[1], t = '', tre = /<t\b[^>]*>([\s\S]*?)<\/t>/g, tm;
      while ((tm = tre.exec(inner))) t += tm[1];
      if (!t && inner.indexOf('<t/>') >= 0) t = '';
      out.push(decodeEntities(t));
    }
    return out;
  }

  /* صفوف الورقة كمصفوفة كثيفة: rows[r][c] */
  function parseSheet(xml, shared) {
    var rows = [], maxCol = 0;
    var rowRe = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g, rm;
    while ((rm = rowRe.exec(xml))) {
      var rAttr = attrs(rm[1]);
      var rIdx = parseInt(rAttr.r, 10) - 1;
      if (!(rIdx >= 0)) rIdx = rows.length;
      var body = rm[2] || '';
      var arr = [];
      var cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, cm;
      while ((cm = cellRe.exec(body))) {
        var a = attrs(cm[1]);
        if (!a.r) continue;
        var ci = colIndex(a.r);
        var inner = cm[2] || '';
        var type = a.t || 'n';
        var val = null;
        if (type === 'inlineStr') {
          var its = '', itre = /<t\b[^>]*>([\s\S]*?)<\/t>/g, itm;
          while ((itm = itre.exec(inner))) its += itm[1];
          val = decodeEntities(its);
        } else {
          var vm = /<v>([\s\S]*?)<\/v>/.exec(inner);
          if (vm) {
            var raw = decodeEntities(vm[1]);
            if (type === 's') val = shared[parseInt(raw, 10)];
            else if (type === 'str') val = raw;
            else if (type === 'b') val = raw === '1';
            else if (type === 'e') val = null;
            else { var num = parseFloat(raw); val = isNaN(num) ? raw : num; }
          }
        }
        if (val !== null && val !== undefined && val !== '') {
          arr[ci] = val;
          if (ci + 1 > maxCol) maxCol = ci + 1;
        }
      }
      rows[rIdx] = arr;
    }
    for (var i = 0; i < rows.length; i++) if (!rows[i]) rows[i] = [];
    return { rows: rows, maxCol: maxCol };
  }

  async function openWorkbook(buf) {
    var d = new Uint8Array(buf);
    var entries = readZip(d);
    var wbXml = await entryText(d, entries, 'xl/workbook.xml');
    if (!wbXml) throw new Error('مش لاقي workbook.xml — الملف مش XLSX');
    var relsXml = await entryText(d, entries, 'xl/_rels/workbook.xml.rels') || '';
    var rels = {};
    var relRe = /<Relationship\b([^>]*?)\/?>/g, m;
    while ((m = relRe.exec(relsXml))) { var a = attrs(m[1]); if (a.Id && a.Target) rels[a.Id] = a.Target; }
    var sheets = [];
    var shRe = /<sheet\b([^>]*?)\/?>/g;
    while ((m = shRe.exec(wbXml))) {
      var sa = attrs(m[1]);
      var target = rels[sa['r:id']] || rels[sa.id] || '';
      if (!target) continue;
      var path = target.charAt(0) === '/' ? target.slice(1) : 'xl/' + target;
      sheets.push({ name: sa.name || '', path: path.replace('xl/xl/', 'xl/') });
    }
    var shared = parseSharedStrings(await entryText(d, entries, 'xl/sharedStrings.xml'));
    return {
      sheetNames: sheets.map(function (s) { return s.name; }),
      async sheet(name) {
        var s = null;
        for (var i = 0; i < sheets.length; i++) if (sheets[i].name === name) s = sheets[i];
        if (!s) throw new Error('الورقة ' + name + ' مش موجودة');
        var xml = await entryText(d, entries, s.path);
        if (!xml) throw new Error('مش لاقي بيانات الورقة ' + name);
        return parseSheet(xml, shared);
      }
    };
  }

  var XLSX = { open: openWorkbook, colIndex: colIndex, _parseSheet: parseSheet };
  if (typeof module !== 'undefined' && module.exports) module.exports = XLSX;
  global.XLSXLite = XLSX;
})(typeof globalThis !== 'undefined' ? globalThis : this);
