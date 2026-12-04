"use client";

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, LabelList, ReferenceLine } from "recharts";
import { GrafikKapsayici } from "./GrafikKapsayici";

function fmt(v: unknown) {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isNaN(n) ? "" : `${n.toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
}

export function DpmBarGrafik({
  veri,
  yukseklik = 300,
}: {
  veri: { donem: string; tl: number | null; usd: number | null }[];
  yukseklik?: number;
}) {
  return (
    <GrafikKapsayici height={yukseklik}>
      {({ width, height }) => (
        <BarChart width={width} height={height} data={veri} margin={{ top: 22, right: 12, left: 0, bottom: 0 }} barGap={3}>
          <CartesianGrid stroke="var(--line)" vertical={false} />
          <XAxis dataKey="donem" tick={{ fill: "var(--ink-soft)", fontSize: 11 }} axisLine={{ stroke: "var(--line-strong)" }} tickLine={false} />
          <YAxis tick={{ fill: "var(--ink-faint)", fontSize: 10 }} axisLine={false} tickLine={false} width={36} tickFormatter={(v) => `${v}%`} />
          <ReferenceLine y={0} stroke="var(--line-strong)" />
          <Legend formatter={(v) => <span className="text-xs text-ink-soft">{v === "tl" ? "TRY return" : "USD return"}</span>} />
          <Bar dataKey="tl" name="tl" fill="var(--accent)" radius={[3, 3, 0, 0]} maxBarSize={34} isAnimationActive={false}>
            <LabelList dataKey="tl" position="top" formatter={fmt} fill="var(--ink-soft)" fontSize={10} />
          </Bar>
          <Bar dataKey="usd" name="usd" fill="var(--accent-warm)" radius={[3, 3, 0, 0]} maxBarSize={34} isAnimationActive={false}>
            <LabelList dataKey="usd" position="top" formatter={fmt} fill="var(--ink-soft)" fontSize={10} />
          </Bar>
        </BarChart>
      )}
    </GrafikKapsayici>
  );
}
