import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { C, Label } from './kit';
import { Text } from './text';

export type Bar = { key: string; name: string; sub: string; value: string; diff: string; size: number; color: string; onPress: () => void };
const TOP = 150;

/** One standing bar. When the order changes it slides to its new place, and its height changes smoothly. */
function Column({ bar, index, width }: { bar: Bar; index: number; width: number }) {
  const x = useRef(new Animated.Value(index * width)).current;
  const h = useRef(new Animated.Value(bar.size * TOP)).current;
  useEffect(() => {
    const move = Animated.timing(x, { toValue: index * width, duration: 380, easing: Easing.inOut(Easing.cubic), useNativeDriver: false });
    move.start(); return () => move.stop();
  }, [index, width]);
  useEffect(() => {
    const grow = Animated.timing(h, { toValue: Math.max(8, bar.size * TOP), duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: false });
    grow.start(); return () => grow.stop();
  }, [bar.size]);
  return (
    <Animated.View style={{ position: 'absolute', bottom: 0, left: 0, width, paddingHorizontal: 2, transform: [{ translateX: x }] }}>
      <Pressable onPress={bar.onPress} accessibilityRole="button" accessibilityLabel={`${bar.name}, ${bar.value}, ${bar.diff}`}>
        <Text style={{ color: C.ink, fontSize: 14, fontWeight: '700', textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit>{bar.value}</Text>
        <Text style={{ color: C.navy700, fontSize: 11, lineHeight: 16, fontWeight: '500', textAlign: 'center', marginBottom: 4 }} numberOfLines={1} adjustsFontSizeToFit>{bar.diff}</Text>
        <Animated.View style={{ height: h, marginHorizontal: 9, borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: bar.color }} />
        <View style={{ height: 72, borderTopWidth: 1.5, borderTopColor: C.navy700, paddingTop: 6 }}>
          <Text style={{ color: C.ink, fontSize: 11, lineHeight: 15, fontWeight: '700', textAlign: 'center' }} numberOfLines={3}>{bar.name}</Text>
          <Text style={{ color: C.navy700, fontSize: 11, lineHeight: 15, textAlign: 'center' }} numberOfLines={1}>{bar.sub}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** The top offers as standing bars, best first from the left. */
export function Bars({ bars }: { bars: Bar[] }) {
  const [w, setW] = useState(0);
  return (
    <View style={{ height: TOP + 118 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && [...bars].map((bar, index) => ({ bar, index })).sort((a, b) => a.bar.key.localeCompare(b.bar.key)).map(({ bar, index }) => <Column key={bar.key} bar={bar} index={index} width={w / Math.max(bars.length, 2)} />)}
    </View>
  );
}

/** Lying bar with the name above it, for the whole list. */
export const LineBar = ({ bar, place }: { bar: Bar; place: number }) => (
  <Pressable onPress={bar.onPress} accessibilityRole="button" style={({ pressed }) => [{ paddingVertical: 8, gap: 6 }, pressed && { opacity: 0.7 }]}>
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}>
      <View style={{ flex: 1 }}><Text style={{ color: C.ink, fontSize: 14, lineHeight: 19, fontWeight: '600' }}>{place}. {bar.name}</Text><Label>{bar.sub}</Label></View>
      <View style={{ alignItems: 'flex-end' }}><Text style={{ color: C.ink, fontSize: 14, fontWeight: '700' }}>{bar.value}</Text><Label>{bar.diff}</Label></View>
    </View>
    <View style={{ height: 12, borderRadius: 6, width: `${Math.max(3, bar.size * 100)}%`, backgroundColor: bar.color }} />
  </Pressable>
);
