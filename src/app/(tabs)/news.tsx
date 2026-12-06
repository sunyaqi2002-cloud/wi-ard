import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { Col, Cols, Screen } from '@/components/Screen';
import { Chip, Glass, Pills, Row, T } from '@/components/ui';
import { GLOSSARY, STORIES, type Story } from '@/data/news';
import { useStore } from '@/state/store';
import { C, F } from '@/theme';

const TAG_COL: Record<string, string> = { Rates: '#9CCEFF', 'Tech & prices': '#D8D0FF', Housing: '#7FE0D2', Markets: '#FFD27A' };

export default function News() {
  const s = useStore();
  const [f, setF] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [gl, setGl] = useState<Record<string, boolean>>({});

  const hasStocks = s.holdings.some((h) => h.type === 'Stock' || h.type === 'ETF');
  const chipNames = s.holdings.filter((h) => ['NVDA', 'AAPL'].includes(h.symbol)).map((h) => h.name);
  const relevance = (st: Story) =>
    st.relevantIf === 'stocks' && hasStocks ? 'you hold stocks and funds' : st.relevantIf === 'chips' && chipNames.length ? `you hold ${chipNames.join(' and ')}` : null;

  const savedN = STORIES.filter((x) => s.savedNews[x.id]).length;
  const list = STORIES.filter((x) => (f === 'All' || x.tag === f) && (!savedOnly || s.savedNews[x.id]));
  const tags = ['All', 'Rates', 'Tech & prices', 'Housing', 'Markets'];

  return (
    <Screen>
      <View style={{ gap: 8 }}>
        <T kind="h1">What’s happening, and why it matters to you</T>
        <T kind="sub">Money news, minus the jargon. Every story ends with what it means for your wallet and links to the original. Stories here are samples to show the layout.</T>
      </View>
      <Row style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Pills options={tags} value={f} onChange={setF} />
        <Pressable onPress={() => setSavedOnly(!savedOnly)} accessibilityState={{ selected: savedOnly }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 14, borderRadius: 99, borderWidth: 1, borderColor: savedOnly ? 'rgba(196,184,255,0.45)' : 'rgba(255,255,255,0.12)', backgroundColor: savedOnly ? 'rgba(165,148,255,0.2)' : 'rgba(255,255,255,0.05)' }}>
          <Icon name="bookmark" size={14} fill={savedOnly ? C.text : 'none'} />
          <T kind="bold" style={{ fontSize: 13 }}>
            Saved ({savedN})
          </T>
        </Pressable>
      </Row>
      <Cols>
        <Col grow={2} basis={480}>
          {list.length === 0 && (
            <Glass>
              <T kind="sub">Nothing saved yet. Tap the bookmark on any story to keep it here.</T>
            </Glass>
          )}
          {list.map((st) => (
            <StoryCard key={st.id} st={st} rel={relevance(st)} />
          ))}
        </Col>
        <Col>
          <Glass>
            <T kind="h2">Jargon buster</T>
            <T kind="small">Tap a word to see what it means.</T>
            {GLOSSARY.map(([w, d]) => {
              const o = !!gl[w];
              return (
                <Pressable key={w} onPress={() => setGl({ ...gl, [w]: !o })} accessibilityState={{ expanded: o }} style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: o ? 'rgba(196,184,255,0.3)' : 'rgba(255,255,255,0.07)', backgroundColor: o ? 'rgba(165,148,255,0.1)' : 'rgba(255,255,255,0.03)', gap: 6 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T kind="bold">{w}</T>
                    <Icon name="down" size={16} rotate={o ? 180 : 0} />
                  </Row>
                  {o && <T style={{ color: C.soft, fontSize: 14 }}>{d}</T>}
                </Pressable>
              );
            })}
          </Glass>
        </Col>
      </Cols>
    </Screen>
  );
}

function StoryCard({ st, rel }: { st: Story; rel: string | null }) {
  const s = useStore();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const saved = !!s.savedNews[st.id];
  const v = s.votes[st.id];
  const impCol = st.impact.startsWith('High') ? C.orange : st.impact.startsWith('Medium') ? C.gold : C.blue;
  return (
    <Glass>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Row style={{ flexWrap: 'wrap', flex: 1 }}>
          <Chip label={st.tag} color={TAG_COL[st.tag]} />
          <T kind="small">
            {st.source} · {st.when}
          </T>
          <Row gap={4}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: impCol }} />
            <T kind="small">{st.impact}</T>
          </Row>
          {rel && <Chip label={`Relevant to you: ${rel}`} color="#E2DBFF" bg="rgba(165,148,255,0.16)" border="rgba(196,184,255,0.3)" />}
        </Row>
        <Pressable accessibilityLabel={saved ? 'Remove from saved' : 'Save story'} onPress={() => s.toggleSavedNews(st.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' }}>
          <Icon name="bookmark" size={18} color={saved ? C.violetHi : C.sub} fill={saved ? C.violetHi : 'none'} />
        </Pressable>
      </Row>
      <T kind="h2" style={{ fontSize: 22, lineHeight: 28 }}>
        {st.title}
      </T>
      <T style={{ color: C.soft }}>{st.summary}</T>
      <T kind="small" style={{ fontFamily: F.bold, letterSpacing: 0.8 }}>
        HOW IT REACHES YOU
      </T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {st.chain.map((c, i) => (
          <Row key={c} gap={6} style={{ paddingVertical: 5, paddingLeft: 5, paddingRight: 12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)' }}>
            <View style={{ width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(165,148,255,0.25)' }}>
              <Text style={{ color: '#E2DBFF', fontSize: 11, fontFamily: F.heavy }}>{i + 1}</Text>
            </View>
            <T style={{ fontSize: 13, fontFamily: F.semi }}>{c}</T>
          </Row>
        ))}
      </View>
      <Glass tone="violet" pad={16}>
        <Row>
          <Icon name="spark" size={16} color="#E2DBFF" />
          <T kind="small" style={{ color: '#E2DBFF', fontFamily: F.heavy, letterSpacing: 0.8 }}>
            WHAT THIS MEANS FOR YOU
          </T>
        </Row>
        <T style={{ fontSize: 16, lineHeight: 24 }}>{st.you}</T>
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.22)' }}>
          <T style={{ fontSize: 14, color: C.softer }}>
            <Text style={{ fontFamily: F.bold, color: '#FFFFFF' }}>Try this: </Text>
            {st.act}
          </T>
        </View>
      </Glass>
      <Row style={{ flexWrap: 'wrap' }}>
        <T kind="label">Words in this story:</T>
        {st.terms.map(([w]) => (
          <Pressable key={w} onPress={() => setOpen({ ...open, [w]: !open[w] })} style={{ minHeight: 34, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 99, borderWidth: 1, borderStyle: 'dashed', borderColor: open[w] ? C.violet : 'rgba(196,184,255,0.35)', backgroundColor: open[w] ? 'rgba(165,148,255,0.14)' : 'transparent' }}>
            <T kind="bold" style={{ fontSize: 13 }}>
              {w}?
            </T>
          </Pressable>
        ))}
      </Row>
      {st.terms
        .filter(([w]) => open[w])
        .map(([w, d]) => (
          <View key={w} style={{ padding: 12, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: C.line }}>
            <T style={{ fontSize: 14, color: C.softer }}>
              <Text style={{ fontFamily: F.bold, color: '#FFFFFF' }}>{w}: </Text>
              {d}
            </T>
          </View>
        ))}
      <Row style={{ flexWrap: 'wrap', justifyContent: 'space-between', borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.07)', paddingTop: 12 }}>
        <Pressable onPress={() => Linking.openURL(st.url)}>
          <T kind="bold" style={{ color: C.violetHi, fontSize: 14 }}>
            Read the original at {st.source} ›
          </T>
        </Pressable>
        <Row gap={6}>
          <T kind="small">{v === 'up' ? 'Thanks!' : v === 'down' ? 'We will make it simpler.' : 'Was this clear?'}</T>
          {(['up', 'down'] as const).map((k) => (
            <Pressable key={k} accessibilityLabel={k === 'up' ? 'Clear' : 'Still confusing'} accessibilityState={{ selected: v === k }} onPress={() => s.vote(st.id, k)} style={{ width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: v === k ? (k === 'up' ? C.blueText : C.orangeText) : 'rgba(255,255,255,0.04)' }}>
              <Icon name="thumb" size={16} color={v === k ? C.ink : C.sub} rotate={k === 'down' ? 180 : 0} />
            </Pressable>
          ))}
        </Row>
      </Row>
    </Glass>
  );
}
