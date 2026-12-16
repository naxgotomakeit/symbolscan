# SymbolScan

[简体中文](README.zh-CN.md) · [中文版在线使用](https://naxgotomakeit.github.io/symbolscan/?lang=zh)

[Open the app](https://naxgotomakeit.github.io/symbolscan/) · [Traffic & privacy](https://naxgotomakeit.github.io/symbolscan/stats.html)

Find repeated symbols in PDF drawings without uploading the plans. The built-in sample generates two synthetic lighting plans and scans them for 14 ceiling lights (8 + 6).

## Use

1. Open an unlocked PDF in a recent desktop Chrome. Zoom in with + and drag a close box around one symbol. Avoid adjacent lines or text.
2. Rename the template. Add up to six distinct templates at the same scale. Scan all pages.
3. Inspect boxes on each page. Click any false positive to exclude it, or click it again to restore. Lower the similarity threshold for more candidates. Rescanning resets exclusions.
4. Download the marked PDF or CSV. Template IDs follow the order in the panel, starting at 1. CSV coordinates are rendered pixels from the top left. Each page is rendered at 2 pixels per PDF point, capped at 3200 pixels on its longer side. The marked PDF contains flattened JPEG pages, so keep the original.

## Local use

Clone the repository and run `python3 -m http.server 8000 --bind 127.0.0.1` in its root. Visit http://127.0.0.1:8000/. No build or API key required. Run `node test.cjs` for matcher tests.

## Approach and limits

An integral image filters windows by foreground density. A worker compares binary foreground pixels using Dice similarity, then suppresses near-duplicate detections per template. Similarity is not a calibrated probability. Different templates can overlap. Rotation, rescaling, faint scans, large raster images and differing page scales can cause misses. Inspect the rendered page and verify counts manually. Large drawings may exceed browser memory. Opening another file or refreshing clears the workspace.

## Privacy and deployment

Serve the root on GitHub Pages from main. Document processing is local. On the canonical production host only, Abacus counts page loads and non-demo scan and export events. No filenames, document contents, match counts or persistent user identifiers are sent. The public counters are approximate and subject to abuse, blocking and service availability. The hosting and counter providers receive normal network metadata. See stats.html. Forks should replace the namespace and host before enabling counters.

## License

MIT for original code. Vendored browser bundles from npm include PDF.js (pdfjs-dist 6.5.438, Apache-2.0) and pdf-lib (1.17.1, MIT). See vendor/ for licenses.
