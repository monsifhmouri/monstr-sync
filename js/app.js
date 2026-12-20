(function (root) {
  'use strict';
  var NS = root.MS;
  var MAX_IMAGE = 25 * 1024 * 1024;
  var MAX_AUDIO = 40 * 1024 * 1024;
  var doc = root.document;
  var $ = function (id) { return doc.getElementById(id); };
  var status = $('status');
  var urls = { enc: null, dec: null };
  var jobs = { enc: 0, dec: 0 };

  function say(message, isError) {
    status.textContent = message || '';
    status.classList.toggle('err', !!isError);
  }

  if (!(root.Blob && root.DataView && root.TextEncoder && root.FileReader && root.URL && root.URL.createObjectURL)) {
    say('This browser is too old to run MONSTR SYNC. Update it or open the page in another browser.', true);
    return;
  }

  function readBytes(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(new Uint8Array(r.result)); };
      r.onerror = function () { reject(new Error('The file could not be read.')); };
      r.readAsArrayBuffer(file);
    });
  }

  function formatSize(n) {
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }

  function fillMeta(el, rows) {
    el.textContent = '';
    rows.forEach(function (row) {
      var d = doc.createElement('div');
      var dt = doc.createElement('dt');
      var dd = doc.createElement('dd');
      dt.textContent = row[0];
      dd.textContent = row[1];
      d.appendChild(dt);
      d.appendChild(dd);
      el.appendChild(d);
    });
  }

  function show(slot, blob, note) {
    if (urls[slot]) root.URL.revokeObjectURL(urls[slot]);
    urls[slot] = root.URL.createObjectURL(blob);
    var img = $('img-' + slot);
    var frame = $('frame-' + slot);
    frame.hidden = false;
    img.onerror = function () {
      frame.hidden = true;
      say(note, false);
    };
    img.src = urls[slot];
  }

  function download(blob, name) {
    var a = doc.createElement('a');
    var href = root.URL.createObjectURL(blob);
    a.href = href;
    a.download = name;
    a.rel = 'noopener';
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
    setTimeout(function () { root.URL.revokeObjectURL(href); }, 60000);
  }

  function stamp() {
    return new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  }

  function setTab(active, other) {
    $('tab-' + active).setAttribute('aria-selected', 'true');
    $('tab-' + active).tabIndex = 0;
    $('tab-' + other).setAttribute('aria-selected', 'false');
    $('tab-' + other).tabIndex = -1;
    $('pane-' + active).hidden = false;
    $('pane-' + other).hidden = true;
    say('');
  }
  $('tab-enc').addEventListener('click', function () { setTab('enc', 'dec'); });
  $('tab-dec').addEventListener('click', function () { setTab('dec', 'enc'); });
  doc.querySelector('.tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var next = $(e.target.id === 'tab-enc' ? 'tab-dec' : 'tab-enc');
    next.click();
    next.focus();
  });

  ['dragover', 'drop'].forEach(function (t) {
    root.addEventListener(t, function (e) { e.preventDefault(); });
  });

  function wire(slot, handler) {
    var input = $('in-' + slot);
    var drop = $('drop-' + slot);
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      input.value = '';
      if (file) handler(file);
    });
    ['dragenter', 'dragover'].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handler(file);
    });
  }

  var wav = null;
  wire('enc', function (file) {
    var job = ++jobs.enc;
    $('res-enc').hidden = true;
    wav = null;
    say('Working…');
    if (!file.size) return say('The file is empty.', true);
    if (file.size > MAX_IMAGE) return say('The image is ' + formatSize(file.size) + '. The limit is 25 MB.', true);
    readBytes(file).then(function (raw) {
      if (job !== jobs.enc) return;
      var mime = NS.detect(raw, file.type, file.name);
      if (!mime) throw new NS.FormatError('This file is not a recognized image.');
      wav = NS.toWav(NS.pack(raw, mime));
      show('enc', new Blob([raw], { type: mime }), 'Ready. This browser cannot preview the format, but the conversion is complete.');
      fillMeta($('meta-enc'), [
        ['Type', mime],
        ['Image', formatSize(raw.length)],
        ['Audio', formatSize(wav.length)],
        ['Duration', (wav.length / 88200).toFixed(1) + ' s']
      ]);
      $('res-enc').hidden = false;
      say('Ready.');
    }).catch(function (err) {
      if (job === jobs.enc) say(err.message || 'The conversion failed.', true);
    });
  });
  $('btn-enc').addEventListener('click', function () {
    if (wav) download(new Blob([wav], { type: 'audio/wav' }), 'monstr-sync-' + stamp() + '.wav');
  });

  var recovered = null;
  wire('dec', function (file) {
    var job = ++jobs.dec;
    $('res-dec').hidden = true;
    recovered = null;
    say('Working…');
    if (!file.size) return say('The file is empty.', true);
    if (file.size > MAX_AUDIO) return say('This file is too large to be a MONSTR SYNC audio.', true);
    readBytes(file).then(function (bytes) {
      if (job !== jobs.dec) return;
      var out = NS.unpack(NS.fromWav(bytes));
      if (!NS.isImageMime(out.mime)) throw new NS.FormatError('The file does not contain an image.');
      recovered = { blob: new Blob([out.payload], { type: out.mime }), ext: NS.extFor(out.mime) };
      show('dec', recovered.blob, 'Recovered. This browser cannot preview the format, but the download is the exact original.');
      fillMeta($('meta-dec'), [
        ['Type', out.mime],
        ['Size', formatSize(out.payload.length)],
        ['Integrity', 'Verified']
      ]);
      $('res-dec').hidden = false;
      say('Recovered.');
    }).catch(function (err) {
      if (job === jobs.dec) say(err.message || 'The file could not be read.', true);
    });
  });
  $('btn-dec').addEventListener('click', function () {
    if (recovered) download(recovered.blob, 'monstr-sync-' + stamp() + '.' + recovered.ext);
  });
})(window);
