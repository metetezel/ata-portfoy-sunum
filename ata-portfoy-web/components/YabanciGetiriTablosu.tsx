import type { DonemGetirisi } from "@/lib/yabanciGetiriler";

export type YabanciGetiriSatiri = {
  kod: string;
  ad: string;
  tur: string;
  getiriler: Record<string, DonemGetirisi | null>;
  // İsteğe bağlı silik alt satır (ör. AYA: temettü hariç yalnızca fiyat getirisi).
  altSatir?: { etiket: string; getiriler: Record<string, DonemGetirisi | null> };
};

export function fmtPct(v: number) {
  return `${v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

function Hucre({ v, kismi }: { v: number | undefined; kismi?: boolean }) {
  if (v === undefined) return <span className="text-ink-faint">n/a</span>;
  return (
    <span className={v < 0 ? "text-critical" : "text-ink"}>
      {fmtPct(v)}
      {kismi && <sup className="text-accent-warm">*</sup>}
    </span>
  );
}

// Calendar-year TRY and USD returns, one row per fund, a TRY|USD column pair per
// period. table-fixed + explicit colgroup + break-words — the standing defaults
// for every table in this deck (see project notes on the Sayfa 29 overflow chain).
export function YabanciGetiriTablosu({
  satirlar,
  donemler,
  referansSatiri,
}: {
  satirlar: YabanciGetiriSatiri[];
  donemler: string[];
  // Optional context row (e.g. USD/TRY change) rendered under a divider; TRY column only.
  referansSatiri?: { ad: string; degerler: Record<string, number> };
}) {
  const donemBasligi = (d: string) => d;
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <table className="w-full table-fixed text-[12px]">
        <colgroup>
          <col style={{ width: "27%" }} />
          {donemler.flatMap((d) => [
            <col key={d + "tl"} style={{ width: `${73 / (donemler.length * 2)}%` }} />,
            <col key={d + "usd"} style={{ width: `${73 / (donemler.length * 2)}%` }} />,
          ])}
        </colgroup>
        <thead>
          <tr className="bg-accent text-white">
            <th rowSpan={2} className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide">
              Fund
            </th>
            {donemler.map((d) => (
              <th key={d} colSpan={2} className="border-l border-white/30 px-1 py-1.5 text-center text-sm font-bold">
                {donemBasligi(d)}
              </th>
            ))}
          </tr>
          <tr className="bg-accent-soft text-accent">
            {donemler.flatMap((d) => [
              <th key={d + "a"} className="border-l border-line px-1 py-1 text-center text-[11px] font-semibold">
                TRY
              </th>,
              <th key={d + "b"} className="px-1 py-1 text-center text-[11px] font-semibold">
                USD
              </th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {satirlar.flatMap((s) => [
            <tr key={s.kod} className={`border-t border-line ${s.altSatir ? "border-b-0" : ""}`}>
              <td className="break-words px-3 py-1.5">
                <div className="text-base font-bold text-accent">{s.kod}</div>
                <div className="text-[11px] leading-tight text-ink-soft">{s.ad}</div>
                <div className="text-[10px] leading-tight text-ink-faint">{s.tur}</div>
              </td>
              {donemler.flatMap((d) => {
                const g = s.getiriler[d];
                return [
                  <td key={d + "tl"} className="break-words border-l border-line px-0.5 py-1.5 text-center font-data whitespace-nowrap">
                    <Hucre v={g?.tl} kismi={!!g?.kismi_baslangic} />
                  </td>,
                  <td key={d + "usd"} className="break-words px-0.5 py-1.5 text-center font-data whitespace-nowrap">
                    <Hucre v={g?.usd} />
                  </td>,
                ];
              })}
            </tr>,
            ...(s.altSatir
              ? [
                  <tr key={s.kod + "-alt"} className="bg-bg-sunken">
                    <td className="break-words px-3 py-0.5 text-[10px] italic leading-tight text-ink-faint">{s.altSatir.etiket}</td>
                    {donemler.flatMap((d) => {
                      const g = s.altSatir!.getiriler[d];
                      return [
                        <td key={d + "tl"} className="border-l border-line px-0.5 py-0.5 text-center font-data text-[11px] italic text-ink-faint whitespace-nowrap">
                          {g ? fmtPct(g.tl) : "n/a"}
                        </td>,
                        <td key={d + "usd"} className="px-0.5 py-0.5 text-center font-data text-[11px] italic text-ink-faint whitespace-nowrap">
                          {g ? fmtPct(g.usd) : "n/a"}
                        </td>,
                      ];
                    })}
                  </tr>,
                ]
              : []),
          ])}
          {referansSatiri && (
            <tr className="border-t-2 border-line-strong bg-bg-sunken">
              <td className="break-words px-3 py-1.5 text-xs font-semibold text-ink-soft">{referansSatiri.ad}</td>
              {donemler.flatMap((d) => [
                <td key={d + "tl"} className="border-l border-line px-0.5 py-1.5 text-center font-data text-ink-soft whitespace-nowrap">
                  {referansSatiri.degerler[d] === undefined ? "n/a" : fmtPct(referansSatiri.degerler[d])}
                </td>,
                <td key={d + "usd"} className="px-0.5 py-1.5 text-center font-data text-ink-faint">
                  —
                </td>,
              ])}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
