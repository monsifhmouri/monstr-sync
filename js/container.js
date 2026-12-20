(function (root) {
  'use strict';
  var NS = (root.MS = root.MS || {});
  var MAGIC = [0x4d, 0x53, 0x59, 0x4e];
  var VERSION = 1;
  var FIXED = 14;

  function FormatError(message) {
    this.name = 'FormatError';
    this.message = message;
  }
  FormatError.prototype = Object.create(Error.prototype);
  FormatError.prototype.constructor = FormatError;
  NS.FormatError = FormatError;

  NS.pack = function (payload, mime) {
    var m = new TextEncoder().encode(mime);
    if (m.length > 255) throw new FormatError('The image type name is too long.');
    var size = FIXED + m.length + payload.length;
    var out = new Uint8Array(size + (size & 1));
    var view = new DataView(out.buffer);
    out.set(MAGIC, 0);
    out[4] = VERSION;
    out[5] = m.length;
    out.set(m, 6);
    var o = 6 + m.length;
    view.setUint32(o, payload.length, true);
    view.setUint32(o + 4, NS.crc32(payload), true);
    out.set(payload, o + 8);
    return out;
  };

  NS.unpack = function (bytes) {
    if (bytes.length < FIXED || MAGIC.some(function (v, i) { return bytes[i] !== v; })) {
      throw new FormatError('This file was not created by MONSTR SYNC.');
    }
    if (bytes[4] !== VERSION) throw new FormatError('This file uses an unsupported version.');
    var ml = bytes[5];
    var head = 6 + ml;
    if (bytes.length < head + 8) throw new FormatError('The file is incomplete.');
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var len = view.getUint32(head, true);
    var sum = view.getUint32(head + 4, true);
    var start = head + 8;
    if (len === 0) throw new FormatError('The file contains no image.');
    if (bytes.length < start + len) throw new FormatError('The file is incomplete. It was probably cut short.');
    var payload = bytes.subarray(start, start + len);
    if (NS.crc32(payload) !== sum) {
      throw new FormatError('The data is damaged. The audio was edited, converted or compressed after it was created.');
    }
    return { mime: new TextDecoder().decode(bytes.subarray(6, head)), payload: payload };
  };
})(globalThis);
