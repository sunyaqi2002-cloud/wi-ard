import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { Btn, Chip, Glass, Notice, Pills, Row, T } from '@/components/ui';
import { CATEGORIES, ISSUERS, type Category } from '@/data/types';
import { detectIssuer, extractBankStatement, extractCardStatement, ISSUER_CARD, sameTx } from '@/lib/extract';
import { money, shortDate } from '@/lib/format';
import { useStore } from '@/state/store';
import { C, CAT_COLORS, F } from '@/theme';

type Step = 'pick' | 'reading' | 'review' | 'done';
const PRO_MARKETS = ['Maybank (MY)', 'Chase (US)', 'Barclays (UK)'];

export default function ImportScreen() {
  const s = useStore();
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const bank = kind === 'bank';
  const [step, setStep] = useState<Step>('pick');
  const [fileName, setFileName] = useState<string | null>(null);
  const [issuer, setIssuer] = useState<string>('DBS/POSB');
  const [open, setOpen] = useState<string | null>(null);
  const [dupes, setDupes] = useState(0);
  const [saved, setSaved] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => () => s.setDraft(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: false });
    if (res.canceled || !res.assets?.[0]) return;
    const name = res.assets[0].name;
    setFileName(name);
    const found = detectIssuer(name);
    if (found) setIssuer(found);
  };

  const read = () => {
    setStep('reading');
    setProgress(0);
    const ticks = [1, 2, 3];
    ticks.forEach((n) => setTimeout(() => setProgress(n), n * 450));
    setTimeout(() => {
      const ex = bank ? { ...extractBankStatement(s.today), method: 'template' as const } : extractCardStatement(issuer, s.today, ISSUER_CARD[issuer] ?? null);
      const fresh = ex.rows.filter((r) => !s.allTxs.some((t) => sameTx(t, r)));
      setDupes(ex.rows.length - fresh.length);
      s.setDraft({ fileName: fileName ?? 'sample-statement.pdf', issuer: bank ? 'Bank statement' : issuer, method: ex.method, statementTotal: ex.total, rows: fresh });
      setStep('review');
    }, 1500);
  };

  const d = s.draft;
  const rowsTotal = d ? Math.abs(d.rows.reduce((a, t) => a + t.amount, 0)) : 0;
  const matches = d ? dupes > 0 || Math.abs(rowsTotal - Math.abs(d.statementTotal)) < 0.01 : false;

  const setRow = (id: string, patch: { category?: Category; remove?: boolean }) => {
    if (!d) return;
    const rows = patch.remove ? d.rows.filter((r) => r.id !== id) : d.rows.map((r) => (r.id === id ? { ...r, category: patch.category ?? r.category } : r));
    s.setDraft({ ...d, rows });
  };

  return (
    <Screen header={false}>
      <Row style={{ justifyContent: 'space-between' }}>
        <T kind="h1">{bank ? 'Import bank statement' : 'Import card statement'}</T>
        <Pressable accessibilityLabel="Close" onPress={() => router.back()} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
          <Icon name="close" />
        </Pressable>
      </Row>

      {step === 'pick' && (
        <Glass>
          <T kind="h2">1. Choose the PDF</T>
          <Pressable onPress={pick} style={{ alignItems: 'center', gap: 8, padding: 22, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(196,184,255,0.4)', backgroundColor: 'rgba(165,148,255,0.06)' }}>
            <Icon name="file" size={28} color={C.violetText} />
            <T kind="bold">{fileName ?? 'Choose a statement PDF'}</T>
            <T kind="small">{fileName ? 'Tap to choose a different file' : 'Your file stays on this device in the prototype'}</T>
          </Pressable>
          {!bank && (
            <>
              <T kind="h2">2. Which bank is it from?</T>
              <T kind="small">{fileName && detectIssuer(fileName) ? `Detected from the file name: ${detectIssuer(fileName)}.` : 'Wi$ard has templates for these Singapore issuers. Anything else is read by AI and checked against the statement total.'}</T>
              <Pills options={s.pro ? [...ISSUERS, ...PRO_MARKETS] : [...ISSUERS]} value={issuer} onChange={setIssuer} />
              {!s.pro && <T kind="small">Malaysia, US and UK issuers come with Pro.</T>}
            </>
          )}
          <Row style={{ flexWrap: 'wrap' }}>
            <Btn kind="primary" label={fileName ? 'Read statement' : 'Use a sample statement'} onPress={read} />
          </Row>
          <Notice>Read-only: Wi$ard never moves money or pays bills. PDFs are deleted once your transactions are read.</Notice>
        </Glass>
      )}

      {step === 'reading' && (
        <Glass tone="violet">
          <T kind="h2">Reading your statement…</T>
          {[bank ? 'Found income and interest lines' : `Matched the ${issuer} template${ISSUERS.includes(issuer as (typeof ISSUERS)[number]) ? '' : ' (AI fallback)'}`, 'Sorted every line into a category', 'Checked the sum against the statement total'].map((label, i) => (
            <Row key={label}>
              <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: progress > i ? C.violet : 'rgba(255,255,255,0.08)' }}>
                {progress > i && <Icon name="check" size={14} color={C.ink} strokeWidth={3.5} />}
              </View>
              <T style={{ color: progress > i ? C.text : C.sub }}>{label}</T>
            </Row>
          ))}
        </Glass>
      )}

      {step === 'review' && d && (
        <>
          <Glass tone={matches ? 'violet' : 'orange'}>
            <Row style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
              <T kind="h2">Check before saving</T>
              <Chip label={d.method === 'template' ? `${d.issuer} template` : 'Read by AI (Claude Haiku)'} />
            </Row>
            <T kind="sub">{d.fileName}</T>
            <Row style={{ flexWrap: 'wrap' }} gap={16}>
              <Stat label="Transactions" value={String(d.rows.length)} />
              <Stat label="Total read" value={money(rowsTotal, true)} />
              <Stat label="Statement total" value={money(Math.abs(d.statementTotal), true)} />
            </Row>
            <T style={{ color: matches ? C.violetText : C.orangeSoft, fontFamily: F.semi }}>
              {dupes > 0
                ? `${dupes} line${dupes === 1 ? ' was' : 's were'} already imported and ${dupes === 1 ? 'has' : 'have'} been left out.`
                : matches
                  ? '✓ The lines add up to the statement total.'
                  : `The lines add up to ${money(rowsTotal, true)}, but the statement says ${money(Math.abs(d.statementTotal), true)}. Lines you removed will not be saved.`}
            </T>
          </Glass>
          <Glass>
            {d.rows.length === 0 && <T kind="sub">Nothing new to import from this statement.</T>}
            {d.rows.map((r) => {
              const col = CAT_COLORS[r.category];
              const isOpen = open === r.id;
              return (
                <View key={r.id} style={{ borderRadius: 12, backgroundColor: isOpen ? 'rgba(255,255,255,0.05)' : 'transparent' }}>
                  <Row style={{ padding: 8 }} gap={10}>
                    <Pressable onPress={() => setOpen(isOpen ? null : r.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <T kind="small" style={{ width: 48 }}>
                        {shortDate(r.date)}
                      </T>
                      <View style={{ flex: 1 }}>
                        <T numberOfLines={1} style={{ fontFamily: F.semi }}>
                          {r.merchant}
                        </T>
                        <Chip label={r.category} color={col} />
                      </View>
                      <Text style={{ color: r.amount < 0 ? C.blueText : C.text, fontFamily: F.bold, fontVariant: ['tabular-nums'] }}>{r.amount < 0 ? '+' + money(-r.amount, true) : money(r.amount, true)}</Text>
                    </Pressable>
                    <Pressable accessibilityLabel={`Remove ${r.merchant}`} onPress={() => setRow(r.id, { remove: true })} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="close" size={16} color={C.sub} />
                    </Pressable>
                  </Row>
                  {isOpen && r.category !== 'Income' && (
                    <View style={{ paddingHorizontal: 10, paddingBottom: 10 }}>
                      <Pills options={[...CATEGORIES]} value={r.category as (typeof CATEGORIES)[number]} onChange={(c) => setRow(r.id, { category: c })} colorFor={(k) => CAT_COLORS[k]} />
                    </View>
                  )}
                </View>
              );
            })}
            <Row style={{ flexWrap: 'wrap' }}>
              <Btn
                kind="primary"
                disabled={d.rows.length === 0}
                label={`Save ${d.rows.length} transaction${d.rows.length === 1 ? '' : 's'}`}
                onPress={() => {
                  setSaved(s.commitDraft());
                  setStep('done');
                }}
              />
              <Btn
                kind="ghost"
                label="Discard"
                onPress={() => {
                  s.setDraft(null);
                  router.back();
                }}
              />
            </Row>
          </Glass>
        </>
      )}

      {step === 'done' && (
        <Glass tone="violet">
          <T kind="h2">Saved {saved} transactions</T>
          <T kind="sub">They are on Home now, sorted into categories. The PDF has been discarded.</T>
          <Btn kind="primary" label="Back to Home" onPress={() => router.back()} />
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
