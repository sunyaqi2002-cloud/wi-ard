import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Btn, Chip, Field, Glass, Notice, Pills, Row, T } from '@/components/ui';
import { CATEGORIES, ISSUERS } from '@/data/types';
import { longDate, money, shortDate } from '@/lib/format';
import { analysePdf, reconcile, type ParsedStatement, type Reconciliation, type Rejection } from '@/lib/statement';
import { breakdown, toReviewRows, toTransactions, type ReviewRow } from '@/lib/statement/toApp';
import { fileBytes, loadPdfjs, MAX_AI_BYTES, readWithAi } from '@/lib/statement/web';
import { useStore } from '@/state/store';
import { C, CAT_COLORS, F } from '@/theme';

type Step = 'pick' | 'reading' | 'password' | 'rejected' | 'review' | 'done';

const SKIP_LABEL = {
  repayment: 'Card repayment: left out so it is not counted twice',
  transfer: 'Transfer between your own accounts: left out',
  duplicate: 'Already imported: left out',
} as const;

export default function ImportScreen() {
  const s = useStore();
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const [step, setStep] = useState<Step>('pick');
  const [fileName, setFileName] = useState('');
  const bytes = useRef<Uint8Array | null>(null);
  const [password, setPassword] = useState('');
  const [rejection, setRejection] = useState<Rejection | null>(null);
  const [error, setError] = useState('');
  const [stmt, setStmt] = useState<ParsedStatement | null>(null);
  const [check, setCheck] = useState<Reconciliation | null>(null);
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [override, setOverride] = useState(false);
  const [saved, setSaved] = useState({ n: 0, spending: 0, income: 0 });
  const [progress, setProgress] = useState('');
  const [size, setSize] = useState(0);

  const accept = (st: ParsedStatement, c: Reconciliation) => {
    setStmt(st);
    setCheck(c);
    setRows(toReviewRows(st, s.allTxs, s.rules));
    setOverride(false);
    setStep('review');
  };

  const read = async (pw?: string) => {
    if (!bytes.current) return;
    setStep('reading');
    setError('');
    try {
      setProgress('Opening the PDF on your device…');
      const pdfjs = await loadPdfjs();
      setProgress('Reading every line and checking the totals…');
      const r = await analysePdf(pdfjs, bytes.current, pw);
      if (r.ok) accept(r.statement, r.check);
      else if (r.reason.code === 'password') {
        setRejection(r.reason);
        setStep('password');
      } else {
        setRejection(r.reason);
        setStep('rejected');
      }
    } catch (e) {
      setRejection({ code: 'no-transactions', message: `This PDF could not be opened on your device (${(e as Error).message}).` });
      setStep('rejected');
    }
  };

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    setFileName(a.name);
    setPassword('');
    bytes.current = await fileBytes(a as { uri: string; file?: File });
    setSize(bytes.current.length);
    read();
  };

  const readAi = async () => {
    if (!bytes.current) return;
    setStep('reading');
    setProgress('Sending the PDF to Claude to read… this can take up to a minute.');
    try {
      const st = await readWithAi(bytes.current);
      accept(st, reconcile(st));
    } catch (e) {
      setError((e as Error).message);
      setStep('rejected');
    }
  };

  const reset = () => {
    bytes.current = null;
    setStmt(null);
    setRejection(null);
    setError('');
    setStep('pick');
  };

  const b = breakdown(rows);
  const debits = check?.debits ?? 0;
  const credits = check?.credits ?? 0;
  const failing = check?.checks.filter((c) => !c.ok) ?? [];
  const canSave = rows.some((r) => r.include) && (check?.status === 'verified' || override);

  return (
    <Screen header={false}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="h1">{kind === 'bank' ? 'Import bank statement' : 'Import a statement'}</T>
        <Pressable accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
          <Icon name="close" />
        </Pressable>
      </Row>

      {step === 'pick' && (
        <Glass>
          <T kind="sub">Choose a card or bank statement PDF downloaded from your bank. Wi$ard reads it on your device, checks that every number adds up to the statement’s own totals, and shows you the list before anything is saved.</T>
          <Pressable onPress={pick} style={{ alignItems: 'center', gap: 8, padding: 24, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(196,184,255,0.4)', backgroundColor: 'rgba(165,148,255,0.06)' }}>
            <Icon name="file" size={28} color={C.violetText} />
            <T kind="bold">Choose a statement PDF</T>
            <T kind="small" style={{ textAlign: 'center' }}>
              Works best with {ISSUERS.join(', ')}. Card and bank statements are told apart automatically.
            </T>
          </Pressable>
          {Platform.OS !== 'web' && <Notice>In this prototype, statements are read on the device in the web app. On the phone app, use “Read with AI” after choosing a file.</Notice>}
          <Notice>Read-only: Wi$ard never moves money. The PDF stays on your device and is discarded once read.</Notice>
        </Glass>
      )}

      {step === 'reading' && (
        <Glass tone="violet">
          <T kind="h2">Reading {fileName}</T>
          <T kind="sub">{progress}</T>
        </Glass>
      )}

      {step === 'password' && (
        <Glass>
          <T kind="h2">This statement is locked</T>
          <T kind="sub">{rejection?.message}</T>
          <Field label="PDF password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="characters" onSubmitEditing={() => read(password)} />
          <Row>
            <Btn kind="primary" label="Open" disabled={!password} onPress={() => read(password)} />
            <Btn kind="ghost" label="Choose another file" onPress={reset} />
          </Row>
          <T kind="small">The password is used only to open the file on this device. It is not saved or sent anywhere.</T>
        </Glass>
      )}

      {step === 'rejected' && (
        <Glass tone="orange">
          <T kind="h2">{error ? 'AI reading did not work' : rejection?.code === 'not-statement' ? 'Not a statement' : 'Could not read this PDF'}</T>
          <T style={{ color: C.orangeSoft }}>{error || rejection?.message}</T>
          {!error && rejection && ['scanned', 'no-transactions'].includes(rejection.code) && (
            <>
              <T kind="sub">You can ask Claude (AI) to read it instead. The PDF is sent to the Claude API for this one request; Wi$ard does not keep it. The result is checked against the statement’s totals in the same way.</T>
              {size > MAX_AI_BYTES && <T kind="small">This file is over 3 MB, which is too large to send.</T>}
            </>
          )}
          <Row style={{ flexWrap: 'wrap' }}>
            {!error && rejection && ['scanned', 'no-transactions'].includes(rejection.code) && <Btn kind="primary" label="Read with AI" onPress={readAi} />}
            <Btn kind={error || rejection?.code === 'not-statement' ? 'primary' : 'plain'} label="Choose another file" onPress={reset} />
          </Row>
        </Glass>
      )}

      {step === 'review' && stmt && check && (
        <>
          <Glass tone={check.status === 'verified' ? 'violet' : 'orange'}>
            <Row style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <T kind="h2">{check.status === 'verified' ? '✓ Every number tallies' : check.status === 'mismatch' ? 'The numbers do not tally' : 'Could not be checked'}</T>
              <Chip label={stmt.source === 'ai' ? 'Read by Claude (AI)' : 'Read on your device'} />
            </Row>
            <T kind="sub">
              {[stmt.issuer ?? 'Unknown bank', stmt.kind === 'card' ? 'card statement' : 'bank statement', stmt.periodEnd ? `to ${longDate(stmt.periodEnd)}` : null, stmt.currency !== 'SGD' ? stmt.currency : null].filter(Boolean).join(' · ')}
            </T>
            {check.checks.map((c) => (
              <Row key={c.label} style={{ alignItems: 'flex-start' }}>
                <T style={{ color: c.ok ? C.violetText : C.orange, fontFamily: F.bold, width: 18 }}>{c.ok ? '✓' : '✗'}</T>
                <View style={{ flex: 1 }}>
                  <T style={{ fontSize: 14 }}>{c.label}</T>
                  {!c.ok && (
                    <T kind="small" style={{ color: C.orangeSoft }}>
                      {c.label.startsWith('Every running') ? `${c.expected - c.actual} line(s) break the running balance` : c.label.startsWith('All dates') ? `${c.expected - c.actual} line(s) have dates outside the statement period` : `Statement says ${money(c.expected, true)}; the lines read add up to ${money(c.actual, true)}`}
                    </T>
                  )}
                </View>
              </Row>
            ))}
            {check.status === 'unverified' && <T style={{ color: C.orangeSoft }}>No balances or totals were found on this statement to check the lines against. Compare the list below with your PDF before saving.</T>}
            {failing.length > 0 && stmt.source === 'parser' && <Btn label="Try reading it with AI instead" onPress={readAi} />}
          </Glass>

          <Glass>
            <T kind="h2">What gets added</T>
            <Row style={{ flexWrap: 'wrap' }} gap={18}>
              <Stat label={stmt.kind === 'card' ? 'Purchases on statement' : 'Money out on statement'} value={money(debits, true)} />
              <Stat label={stmt.kind === 'card' ? 'Credits on statement' : 'Money in on statement'} value={money(credits, true)} />
            </Row>
            <T style={{ fontSize: 14, color: C.softer }}>
              Spending {money(b.spending, true)}
              {b.income ? ` · Income ${money(b.income, true)}` : ''}
              {b.refunds ? ` · Refunds ${money(b.refunds, true)}` : ''}
              {b.leftOut ? ` · Left out ${money(b.leftOut, true)}` : ''}
              {' = '}
              {money(debits + credits, true)} in total, matching every line on the statement.
            </T>
            {stmt.unread.length > 0 && (
              <View style={{ gap: 4 }}>
                <T kind="label" style={{ color: C.orangeSoft }}>
                  Lines with amounts that were not read as transactions
                </T>
                {stmt.unread.map((u) => (
                  <T key={u} kind="small">
                    {u}
                  </T>
                ))}
              </View>
            )}
          </Glass>

          <Glass>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <T kind="h2">{rows.length} transactions</T>
              <T kind="small">Tap a row to change its category or leave it out</T>
            </Row>
            {rows.map((r) => {
              const isOpen = open === r.key;
              const col = CAT_COLORS[r.category];
              return (
                <View key={r.key} style={{ borderRadius: 12, backgroundColor: isOpen ? 'rgba(255,255,255,0.05)' : 'transparent', opacity: r.include ? 1 : 0.55 }}>
                  <Pressable onPress={() => setOpen(isOpen ? null : r.key)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 }}>
                    <T kind="small" style={{ width: 48 }}>
                      {shortDate(r.line.date)}
                    </T>
                    <View style={{ flex: 1, gap: 2 }}>
                      <T numberOfLines={1} style={{ fontFamily: F.semi, textDecorationLine: r.include ? 'none' : 'line-through' }}>
                        {r.merchant}
                      </T>
                      <Row gap={6} style={{ flexWrap: 'wrap' }}>
                        {r.include ? <Chip label={r.line.direction === 'credit' && r.category !== 'Income' ? `Refund · ${r.category}` : r.category} color={col} /> : null}
                        {!r.sure && r.include && <Chip label="Check category" color={C.orangeText} />}
                        {r.skip && <T kind="small">{SKIP_LABEL[r.skip]}</T>}
                      </Row>
                    </View>
                    <Text style={{ color: r.line.direction === 'credit' ? C.blueText : C.text, fontFamily: F.bold, fontVariant: ['tabular-nums'] }}>
                      {r.line.direction === 'credit' ? '+' : '−'}
                      {money(r.line.amount, true)}
                    </Text>
                  </Pressable>
                  {isOpen && (
                    <View style={{ paddingHorizontal: 10, paddingBottom: 10, gap: 8 }}>
                      <T kind="small">As printed: {r.line.description}</T>
                      {r.include && r.category !== 'Income' && (
                        <Pills options={[...CATEGORIES]} value={r.category as (typeof CATEGORIES)[number]} onChange={(c) => setRows(rows.map((x) => (x.key === r.key ? { ...x, category: c, sure: true } : x)))} colorFor={(k) => CAT_COLORS[k]} />
                      )}
                      <Btn small kind="ghost" label={r.include ? 'Leave this out' : 'Include it'} onPress={() => setRows(rows.map((x) => (x.key === r.key ? { ...x, include: !x.include } : x)))} />
                    </View>
                  )}
                </View>
              );
            })}
            {check.status !== 'verified' && (
              <Pressable onPress={() => setOverride(!override)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}>
                <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: override ? C.orange : 'rgba(255,255,255,0.3)', backgroundColor: override ? C.orange : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  {override && <Icon name="check" size={13} color={C.ink} strokeWidth={3.5} />}
                </View>
                <T style={{ flex: 1, fontSize: 14 }}>I have compared this list with my PDF. Save it anyway.</T>
              </Pressable>
            )}
            <Row style={{ flexWrap: 'wrap' }}>
              <Btn
                kind="primary"
                disabled={!canSave}
                label={`Save ${rows.filter((r) => r.include).length} transactions`}
                onPress={() => {
                  const n = s.addTransactions(toTransactions(stmt, rows));
                  setSaved({ n, spending: b.spending - b.refunds, income: b.income });
                  bytes.current = null;
                  setStep('done');
                }}
              />
              <Btn kind="ghost" label="Discard" onPress={() => router.back()} />
            </Row>
          </Glass>
        </>
      )}

      {step === 'done' && (
        <Glass tone="violet">
          <T kind="h2">Saved {saved.n} transactions</T>
          <T kind="sub">
            {money(saved.spending, true)} of spending{saved.income ? ` and ${money(saved.income, true)} of income` : ''} added to Home, sorted into categories. The PDF has been discarded.
          </T>
          <Row>
            <Btn kind="primary" label="Back to Home" onPress={() => router.back()} />
            <Btn kind="ghost" label="Import another" onPress={reset} />
          </Row>
        </Glass>
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <T kind="small">{label}</T>
      <T kind="bold" style={{ fontSize: 18, fontVariant: ['tabular-nums'] }}>
        {value}
      </T>
    </View>
  );
}
