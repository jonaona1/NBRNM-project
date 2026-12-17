import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Text as T } from 'react-native-svg';
import { C } from './kit';

type Series = { values: number[]; color: string; dashed?: boolean; fill?: string };
const short = (n: number) => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '').replace('.', ',')}M` : Math.abs(n) >= 1000 ? `${Math.round(n / 1000)}k` : `${Math.round(n)}`);

/** One value per month. `marker` highlights one month. */
export function Chart({ series, marker, label, yearWord, height = 226, fit }: { series: Series[]; marker?: number | null; label: string; yearWord: string; height?: number; /** Scale to the data instead of starting at zero. */ fit?: boolean }) {
  const [w, setW] = useState(0);
  const n = Math.max(...series.map((s) => s.values.length)) - 1;
  const all = series.flatMap((s) => s.values);
  const top0 = Math.max(0, ...all), bot0 = Math.min(0, ...all); const pad = fit ? (Math.max(...all) - Math.min(...all)) * 0.08 : 0;
  const hi = fit ? Math.max(...all) + pad : top0; const lo = fit ? Math.min(...all) - pad : bot0; const span = hi - lo || 1;
  const L = 46, R = 12, top = 16, bottom = 44;
  const x = (i: number) => L + (i / n) * (w - L - R);
  const y = (v: number) => top + ((hi - v) / span) * (height - top - bottom);
  const line = (v: number[]) => v.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join('');
  const ticks = fit ? [hi, (hi + lo) / 2, lo] : lo < 0 ? [hi, 0, lo].filter((v, i) => i === 1 || Math.abs(y(v) - y(0)) > 16) : [hi, hi / 2, 0];
  const years = n / 12; const step = [1, 2, 5, 10].find((k) => years / k <= 6) ?? 10;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={label}>
      {w > 0 && n > 0 && (
        <Svg width={w} height={height}>
          {ticks.map((v) => <Line key={`l${v}`} x1={L} x2={w - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? C.sky : C.line} />)}
          {ticks.map((v) => <T key={`t${v}`} x={L - 6} y={y(v) + 4} fontFamily="Montserrat-Medium" fontSize={12} fill={C.soft} textAnchor="end">{short(v)}</T>)}
          {Array.from({ length: Math.floor(years / step) + 1 }, (_, i) => i * step).map((k) => <T key={k} x={x(k * 12)} y={height - 25} fontFamily="Montserrat-Medium" fontSize={12} fill={C.soft} textAnchor="middle">{k}</T>)}
          <T x={(L + w - R) / 2} y={height - 6} fontFamily="Montserrat-Medium" fontSize={12} fill={C.soft} textAnchor="middle">{yearWord}</T>
          {series.map((s, i) => s.fill && <Path key={`f${i}`} d={`${line(s.values)}L${x(s.values.length - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={s.fill} />)}
          {series.map((s, i) => <Path key={i} d={line(s.values)} stroke={s.color} strokeWidth={3} strokeDasharray={s.dashed ? '6 5' : undefined} fill="none" strokeLinejoin="round" />)}
          {marker != null && marker <= n && <>
            <Line x1={x(marker)} x2={x(marker)} y1={top} y2={height - bottom} stroke={C.deep} strokeDasharray="3 4" />
            <Circle cx={x(marker)} cy={y(series[0].values[marker] ?? 0)} r={6} fill="#fff" stroke={C.deep} strokeWidth={3} />
          </>}
        </Svg>
      )}
    </View>
  );
}
