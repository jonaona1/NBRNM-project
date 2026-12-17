import { View } from 'react-native';
import { useI18n } from '../lib/i18n';
import type { Level } from '../lib/level';
import { C, Icon } from './kit';
import { Text } from './text';

export const LEVEL = {
  good: { ink: '#14694E', bar: '#2A9D74', bg: '#E0F2EA' }, mid: { ink: '#6E4E00', bar: '#F5CF4B', bg: '#FFF4CF' }, high: { ink: '#A63A27', bar: '#D2553F', bg: '#FBE7E2' },
} as const;
const WORD = { loan: { good: 'lvCheap', mid: 'lvTypical', high: 'lvDear' }, deposit: { good: 'lvMore', mid: 'lvTypical', high: 'lvLess' } } as const;
const ARROW = { loan: { good: 'down', mid: 'equal', high: 'up' }, deposit: { good: 'up', mid: 'equal', high: 'down' } } as const;

/** Colour, arrow and word together, so nobody has to rely on colour alone. */
export function LevelTag({ level, kind, plain }: { level: Level; kind: 'loan' | 'deposit'; plain?: boolean }) {
  const { t } = useI18n(); const l = LEVEL[level];
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start' }, !plain && { backgroundColor: l.bg, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 }]}>
      <Icon name={ARROW[kind][level]} color={l.ink} size={plain ? 19 : 15} /><Text style={{ color: l.ink, fontSize: plain ? 16 : 13, fontWeight: '700' }}>{t(WORD[kind][level])}</Text>
    </View>
  );
}
/** Scale from cheap to expensive with a marker. ratio = offer / typical. */
export function Scale({ ratio }: { ratio: number }) {
  const { t } = useI18n();
  const at = ratio < 0.95 ? ((Math.max(ratio, 0.75) - 0.75) / 0.2) * 33 : ratio <= 1.05 ? 33 + ((ratio - 0.95) / 0.1) * 34 : 67 + ((Math.min(ratio, 1.5) - 1.05) / 0.45) * 33;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ height: 26, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 2, borderRadius: 7, overflow: 'hidden' }}>{(['good', 'mid', 'high'] as const).map((k) => <View key={k} style={{ flex: 1, height: 13, backgroundColor: LEVEL[k].bar }} />)}</View>
        <View style={{ position: 'absolute', left: `${Math.min(Math.max(at, 4), 96)}%`, marginLeft: -13, width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 6, borderColor: C.deep }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>{(['lvCheap', 'lvTypical', 'lvDear'] as const).map((k) => <Text key={k} style={{ fontSize: 13, color: C.soft }}>{t(k)}</Text>)}</View>
    </View>
  );
}
