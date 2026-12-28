import { getDocument, GlobalWorkerOptions } from './pdfjs/build/pdf.mjs';
import { inspectPages } from './scan.mjs';

GlobalWorkerOptions.workerSrc = new URL('./pdfjs/build/pdf.worker.mjs', import.meta.url).href;

const input = document.getElementById('file');
const sample = document.getElementById('sample');
const drop = document.getElementById('drop');
const status = document.getElementById('status');
const report = document.getElementById('report');
const filter = document.getElementById('filter');
const pageList = document.getElementById('pages');
const labels = { text: 'Text found', empty: 'No text found', error: 'Could not check' };
let busy = false;
let results = [];

function showPages() {
  const shown = filter.value === 'all' ? results : results.filter(({ state }) => state === filter.value);
  const fragment = document.createDocumentFragment();
  for (const { number, state } of shown) {
    const item = document.createElement('li');
    const page = document.createElement('span');
    page.textContent = `Page ${number.toLocaleString()}`;
    const note = document.createElement('span');
    note.className = `page-state ${state}`;
    note.textContent = labels[state];
    item.append(page, note);
    fragment.append(item);
  }
  pageList.replaceChildren(fragment);
  document.getElementById('empty-list').hidden = shown.length !== 0;
}

async function check(name, read) {
  if (busy) return;
  busy = true;
  input.disabled = true;
  sample.disabled = true;
  report.hidden = true;
  status.classList.remove('error');
  status.textContent = 'Opening PDF…';
  let task;
  try {
    const data = new Uint8Array(await read());
    task = getDocument({
      data,
      cMapUrl: new URL('./pdfjs/cmaps/', import.meta.url).href,
      standardFontDataUrl: new URL('./pdfjs/standard_fonts/', import.meta.url).href,
      useWasm: false
    });
    const pdf = await task.promise;
    results = await inspectPages(pdf, (page, total) => {
      status.textContent = `Checked ${page.toLocaleString()} of ${total.toLocaleString()} pages…`;
    });
    const counts = { text: 0, empty: 0, error: 0 };
    for (const { state } of results) counts[state]++;
    document.getElementById('filename').textContent = name;
    document.getElementById('checked-count').textContent = results.length.toLocaleString();
    for (const [state, count] of Object.entries(counts)) {
      document.getElementById(`${state}-count`).textContent = count.toLocaleString();
    }
    filter.value = 'all';
    showPages();
    report.hidden = false;
    status.textContent = `Finished checking ${name}.`;
  } catch (error) {
    status.classList.add('error');
    status.textContent = error.name === 'PasswordException'
      ? 'This PDF requires a password. Choose a copy you can open without a password.'
      : 'Could not open this PDF. Choose a valid PDF file and try again.';
  } finally {
    try {
      await task?.destroy();
    } finally {
      busy = false;
      input.disabled = false;
      sample.disabled = false;
      input.value = '';
    }
  }
}

function checkFile(file) {
  if (file) void check(file.name, () => file.arrayBuffer());
}

input.addEventListener('change', () => checkFile(input.files[0]));
sample.addEventListener('click', () => {
  void check('demo.pdf', async () => {
    const response = await fetch('./demo.pdf');
    if (!response.ok) throw new Error('Sample file unavailable');
    return response.arrayBuffer();
  });
});
drop.addEventListener('dragover', (event) => {
  event.preventDefault();
  if (!busy) drop.classList.add('dragging');
});
drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
drop.addEventListener('drop', (event) => {
  event.preventDefault();
  drop.classList.remove('dragging');
  checkFile(event.dataTransfer.files[0]);
});
filter.addEventListener('change', showPages);
