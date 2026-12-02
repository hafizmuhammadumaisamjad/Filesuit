// Module 3: Compression
// Small helpers that decide how much to shrink an image.
// Two things make a file smaller: lower quality (JPG and WebP only) and fewer pixels (resize).

window.FileSuit = window.FileSuit || {};

FileSuit.compress = (function () {
  // Turns the slider value (10 to 100) into the 0.1 to 1 range the browser expects.
  function qualityFromSlider(value) {
    const q = Number(value) / 100;
    return Math.min(1, Math.max(0.1, q));
  }

  // Works out the new size so the longest side is at most maxSide pixels.
  // It never enlarges a small image. maxSide of 0 means keep the original size.
  function fitWithin(width, height, maxSide) {
    const longest = Math.max(width, height);
    if (!maxSide || longest <= maxSide) return { width: width, height: height };
    const scale = maxSide / longest;
    return {
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale))
    };
  }

  // Percent of the original size that was saved. Negative means the file got bigger.
  function percentSaved(before, after) {
    return Math.round((1 - after / before) * 100);
  }

  return {
    qualityFromSlider: qualityFromSlider,
    fitWithin: fitWithin,
    percentSaved: percentSaved
  };
})();
