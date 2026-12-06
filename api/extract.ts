/**
 * POST /api/extract — read a statement PDF with Claude when the on-device reader cannot
 * (scanned statements, unusual layouts). Called only after the user chooses "Read with AI".
 *
 * Body: { pdf: string (base64) }. Needs ANTHROPIC_API_KEY in the Vercel project's environment.
 * The PDF is sent to the Claude API for this one request and is not stored by Wi$ard.
 */
import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

export const maxDuration = 60;

const Line = z.object({
  date: z.string().describe('Transaction date as YYYY-MM-DD, with the year worked out from the statement period'),
  description: z.string().describe('Merchant or payee, copied from the statement, wrapped lines joined with spaces'),
  amount: z.number().describe('Amount exactly as printed, always positive'),
  direction: z.enum(['debit', 'credit']).describe('debit = money out of the account / a card purchase or fee; credit = money in / a card payment, refund or reversal'),
  balance: z.number().nullable().describe('Running balance printed on this line, or null'),
});

const Statement = z.object({
  isStatement: z.boolean().describe('false if this document is not a bank or credit card statement'),
  kind: z.enum(['card', 'bank']),
  issuer: z.string().nullable(),
  currency: z.string().describe('ISO code, e.g. SGD'),
  periodEnd: z.string().nullable().describe('Statement date or end of the statement period, YYYY-MM-DD'),
  opening: z.number().nullable().describe('Bank: balance brought forward. Card: previous balance. Negative if overdrawn or in credit'),
  closing: z.number().nullable().describe('Bank: closing balance. Card: new balance / total amount due'),
  totalDebits: z.number().nullable().describe('Total withdrawals or purchases, only if printed'),
  totalCredits: z.number().nullable().describe('Total deposits or credits, only if printed'),
  lines: z.array(Line),
});

const SYSTEM = `You extract transactions from bank and credit card statements for a personal finance app.
Accuracy matters more than anything else: the app checks your numbers against the statement's own totals.
- Include every transaction line on every page, in the order printed. Do not skip, merge, round or invent lines.
- Do not include summary lines as transactions: balance brought/carried forward, previous/new balance, totals, minimum payment, credit limit, rewards.
- Copy amounts exactly as printed. "CR", a minus sign or brackets on a card statement mean a credit.
- On a bank statement, decide debit or credit from the column the amount is in (withdrawal vs deposit), and check it against the running balance.
- Dates without a year take the year from the statement period; a December line on a January statement belongs to the previous year.
- If the document is not a bank or card statement, set isStatement to false and return no lines.`;

const client = new Anthropic();

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ ok: false, error: 'AI reading is not set up on this deployment (ANTHROPIC_API_KEY is missing).' }, { status: 503 });
  }
  let pdf: string;
  try {
    ({ pdf } = (await request.json()) as { pdf: string });
  } catch {
    return Response.json({ ok: false, error: 'Expected a JSON body with the PDF as base64.' }, { status: 400 });
  }
  if (typeof pdf !== 'string' || !pdf.startsWith('JVBER')) {
    return Response.json({ ok: false, error: 'That file is not a PDF.' }, { status: 400 });
  }

  try {
    const response = await client.messages.parse({
      model: 'claude-haiku-5-5',
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: 'medium', format: zodOutputFormat(Statement) },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdf } },
            { type: 'text', text: 'Extract this statement.' },
          ],
        },
      ],
    });
    if (response.stop_reason === 'refusal') {
      return Response.json({ ok: false, error: 'The AI declined to read this document.' }, { status: 422 });
    }
    if (response.stop_reason === 'max_tokens') {
      return Response.json({ ok: false, error: 'This statement is too long to read in one go. Try uploading it a few pages at a time.' }, { status: 422 });
    }
    if (!response.parsed_output) {
      return Response.json({ ok: false, error: 'The AI reply could not be read. Please try again.' }, { status: 502 });
    }
    return Response.json({ ok: true, statement: response.parsed_output });
  } catch (error) {
    if (error instanceof Anthropic.BadRequestError) return Response.json({ ok: false, error: `The PDF could not be read: ${error.message}` }, { status: 400 });
    if (error instanceof Anthropic.AuthenticationError) return Response.json({ ok: false, error: 'The AI key on this deployment is not valid.' }, { status: 503 });
    if (error instanceof Anthropic.RateLimitError) return Response.json({ ok: false, error: 'Too many requests right now. Try again in a minute.' }, { status: 429 });
    if (error instanceof Anthropic.APIError) return Response.json({ ok: false, error: `AI service error (${error.status}). Try again.` }, { status: 502 });
    throw error;
  }
}
