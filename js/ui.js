// Module 5: Interface
// Builds the pieces the user sees: file rows, result cards, and error messages.
// It only draws things. It never converts or downloads anything itself.

window.FileSuit = window.FileSuit || {};

FileSuit.ui = (function () {
  // Creates an element. textContent keeps odd file names from running as HTML.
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

  // One line in the "Photos added" list.
  function addPhotoRow(list, text, isError) {
    list.appendChild(el('li', isError ? 'error' : '', text));
  }

  // A card shown while a photo is being converted.
  function workingCard(name) {
    const card = el('article', 'card');
    card.append(el('div', 'thumb'), el('p', 'sizes', 'Working on ' + name + '...'));
    return card;
  }

  // Fills a card with the result.
  // d = { name, before, after, width, height, blob, fellBack, onDownload }
  function fillCard(card, d) {
    const pct = FileSuit.compress.percentSaved(d.before, d.after);
    const grew = pct < 0;

    const thumb = el('img', 'thumb');
    thumb.src = URL.createObjectURL(d.blob);
    thumb.alt = '';

    const body = el('div', 'card-body');
    body.append(el('h3', '', d.name));
    body.append(el('p', 'sizes',
      formatSize(d.before) + ' to ' + formatSize(d.after) + ' (' +
      (grew ? Math.abs(pct) + '% bigger' : pct + '% smaller') + ') | ' +
      d.width + ' x ' + d.height + ' px'));

    // The bar shows the new size as a share of the original.
    const bar = el('div', grew ? 'bar grew' : 'bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = el('span');
    fill.style.width = Math.min(100, Math.round((d.after / d.before) * 100)) + '%';
    bar.append(fill);
    body.append(bar);

    if (grew) body.append(el('p', 'msg', 'This file is bigger than the original. ' + (d.hint || '')));
    if (d.fellBack) body.append(el('p', 'msg', "Your browser can't make the format you chose, so this file is a PNG."));

    const btn = el('button', 'btn small', 'Download');
    btn.type = 'button';
    btn.addEventListener('click', d.onDownload);
    body.append(btn);

    card.replaceChildren(thumb, body);
  }

  function errorCard(card, name, message) {
    card.replaceChildren(el('div', 'thumb'), el('p', 'msg error', name + ': ' + message));
  }

  return {
    formatSize: formatSize,
    addPhotoRow: addPhotoRow,
    workingCard: workingCard,
    fillCard: fillCard,
    errorCard: errorCard
  };
})();
