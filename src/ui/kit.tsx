import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ReactNode, RefObject, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, ScrollView, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import logos from '../data/logos.json';
import { day, shortBank, useData } from '../lib/data';
import { useI18n } from '../lib/i18n';
import { Text } from './text';

/*
 * The design system, in the style of www.nbrm.mk. Every screen is built only from what is in this file.
 * Rule: no grey text anywhere. Less important text is smaller, never lighter.
 */
export const C = {
  // Navy, from nbrm.mk: headings rgb(1,36,82), panels rgb(0,47,106), the "Go to the portal" pill rgb(4,56,123)
  navy900: '#012452', navy800: '#012452', navy700: '#002F6A', navy600: '#04387B', blue500: '#1E6EDF',
  // Gold: the site's gold hairline rgb(209,172,102) and its arrows and check marks rgb(206,185,50)
  gold: '#D1AC66', goldArrow: '#CEB932', goldDark: '#AD9D68',
  // Body text rgb(26,35,66). Page: the site's panel background (white under 17% of rgb(48,84,137))
  ink: '#1A2342', bg: '#DCE2EB', surface: '#FFFFFF', muted: '#EBEFF5',
  // Thin lines and tile borders: the nbrm.mk gold hairline rgb(209,172,102), as in version C
  line: '#D1AC66',
  success: '#157A55', successBg: '#E7F4EE', warn: '#8A5A00', warnBg: '#FBF3E2',
  /** Text on navy */
  white: '#FFFFFF', white85: '#FFFFFF',
  /** Translucent pill on navy panels (Exchange rates chips): white at 8% */
  pill: 'rgba(255,255,255,0.08)', divider: 'rgba(255,255,255,0.24)',
};
export const G = {
  // The navy from version C (the one Esra chose): headers #0A1F44 to #063880, panels and the main card solid #012452
  hero: ['#0A1F44', '#063880'] as const,
  panel: ['#012452', '#012452'] as const,
  // The five topic cards, in the site's order: navy, blue, light blue, gold, light gold
  cardNavy: ['#012452', '#012452'] as const,
  blue: ['#5DA0FF', '#1552A9'] as const,
  cardLightBlue: ['#EDF4FF', '#91B3E6'] as const,
  gold: ['#E3DBAD', '#AD9D68'] as const,
  cardGoldLight: ['#C0B89B', '#EEEADE'] as const,
  // "Changes in the key interest rate" box: rgba(230,230,218) from 80% to 20% on white
  beige: ['#EBEBE1', '#FAFAF8'] as const,
};
// Sizes from nbrm.mk: h2 22.4/26.9 600, card title 16/19.5 600, body 16/24, small 14/20.3, chip 16 700
export const F = { display: 26, h1: 22, h2: 16, body: 16, label: 14, number: 28 } as const;
// Radius from nbrm.mk: panels and cards 12, the beige box 6, big containers 20, pills 9999
export const R = { sm: 6, md: 12, lg: 12, xl: 20, pill: 999 } as const;
export const SP = { side: 20, gap: 16 } as const;
// nbrm.mk cards have no shadow: white on the blue-grey page is enough
export const shadow: ViewStyle = {};

export const ts = StyleSheet.create({
  display: { color: C.white, fontSize: F.display, lineHeight: 32, fontWeight: '700', letterSpacing: 0.3, textTransform: 'uppercase' },
  h1: { color: C.navy900, fontSize: F.h1, lineHeight: 27, fontWeight: '600' },
  h2: { color: C.navy900, fontSize: F.h2, lineHeight: 20, fontWeight: '600' },
  body: { color: C.ink, fontSize: F.body, lineHeight: 24 },
  label: { color: C.navy900, fontSize: F.label, lineHeight: 20, fontWeight: '500' },
  number: { color: C.navy700, fontSize: F.number, lineHeight: 34, fontWeight: '700' },
});

// Line icons drawn for this app, stroke 1.8.
const ICONS = {
  home: 'M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5.5h4V20',
  loan: 'M6 3h9l4 4v14H6zM15 3v4h4M9.5 17l5-6M9.8 11.4h.4M14.2 16.6h.4',
  deposit: 'M3 9l9-5 9 5zM5.5 11v6M9.8 11v6M14.2 11v6M18.5 11v6M3 20h18',
  calc: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.2h4.2M12 8v4.2l3 1.8',
  reset: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.2h4.2',
  trend: 'M3 20h18M4 16l5-5 4 3 7-8M15 6h5v5',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8h.01',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
  bars: 'M4 20h16M6.5 20v-6M12 20V5M17.5 20v-9',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  up: 'M4 16l5-5 4 3 7-8M15 6h5v5',
  person: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20c.8-3.8 3.8-5.5 7.5-5.5s6.7 1.7 7.5 5.5',
  wallet: 'M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18zM4 7.5l11.5-3v3M16 13.5h.01',
  car: 'M4 16.5V12l2-5.5h12l2 5.5v4.5zM4 12h16M6.5 16.5V19M17.5 16.5V19M7.5 14.2h.01M16.5 14.2h.01',
  back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5l4.5 4.5L19 7.5',
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name, color = C.navy700, size = 24 }: { name: IconName; color?: string; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={ICONS[name]} stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></Svg>
);

/** A diagonal gradient block. */
export const Gradient = ({ colors, style, children, start = { x: 0, y: 0 }, end = { x: 1, y: 1 } }: { colors: readonly [string, string, ...string[]]; style?: ViewStyle | ViewStyle[]; children?: ReactNode; start?: { x: number; y: number }; end?: { x: number; y: number } }) => (
  <LinearGradient colors={colors} start={start} end={end} style={style}>{children}</LinearGradient>
);

/** Navy block on top of every screen: back button, title, one line under it. */
export function ScreenHeader({ title, sub, onBack, children }: { title: string; sub?: string; onBack?: () => void; children?: ReactNode }) {
  const top = useSafeAreaInsets().top; const { t } = useI18n();
  return (
    <Gradient colors={G.hero} style={{ paddingTop: top + (onBack ? 6 : 16), paddingHorizontal: SP.side, paddingBottom: 24, gap: 6, borderBottomLeftRadius: R.lg, borderBottomRightRadius: R.lg }}>
      {onBack && <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button" accessibilityLabel={t('back')} style={s.backBtn}>
        <Icon name="back" color={C.white} size={22} /><Text style={{ color: C.white, fontSize: F.body, fontWeight: '600' }}>{t('back')}</Text>
      </Pressable>}
      <Text style={[ts.h1, { color: C.white }]} accessibilityRole="header">{title}</Text>
      {sub ? <Text style={[ts.body, { color: C.white85 }]}>{sub}</Text> : null}
      {children}
    </Gradient>
  );
}

/** Header plus scrolling content with the standard spacing. */
export function Screen({ title, sub, onBack, children, scrollRef, onBodyY }: { title: string; sub?: string; onBack?: () => void; children: ReactNode; scrollRef?: RefObject<any>; onBodyY?: (y: number) => void }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <ScreenHeader title={title} sub={sub} onBack={onBack} />
        <View style={{ padding: SP.side, gap: SP.gap }} onLayout={onBodyY && ((e) => onBodyY(e.nativeEvent.layout.y))}>{children}</View>
      </ScrollView>
    </View>
  );
}

export const Card = ({ children, style, onPress }: { children: ReactNode; style?: ViewStyle | ViewStyle[]; onPress?: () => void }) =>
  onPress ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.card, style, pressed && { opacity: 0.9 }]}>{children}</Pressable>
    : <View style={[s.card, style]}>{children}</View>;

export const H1 = ({ children, style }: { children: ReactNode; style?: any }) => <Text style={[ts.h1, style]} accessibilityRole="header">{children}</Text>;
export const H2 = ({ children, style }: { children: ReactNode; style?: any }) => <Text style={[ts.h2, style]}>{children}</Text>;
export const Body = ({ children, style }: { children: ReactNode; style?: any }) => <Text style={[ts.body, style]}>{children}</Text>;
export const Label = ({ children, style, numberOfLines }: { children: ReactNode; style?: any; numberOfLines?: number }) => <Text style={[ts.label, style]} numberOfLines={numberOfLines}>{children}</Text>;

/** Section title with the small gold bar, like nbrm.mk. */
export const SectionTitle = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 }}>
    <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: C.gold }} />
    <H1 style={{ flex: 1 }}>{children}</H1>
  </View>
);

/** First line regular, second line bold. */
export const TwoWeightTitle = ({ first, second, color = C.ink, size = F.h1 }: { first: string; second: string; color?: string; size?: number }) => (
  <View>
    <Text style={{ color, fontSize: size, lineHeight: size + 6, fontWeight: '400' }}>{first}</Text>
    <Text style={{ color, fontSize: size, lineHeight: size + 6, fontWeight: '700' }}>{second}</Text>
  </View>
);

/** White circle with a gold arrow, the nbrm.mk "open" button. */
export const ArrowCircle = ({ size = 36 }: { size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
    <Text style={{ color: C.goldArrow, fontSize: 18, fontWeight: '700' }}>{'↗'}</Text>
  </View>
);

/** Gradient entry card: two-weight title, short text, arrow bottom-right. */
export const GradientCard = ({ colors, first, second, text, onPress, dark }: { colors: readonly [string, string]; first: string; second: string; text?: string; onPress: () => void; dark?: boolean }) => {
  const ink = dark ? C.navy800 : C.white;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${first} ${second}`} style={({ pressed }) => [{ flex: 1, borderRadius: R.lg, ...shadow }, pressed && { opacity: 0.9 }]}>
      <Gradient colors={colors} style={{ borderRadius: R.lg, padding: 18, minHeight: 150, justifyContent: 'space-between', gap: 12 }}>
        <TwoWeightTitle first={first} second={second} color={ink} size={F.h2} />
        {text ? <Text style={[ts.label, { color: ink }]}>{text}</Text> : null}
        <View style={{ alignItems: 'flex-end' }}><ArrowCircle /></View>
      </Gradient>
    </Pressable>
  );
};

/** Primary: the nbrm.mk navy pill ("Go to the portal") with a thin gold rim and a gold arrow. Secondary: the beige box with a gold arrow. */
export const Button = ({ label, onPress, secondary, arrow = '→', small }: { label: string; onPress: () => void; secondary?: boolean; arrow?: '→' | '↗' | null; small?: boolean }) => {
  const text = <Text style={{ color: secondary ? C.ink : C.muted, fontSize: F.body, lineHeight: 19, fontWeight: '600', textAlign: secondary ? 'left' : 'center', flexShrink: 1 }}>{label}</Text>;
  const arr = arrow && <Text style={{ color: C.goldArrow, fontSize: 18, fontWeight: '700' }}>{arrow}</Text>;
  if (secondary) return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [{ borderRadius: R.sm }, pressed && { opacity: 0.85 }]}>
      <Gradient colors={G.beige} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={small ? [s.btnBeige, { minHeight: 44 }] : s.btnBeige}>{text}{arr}</Gradient>
    </Pressable>
  );
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.btn, small && { minHeight: 44, paddingHorizontal: 18 }, pressed && { opacity: 0.85 }]}>{text}{arr}</Pressable>
  );
};

/** Blue underlined link. */
export const LinkText = ({ label, onPress, arrow = '→' }: { label: string; onPress: () => void; arrow?: string | null }) => (
  <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10} style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' }}>
    <Text style={{ color: C.blue500, fontSize: 15, lineHeight: 22, fontWeight: '600', textDecorationLine: 'underline' }}>{label}{arrow ? ` ${arrow}` : ''}</Text>
  </Pressable>
);
/** Opens the Help tab at one item. */
export const openHelp = (item: string) => router.navigate({ pathname: '/help', params: { item } });
export const LearnMore = ({ id, label }: { id: string; label?: string }) => {
  const { t } = useI18n();
  // A small pill with an info icon, so it reads as a button and not as part of the sentence
  return (
    <Pressable onPress={() => openHelp(id)} accessibilityRole="link" hitSlop={8}
      style={({ pressed }) => [{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingLeft: 8, paddingRight: 12, borderRadius: R.pill, backgroundColor: C.muted, borderWidth: 1, borderColor: C.gold }, pressed && { opacity: 0.7 }]}>
      <Icon name="info" size={16} color={C.navy700} />
      <Text style={{ color: C.navy700, fontSize: 13, lineHeight: 16, fontWeight: '600' }}>{label ?? t('learnMore')}</Text>
    </Pressable>
  );
};

/** Bottom sheet. */
export function Sheet({ visible, onClose, title, children, footer }: { visible: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const bottom = useSafeAreaInsets().bottom;
  // The background fades in while only the sheet itself slides up
  const y = useRef(new Animated.Value(320)).current;
  useEffect(() => {
    if (!visible) return;
    y.setValue(320);
    Animated.timing(y, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [visible]);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,31,68,0.45)' }]} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View style={{ backgroundColor: C.surface, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg, maxHeight: '85%', paddingBottom: bottom + 12, transform: [{ translateY: y }] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: SP.side, paddingTop: 20, paddingBottom: 12, gap: 12 }}>
            <H2 style={{ flex: 1 }}>{title}</H2>
            <Pressable onPress={onClose} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close" style={s.closeBtn}><Icon name="close" size={20} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: SP.side, paddingBottom: 12 }}>{children}</ScrollView>
          {footer ? <View style={{ paddingHorizontal: SP.side, paddingTop: 8 }}>{footer}</View> : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

export type Option<K extends string = string> = { value: K; label: string; hint?: string };
/** One option line in a sheet: label, optional explanation, check mark when selected. */
export const OptionRow = ({ label, hint, on, onPress, last, left }: { label: string; hint?: string; on?: boolean; onPress: () => void; last?: boolean; left?: ReactNode }) => (
  <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: !!on }} style={[s.option, last && { borderBottomWidth: 0 }]}>
    {left}
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={[ts.body, { fontWeight: on ? '700' : '500' }]}>{label}</Text>
      {hint ? <Text style={[ts.label, { color: C.ink, fontWeight: '400' }]}>{hint}</Text> : null}
    </View>
    <View style={[s.radio, on && { backgroundColor: C.navy700, borderColor: C.gold }]}>{on && <Icon name="check" size={16} color={C.goldArrow} />}</View>
  </Pressable>
);

/** Dropdown field: label above, value and ▾, opens a sheet of options. */
export function Select<K extends string>({ label, value, options, onChange, learn, learnLabel }: { label: string; value: K; options: Option<K>[]; onChange: (v: K) => void; learn?: string; learnLabel?: string }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <Pressable onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={`${label}: ${current?.label ?? ''}`} style={[s.field, { justifyContent: 'space-between' }]}>
        <Text style={[ts.body, { fontWeight: '500', flex: 1 }]} numberOfLines={1}>{current?.label ?? ''}</Text>
        <Text style={{ color: C.navy700, fontSize: F.body, fontWeight: '700' }}>{'▾'}</Text>
      </Pressable>
      {learn && <LearnMore id={learn} label={learnLabel} />}
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map((o, i) => <OptionRow key={o.value} label={o.label} hint={o.hint} on={o.value === value} last={i === options.length - 1} onPress={() => { onChange(o.value); setOpen(false); }} />)}
      </Sheet>
    </View>
  );
}

/** Two or three choices; the chosen one is a white pill. */
export function Segment<K extends string>({ options, value, onChange }: { options: [K, string][]; value: K; onChange: (v: K) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: C.muted, borderRadius: R.pill, padding: 4 }} accessibilityRole="tablist">{options.map(([k, label]) => {
      const on = k === value;
      return (
        <Pressable key={k} onPress={() => onChange(k)} accessibilityRole="tab" accessibilityState={{ selected: on }}
          style={[{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: R.pill, paddingHorizontal: 8 }, on && { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.gold }]}>
          <Text style={{ color: C.navy700, fontSize: F.label, fontWeight: on ? '700' : '500', textAlign: 'center' }}>{label}</Text>
        </Pressable>
      );
    })}</View>
  );
}

/** A short explanation in a sheet, from a "?" next to a label. */
export function HelpDot({ title, text, learn }: { title: string; text: string; learn?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel={`? ${title}`} style={s.q}>
        <Text style={{ color: C.navy700, fontSize: 12, fontWeight: '700' }}>?</Text>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={title}>
        <View style={{ gap: 12, paddingBottom: 8 }}><Body>{text}</Body>{learn && <LearnMore id={learn} />}</View>
      </Sheet>
    </>
  );
}

export type TableRow = { label: string; value: string; help?: { text: string; learn?: string }; highlight?: boolean; bold?: boolean };
/** Label left, value right, thin lines between rows. */
export const DataTable = ({ rows }: { rows: TableRow[] }) => (
  <View>{rows.map((r, i) => (
    <View key={r.label} style={[s.row, i === rows.length - 1 && { borderBottomWidth: 0 }, r.highlight && { backgroundColor: C.successBg, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: R.sm }]}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={[ts.label, { flexShrink: 1 }]}>{r.label}</Text>
        {r.help && <HelpDot title={r.label} text={r.help.text} learn={r.help.learn} />}
      </View>
      <Text style={[ts.body, { fontWeight: r.bold ? '700' : '600', textAlign: 'right', flexShrink: 1 }]}>{r.value}</Text>
    </View>
  ))}</View>
);

/** Label above a value. */
export const KeyStat = ({ label, value, big, color = C.navy700 }: { label: string; value: string; big?: boolean; color?: string }) => (
  <View style={{ flex: 1, gap: 4 }}>
    <Label>{label}</Label>
    <Text style={big ? [ts.number, { color }] : [ts.h2, { color, fontWeight: '700' }]}>{value}</Text>
  </View>
);

/** Only for real warnings. */
export const InfoBanner = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 10, backgroundColor: C.warnBg, borderRadius: R.md, padding: 14 }} accessibilityRole="alert">
    <Icon name="info" size={20} color={C.warn} />
    <Text style={[ts.body, { color: C.warn, flex: 1, fontSize: 14, lineHeight: 20 }]}>{children}</Text>
  </View>
);

/** Title row with ▾ that opens its content. Controlled when `open` is given. */
export function Accordion({ title, children, start = false, open, onToggle, card, last }: { title: string; children: ReactNode; start?: boolean; open?: boolean; onToggle?: (o: boolean) => void; card?: boolean; last?: boolean }) {
  const [own, setOwn] = useState(start);
  const isOpen = open ?? own;
  const toggle = () => { onToggle?.(!isOpen); if (open === undefined) setOwn(!isOpen); };
  const inner = (
    <>
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityState={{ expanded: isOpen }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 }}>
        <H2 style={{ flex: 1 }}>{title}</H2>
        <Text style={{ color: C.navy700, fontSize: F.body, fontWeight: '700' }}>{isOpen ? '▴' : '▾'}</Text>
      </Pressable>
      {isOpen && <View style={{ gap: 12, paddingBottom: card ? 0 : 16 }}>{children}</View>}
    </>
  );
  return card ? <View style={[s.card, { paddingVertical: 6, gap: 0 }, isOpen && { paddingBottom: 20 }]}>{inner}</View>
    : <View style={[{ borderBottomWidth: 1, borderBottomColor: C.line }, last && { borderBottomWidth: 0 }]}>{inner}</View>;
}

const LOGOS = logos as Record<string, string>;
/** The bank's logo from the official API on a white rounded square, or its first letter. */
export const Badge = ({ bank, size = 40 }: { bank: string; size?: number }) => (
  <View style={[s.badge, { width: size, height: size, borderRadius: size > 44 ? 14 : R.sm }]}>
    {LOGOS[bank]
      ? <Image source={{ uri: `data:image/png;base64,${LOGOS[bank]}` }} style={{ width: size - 8, height: size - 8 }} resizeMode="contain" />
      : <Text style={{ color: C.navy700, fontSize: F.body, fontWeight: '700' }}>{shortBank(bank).replace(/^Штедилн\S+\s+/, '')[0]}</Text>}
  </View>
);

/** One chosen offer: colour bar, logo, bank, one line, and a clear "Change ▾" pill. */
export const BankPicker = ({ bank, line, color, onChange }: { bank: string; line: string; color?: string; onChange: () => void }) => {
  const { t } = useI18n();
  return (
    <Pressable onPress={onChange} accessibilityRole="button" accessibilityLabel={`${t('change')} ${shortBank(bank)}`}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.muted, borderRadius: R.md, padding: 12, paddingLeft: color ? 17 : 12, overflow: 'hidden' }, pressed && { opacity: 0.9 }]}>
      {color && <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: color }} />}
      <Badge bank={bank} size={40} />
      <View style={{ flex: 1, gap: 2 }}>
        <H2 style={{ fontSize: 15, lineHeight: 20 }}>{shortBank(bank)}</H2>
        <Label numberOfLines={2}>{line}</Label>
      </View>
      <View style={s.changePill}><Text style={{ color: C.navy700, fontSize: F.label, fontWeight: '700' }}>{t('change')} {'▾'}</Text></View>
    </Pressable>
  );
};

export const EmptyState = ({ title, text, action, onPress }: { title: string; text?: string; action: string; onPress: () => void }) => (
  <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
    <View style={s.iconBox}><Icon name="search" size={26} /></View>
    <H2 style={{ textAlign: 'center' }}>{title}</H2>
    {text ? <Body style={{ textAlign: 'center' }}>{text}</Body> : null}
    <Button label={action} onPress={onPress} />
  </Card>
);

/** Icon on a light rounded square. */
export const IconBox = ({ name }: { name: IconName }) => <View style={s.iconBox}><Icon name={name} size={26} /></View>;

/** Number input with the label above. */
export function NumberField({ label, name, value, onChange, suffix, decimals }: { label: string; /** Read aloud when there is no visible label */ name?: string; value: number; onChange: (n: number) => void; suffix?: string; decimals?: boolean }) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = decimals ? String(value).replace('.', ',') : Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (
    <View style={{ flex: 1, gap: 6 }}>
      {label ? <Label numberOfLines={1}>{label}</Label> : null}
      <View style={[s.field, draft !== null && s.focus]}>
        <TextInput accessibilityLabel={label || name} value={draft ?? shown} keyboardType={decimals ? 'decimal-pad' : 'number-pad'} selectTextOnFocus
          onFocus={() => setDraft(shown)} onBlur={() => setDraft(null)}
          onChangeText={(t) => {
            const n = decimals ? Number(t.replace(',', '.')) : Number(t.replace(/\D/g, ''));
            setDraft(decimals ? t : n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'));
            if (Number.isFinite(n)) onChange(Math.min(n, decimals ? 100 : 1e9));
          }} style={s.input} />
        {suffix && <Text style={{ color: C.navy700, fontSize: F.label, fontWeight: '600' }}>{suffix}</Text>}
      </View>
    </View>
  );
}
/** A key number on a navy panel, in the translucent pill of the nbrm.mk Exchange rates chips. */
export const KeyPill = ({ value, unit }: { value: string; unit?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, alignSelf: 'flex-start', backgroundColor: C.pill, borderRadius: R.pill, paddingHorizontal: 14, paddingVertical: 8 }}>
    <Text style={{ color: C.white, fontSize: 20, lineHeight: 24, fontWeight: '700' }}>{value}</Text>
    {unit ? <Text style={{ color: C.white, fontSize: 14, fontWeight: '400' }}>{unit}</Text> : null}
  </View>
);
/** Footer: NBRM logo, where the data comes from, when it was updated, and that results are estimates. Same on every screen that has it. */
export function Footer() {
  const { t, f } = useI18n(); const { loans, deposits } = useData();
  const newest = [...loans, ...deposits].reduce((m, x) => (x.timestamp > m ? x.timestamp : m), '');
  return (
    <Gradient colors={G.panel} start={{ x: 0.4, y: 0 }} end={{ x: 0.6, y: 1 }} style={{ borderRadius: R.lg, padding: 20, gap: 10 }}>
      <Image source={require('../../assets/brand/nbrm-logo.png')} style={{ width: 130, height: 28 }} resizeMode="contain" accessibilityLabel="НБРСМ" />
      <Text style={[ts.body, { color: C.white }]}>{t('footerSource')}</Text>
      {newest ? <Text style={[ts.label, { color: C.white }]}>{f('updatedT', { date: day(newest) })}</Text> : null}
      <Text style={[ts.label, { color: C.white }]}>{t('footerEstimate')}</Text>
    </Gradient>
  );
}
/** Slider colours. */
export const sliderStyle = { minimumTrackTintColor: C.navy700, maximumTrackTintColor: C.line, thumbTintColor: C.navy700, step: 1, style: { height: 44 } } as const;

const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg, padding: 20, gap: 12, ...shadow },
  backBtn: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, marginLeft: -6, paddingRight: 12 },
  closeBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.muted, alignItems: 'center', justifyContent: 'center' },
  btn: { backgroundColor: C.navy600, borderRadius: R.pill, borderWidth: 2, borderColor: C.gold, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 12 },
  btnBeige: { borderRadius: R.sm, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 12, paddingVertical: 10 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  q: { width: 20, height: 20, borderRadius: 10, backgroundColor: C.muted, borderWidth: 1, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  badge: { backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', ...shadow },
  changePill: { backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.gold, borderRadius: R.pill, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  iconBox: { width: 48, height: 48, borderRadius: R.md, backgroundColor: C.muted, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.muted, borderRadius: R.sm, paddingHorizontal: 14, height: 52, borderWidth: 1.5, borderColor: 'transparent' },
  focus: { borderColor: C.gold },
  input: { flex: 1, minWidth: 0, fontSize: F.body, fontFamily: 'Montserrat-SemiBold', color: C.ink, height: 48, outlineStyle: 'none' } as any,
});
