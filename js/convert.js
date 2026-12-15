

window.FileSuit = window.FileSuit || {};

FileSuit.convert = (function () {
  // The formats we convert, and the MIME type the browser needs for each.
  const TYPES = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp'
  };

  const DEFAULT_QUALITY = 0.92;


  async function convert(file, type, options) {
    const opts = options || {};
    const quality = opts.quality === undefined ? DEFAULT_QUALITY : opts.quality;
    const bitmap = await createImageBitmap(file);

    const size = FileSuit.compress.fitWithin(bitmap.width, bitmap.height, opts.maxSide);
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';

    // JPG cannot store transparency, so paint a white background first.
    if (type === TYPES.jpg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    bitmap.close();

    const blob = await new Promise(function (resolve, reject) {
      canvas.toBlob(function (b) {
        if (b) resolve(b);
        else reject(new Error('The browser could not encode this image.'));
      }, type, quality);
    });

    return {
      blob: blob,
      fellBack: blob.type !== type,
      width: size.width,
      height: size.height
    };
  }

  return { TYPES: TYPES, convert: convert };
})();
