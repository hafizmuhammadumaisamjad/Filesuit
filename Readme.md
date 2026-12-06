<div align="center">

# FileSuit

**Free image converter and compressor that runs entirely in your browser.**
No watermark. No payment. No upload.

[![Live demo](https://img.shields.io/badge/Live_demo-open_FileSuit-7b2cbf?style=for-the-badge)](https://github.com/hafizmuhammadumaisamjad/Filesuit)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No backend](https://img.shields.io/badge/backend-none-c77dff)
![Privacy](https://img.shields.io/badge/photos-never_uploaded-3c096c)
![License](https://img.shields.io/badge/license-Apache_2.0-7b2cbf)

<!-- Replace with a screenshot or short GIF of the Convert page -->
<img src="assets/converDemo.webp" alt="FileSuit Convert page" width="860">

</div>

---

## Why FileSuit?

Many online image converters add a watermark, ask you to pay after the work is done, limit how many files you can use, or upload your photos to a server you know nothing about.

FileSuit is for people who just need a photo in the right **format** or **size**, such as students filling in admission forms, office staff, and small shop owners. Everything happens inside your web browser, so your photos never leave your device.

## Features

### Convert
- Change photos between **JPG, PNG, and WebP**
- Pick one output format for every photo, or **override it per photo**
- Thumbnails of every selected photo, with a remove button
- Many photos at once, downloaded together as a **ZIP**

### Compress
- A **quality slider** for every photo, plus one master slider for all of them
- **Resize** to a largest side of 1920, 1280, or 800 px
- Results show the new size, the original size, and how much you saved
- A **total saved** line for the whole batch

### Both tools
- Drag and drop, or pick files from your device
- Live progress bar while working
- Clear messages for files that can't be used (not an image, too big, unreadable)
- Works on phones, with keyboard support and reduced-motion support
- 100% client-side: no accounts, no tracking, no server

## How it works

1. **Add photos.** Drop them on the page or choose them from your device.
2. **Choose your settings.** Pick a format (Convert) or a quality and size (Compress).
3. **Download.** Save one photo, or all of them as a ZIP.

## Tech stack

| Part | Choice |
|---|---|
| Structure and style | HTML5, CSS3 (no framework) |
| Logic | Vanilla JavaScript |
| Conversion and compression | Browser Canvas API (`createImageBitmap`, `canvas.toBlob`) |
| ZIP downloads | [JSZip](https://stuk.github.io/jszip/) 3.10.1 (included locally) |
| Hosting | GitHub Pages (static files) |

No build step, no dependencies to install, and no server.

## Run it locally

```bash
git clone https://github.com/hafizmuhammadumaisamjad/Filesuit.git
cd Filesuit
```

Then either double-click `index.html`, or serve the folder:

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Project structure

```
.
├── index.html            Convert page
├── compress.html         Compress page
├── about.html            About page
├── contact.html          Contact page
├── css/
│   └── style.css         All styles
├── js/
│   ├── input.js          File checks and drag-and-drop
│   ├── compress.js       Quality and resize helpers
│   ├── convert.js        Canvas conversion engine
│   ├── output.js         File naming, downloads, ZIP
│   ├── queue.js          Convert page: queue, results, downloads
│   ├── compress-queue.js Compress page: sliders, results, downloads
│   └── contact.js        Contact form
└── lib/
    └── jszip.min.js      ZIP library (MIT or GPLv3)
```

The code is split into small modules that share one `FileSuit` namespace and load as plain scripts, so the site works from a double-click and on GitHub Pages without a bundler.

## Privacy and security

- **Photos stay on your device.** Images are decoded and re-encoded in your browser. Nothing is sent anywhere, and FileSuit keeps no copies.
- **No data collection.** There are no accounts, cookies, or analytics in the app.
- **Safe file names.** File names are inserted into the page as plain text, never as HTML.
- **Contact form.** It opens your own email app with the message filled in. FileSuit does not store what you write.

## Limitations

- Output formats are **JPG, PNG, and WebP**. HEIC (iPhone) photos and AVIF are not supported yet.
- Each file can be up to **25 MB**.
- **PNG is lossless**, so the quality slider does not apply to it. Re-saving a PNG in the browser may not make it smaller, and can make it larger. Use a smaller size, or convert to JPG or WebP.
- Some browsers cannot create WebP. If that happens, FileSuit saves a PNG instead.
- Lower quality means a smaller file but a less sharp photo, so always keep your original.
- Built and tested in Chrome. Other modern browsers should work but have had less testing.

## Ideas for the future

- HEIC input
- Image to PDF
- Dark mode

## Credits and licenses

- [JSZip](https://stuk.github.io/jszip/) by Stuart Knightley, dual-licensed under MIT or GPLv3.

## About the project

FileSuit is a 1st semester project for **Applications of ICT** (BSCS 16, NUST SEECS, Department of Computing). It addresses a real problem for everyday users, runs fully in the browser, and treats privacy and responsible ICT use as part of the design.


## Contact

Questions, bug reports, or ideas: **umaisamjadbwp@gmail.com**, or open an [issue](https://github.com/hafizmuhammadumaisamjad/).

## License

FileSuit is released under the [Apache License 2.0](LICENSE).

Copyright 2026 Filesuit

Third-party code keeps its own license: JSZip is used under its MIT option (see the notice at the top of `lib/jszip.min.js`).
