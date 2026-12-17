import { ReactNode, useId, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { Text } from './text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import logos from '../data/logos.json';
import { shortBank } from '../lib/data';

// Colours from the stylesheet of www.nbrm.mk. Change them here and the whole app follows.
export const C = {
  navy: '#012452', blue: '#002F6A', mid: '#063880', deep: '#012452', sky: '#8FA6C8', pale: '#EBEFF5', bg: '#EBEFF5', card: '#FFFFFF',
  gold: '#D1AC66', ink: '#1A2342', soft: '#5B6680', line: '#E1E6EE', field: '#F3F6FA',
  green: '#14694E', greenBg: '#E6F3EC', amber: '#7A5000', amberBg: '#FBF3E2',
};
/** nbrm.mk style gradients, only for the top panels and the main entry points. */
export const G = { navy: ['#012452', '#063880'], light: ['#1D5BA6', '#4F8FD8'], gold: ['#B88E45', '#D9B878'] } as const;
/** The only three text sizes in the app. */
export const T = { title: 24, body: 16, small: 13 } as const;
export const R = { sm: 12, md: 16, pill: 999 };
const shadow = { boxShadow: '0 6px 20px rgba(1, 36, 82, 0.08)' } as ViewStyle;

// Line icons drawn for this app.
const ICONS = {
  home: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20',
  loan: 'M6 3h9l4 4v14H6zM15 3v4h4M9.5 17l5-6M9.8 11.4h.4M14.2 16.6h.4',
  deposit: 'M3 9l9-5 9 5zM5.5 11v6M9.8 11v6M14.2 11v6M18.5 11v6M3 20h18',
  calc: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.2h4.2M12 8v4.2l3 1.8',
  trend: 'M3 20h18M4 16l5-5 4 3 7-8M15 6h5v5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
  back: 'M15 5l-7 7 7 7', filter: 'M4 6h16M7 12h10M10 18h4', close: 'M6 6l12 12M18 6 6 18', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, color = C.blue, size = 24 }: { name: IconName; color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={ICONS[name]} stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
export const Arrow = ({ color = C.gold }: { color?: string }) => <Text style={{ color, fontSize: T.body, fontWeight: '700' }}>{'→'}</Text>;

/** A block filled with one of the nbrm gradients (diagonal). */
export function Gradient({ colors, style, children, radius = 0 }: { colors: readonly string[]; style?: ViewStyle; children?: ReactNode; radius?: number }) {
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">{colors.map((c, i) => <Stop key={i} offset={i / (colors.length - 1)} stopColor={c} />)}</LinearGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {children}
    </View>
  );
}

/**
 * Every screen: a navy gradient panel on top (title, optional back arrow, optional inputs),
 * then the content on the light background.
 */
export function Screen({ title, sub, panel, children, onBack, scroll = true }: { title: string; sub?: string; panel?: ReactNode; children: ReactNode; onBack?: () => void; scroll?: boolean }) {
  const top = useSafeAreaInsets().top;
  const head = (
    <Gradient colors={G.navy} style={{ paddingTop: top + 14, paddingHorizontal: 20, paddingBottom: 22, gap: 14, borderBottomLeftRadius: R.md, borderBottomRightRadius: R.md }} radius={0}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {onBack && <Pressable onPress={onBack} hitSlop={12} accessibilityRole="button" accessibilityLabel="Back"><Icon name="back" color="#fff" /></Pressable>}
        <Text style={{ flex: 1, color: '#fff', fontSize: T.title, lineHeight: 31, fontWeight: '700' }} accessibilityRole="header">{title}</Text>
      </View>
      {sub ? <Text style={{ color: '#C9D5EA', fontSize: T.small, lineHeight: 19 }}>{sub}</Text> : null}
      {panel}
    </Gradient>
  );
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {scroll
        ? <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">{head}<View style={{ padding: 16, gap: 16 }}>{children}</View></ScrollView>
        : <>{head}{children}</>}
    </View>
  );
}
/** Content area. Screen already scrolls, so this only spaces the blocks. */
export const Body = ({ children }: { children: ReactNode }) => <View style={{ gap: 16 }}>{children}</View>;
export const Card = ({ children, style, onPress }: { children: ReactNode; style?: ViewStyle; onPress?: () => void }) =>
  onPress ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.card, style, pressed && { opacity: 0.85 }]}>{children}</Pressable>
    : <View style={[s.card, style]}>{children}</View>;
/** 24 bold */
export const Big = ({ children, color = C.ink }: { children: ReactNode; color?: string }) => <Text style={{ color, fontSize: T.title, lineHeight: 31, fontWeight: '700' }}>{children}</Text>;
/** 16, for headings inside cards and sentences */
export const H = ({ children, style }: { children: ReactNode; style?: any }) => <Text style={[s.h, style]}>{children}</Text>;
/** 13, small grey labels */
export const P = ({ children, style }: { children: ReactNode; style?: any }) => <Text style={[s.p, style]}>{children}</Text>;
/** Small capital heading above a block, with the gold mark. */
export const Section = ({ children }: { children: ReactNode }) => (
  <View style={s.section}><View style={s.mark} /><Text accessibilityRole="header" style={s.sectionText}>{children}</Text></View>
);
/** Two choices as a pill switch. `dark` = on the navy panel. */
export function Segment<K extends string>({ options, value, onChange, dark }: { options: [K, string][]; value: K; onChange: (v: K) => void; dark?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: dark ? 'rgba(255,255,255,0.12)' : C.field, borderRadius: R.pill, padding: 4 }}>{options.map(([k, label]) => {
      const on = k === value;
      return (
        <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: on }}
          style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: R.pill, backgroundColor: on ? '#fff' : 'transparent' }}>
          <Text style={{ color: on ? C.navy : dark ? '#fff' : C.soft, fontSize: T.small, fontWeight: '700' }}>{label}</Text>
        </Pressable>
      );
    })}</View>
  );
}
export const Note = ({ children, warn }: { children: ReactNode; warn?: boolean }) => (
  <View style={{ backgroundColor: warn ? C.amberBg : C.field, borderRadius: R.sm, padding: 14 }}><Text style={{ color: warn ? C.amber : C.ink, fontSize: T.small, lineHeight: 19 }}>{children}</Text></View>
);
/** Pill button with an arrow, like nbrm.mk's "Кон порталот →". `ghost` = light pill. */
export const Button = ({ label, onPress, ghost, arrow = true }: { label: string; onPress: () => void; ghost?: boolean; arrow?: boolean }) => (
  <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.btn, ghost && { backgroundColor: '#fff', ...shadow }, pressed && { opacity: 0.85 }]}>
    <Text style={{ color: ghost ? C.navy : '#fff', fontSize: T.body, fontWeight: '600', textAlign: 'center', flexShrink: 1 }}>{label}</Text>
    {arrow && <Arrow color={ghost ? C.gold : C.gold} />}
  </Pressable>
);
/** Pill choice. `onRemove` adds a × to take an active filter off. `dark` = on the navy panel. */
export const Chip = ({ label, on, onPress, onRemove, dark }: { label: string; on?: boolean; onPress?: () => void; onRemove?: () => void; dark?: boolean }) => (
  <Pressable onPress={onRemove ?? onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}
    style={[s.chip, dark && { backgroundColor: 'rgba(255,255,255,0.14)' }, on && { backgroundColor: dark ? '#fff' : C.navy }]}>
    <Text style={{ color: on ? (dark ? C.navy : '#fff') : dark ? '#fff' : C.ink, fontSize: T.small, fontWeight: '600' }}>{label}{onRemove ? '  ×' : ''}</Text>
  </Pressable>
);
/** Label and value on one line. `help` adds a "?" that opens a short explanation. */
export function Row({ label, value, strong, help, last }: { label: string; value: string; strong?: boolean; help?: string; last?: boolean }) {
  const [open, setOpen] = useState(false);
  const line = (
    <View style={[s.row, last && { borderBottomWidth: 0 }]}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <Text style={[s.p, { flexShrink: 1 }]}>{label}</Text>
        {help && <View style={s.q}><Text style={{ color: C.blue, fontSize: 11, fontWeight: '700' }}>?</Text></View>}
      </View>
      <Text style={{ fontSize: T.body, fontWeight: strong ? '700' : '600', color: C.ink, textAlign: 'right', flexShrink: 1 }}>{value}</Text>
    </View>
  );
  if (!help) return line;
  return <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityHint={help}>{line}{open && <Note>{help}</Note>}</Pressable>;
}
/** A row that opens and closes its content ("Детали ▾"). */
export function Disclosure({ title, children, start = false, plain }: { title: string; children: ReactNode; start?: boolean; plain?: boolean }) {
  const [open, setOpen] = useState(start);
  return (
    <View style={plain ? { gap: 10 } : [s.card, { gap: 12 }]}>
      <Pressable onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={[s.h, { flex: 1 }]}>{title}</Text>
        <Text style={{ color: C.gold, fontSize: T.body, fontWeight: '700' }}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && children}
    </View>
  );
}
const LOGOS = logos as Record<string, string>;
/** The bank's logo from the official API, or its first letter. */
export const Badge = ({ bank, size = 44 }: { bank: string; size?: number }) => (
  <View style={[s.badge, { width: size, height: size }]}>
    {LOGOS[bank]
      ? <Image source={{ uri: `data:image/png;base64,${LOGOS[bank]}` }} style={{ width: size - 10, height: size - 10 }} resizeMode="contain" />
      : <Text style={{ color: C.blue, fontSize: T.body, fontWeight: '700' }}>{shortBank(bank).replace(/^Штедилн\S+\s+/, '')[0]}</Text>}
  </View>
);
/** Number input. `dark` = on the navy panel. */
export function NumberField({ label, value, onChange, suffix, decimals, dark }: { label: string; value: number; onChange: (n: number) => void; suffix?: string; decimals?: boolean; dark?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = decimals ? String(value).replace('.', ',') : Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text numberOfLines={1} style={{ color: dark ? '#C9D5EA' : C.soft, fontSize: T.small, fontWeight: '600' }}>{label}</Text>
      <View style={[s.field, dark && { backgroundColor: '#fff' }]}>
        <TextInput accessibilityLabel={label} value={draft ?? shown} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus
          onFocus={() => setDraft(shown)} onBlur={() => setDraft(null)}
          onChangeText={(t) => {
            const n = decimals ? Number(t.replace(',', '.')) : Number(t.replace(/\D/g, ''));
            setDraft(decimals ? t : n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
            if (Number.isFinite(n)) onChange(Math.min(n, decimals ? 100 : 1e9));
          }} style={s.input} />
        {suffix && <Text style={{ color: C.soft, fontSize: T.small, fontWeight: '600' }}>{suffix}</Text>}
      </View>
    </View>
  );
}
/** Slider colours for the navy panel and for white cards. */
export const sliderStyle = (dark?: boolean) => ({
  minimumTrackTintColor: C.gold, maximumTrackTintColor: dark ? 'rgba(255,255,255,0.3)' : C.line, thumbTintColor: dark ? '#fff' : C.navy, step: 1, style: { height: 40 },
});
const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: R.md, padding: 20, gap: 12, ...shadow },
  h: { color: C.ink, fontSize: T.body, lineHeight: 23, fontWeight: '600' }, p: { color: C.soft, fontSize: T.small, lineHeight: 19 },
  section: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  mark: { width: 3, height: 14, borderRadius: 2, backgroundColor: C.gold },
  sectionText: { color: C.navy, fontSize: T.small, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase', flexShrink: 1 },
  btn: { backgroundColor: C.navy, borderRadius: R.pill, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 12 },
  chip: { backgroundColor: C.field, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 36, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.pale },
  q: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.pale, alignItems: 'center', justifyContent: 'center' },
  badge: { borderRadius: R.sm, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...shadow },
  field: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.field, borderRadius: R.sm, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontSize: T.body, fontFamily: 'Montserrat-SemiBold', color: C.ink, height: 48 },
});
