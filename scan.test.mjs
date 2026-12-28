import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { inspectPages } from './scan.mjs';

test('reports text, an image-only page, and a blank page in the demo PDF', async () => {
  const data = new Uint8Array(await readFile(new URL('./demo.pdf', import.meta.url)));
  const task = getDocument({
    data,
    standardFontDataUrl: fileURLToPath(new URL('./node_modules/pdfjs-dist/standard_fonts/', import.meta.url)),
    useWasm: false
  });
  try {
    const progress = [];
    const results = await inspectPages(await task.promise, (...details) => progress.push(details));
    assert.deepEqual(results, [
      { number: 1, state: 'text' },
      { number: 2, state: 'empty' },
      { number: 3, state: 'empty' }
    ]);
    assert.deepEqual(progress, [[1, 3], [2, 3], [3, 3]]);
  } finally {
    await task.destroy();
  }
});

test('preserves a page error without losing later results', async () => {
  const cleaned = [];
  const document = {
    numPages: 3,
    async getPage(number) {
      return {
        async getTextContent() {
          if (number === 2) throw new Error('Failed to read page');
          return { items: [{ str: number === 1 ? ' \t\u200B' : 'Visible text' }] };
        },
        cleanup() { cleaned.push(number); }
      };
    }
  };
  assert.deepEqual(await inspectPages(document), [
    { number: 1, state: 'empty' },
    { number: 2, state: 'error' },
    { number: 3, state: 'text' }
  ]);
  assert.deepEqual(cleaned, [1, 2, 3]);
});
