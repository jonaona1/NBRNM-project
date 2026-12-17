import { ReactNode, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { shortBank } from '../lib/data';

// Navy, royal blue and gold measured from www.nbrm.mk. Change colours here and the whole app follows.
export const C = {
  blue: '#163979', deep: '#0A204A', hero: '#00234D', mid: '#284D7F', sky: '#6D86AE', pale: '#DFE6F1', bg: '#E9ECF0', card: '#FFFFFF', gold: '#D8A431', goldSoft: '#EBCB82',
  ink: '#1A2342', soft: '#4D5B75', line: '#D3DAE5', green: '#14694E', greenBg: '#E0F2EA', amber: '#7A5000', amberBg: '#FFF4CF', coral: '#A63A27',
};
const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z', loan: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h5', deposit: 'M4 9h16v11H4zM4 9l2-4h12l2 4M12 12v5M9.5 14.5h5',
  calc: 'M5 3h14v18H5zM8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01', compare: 'M12 4v16M7 20h10M4 8h16M4 8l-2 6h5zM20 8l-3 6h5z',
  car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2M7.5 14h.01M16.5 14h.01', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6', leaf: 'M5 19C5 10 11 5 20 4c0 9-4 15-12 15M5 21c1-5 4-8 8-10', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  up: 'M12 20V5M6 11l6-6 6 6', down: 'M12 4v15M6 13l6 6 6-6', equal: 'M5 9h14M5 15h14', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01', bars: 'M4 5h12M4 12h16M4 19h8',
  next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', filter: 'M4 6h16M7 12h10M10 18h4', close: 'M6 6l12 12M18 6 6 18', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, color = C.blue, size = 24 }: { name: IconName; color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={ICONS[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

export function Screen({ title, children, right, onBack }: { title: string; children: ReactNode; right?: ReactNode; onBack?: () => void }) {
  const top = useSafeAreaInsets().top;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[s.bar, { paddingTop: top + 10 }]}>
        {onBack && <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back"><Icon name="back" color="#fff" /></Pressable>}
        <Text style={s.barTitle} numberOfLines={1} accessibilityRole="header">{title}</Text>{right}
      </View>
      {children}
    </View>
  );
}
export const Body = ({ children }: { children: ReactNode }) => (
  <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
);
export const Card = ({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) =>
  onPress ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.card, style, pressed && { backgroundColor: C.pale }]}>{children}</Pressable>
    : <View style={[s.card, style]}>{children}</View>;
export const H = ({ children }: { children: ReactNode }) => <Text style={s.h}>{children}</Text>;
export const P = ({ children, style }: { children: ReactNode; style?: any }) => <Text style={[s.p, style]}>{children}</Text>;
export const Note = ({ children, warn }: { children: ReactNode; warn?: boolean }) => (
  <View style={{ backgroundColor: warn ? C.amberBg : C.pale, borderRadius: 12, padding: 12 }}><Text style={{ color: warn ? C.amber : C.deep, fontSize: 14, lineHeight: 20 }}>{children}</Text></View>
);
export const Button = ({ label, onPress, ghost }: { label: string; onPress: () => void; ghost?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.btn, ghost && s.ghost, pressed && { opacity: 0.8 }]}>
    <Text style={{ color: ghost ? C.deep : '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' }}>{label}</Text>
  </Pressable>
);
export const Chip = ({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[s.chip, on && { backgroundColor: C.blue, borderColor: C.blue }]}>
    <Text style={{ color: on ? '#fff' : C.deep, fontSize: 15, fontWeight: '600' }}>{label}</Text>
  </Pressable>
);
export const Tag = ({ label }: { label: string }) => <Text style={s.tag}>{label}</Text>;
export function Row({ label, value, strong, help }: { label: string; value: string; strong?: boolean; help?: string }) {
  const [open, setOpen] = useState(false);
  const line = <View style={s.row}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text style={[s.p, { flexShrink: 1 }]}>{label}</Text>{help && <View style={s.q}><Text style={{ color: C.blue, fontSize: 12, fontWeight: '800' }}>?</Text></View>}</View><Text style={{ fontSize: strong ? 19 : 16, fontWeight: '700', color: C.ink, textAlign: 'right', flexShrink: 1 }}>{value}</Text></View>;
  if (!help) return line;
  return <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityHint={help}>{line}{open && <Note>{help}</Note>}</Pressable>;
}
export const Badge = ({ bank }: { bank: string }) => {
  const n = shortBank(bank);
  return <View style={[s.badge, { backgroundColor: C.pale }]}><Text style={{ color: C.blue, fontSize: 17, fontWeight: '800' }}>{n.replace(/^Штедилн\S+\s+/, '')[0]}</Text></View>;
};
export function NumberField({ label, value, onChange, suffix, decimals }: { label: string; value: number; onChange: (n: number) => void; suffix?: string; decimals?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = decimals ? String(value).replace('.', ',') : Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={{ color: C.soft, fontSize: 14, fontWeight: '600' }}>{label}</Text>
      <View style={s.field}>
        <TextInput accessibilityLabel={label} value={draft ?? shown} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus
          onFocus={() => setDraft(shown)} onBlur={() => setDraft(null)}
          onChangeText={(t) => {
            const n = decimals ? Number(t.replace(',', '.')) : Number(t.replace(/\D/g, ''));
            setDraft(decimals ? t : n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
            if (Number.isFinite(n)) onChange(Math.min(n, decimals ? 100 : 1e9));
          }} style={s.input} />
        {suffix && <Text style={{ color: C.soft, fontSize: 15, fontWeight: '600' }}>{suffix}</Text>}
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  bar: { backgroundColor: C.deep, borderBottomWidth: 3, borderBottomColor: C.gold, paddingHorizontal: 16, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  barTitle: { color: '#fff', fontSize: 20, fontWeight: '700', flex: 1 },
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, gap: 10 },
  h: { color: C.ink, fontSize: 18, fontWeight: '700' }, p: { color: C.soft, fontSize: 15, lineHeight: 21 },
  btn: { backgroundColor: C.blue, borderRadius: 14, minHeight: 50, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12 },
  ghost: { backgroundColor: C.pale },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', borderRadius: 22, paddingHorizontal: 15, minHeight: 42, justifyContent: 'center' },
  tag: { backgroundColor: C.pale, color: C.deep, fontSize: 13, fontWeight: '600', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  q: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: C.sky, alignItems: 'center', justifyContent: 'center' },
  badge: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 18, fontFamily: 'Montserrat-Bold', color: C.ink, height: 50 },
});
