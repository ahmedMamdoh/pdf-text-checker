# PDF Text Checker

Find pages with extractable text in a PDF before sharing or archiving it. The result lists every page and lets you filter to pages where the checker found no text or had trouble reading the page.

## Run it

Use Node.js 22.13 or newer and a modern browser. From this repository, run:

```sh
npm ci
npm start
```

Open [the local app](http://127.0.0.1:4173) and choose or drop a PDF. Use **Try the sample PDF** to check three pages with selectable text, an image-only note, and a blank page.

The server serves the app and the PDF.js library from your computer. The browser reads the PDF you choose without sending the document to the server. After installation, the app works offline.

## Read the results

- **Text found** means the parser extracted at least one text character. A page with an OCR text layer can report this result even if it looks like a scan.
- **No text found** can point to an image-only scan, a blank page, or text drawn as shapes. Use the page numbers to identify candidates for OCR or manual review.
- **Could not check** identifies pages where the parser encountered an error. PDFs that require a password need to be opened separately first.

Run `npm test` to verify the scanner against the included sample and a page-read failure.

Available under the [MIT License](LICENSE).
