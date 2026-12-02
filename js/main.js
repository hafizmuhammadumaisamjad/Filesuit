// main.js: connects the modules. Loaded last.
// One script serves two pages:
//   <body data-mode="convert">  changes the format only.
//   <body data-mode="compress"> keeps each photo's format and makes it smaller.

(function () {
  const mode = document.body.dataset.mode;
  const $ = function (id) { return document.getElementById(id); };

  const dropZone = $('drop');
  const picker = $('file');
  const list = $('list');
  const status = $('status');
  const clearBtn = $('clear');
  const formatSelect = $('format');      // Convert page only
  const qualitySlider = $('quality');    // Compress page only
  const qualityValue = $('qval');        // Compress page only
  const resizeSelect = $('resize');      // Compress page only
  const convertBtn = $('convert');
  const zipBtn = $('zip');
  const results = $('results');

  const accepted = [];  // files that passed the Module 1 checks
  let converted = [];   // { blob, name } for every successful conversion

  function refreshButtons() {
    status.textContent = accepted.length
      ? accepted.length + ' photo(s) ready.'
      : 'No photos added yet.';
    convertBtn.disabled = accepted.length === 0;
    clearBtn.hidden = list.children.length === 0;
  }

  async function handleFiles(files) {
    for (const file of files) {
      const problem = FileSuit.input.check(file);
      if (problem) {
        FileSuit.ui.addPhotoRow(list, file.name + ': ' + problem, true);
        continue;
      }
      try {
        const dim = await FileSuit.input.readDimensions(file);
        FileSuit.ui.addPhotoRow(list,
          file.name + ' | ' + FileSuit.ui.formatSize(file.size) + ' | ' + dim.width + ' x ' + dim.height + ' px', false);
        accepted.push(file);
      } catch (err) {
        FileSuit.ui.addPhotoRow(list,
          file.name + ": the browser can't read this image (HEIC photos are not supported yet).", true);
      }
    }
    refreshButtons();
  }

  // Decides the output format and options for one file, depending on the page.
  function settingsFor(file) {
    if (mode === 'compress') {
      // Keep the original format. Formats we cannot write (GIF, BMP...) become JPG.
      const known = Object.values(FileSuit.convert.TYPES);
      return {
        type: known.indexOf(file.type) !== -1 ? file.type : FileSuit.convert.TYPES.jpg,
        options: {
          quality: FileSuit.compress.qualityFromSlider(qualitySlider.value),
          maxSide: Number(resizeSelect.value)
        },
        hint: 'Try a lower quality or a smaller size.'
      };
    }
    return {
      type: FileSuit.convert.TYPES[formatSelect.value],
      options: {},
      hint: 'To make a file smaller, use the Compress page.'
    };
  }

  async function processAll() {
    const usedNames = new Set();
    convertBtn.disabled = true;
    zipBtn.hidden = true;
    converted = [];
    results.replaceChildren();

    for (const file of accepted) {
      const card = FileSuit.ui.workingCard(file.name);
      results.appendChild(card);
      const s = settingsFor(file);
      try {
        const out = await FileSuit.convert.convert(file, s.type, s.options);
        const name = FileSuit.output.makeName(file.name, out.blob.type, usedNames);
        converted.push({ blob: out.blob, name: name });
        FileSuit.ui.fillCard(card, {
          name: name,
          before: file.size,
          after: out.blob.size,
          width: out.width,
          height: out.height,
          blob: out.blob,
          fellBack: out.fellBack,
          hint: s.hint,
          onDownload: function () { FileSuit.output.downloadBlob(out.blob, name); }
        });
      } catch (err) {
        FileSuit.ui.errorCard(card, file.name, 'could not be processed. ' + err.message);
      }
    }
    zipBtn.hidden = converted.length < 2;
    convertBtn.disabled = false;
  }

  async function downloadAll() {
    zipBtn.disabled = true;
    try {
      await FileSuit.output.downloadZip(converted, 'filesuit-images.zip');
    } catch (err) {
      alert(err.message);
    }
    zipBtn.disabled = false;
  }

  function clearAll() {
    accepted.length = 0;
    converted = [];
    list.replaceChildren();
    results.replaceChildren();
    zipBtn.hidden = true;
    refreshButtons();
  }

  if (qualitySlider) {
    qualitySlider.addEventListener('input', function () { qualityValue.textContent = qualitySlider.value; });
  }
  convertBtn.addEventListener('click', processAll);
  zipBtn.addEventListener('click', downloadAll);
  clearBtn.addEventListener('click', clearAll);
  dropZone.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); picker.click(); }
  });

  FileSuit.input.init(dropZone, picker, handleFiles);
  refreshButtons();
})();
