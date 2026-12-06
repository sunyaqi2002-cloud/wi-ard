// Copies pdf.js into public/ so the web app can read statements in the browser.
// Runs after npm install and before the web build.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('public/pdfjs', { recursive: true });
for (const f of ['pdf.min.mjs', 'pdf.worker.min.mjs']) copyFileSync(`node_modules/pdfjs-dist/legacy/build/${f}`, `public/pdfjs/${f}`);
console.log('pdf.js copied to public/pdfjs');
