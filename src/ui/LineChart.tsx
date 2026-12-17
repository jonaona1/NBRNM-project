import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { C } from './kit';

const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '').replace('.', ',')}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${Math.round(n)}`);

/**
 * Two lines over loan length. `xs` are months, `a` and `b` the totals at those months.
 * `ticks` are the months that get a label under the axis. `cross` puts a gold dot and label on one of the xs.
 */
export function LineChart({ xs, a, b, colors, ticks, tickLabel, cross, label }: {
  xs: number[]; a: number[]; b: number[]; colors: readonly [string, string]; ticks: number[]; tickLabel: (m: number) => string; cross?: { month: number; text: string } | null; label: string;
}) {
  const [w, setW] = useState(0);
  const H = 220, L = 40, R = 14, top = 34, bottom = 30;
  const all = [...a, ...b]; const pad = (Math.max(...all) - Math.min(...all)) * 0.12 || 1;
  const hi = Math.max(...all) + pad, lo = Math.max(0, Math.min(...all) - pad);
  const x = (m: number) => L + ((m - xs[0]) / (xs[xs.length - 1] - xs[0] || 1)) * (w - L - R);
  const y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * (H - top - bottom);
  const line = (vals: number[]) => xs.map((m, i) => `${x(m)},${y(vals[i])}`).join(' ');
  const ci = cross ? xs.indexOf(cross.month) : -1;
  const cy = ci >= 0 ? y((a[ci] + b[ci]) / 2) : 0, cx = ci >= 0 ? x(xs[ci]) : 0;
  const lw = cross ? cross.text.length * 7 + 18 : 0;
  const lx = Math.min(Math.max(cx - lw / 2, L), w - R - lw);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityLabel={label} style={{ height: H }}>
      {w > 0 && (
        <Svg width={w} height={H}>
          {[0, 0.5, 1].map((p) => { const v = lo + (hi - lo) * p; return (
            <SvgText key={p} x={L - 6} y={y(v) + 4} fontSize={11} fill={C.navy700} textAnchor="end" fontFamily="Montserrat-Medium">{short(v)}</SvgText>
          ); })}
          {[0, 0.5, 1].map((p) => <Line key={p} x1={L} x2={w - R} y1={y(lo + (hi - lo) * p)} y2={y(lo + (hi - lo) * p)} stroke={C.line} strokeWidth={1} />)}
          {ticks.map((m) => <SvgText key={m} x={x(m)} y={H - 8} fontSize={11} fill={C.navy700} textAnchor="middle" fontFamily="Montserrat-Medium">{tickLabel(m)}</SvgText>)}
          <Polyline points={line(a)} fill="none" stroke={colors[0]} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          <Polyline points={line(b)} fill="none" stroke={colors[1]} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
          {ticks.map((m) => { const i = xs.indexOf(m); return i < 0 ? null : [
            <Circle key={`a${m}`} cx={x(m)} cy={y(a[i])} r={4} fill={colors[0]} />, <Circle key={`b${m}`} cx={x(m)} cy={y(b[i])} r={4} fill={colors[1]} />]; })}
          {ci >= 0 && <>
            <Rect x={lx} y={4} width={lw} height={22} rx={11} fill={C.gold} />
            <SvgText x={lx + lw / 2} y={19} fontSize={12} fill={C.navy800} textAnchor="middle" fontFamily="Montserrat-Bold">{cross!.text}</SvgText>
            <Line x1={cx} x2={cx} y1={26} y2={cy - 7} stroke={C.gold} strokeWidth={1.5} strokeDasharray="3 3" />
            <Circle cx={cx} cy={cy} r={7} fill={C.gold} stroke="#fff" strokeWidth={2.5} />
          </>}
        </Svg>
      )}
    </View>
  );
}
