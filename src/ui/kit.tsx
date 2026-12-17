import { ReactNode, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import logos from '../data/logos.json';
import { shortBank } from '../lib/data';

// Colours taken from the stylesheet of www.nbrm.mk. Change them here and the whole app follows.
export const C = {
  blue: '#002F6A', deep: '#012452', hero: '#012452', mid: '#063880', sky: '#6D86AE', pale: '#EBEFF5', bg: '#EBEFF5', card: '#FFFFFF', gold: '#D1AC66', goldSoft: '#D1AC66',
  ink: '#1A2342', soft: '#555F78', line: '#D5DCE7', green: '#14694E', greenBg: '#EAF4EF', amber: '#7A5000', amberBg: '#FBF5E6', coral: '#A63A27',
};
/** Corner radius. Small on purpose: this is a public institution's app. */
export const R = { sm: 4, md: 6 };
// Line icons drawn for this app, in the style of sporedi.nbrm.mk (document and bank with a percent).
const ICONS = {
  home: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20',
  loan: 'M6 3h9l4 4v14H6zM15 3v4h4M9.5 17l5-6M9.8 11.4h.4M14.2 16.6h.4',
  deposit: 'M3 9l9-5 9 5zM5.5 11v6M9.8 11v6M14.2 11v6M18.5 11v6M3 20h18',
  offers: 'M5 4h14v16H5zM8 8.5h8M8 12h8M8 15.5h5',
  calc: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.2h4.2M12 8v4.2l3 1.8',
  compare: 'M12 4v16M7 20h10M4 7h16M4 7l-2 6h5zM20 7l-3 6h5z',
  bars: 'M3 20h18M6 20v-8h3v8M11 20V8h3v12M16 20V4h3v16',
  trend: 'M3 20h18M4 16l5-5 4 3 7-8M15 6h5v5',
  car: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2M7.5 14h.01M16.5 14h.01', person: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6', leaf: 'M5 19C5 10 11 5 20 4c0 9-4 15-12 15M5 21c1-5 4-8 8-10', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  up: 'M12 20V5M6 11l6-6 6 6', down: 'M12 4v15M6 13l6 6 6-6', equal: 'M5 9h14M5 15h14', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
  next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', filter: 'M4 6h16M7 12h10M10 18h4', close: 'M6 6l12 12M18 6 6 18', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, color = C.blue, size = 24 }: { name: IconName; color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={ICONS[name]} stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="miter" /></Svg>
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
/** Small capital heading above a block, with the gold mark used across the app. */
export const Section = ({ children }: { children: ReactNode }) => (
  <View style={s.section}><View style={s.mark} /><Text accessibilityRole="header" style={s.sectionText}>{children}</Text></View>
);
/** Two or three choices shown as underlined tabs. */
export function Segment<T extends string>({ options, value, onChange }: { options: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={s.segment}>{options.map(([k, label]) => (
      <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: k === value }} style={[s.segmentItem, k === value && { borderBottomColor: C.gold }]}>
        <Text style={{ color: k === value ? C.blue : C.soft, fontSize: 14, fontWeight: '600' }}>{label}</Text>
      </Pressable>))}
    </View>
  );
}
export const Note = ({ children, warn }: { children: ReactNode; warn?: boolean }) => (
  <View style={{ backgroundColor: warn ? C.amberBg : '#fff', borderLeftWidth: 3, borderLeftColor: warn ? C.gold : C.blue, padding: 12 }}><Text style={{ color: warn ? C.amber : C.ink, fontSize: 13, lineHeight: 19 }}>{children}</Text></View>
);
export const Button = ({ label, onPress, ghost }: { label: string; onPress: () => void; ghost?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.btn, ghost && s.ghost, pressed && { opacity: 0.8 }]}>
    <Text style={{ color: ghost ? C.blue : '#fff', fontSize: 14, fontWeight: '600', textAlign: 'center' }}>{label}</Text>
  </Pressable>
);
export const Chip = ({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }} style={[s.chip, on && { backgroundColor: C.blue, borderColor: C.blue }]}>
    <Text style={{ color: on ? '#fff' : C.ink, fontSize: 13, fontWeight: on ? '600' : '500' }}>{label}</Text>
  </Pressable>
);
export function Row({ label, value, strong, help }: { label: string; value: string; strong?: boolean; help?: string }) {
  const [open, setOpen] = useState(false);
  const line = <View style={s.row}><View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}><Text style={[s.p, { flexShrink: 1 }]}>{label}</Text>{help && <View style={s.q}><Text style={{ color: C.blue, fontSize: 11, fontWeight: '600' }}>?</Text></View>}</View><Text style={{ fontSize: strong ? 17 : 14, fontWeight: '600', color: C.ink, textAlign: 'right', flexShrink: 1 }}>{value}</Text></View>;
  if (!help) return line;
  return <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityHint={help}>{line}{open && <Note>{help}</Note>}</Pressable>;
}
const LOGOS = logos as Record<string, string>;
/** The bank's logo from the official API, or its first letter. */
export const Badge = ({ bank }: { bank: string }) => (
  <View style={s.badge}>
    {LOGOS[bank]
      ? <Image source={{ uri: `data:image/png;base64,${LOGOS[bank]}` }} style={{ width: 34, height: 34 }} resizeMode="contain" />
      : <Text style={{ color: C.blue, fontSize: 16, fontWeight: '700' }}>{shortBank(bank).replace(/^Штедилн\S+\s+/, '')[0]}</Text>}
  </View>
);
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
  bar: { backgroundColor: C.deep, borderBottomWidth: 2, borderBottomColor: C.gold, paddingHorizontal: 16, paddingBottom: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  barTitle: { color: '#fff', fontSize: 17, fontWeight: '600', flex: 1 },
  card: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: 16, gap: 10 },
  h: { color: C.ink, fontSize: 15, lineHeight: 20, fontWeight: '600' }, p: { color: C.soft, fontSize: 13, lineHeight: 19 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  mark: { width: 3, height: 14, backgroundColor: C.gold },
  sectionText: { color: C.ink, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', flexShrink: 1 },
  segment: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderColor: C.line },
  segmentItem: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  btn: { backgroundColor: C.blue, borderRadius: R.sm, minHeight: 46, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 11 },
  ghost: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.blue },
  chip: { borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', borderRadius: R.sm, paddingHorizontal: 13, minHeight: 36, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: C.pale },
  q: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: C.sky, alignItems: 'center', justifyContent: 'center' },
  badge: { width: 42, height: 42, borderRadius: R.sm, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  field: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: R.sm, paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, fontSize: 16, fontFamily: 'Montserrat-SemiBold', color: C.ink, height: 46 },
});
