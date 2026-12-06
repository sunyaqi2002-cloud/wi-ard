import { Platform } from 'react-native';

import type { PdfJs } from './pdfText';
import type { ParsedStatement, StatementKind } from './types';

let cached: Promise<PdfJs> | null = null;

/** Load pdf.js from the site's own /pdfjs folder (web only). It is kept out of the app bundle on purpose. */
export function loadPdfjs(): Promise<PdfJs> {
  if (Platform.OS !== 'web') return Promise.reject(new Error('Reading PDFs on the device is available in the web app.'));
  cached ??= (async () => {
    const load = new Function('u', 'return import(u)') as (u: string) => Promise<PdfJs & { GlobalWorkerOptions: { workerSrc: string } }>;
    const lib = await load(`${window.location.origin}/pdfjs/pdf.min.mjs`);
    lib.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdfjs/pdf.worker.min.mjs`;
    return lib;
  })();
  cached.catch(() => (cached = null));
  return cached;
}

export async function fileBytes(asset: { uri: string; file?: File }): Promise<Uint8Array> {
  if (asset.file) return new Uint8Array(await asset.file.arrayBuffer());
  return new Uint8Array(await (await fetch(asset.uri)).arrayBuffer());
}

function toBase64(bytes: Uint8Array) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const API = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');
export const MAX_AI_BYTES = 3_200_000; // keeps the base64 body under Vercel's 4.5 MB request limit

interface AiLine {
  date: string;
  description: string;
  amount: number;
  direction: 'debit' | 'credit';
  balance: number | null;
}
interface AiStatement {
  isStatement: boolean;
  kind: StatementKind;
  issuer: string | null;
  currency: string;
  periodEnd: string | null;
  opening: number | null;
  closing: number | null;
  totalDebits: number | null;
  totalCredits: number | null;
  lines: AiLine[];
}

/** Send the PDF to /api/extract (Claude) and convert the reply into the same shape the on-device reader produces. */
export async function readWithAi(bytes: Uint8Array): Promise<ParsedStatement> {
  if (bytes.length > MAX_AI_BYTES) throw new Error('This PDF is too large to send for AI reading (over about 3 MB).');
  const res = await fetch(`${API}/api/extract`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pdf: toBase64(bytes) }) });
  const body = (await res.json().catch(() => null)) as { ok: boolean; error?: string; statement?: AiStatement } | null;
  if (!body?.ok || !body.statement) throw new Error(body?.error ?? `AI reading failed (${res.status}).`);
  const s = body.statement;
  if (!s.isStatement) throw new Error('The AI says this is not a bank or card statement.');
  return {
    kind: s.kind,
    issuer: s.issuer,
    currency: s.currency || 'SGD',
    periodEnd: s.periodEnd,
    lines: s.lines.map((l) => ({ date: l.date, description: l.description, amount: Math.abs(l.amount), direction: l.direction, balance: l.balance ?? undefined, page: 0 })),
    summary: {
      opening: s.opening ?? undefined,
      closing: s.closing ?? undefined,
      totalDebits: s.totalDebits ?? undefined,
      totalCredits: s.totalCredits ?? undefined,
    },
    unread: [],
    source: 'ai',
  };
}
