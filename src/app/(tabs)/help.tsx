import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { HELP } from '../../lib/help';
import { useI18n } from '../../lib/i18n';
import { Accordion, Body, Button, C, Card, Footer, Label, R, Screen, SectionTitle, Segment } from '../../ui/kit';

type Group = 'terms' | 'how';
const L = { mk: 0, sq: 1, en: 2 } as const;

/** Help: plain explanations of the hard words, and how to use each screen. "Learn more" links open one item here. */
export default function Help() {
  const { t, lang } = useI18n(); const { item } = useLocalSearchParams<{ item?: string }>();
  const [group, setGroup] = useState<Group>('terms');
  const [open, setOpen] = useState<string | null>(null);
  const scroll = useRef<any>(null);
  const bodyY = useRef(0); const cardY = useRef(0); const itemY = useRef<Record<string, number>>({});
  const [target, setTarget] = useState<string | null>(null);

  // A "Learn more" link: switch to the right part, open the item, then scroll to it once it is laid out
  useEffect(() => {
    const found = HELP.find((h) => h.id === item);
    if (!found) return;
    setGroup(found.group); setOpen(found.id); setTarget(found.id);
    router.setParams({ item: '' });
  }, [item]);
  useEffect(() => {
    if (!target) return;
    const id = setTimeout(() => {
      const y = itemY.current[target];
      if (y != null) scroll.current?.scrollTo({ y: Math.max(0, bodyY.current + cardY.current + y - 12), animated: true });
      setTarget(null);
    }, 250);
    return () => clearTimeout(id);
  }, [target, group]);

  const i = L[lang];
  const items = HELP.filter((h) => h.group === group);
  return (
    <Screen title={t('tabHelp')} sub={t('helpSub')} scrollRef={scroll} onBodyY={(y) => { bodyY.current = y; }}>
      <Segment options={[['terms', t('helpTerms')], ['how', t('helpHow')]]} value={group} onChange={(g) => { setGroup(g); setOpen(null); }} />
      <View onLayout={(e) => { cardY.current = e.nativeEvent.layout.y; }}>
        <Card style={{ paddingVertical: 4, gap: 0 }}>
          {items.map((h, k) => (
            <View key={h.id} onLayout={(e) => { itemY.current[h.id] = e.nativeEvent.layout.y; }}>
              <Accordion title={h.title[i]} last={k === items.length - 1} open={open === h.id} onToggle={(o) => setOpen(o ? h.id : null)}>
                <Body>{h.text[i]}</Body>
                {h.extra && <Body>{h.extra[i]}</Body>}
                <View style={{ backgroundColor: C.muted, borderRadius: R.md, padding: 14, gap: 4 }}>
                  <Label style={{ fontWeight: '700' }}>{t('example')}</Label>
                  <Body>{h.example[i]}</Body>
                </View>
              </Accordion>
            </View>
          ))}
        </Card>
      </View>
      <SectionTitle>{t('wantDo')}</SectionTitle>
      <Button secondary label={t('goSearch')} onPress={() => router.navigate('/search')} />
      <Button secondary label={t('goCompare')} onPress={() => router.navigate('/compare')} />
      <Footer />
    </Screen>
  );
}
