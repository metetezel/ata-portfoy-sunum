"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, ReferenceLine, Legend } from "recharts";
import { GrafikKapsayici } from "./GrafikKapsayici";

const AY = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Time-weighted return index (base 100) of the account vs. its benchmark.
export function DpmTwrGrafigi({
  veri,
  yukseklik,
}: {
  veri: { tarih: string; portfoy: number; benchmark: number }[];
  yukseklik: number;
}) {
  // One tick per month start (first sampled day on/after the 1st).
  const ticks: string[] = [];
  const gorulen = new Set<string>();
  for (const v of veri) {
    const ay = v.tarih.slice(0, 7);
    if (!gorulen.has(ay)) {
      gorulen.add(ay);
      ticks.push(v.tarih);
    }
  }
  // Y ticks at multiples of 5 around the data range.
  const tum = veri.flatMap((v) => [v.portfoy, v.benchmark]);
  const alt = Math.floor(Math.min(...tum) / 5) * 5;
  const ust = Math.ceil(Math.max(...tum) / 5) * 5;
  const yTicks: number[] = [];
  for (let y = alt; y <= ust; y += 5) yTicks.push(y);
  return (
    <GrafikKapsayici height={yukseklik}>
      {({ width, height }) => (
        <LineChart width={width} height={height} data={veri} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis
            dataKey="tarih"
            ticks={ticks}
            tickFormatter={(t: string) => `${AY[Number(t.slice(5, 7)) - 1]} ${t.slice(2, 4)}`}
            tick={{ fill: "var(--ink-soft)", fontSize: 10 }}
            axisLine={{ stroke: "var(--line-strong)" }}
            tickLine={false}
          />
          <YAxis
            domain={[alt, ust]}
            ticks={yTicks}
            tick={{ fill: "var(--ink-faint)", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            width={32}
          />
          <ReferenceLine y={100} stroke="var(--line-strong)" />
          <Legend
            verticalAlign="top"
            height={22}
            formatter={(v) => <span className="text-[11px] text-ink-soft">{v === "portfoy" ? "Account (TWR)" : "Benchmark"}</span>}
          />
          <Line type="monotone" dataKey="portfoy" name="portfoy" stroke="var(--accent)" strokeWidth={2.2} dot={false} isAnimationActive={false} />
          <Line
            type="monotone"
            dataKey="benchmark"
            name="benchmark"
            stroke="var(--accent-warm)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      )}
    </GrafikKapsayici>
  );
}
