// compress-queue.js: the "Photo Queue" section on the Compress page.
// Needs (already in your project): lib/jszip.min.js, js/input.js, js/compress.js, js/convert.js, js/output.js.
// Everything runs in the browser. Nothing is uploaded.

(function () {
  "use strict";
  console.log("[compress-queue] module loading...");

  window.FileSuit = window.FileSuit || {};

  // ---------- Elements ----------
  const $ = function (id) { return document.getElementById(id); };
  const dropZone = $("drop");       // hero drop zone
  const picker = $("file");         // hero hidden file input
  const section = $("photo-queue"); // the whole queue section
  const grid = $("pq-grid");        // thumbnail/result grid
  const count = $("pq-count");      // live photo count
  const notice = $("pq-notice");    // error messages
  const master = $("pq-master");    // master quality slider (10-100)
  const masterOut = $("pq-master-out"); // master quality output text
  const resize = $("pq-resize");    // largest-side select (0, 1920, 1280, 800)
  const progress = $("pq-progress");// progress panel
  const progressFile = $("pq-progress-file"); // current file name
  const bar = $("pq-bar");          // progress bar track
  const fill = $("pq-fill");        // progress bar fill
  const summary = $("pq-summary");  // total saved message
  const compressBtn = $("pq-compress");
  const downloadBtn = $("pq-download");
  const zipBtn = $("pq-zip");
  const clearBtn = $("pq-clear");

  console.log("[compress-queue] elements found:", {
    dropZone: !!dropZone,
    picker: !!picker,
    section: !!section,
    grid: !!grid,
    master: !!master,
    compressBtn: !!compressBtn
  });

  if (!section || !dropZone || !picker) {
    console.warn("FileSuit compress-queue: a required element is missing, so it is switched off.");
    return {};
  }

  // ---------- State ----------
  const LABEL = { jpg: "JPG", png: "PNG", webp: "WebP" };
  const formats = new Map();   // File -> 'jpg' | 'png' | 'webp' (keeps original format)
  const qualities = new Map(); // File -> quality 10..100
  const previews = new Map();  // File -> object URL used for the thumbnail
  const nodes = new Map();     // File -> { range, out } for per-file slider updates
  let results = [];            // after compressing: { file, blob, name, url } or { file, error: true }
  let mode = "empty";          // 'empty' | 'queue' | 'working' | 'results'
  let uid = 0;                 // unique id counter for slider elements
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Small helpers ----------
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1048576).toFixed(2) + " MB";
  }

  // Compression keeps each photo's own format. Formats we cannot write (GIF, BMP...) become JPG.
  function outputTypeFor(file) {
    const known = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
    return known[file.type] || "jpg";
  }

  function scrollToEl(target, block) {
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: block });
  }

  function wasSuccess(r) { return !r.error; }

  // Paints the filled (purple) part of a slider through a CSS variable that .pq-range reads.
  function paint(range) {
    const pct = ((range.value - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty("--fill", pct + "%");
  }

  // Shows or hides every part of the section for the current mode.
  function render() {
    const successes = results.filter(wasSuccess).length;
    section.hidden = formats.size === 0 && notice.hidden;
    count.textContent = formats.size;
    progress.hidden = mode !== "working";
    master.disabled = mode !== "queue";
    resize.disabled = mode !== "queue";
    compressBtn.hidden = mode !== "queue";
    compressBtn.disabled = formats.size === 0;
    downloadBtn.hidden = !(mode === "results" && successes === 1);
    zipBtn.hidden = !(mode === "results" && successes >= 2);
    clearBtn.disabled = mode === "working";
  }

  function setNotice(lines) {
    notice.replaceChildren();
    lines.forEach(function (line) { notice.append(el("span", "resultNotice-line", line)); });
    notice.hidden = lines.length === 0;
  }

  // Frees memory and empties the grid. Keeps the master settings.
  function resetBatch() {
    previews.forEach(function (url) { URL.revokeObjectURL(url); });
    results.forEach(function (r) { if (r.url) URL.revokeObjectURL(r.url); });
    previews.clear();
    formats.clear();
    qualities.clear();
    nodes.clear();
    results = [];
    grid.replaceChildren();
    mode = "empty";
  }

  // ---------- Thumbnail boxes (before compress) ----------
  function buildItem(file) {
    const li = el("li", "resultItem");

    const thumb = el("div", "Resulthumb");
    const img = el("img");
    img.src = previews.get(file);
    img.alt = "Preview of " + file.name;

    const badge = el("span", "resultBadge", LABEL[formats.get(file)]);

    const remove = el("button", "resultRemove", "\u00D7");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + file.name);
    remove.addEventListener("click", function () {
      removeFile(file, li);
    });
    thumb.append(img, badge, remove);

    // Per-photo quality slider: changes only this photo.
    const q = qualities.get(file);
    const range = el("input", "resultRange");
    range.type = "range";
    range.min = "10";
    range.max = "100";
    range.value = String(q);
    range.id = "pq-q-" + ++uid;
    range.disabled = formats.get(file) === "png"; // PNG is lossless, quality does nothing
    paint(range);

    const out = el("output", "", String(q));
    const label = el("label", "pq-slider-label");
    label.htmlFor = range.id;
    label.append("Quality ", out, "%");

    // Estimated output size estimate
    const estSize = el("span", "est-size");
    function updateEstimate() {
      const qVal = Number(range.value);
      const fmt = formats.get(file);
      if (fmt === "png") {
        estSize.textContent = formatSize(file.size);
        estSize.style.color = "var(--muted)";
      } else {
        const ratio = Number(range.value) / 100;
        const estimatedSize = file.size * ratio * 0.7;
        estSize.textContent = formatSize(Math.round(estimatedSize));
        const sizeRatio = estimatedSize / file.size;
        if (sizeRatio < 0.5) {
          estSize.style.color = "var(--accent)";
        } else if (sizeRatio < 0.8) {
          estSize.style.color = "#6a7a00";
        } else {
          estSize.style.color = "var(--muted)";
        }
      }
    }

    range.addEventListener("input", function () {
      qualities.set(file, Number(range.value));
      out.textContent = range.value;
      paint(range);
      updateEstimate();
    });

    // Initial estimate update
    updateEstimate();

    const slider = el("div", "pq-slider");
    slider.append(label, range, estSize);
    if (formats.get(file) === "png") {
      slider.append(el("p", "pq-hint", "PNG keeps full quality. Choose a smaller size to shrink it."));
    }

    li.append(thumb, el("p", "resultName", file.name), slider);
    nodes.set(file, { range: range, out: out });
    return li;
  }

  function removeFile(file, li) {
    URL.revokeObjectURL(previews.get(file));
    previews.delete(file);
    formats.delete(file);
    qualities.delete(file);
    nodes.delete(file);
    li.remove();
    if (formats.size === 0) mode = "empty";
    render();
  }

  // Called by the hero drop zone and file picker.
  async function addFiles(files) {
    console.log("[compress-queue] addFiles called with", files.length, "files");
    console.log("[compress-queue] current mode:", mode);
    if (mode === "working") {
      setNotice(["Please wait until the current compression finishes."]);
      render();
      return;
    }
    if (mode === "results") resetBatch(); // adding photos after compressing starts a new batch

    const wasHidden = section.hidden;
    const problems = [];
    const added = [];
    for (const file of files) {
      const problem = FileSuit.input.check(file);
      if (problem) {
        problems.push(file.name + ": " + problem);
        continue;
      }
      try {
        await FileSuit.input.readDimensions(file); // makes sure the browser can read it
      } catch (err) {
        problems.push(file.name + ": can't be read (HEIC photos are not supported yet).");
        continue;
      }
      formats.set(file, outputTypeFor(file)); // keep original format (jpg/png/webp)
      qualities.set(file, Number(master.value)); // new photos start at the master quality
      previews.set(file, URL.createObjectURL(file));
      added.push(file);
    }
    added.forEach(function (file) { grid.append(buildItem(file)); });

    setNotice(problems);
    mode = formats.size ? "queue" : "empty";
    render();
    if (wasHidden && !section.hidden) scrollToEl(section, "start"); // first photos: bring the queue into view
  }

  // ---------- Compressing ----------
  function setProgress(done, total) {
    const pct = Math.round((done / total) * 100);
    fill.style.width = pct + "%";
    bar.setAttribute("aria-valuenow", String(pct));
  }

  async function compressSelected() {
    if (mode !== "queue" || formats.size === 0) return;
    mode = "working";
    setNotice([]);
    grid.querySelectorAll("input, button").forEach(function (control) { control.disabled = true; });
    setProgress(0, 1);
    render();

    const entries = Array.from(formats.entries()); // [[file, 'jpg'], ...] in the order added
    const maxSide = Number(resize.value);
    const usedNames = new Set();
    results = [];

    for (let i = 0; i < entries.length; i++) {
      const file = entries[i][0];
      const type = FileSuit.convert.TYPES[entries[i][1]];
      progressFile.textContent = "Compressing " + (i + 1) + " of " + entries.length + ": " + file.name;
      try {
        const out = await FileSuit.convert.convert(file, type, {
          quality: FileSuit.compress.qualityFromSlider(qualities.get(file)),
          maxSide: maxSide,
        });
        const name = FileSuit.output.makeName(file.name, out.blob.type, usedNames);
        results.push({
          file: file,
          blob: out.blob,
          name: name,
          url: URL.createObjectURL(out.blob),
        });
      } catch (err) {
        results.push({ file: file, error: true }); // becomes an error card
      }
      setProgress(i + 1, entries.length);
    }
    await new Promise(function (resolve) { setTimeout(resolve, 350); }); // let the bar visibly reach 100%
    showResults();
  }

  // ---------- Result cards (replace the thumbnails) ----------
  function resultCard(r, showDownload) {
    const li = el("li", "resultCard");
    const thumb = el("div", "Resulthumb");
    const img = el("img");
    img.src = r.url;
    img.alt = "Compressed " + r.name;
    thumb.append(img);
    const pct = FileSuit.compress.percentSaved(r.file.size, r.blob.size);
    if (pct > 0) thumb.append(el("span", "resultBadge", pct + "% smaller")); // only when it really got smaller
    li.append(
      thumb,
      el("h3", "", r.name),
      el("p", "resultSize", formatSize(r.file.size) + " \u2192 " + formatSize(r.blob.size))
    );
    if (showDownload) { // only when several files were compressed
      const btn = el("button", "resultButton resultButtonSecondary resultButton-small", "Download");
      btn.type = "button";
      btn.addEventListener("click", function () {
        FileSuit.output.downloadBlob(r.blob, r.name);
      });
      li.append(btn);
    }
    return li;
  }

  function errorCard(r) {
    const li = el("li", "resultCard resultCardError");
    const thumb = el("div", "Resulthumb");
    const img = el("img");
    img.src = previews.get(r.file);
    img.alt = "";
    thumb.append(img);
    li.append(
      thumb,
      el("h3", "", r.file.name),
      el("p", "resultError", "This photo could not be compressed.")
    );
    return li;
  }

  function showResults() {
    const ok = results.filter(wasSuccess);
    const before = ok.reduce(function (sum, r) { return sum + r.file.size; }, 0);
    const after = ok.reduce(function (sum, r) { return sum + r.blob.size; }, 0);
    const pct = before ? FileSuit.compress.percentSaved(before, after) : 0;

    summary.textContent =
      pct > 0
        ? "Total: " + formatSize(before) + " \u2192 " + formatSize(after) + " (" + pct + "% smaller)"
        : "";

    grid.replaceChildren();
    nodes.clear();
    results.forEach(function (r) {
      grid.append(r.error ? errorCard(r) : resultCard(r, ok.length >= 2));
    });
    mode = "results";
    render();
  }

  // ---------- Buttons ----------
  master.addEventListener("input", function () {
    // master slider: sets every photo that can use quality
    masterOut.textContent = master.value;
    paint(master);
    formats.forEach(function (value, file) {
      if (value !== "png") qualities.set(file, Number(master.value));
    });
    nodes.forEach(function (n) {
      if (n.range.disabled) return; // PNG files stay disabled
      n.range.value = master.value;
      n.out.textContent = master.value;
      paint(n.range);
    });
  });

  resize.addEventListener("change", function () {
    // resize changes maxSide for all photos; no per-file UI update needed
  });

  compressBtn.addEventListener("click", compressSelected);

  downloadBtn.addEventListener("click", function () {
    const r = results.find(wasSuccess);
    if (r) FileSuit.output.downloadBlob(r.blob, r.name);
  });

  zipBtn.addEventListener("click", async function () {
    zipBtn.disabled = true;
    try {
      const files = results.filter(wasSuccess).map(function (r) { return { blob: r.blob, name: r.name }; });
      await FileSuit.output.downloadZip(files, "filesuit-compressed.zip");
    } catch (err) {
      setNotice([err.message]);
      render();
    }
    zipBtn.disabled = false;
  });

  clearBtn.addEventListener("click", function () {
    // reset everything and go back to the hero
    resetBatch();
    setNotice([]);
    master.value = "80";
    masterOut.textContent = "80";
    paint(master);
    resize.value = "0";
    render();
    scrollToEl(dropZone, "center");
    dropZone.focus({ preventScroll: true });
  });

  // ---------- Hero drop zone ----------
  FileSuit.input.init(dropZone, picker, addFiles);
  dropZone.addEventListener("keydown", function (e) {
    // Enter or Space on the focused drop zone opens the picker
    if (e.target === dropZone && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      picker.click();
    }
  });

  paint(master);
  render();
  console.log("[compress-queue] module loaded successfully");
  return { addFiles: addFiles };
})();