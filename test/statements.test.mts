/**
 * Statement reader tests: npm run test:statements  (test/statements.test.mts)
 * Runs the same code the app uses against the sample statements in test/fixtures (all invented data).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

import { analysePdf } from '../src/lib/statement';
import type { PdfJs } from '../src/lib/statement/pdfText';

const dir = join(process.cwd(), 'test', 'fixtures');
interface Expect { file: string; firstDate?: string; lastDate?: string; firstDescription?: string; kind?: string; count?: number; debits?: number; credits?: number; opening?: number; closing?: number; status?: string; reject?: string; password?: string }
const expected: Expect[] = JSON.parse(readFileSync(join(dir, 'expected.json'), 'utf8'));
const lib = pdfjs as unknown as PdfJs;

let failed = 0;
const fail = (file: string, msg: string) => {
  failed++;
  console.log(`  ✗ ${file}: ${msg}`);
};

const verbose = process.argv.includes('--verbose');

for (const e of expected) {
  const data = new Uint8Array(readFileSync(join(dir, e.file)));
  const before = failed;
  if (e.password) {
    const locked = await analysePdf(lib, data);
    if (locked.ok || locked.reason.code !== 'password') fail(e.file, 'should ask for a password');
    const wrong = await analysePdf(lib, data, 'nope');
    if (wrong.ok || wrong.reason.code !== 'password' || !(wrong.reason as { incorrect: boolean }).incorrect) fail(e.file, 'should reject a wrong password');
  }
  const r = await analysePdf(lib, data, e.password);
  if (e.reject) {
    if (r.ok) fail(e.file, `should be rejected (${e.reject}) but was read`);
    else if (r.reason.code !== e.reject) fail(e.file, `rejected as ${r.reason.code}, expected ${e.reject}`);
  } else if (!r.ok) {
    fail(e.file, `rejected: ${r.reason.message}`);
  } else {
    const { statement: s, check: c } = r;
    if (verbose) {
      for (const l of s.lines) console.log(`    ${l.date} ${l.direction.padEnd(6)} ${l.amount.toFixed(2).padStart(9)}  ${l.description}${l.balance !== undefined ? `  [${l.balance}]` : ''}`);
      console.log('    summary', s.summary, 'unread', s.unread);
    }
    if (s.kind !== e.kind) fail(e.file, `kind ${s.kind}, expected ${e.kind}`);
    if (e.status !== 'mismatch') {
      if (s.lines.length !== e.count) fail(e.file, `${s.lines.length} lines, expected ${e.count}`);
      if (c.debits !== e.debits) fail(e.file, `debits ${c.debits}, expected ${e.debits}`);
      if (c.credits !== e.credits) fail(e.file, `credits ${c.credits}, expected ${e.credits}`);
    }
    const dates = s.lines.map((l) => l.date).sort();
    if (e.firstDate && dates[0] !== e.firstDate) fail(e.file, `first date ${dates[0]}, expected ${e.firstDate}`);
    if (e.lastDate && dates[dates.length - 1] !== e.lastDate) fail(e.file, `last date ${dates[dates.length - 1]}, expected ${e.lastDate}`);
    if (e.firstDescription && s.lines[0]?.description !== e.firstDescription) fail(e.file, `first description "${s.lines[0]?.description}", expected "${e.firstDescription}"`);
    if (s.unread.length) fail(e.file, `unread lines: ${s.unread.join(' | ')}`);
    if (s.summary.opening !== e.opening) fail(e.file, `opening ${s.summary.opening}, expected ${e.opening}`);
    if (s.summary.closing !== e.closing) fail(e.file, `closing ${s.summary.closing}, expected ${e.closing}`);
    if (c.status !== e.status) fail(e.file, `status ${c.status}, expected ${e.status} (${c.checks.map((x) => `${x.label}: ${x.actual} vs ${x.expected}`).join('; ')})`);
  }
  if (failed === before) console.log(`  ✓ ${e.file}${r.ok ? ` · ${r.statement.lines.length} lines · ${r.check.status}` : ` · rejected: ${r.reason.code}`}`);
}

console.log(failed ? `\n${failed} problem(s)` : '\nAll statements read correctly.');
process.exit(failed ? 1 : 0);
