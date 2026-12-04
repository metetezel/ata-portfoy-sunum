"use client";

import { AreaChart, Area, LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceLine } from "recharts";
import { GrafikKapsayici } from "./GrafikKapsayici";

const AY = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function ayTikleri(tarihler: string[]) {
  const ticks: string[] = [];
  const gorulen = new Set<string>();
  for (const t of tarihler) {
    const ay = t.slice(0, 7);
    if (!gorulen.has(ay)) {
      gorulen.add(ay);
      ticks.push(t);
    }
  }
  return ticks;
}
const ayEtiketi = (t: string) => `${AY[Number(t.slice(5, 7)) - 1]} ${t.slice(2, 4)}`;

function veriSatirlari(tarihler: string[], seriler: { degerler: number[] }[]) {
  return tarihler.map((t, i) => {
    const satir: Record<string, number | string> = { tarih: t };
    seriler.forEach((s, j) => (satir[`s${j}`] = s.degerler[i]));
    return satir;
  });
}

// 100% stacked area (portfolio allocation / asset-class exposure over time).
export function DpmYiginGrafigi({
  tarihler,
  seriler,
  renkler,
  yukseklik,
}: {
  tarihler: string[];
  seriler: { degerler: number[] }[];
  renkler: string[];
  yukseklik: number;
}) {
  const veri = veriSatirlari(tarihler, seriler);
  return (
    <GrafikKapsayici height={yukseklik}>
      {({ width, height }) => (
        <AreaChart width={width} height={height} data={veri} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="tarih" ticks={ayTikleri(tarihler)} tickFormatter={ayEtiketi} tick={{ fill: "var(--ink-soft)", fontSize: 9 }} axisLine={{ stroke: "var(--line-strong)" }} tickLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 20, 40, 60, 80, 100]} tickFormatter={(v: number) => `${v}%`} tick={{ fill: "var(--ink-faint)", fontSize: 9 }} axisLine={false} tickLine={false} width={34} />
          {[...seriler].map((_, j) => (
            <Area key={j} type="linear" dataKey={`s${j}`} stackId="1" stroke="#ffffff" strokeWidth={0.5} fill={renkler[j]} fillOpacity={0.9} isAnimationActive={false} />
          ))}
        </AreaChart>
      )}
    </GrafikKapsayici>
  );
}

// Active weight (account − benchmark), percentage points, one line per asset class.
export function DpmAktifAgirlikGrafigi({
  tarihler,
  seriler,
  renkler,
  yukseklik,
}: {
  tarihler: string[];
  seriler: { degerler: number[] }[];
  renkler: string[];
  yukseklik: number;
}) {
  const veri = veriSatirlari(tarihler, seriler);
  return (
    <GrafikKapsayici height={yukseklik}>
      {({ width, height }) => (
        <LineChart width={width} height={height} data={veri} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="tarih" ticks={ayTikleri(tarihler)} tickFormatter={ayEtiketi} tick={{ fill: "var(--ink-soft)", fontSize: 9 }} axisLine={{ stroke: "var(--line-strong)" }} tickLine={false} />
          <YAxis tickFormatter={(v: number) => `${v > 0 ? "+" : ""}${v}`} tick={{ fill: "var(--ink-faint)", fontSize: 9 }} axisLine={false} tickLine={false} width={38} />
          <ReferenceLine y={0} stroke="var(--ink-soft)" />
          {seriler.map((_, j) => (
            <Line key={j} type="linear" dataKey={`s${j}`} stroke={renkler[j]} strokeWidth={2} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      )}
    </GrafikKapsayici>
  );
}

// Small sparkline-style chart for the security cards (weight as area, price as line).
export function DpmMiniGrafik({
  tarihler,
  degerler,
  renk,
  alan,
  yukseklik,
}: {
  tarihler: string[];
  degerler: (number | null)[];
  renk: string;
  alan?: boolean;
  yukseklik: number;
}) {
  const veri = tarihler.map((t, i) => ({ tarih: t, v: degerler[i] }));
  return (
    <GrafikKapsayici height={yukseklik}>
      {({ width, height }) =>
        alan ? (
          <AreaChart width={width} height={height} data={veri} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
            <XAxis dataKey="tarih" hide />
            <YAxis hide domain={[0, "dataMax"]} />
            <Area type="linear" dataKey="v" stroke={renk} strokeWidth={1.4} fill={renk} fillOpacity={0.2} isAnimationActive={false} />
          </AreaChart>
        ) : (
          <LineChart width={width} height={height} data={veri} margin={{ top: 2, right: 2, left: 2, bottom: 0 }}>
            <XAxis dataKey="tarih" hide />
            <YAxis hide domain={["dataMin", "dataMax"]} />
            <Line type="linear" dataKey="v" stroke={renk} strokeWidth={1.4} dot={false} connectNulls isAnimationActive={false} />
          </LineChart>
        )
      }
    </GrafikKapsayici>
  );
}

// Drawdown from the running peak (underwater chart): account vs benchmark.
export function DpmDrawdownGrafigi({
  tarihler,
  portfoy,
  benchmark,
  yukseklik,
}: {
  tarihler: string[];
  portfoy: number[];
  benchmark: number[];
  yukseklik: number;
}) {
  const veri = tarihler.map((t, i) => ({ tarih: t, portfoy: portfoy[i], benchmark: benchmark[i] }));
  const alt = Math.floor(Math.min(...benchmark, ...portfoy) / 5) * 5;
  const ticks: number[] = [];
  for (let y = alt; y <= 0; y += 5) ticks.push(y);
  return (
    <GrafikKapsayici height={yukseklik}>
      {({ width, height }) => (
        <AreaChart width={width} height={height} data={veri} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="tarih" ticks={ayTikleri(tarihler)} tickFormatter={ayEtiketi} tick={{ fill: "var(--ink-soft)", fontSize: 9 }} axisLine={{ stroke: "var(--line-strong)" }} tickLine={false} />
          <YAxis domain={[alt, 0]} ticks={ticks} tickFormatter={(v: number) => `${v}%`} tick={{ fill: "var(--ink-faint)", fontSize: 9 }} axisLine={false} tickLine={false} width={38} />
          <Area type="linear" dataKey="benchmark" stroke="var(--accent-warm)" strokeWidth={1.5} strokeDasharray="4 3" fill="var(--accent-warm)" fillOpacity={0.08} isAnimationActive={false} />
          <Area type="linear" dataKey="portfoy" stroke="var(--accent)" strokeWidth={2.2} fill="var(--accent)" fillOpacity={0.25} isAnimationActive={false} />
        </AreaChart>
      )}
    </GrafikKapsayici>
  );
}
