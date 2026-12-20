(function (root) {
  'use strict';
  var NS = (root.MS = root.MS || {});

  var EXT_MIME = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', jpe: 'image/jpeg', jfif: 'image/jpeg', png: 'image/png',
    apng: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', ico: 'image/x-icon',
    cur: 'image/x-icon', tif: 'image/tiff', tiff: 'image/tiff', avif: 'image/avif', heic: 'image/heic',
    heif: 'image/heif', jxl: 'image/jxl', svg: 'image/svg+xml'
  };
  var MIME_EXT = {
    'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/bmp': 'bmp',
    'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico', 'image/tiff': 'tif', 'image/avif': 'avif',
    'image/heic': 'heic', 'image/heif': 'heif', 'image/jxl': 'jxl', 'image/svg+xml': 'svg'
  };

  function ascii(b, from, to) {
    var s = '';
    for (var i = from; i < to && i < b.length; i++) s += String.fromCharCode(b[i]);
    return s;
  }

  NS.sniff = function (b) {
    if (b.length < 4) return null;
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
    if (b[0] === 0x89 && ascii(b, 1, 4) === 'PNG') return 'image/png';
    var head6 = ascii(b, 0, 6);
    if (head6 === 'GIF87a' || head6 === 'GIF89a') return 'image/gif';
    if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'image/webp';
    if (b[0] === 0x42 && b[1] === 0x4d && b.length > 18) {
      var dib = b[14] | (b[15] << 8);
      if ([12, 40, 52, 56, 64, 108, 124].indexOf(dib) !== -1) return 'image/bmp';
    }
    if (b[0] === 0 && b[1] === 0 && (b[2] === 1 || b[2] === 2) && b[3] === 0 && b.length > 6 && (b[4] | b[5]) > 0) return 'image/x-icon';
    if ((ascii(b, 0, 4) === 'II*\0') || (ascii(b, 0, 4) === 'MM\0*')) return 'image/tiff';
    if (b[0] === 0xff && b[1] === 0x0a) return 'image/jxl';
    if (b.length > 12 && b[0] === 0 && b[1] === 0 && b[2] === 0 && b[3] === 0x0c && ascii(b, 4, 8) === 'JXL ') return 'image/jxl';
    if (ascii(b, 4, 8) === 'ftyp') {
      var brands = ascii(b, 8, 64);
      if (brands.indexOf('avif') !== -1 || brands.indexOf('avis') !== -1) return 'image/avif';
      if (/hei[cxms]|hev[cx]|mif1|msf1/.test(brands)) return 'image/heic';
    }
    var text = ascii(b, 0, 2048).replace(/^\uFEFF/, '');
    if (/<svg[\s>]/i.test(text)) return 'image/svg+xml';
    return null;
  };

  NS.detect = function (bytes, declaredType, name) {
    var found = NS.sniff(bytes);
    if (found) return found;
    var ext = /\.([A-Za-z0-9]+)$/.exec(name || '');
    if (ext && EXT_MIME[ext[1].toLowerCase()]) return EXT_MIME[ext[1].toLowerCase()];
    if (/^image\/[A-Za-z0-9][A-Za-z0-9.+-]{0,60}$/.test(declaredType || '')) return declaredType;
    return null;
  };

  NS.isImageMime = function (m) {
    return /^image\/[A-Za-z0-9][A-Za-z0-9.+-]{0,60}$/.test(m);
  };

  NS.extFor = function (mime) {
    if (MIME_EXT[mime]) return MIME_EXT[mime];
    var sub = mime.split('/')[1].split('+')[0].replace(/^x-/, '').replace(/[^A-Za-z0-9]/g, '');
    return sub ? sub.slice(0, 8).toLowerCase() : 'img';
  };
})(globalThis);
