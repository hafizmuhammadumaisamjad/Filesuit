// Module 4: Output
// Names the converted files, downloads one file, or bundles many into a ZIP.
// Needs lib/jszip.min.js (loaded before this file).

window.FileSuit = window.FileSuit || {};

FileSuit.output = (function () {
  const EXT = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };

  // "holiday.PNG" converted to JPG becomes "holiday-filesuit.jpg".
  // usedNames stops two files with the same name from overwriting each other.
  function makeName(originalName, mimeType, usedNames) {
    const base = originalName.replace(/\.[^.]+$/, '') || 'image';
    const ext = EXT[mimeType] || 'png';
    let name = base + '-filesuit.' + ext;
    let n = 2;
    while (usedNames.has(name)) {
      name = base + '-filesuit-' + n + '.' + ext;
      n++;
    }
    usedNames.add(name);
    return name;
  }

  // Saves a blob to the user's device by clicking a temporary link.
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
  }

  // items is an array of { blob, name }. Creates one ZIP and downloads it.
  async function downloadZip(items, zipName) {
    if (typeof JSZip === 'undefined') {
      throw new Error('The ZIP library did not load. Check that lib/jszip.min.js exists.');
    }
    const zip = new JSZip();
    items.forEach(function (item) { zip.file(item.name, item.blob); });
    // STORE means "no extra compression": images are already compressed, so this is faster.
    const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
    downloadBlob(zipBlob, zipName);
  }

  return { makeName: makeName, downloadBlob: downloadBlob, downloadZip: downloadZip };
})();
