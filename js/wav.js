(function (root) {
  'use strict';
  var NS = (root.MS = root.MS || {});
  var RATE = 44100;

  function put(view, offset, text) {
    for (var i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  }

  NS.toWav = function (data) {
    var buf = new ArrayBuffer(44 + data.length);
    var v = new DataView(buf);
    put(v, 0, 'RIFF');
    v.setUint32(4, 36 + data.length, true);
    put(v, 8, 'WAVE');
    put(v, 12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, RATE, true);
    v.setUint32(28, RATE * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    put(v, 36, 'data');
    v.setUint32(40, data.length, true);
    new Uint8Array(buf, 44).set(data);
    return new Uint8Array(buf);
  };

  NS.fromWav = function (bytes) {
    var Err = NS.FormatError;
    var v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    function tag(o) {
      return String.fromCharCode(bytes[o], bytes[o + 1], bytes[o + 2], bytes[o + 3]);
    }
    if (bytes.length < 12 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') {
      throw new Err('This is not a WAV file. Choose the .wav file created by MONSTR SYNC.');
    }
    var fmt = null;
    var data = null;
    var pos = 12;
    while (pos + 8 <= bytes.length && !(fmt && data)) {
      var id = tag(pos);
      var size = v.getUint32(pos + 4, true);
      var body = pos + 8;
      if (id === 'fmt ' && size >= 16 && body + 16 <= bytes.length) {
        fmt = { code: v.getUint16(body, true), bits: v.getUint16(body + 14, true) };
      } else if (id === 'data') {
        data = bytes.subarray(body, Math.min(body + size, bytes.length));
      }
      pos = body + size + (size & 1);
    }
    if (!fmt) throw new Err('The WAV header is damaged.');
    if ((fmt.code !== 1 && fmt.code !== 0xfffe) || fmt.bits !== 16) {
      throw new Err('This WAV was converted to another format. Use the original file.');
    }
    if (!data) throw new Err('The WAV file has no audio data.');
    return data;
  };
})(globalThis);
