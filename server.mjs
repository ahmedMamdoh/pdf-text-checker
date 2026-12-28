import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 4173);
const appFiles = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/pdf-check.mjs', 'pdf-check.mjs'],
  ['/scan.mjs', 'scan.mjs'],
  ['/demo.pdf', 'demo.pdf']
]);
const vendorFile = /^\/pdfjs\/(build\/pdf(?:\.worker)?\.mjs|cmaps\/[\w.-]+\.bcmap|standard_fonts\/[\w.-]+\.(?:ttf|pfb))$/;
const csp = "default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }
  const route = (request.url ?? '').split('?')[0];
  const vendor = vendorFile.exec(route);
  const file = appFiles.get(route) ?? (vendor && `node_modules/pdfjs-dist/${vendor[1]}`);
  if (!file) {
    response.writeHead(404).end('File not found');
    return;
  }
  try {
    const content = await readFile(new URL(file, import.meta.url));
    const type = file.endsWith('.html') ? 'text/html; charset=utf-8'
      : file.endsWith('.mjs') ? 'text/javascript; charset=utf-8'
      : file.endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream';
    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': content.length,
      'Content-Security-Policy': csp,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store'
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch (error) {
    const missing = error.code === 'ENOENT';
    if (!missing) console.error(error);
    response.writeHead(missing ? 404 : 500).end(missing ? 'File not found' : 'Could not read the file');
  }
});

server.on('error', (error) => {
  console.error(`Could not start PDF Text Checker. ${error.message}`);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log(`PDF Text Checker is ready at http://127.0.0.1:${server.address().port}`);
});
