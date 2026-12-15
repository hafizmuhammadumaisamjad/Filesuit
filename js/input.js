// Gets files from the file picker validate if they are according to requirement

window.FileSuit = window.FileSuit || {}; // Creating Specific namespace

FileSuit.input = (function () {
  const MAX_MB = 25; //Max File size

  // Returns an error message if the file is not acceptable, or null if it is fine.
  function check(file) {
    if (!file.type.startsWith('image/')) return 'This is not an image file.';
    if (file.size > MAX_MB * 1024 * 1024) return 'This file is larger than ' + MAX_MB + ' MB.';
    return null;
  }

  // Resolves with { width, height } or rejects if the browser cannot read the image. To validate if the browser can decode the image.
  function readDimensions(file) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('unreadable'));
      };
      img.src = url;
    });
  }

  // Connects the drop zone and the file picker.
  // onFiles(arrayOfFiles) is called every time the user adds files.
  function init(dropZone, picker, onFiles) {
    // A FileList is "live": clearing the picker empties it.
    // So we copy it into a normal array before doing anything else.
    picker.addEventListener('change', function () {
      const files = Array.from(picker.files);
      picker.value = ''; // lets the user pick the same photo again
      if (files.length) onFiles(files);
    });

    dropZone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropZone.classList.add('over');
    });
    dropZone.addEventListener('dragleave', function () {
      dropZone.classList.remove('over');
    });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('over');
      const files = Array.from(e.dataTransfer.files);
      if (files.length) onFiles(files);
    });

    // Stops the browser from opening a photo if it is dropped outside the zone.
    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) { e.preventDefault(); });
  }

  return { init: init, check: check, readDimensions: readDimensions };
})();
