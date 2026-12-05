window.FileSuit = window.FileSuit || {};

FileSuit.queue = (function () {
  'use strict';

  // ---------- Elements ----------
  const $ = function (id) { return document.getElementById(id); };
  const dropZone = $('drop');          // hero drop zone
  const picker = $('file');            // hero hidden file input
  const section = $('photo-queue');
  const grid = $('pq-grid');
  const count = $('pq-count');
  const notice = $('pq-notice');
  const master = $('pq-master');
  const progress = $('pq-progress');
  const progressFile = $('pq-progress-file');
  const bar = $('pq-bar');
  const fill = $('pq-fill');
  const convertBtn = $('pq-convert');
  const downloadBtn = $('pq-download');
  const zipBtn = $('pq-zip');
  const clearBtn = $('pq-clear');

  if (!section || !dropZone || !picker) {
    console.warn('FileSuit queue: a required element is missing, so the queue is switched off.');
    return {};
  }

  // ---------- State ----------
  const LABEL = { jpg: 'JPG', png: 'PNG', webp: 'WebP' };
  const formats = new Map();   // File -> 'jpg' | 'png' | 'webp' (one entry per selected photo)
  const previews = new Map();  // File -> object URL used for the thumbnail
  const nodes = new Map();     // File -> { select, badge }, so they can be updated in place
  let results = [];            // after converting: { file, blob, name, url } or { file, error: true }
  let mode = 'empty';          // 'empty' | 'queue' | 'converting' | 'results'
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Small helpers ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  }
  function sourceLabel(file) {
    const known = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP' };
    return known[file.type] || (file.type.split('/')[1] || 'image').toUpperCase();
  }
  function scrollToEl(target, block) {
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: block });
  }
  function wasSuccess(r) { return !r.error; }

  // Shows or hides every part of the section for the current mode.
  function render() {
    const successes = results.filter(wasSuccess).length;
    section.hidden = formats.size === 0 && notice.hidden;
    count.textContent = formats.size;
    progress.hidden = mode !== 'converting';
    master.disabled = mode !== 'queue';
    convertBtn.hidden = mode !== 'queue';
    convertBtn.disabled = formats.size === 0;
    downloadBtn.hidden = !(mode === 'results' && successes === 1);
    zipBtn.hidden = !(mode === 'results' && successes >= 2);
    clearBtn.disabled = mode === 'converting';
  }

  function setNotice(lines) {
    notice.replaceChildren();
    lines.forEach(function (line) { notice.append(el('span', 'resultNotice-line', line)); });
    notice.hidden = lines.length === 0;
  }

  // Frees memory and empties the grid. Keeps the master format choice.
  function resetBatch() {
    previews.forEach(function (url) { URL.revokeObjectURL(url); });
    results.forEach(function (r) { if (r.url) URL.revokeObjectURL(r.url); });
    previews.clear();
    formats.clear();
    nodes.clear();
    results = [];
    grid.replaceChildren();
    mode = 'empty';
  }

  // ---------- Thumbnail boxes (before conversion) ----------
  function buildItem(file) {
    const li = el('li', 'resultItem');

    const thumb = el('div', 'Resulthumb');
    const img = el('img');
    img.src = previews.get(file);
    img.alt = 'Preview of ' + file.name;

    const badge = el('span', 'resultBadge', LABEL[formats.get(file)]);   // shows the output format
    badge.title = 'Original format: ' + sourceLabel(file);

    const remove = el('button', 'resultRemove', '\u00D7');
    remove.type = 'button';
    remove.setAttribute('aria-label', 'Remove ' + file.name);
    remove.addEventListener('click', function () { removeFile(file, li); });
    thumb.append(img, badge, remove);

    // Per-photo format: changes only this photo.
    const select = el('select', 'formatSelect');
    select.setAttribute('aria-label', 'Convert ' + file.name + ' to');
    Object.keys(LABEL).forEach(function (key) {
      const option = el('option', '', LABEL[key]);
      option.value = key;
      select.append(option);
    });
    select.value = formats.get(file);
    select.addEventListener('change', function () {
      formats.set(file, select.value);
      badge.textContent = LABEL[select.value];
    });

    li.append(thumb, el('p', 'resultName', file.name), select);
    nodes.set(file, { select: select, badge: badge });
    return li;
  }

  function removeFile(file, li) {
    URL.revokeObjectURL(previews.get(file));
    previews.delete(file);
    formats.delete(file);
    nodes.delete(file);
    li.remove();
    if (formats.size === 0) mode = 'empty';
    render();
  }

  // Called by the hero drop zone and file picker.
  async function addFiles(files) {
    if (mode === 'converting') {
      setNotice(['Please wait until the current conversion finishes.']);
      render();
      return;
    }
    if (mode === 'results') resetBatch();   // adding photos after a conversion starts a new batch

    const wasHidden = section.hidden;
    const problems = [];
    const added = [];
    for (const file of files) {
      const problem = FileSuit.input.check(file);
      if (problem) { problems.push(file.name + ': ' + problem); continue; }
      try {
        await FileSuit.input.readDimensions(file);   // makes sure the browser can read it
      } catch (err) {
        problems.push(file.name + ": can't be read (HEIC photos are not supported yet).");
        continue;
      }
      formats.set(file, master.value);                // new photos start with the master format
      previews.set(file, URL.createObjectURL(file));
      added.push(file);
    }
    added.forEach(function (file) { grid.append(buildItem(file)); });

    setNotice(problems);
    mode = formats.size ? 'queue' : 'empty';
    render();
    if (wasHidden && !section.hidden) scrollToEl(section, 'start');   // first photos: bring the queue into view
  }

  // ---------- Converting ----------
  function setProgress(done, total) {
    const pct = Math.round((done / total) * 100);
    fill.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', String(pct));
  }

  async function convertSelected() {
    if (mode !== 'queue' || formats.size === 0) return;
    mode = 'converting';
    setNotice([]);
    grid.querySelectorAll('select, button').forEach(function (control) { control.disabled = true; });
    setProgress(0, 1);
    render();

    const entries = Array.from(formats.entries());   // [[file, 'jpg'], ...] in the order added
    const usedNames = new Set();
    results = [];

    for (let i = 0; i < entries.length; i++) {
      const file = entries[i][0];
      const type = FileSuit.convert.TYPES[entries[i][1]];
      progressFile.textContent = 'Converting ' + (i + 1) + ' of ' + entries.length + ': ' + file.name;
      try {
        const out = await FileSuit.convert.convert(file, type, {});
        const name = FileSuit.output.makeName(file.name, out.blob.type, usedNames);
        results.push({ file: file, blob: out.blob, name: name, url: URL.createObjectURL(out.blob) });
      } catch (err) {
        results.push({ file: file, error: true });   // becomes an error card
      }
      setProgress(i + 1, entries.length);
    }
    await new Promise(function (resolve) { setTimeout(resolve, 350); });   // let the bar visibly reach 100%
    showResults();
  }

  // ---------- Result cards (replace the thumbnails) ----------
  function resultCard(r, showDownload) {
    const li = el('li', 'resultCard');
    const thumb = el('div', 'Resulthumb');
    const img = el('img');
    img.src = r.url;
    img.alt = 'Converted ' + r.name;
    thumb.append(img);
    li.append(thumb, el('h3', '', r.name), el('p', 'resultSize', formatSize(r.blob.size)));
    if (showDownload) {   // only when several files were converted
      const btn = el('button', 'resultButton resultButtonSecondary resultButton-small', 'Download');
      btn.type = 'button';
      btn.addEventListener('click', function () { FileSuit.output.downloadBlob(r.blob, r.name); });
      li.append(btn);
    }
    return li;
  }

  function errorCard(r) {
    const li = el('li', 'resultCard resultCardError');
    const thumb = el('div', 'Resulthumb');
    const img = el('img');
    img.src = previews.get(r.file);
    img.alt = '';
    thumb.append(img);
    li.append(thumb, el('h3', '', r.file.name), el('p', 'resultError', 'This photo could not be converted.'));
    return li;
  }

  function showResults() {
    const several = results.filter(wasSuccess).length >= 2;
    grid.replaceChildren();
    nodes.clear();
    results.forEach(function (r) { grid.append(r.error ? errorCard(r) : resultCard(r, several)); });
    mode = 'results';
    render();
  }

  // ---------- Buttons ----------
  master.addEventListener('change', function () {
    formats.forEach(function (value, file) { formats.set(file, master.value); });
    nodes.forEach(function (n) {
      n.select.value = master.value;
      n.badge.textContent = LABEL[master.value];
    });
  });

  convertBtn.addEventListener('click', convertSelected);

  downloadBtn.addEventListener('click', function () {   // single converted photo
    const r = results.find(wasSuccess);
    if (r) FileSuit.output.downloadBlob(r.blob, r.name);
  });

  zipBtn.addEventListener('click', async function () {
    zipBtn.disabled = true;
    try {
      const files = results.filter(wasSuccess).map(function (r) { return { blob: r.blob, name: r.name }; });
      await FileSuit.output.downloadZip(files, 'filesuit-images.zip');
    } catch (err) {
      setNotice([err.message]);
      render();
    }
    zipBtn.disabled = false;
  });

  clearBtn.addEventListener('click', function () {      // reset everything and go back to the hero
    resetBatch();
    setNotice([]);
    master.value = 'jpg';
    render();
    scrollToEl(dropZone, 'center');
    dropZone.focus({ preventScroll: true });
  });

  // ---------- Hero drop zone ----------
  FileSuit.input.init(dropZone, picker, addFiles);
  dropZone.addEventListener('keydown', function (e) {   // Enter or Space on the focused drop zone opens the picker
    if (e.target === dropZone && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      picker.click();
    }
  });

  // ---------- FAQ accordion (index.html only) ----------
  const faqQuestions = document.querySelectorAll('.faqQuestion');
  faqQuestions.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      const answer = btn.nextElementSibling;
      const toggle = btn.querySelector('.faqToggle');

      // Close all other FAQ items
      faqQuestions.forEach(function (otherBtn) {
        if (otherBtn !== btn) {
          otherBtn.setAttribute('aria-expanded', 'false');
          const otherToggle = otherBtn.querySelector('.faqToggle');
          if (otherToggle) otherToggle.textContent = '+';
          if (otherBtn.nextElementSibling) {
            otherBtn.nextElementSibling.hidden = true;
          }
        }
      });

      // Toggle current
      btn.setAttribute('aria-expanded', !isOpen);
      if (toggle) toggle.textContent = !isOpen ? '−' : '+';
      if (answer) answer.hidden = isOpen;
    });
  });

  render();
  return { addFiles: addFiles };
})();
