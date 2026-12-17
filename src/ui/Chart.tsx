import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as T } from 'react-native-svg';
import { C } from './kit';

type Series = { values: number[]; color: string; dashed?: boolean; fill?: string };
const short = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '').replace('.', ',')}M` : Math.abs(n) >= 1000 ? `${Math.round(n / 1000)}k` : `${Math.round(n)}`);

/**
 * One value per month. `marker` highlights one month with a gold dot, `markerLabel` writes a word above it.
 * `fit` scales to the data instead of starting at zero.
 */
export function Chart({ series, marker, markerLabel, label, yearWord, height = 230, fit, format = short }: { series: Series[]; marker?: number | null; markerLabel?: string; label: string; yearWord: string; height?: number; fit?: boolean; format?: (n: number) => string }) {
  const [w, setW] = useState(0);
  const n = Math.max(...series.map((s) => s.values.length)) - 1;
  const all = series.flatMap((s) => s.values);
  const pad = fit ? (Math.max(...all) - Math.min(...all)) * 0.1 : 0;
  const hi = fit ? Math.max(...all) + pad : Math.max(0, ...all); const lo = fit ? Math.min(...all) - pad : Math.min(0, ...all); const span = hi - lo || 1;
  const L = 44, R = 12, top = 22, bottom = 42;
  const x = (i: number) => L + (i / n) * (w - L - R);
  const y = (v: number) => top + ((hi - v) / span) * (height - top - bottom);
  const line = (v: number[]) => v.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('');
  const ticks = [hi, (hi + lo) / 2, lo];
  const years = n / 12; const step = [1, 2, 5, 10].find((k) => years / k <= 6) ?? 10;
  const font = { fontFamily: 'Montserrat-Medium', fontSize: 13, fill: C.soft } as const;
  const lw = (markerLabel?.length ?? 0) * 7 + 18;
  const mx = marker != null && marker <= n ? x(marker) : null; const my = marker != null ? y(series[0].values[marker] ?? 0) : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={label}>
      {w > 0 && n > 0 && (
        <Svg width={w} height={height}>
          {ticks.map((v, i) => <Line key={`l${i}`} x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke={C.line} strokeDasharray={i === 2 ? undefined : '2 4'} />)}
          {ticks.map((v, i) => <T key={`t${i}`} x={L - 8} y={y(v) + 4} textAnchor="end" {...font}>{format(v)}</T>)}
          {Array.from({ length: Math.floor(years / step) + 1 }, (_, i) => i * step).map((k) => <T key={k} x={x(k * 12)} y={height - 22} textAnchor="middle" {...font}>{k}</T>)}
          <T x={(L + w - R) / 2} y={height - 4} textAnchor="middle" {...font}>{yearWord}</T>
          {series.map((s, i) => s.fill && <Path key={`f${i}`} d={`${line(s.values)}L${x(s.values.length - 1)} ${y(lo)}L${x(0)} ${y(lo)}Z`} fill={s.fill} />)}
          {series.map((s, i) => <Path key={i} d={line(s.values)} stroke={s.color} strokeWidth={3} strokeDasharray={s.dashed ? '6 5' : undefined} fill="none" strokeLinejoin="round" strokeLinecap="round" />)}
          {mx != null && <>
            <Line x1={mx} x2={mx} y1={top} y2={height - bottom} stroke={C.gold} strokeDasharray="3 4" />
            <Circle cx={mx} cy={my} r={7} fill={C.gold} stroke="#fff" strokeWidth={3} />
            {markerLabel ? <>
              <Rect x={Math.min(Math.max(mx - lw / 2, L), w - R - lw)} y={0} width={lw} height={20} rx={10} fill={C.gold} />
              <T x={Math.min(Math.max(mx, L + lw / 2), w - R - lw / 2)} y={14} textAnchor="middle" fontFamily="Montserrat-Bold" fontSize={12} fill={C.navy}>{markerLabel}</T>
            </> : null}
          </>}
        </Svg>
      )}
    </View>
  );
}
