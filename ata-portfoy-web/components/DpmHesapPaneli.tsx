import type { DpmPanelVerisi } from "@/lib/dpmPanel";
import { DpmTwrGrafigi } from "./DpmTwrGrafigi";

const DONEM_ADI: Record<string, string> = {
  "1M": "1 month",
  "3M": "3 months",
  "6M": "6 months",
  YTD: "Year to date",
  "1Y": "1 year",
  SI: "Since inception",
};

export function uzunTarihEn(t: string) {
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
const kisaTarihEn = (t: string) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const yuzde = (v: number, ondalik = 2) => `${v > 0 ? "+" : ""}${v.toLocaleString("en-US", { minimumFractionDigits: ondalik, maximumFractionDigits: ondalik })}%`;
const sayi = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Our own account figures stay neutral; only benchmark negatives are red.
const renk = (_v: number) => "text-ink";
const renkBench = (v: number) => (v < 0 ? "text-critical" : "text-ink");

function Kutu({ baslik, deger, alt, degerRenk }: { baslik: string; deger: string; alt: string; degerRenk?: string }) {
  return (
    <div className="rounded-lg border border-line bg-bg-sunken px-3 py-2">
      <div className="text-[9px] font-semibold uppercase tracking-wide text-ink-faint">{baslik}</div>
      <div className={`font-display text-xl font-bold leading-tight ${degerRenk ?? "text-ink"}`}>{deger}</div>
      <div className="text-[9px] leading-tight text-ink-soft">{alt}</div>
    </div>
  );
}

// Slide 7 — return and risk panel of one discretionary account. The account is anonymous: no name,
// number or size. Figures come from build_dpm_panel.py.
export function DpmHesapPaneli({ d }: { d: DpmPanelVerisi }) {
  const m = d.metrikler;
  const veri = d.tarihler.map((t, i) => ({ tarih: t, portfoy: d.portfoy[i], benchmark: d.benchmark[i] }));
  const fark = m.donem_getirisi - m.bench_donem_getirisi;
  return (
    <div className="flex h-full flex-col">
      <h1 className="mb-1 font-display text-3xl font-bold text-ink">Discretionary Account — Return &amp; Risk</h1>
      <p className="mb-2 text-sm text-ink-soft">
        Representative client account (anonymized), {uzunTarihEn(d.baslangic)} – {uzunTarihEn(d.bitis)}
      </p>

      <div className="mb-2 rounded-lg border border-line px-3 pb-1 pt-2">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
          Time-weighted return (base 100) <span className="font-normal normal-case">— before tax, adjusted for cash flows</span>
        </div>
        <DpmTwrGrafigi veri={veri} yukseklik={190} />
      </div>

      <div className="mb-2 grid gap-2" style={{ gridTemplateColumns: "repeat(5, minmax(0, 1fr))" }}>
        <Kutu
          baslik="Period return"
          deger={yuzde(m.donem_getirisi)}
          degerRenk={renk(m.donem_getirisi)}
          alt={`Benchmark ${yuzde(m.bench_donem_getirisi)} · ${fark >= 0 ? "+" : ""}${sayi(fark)} pts`}
        />
        <Kutu baslik="Annualized return" deger={yuzde(m.yillik_getiri)} degerRenk={renk(m.yillik_getiri)} alt={`Benchmark ${yuzde(m.bench_yillik_getiri)}`} />
        <Kutu baslik="Volatility (annual)" deger={`${sayi(m.volatilite)}%`} alt={`Benchmark ${sayi(m.bench_volatilite)}%`} />
        <Kutu
          baslik="Max. drawdown"
          deger={`${sayi(m.maks_dusus)}%`}
          degerRenk="text-ink"
          alt={`${kisaTarihEn(m.maks_dusus_bas)} → ${kisaTarihEn(m.maks_dusus_bit)} · bench ${sayi(m.bench_maks_dusus)}%`}
        />
        <Kutu
          baslik="Sharpe ratio"
          deger={sayi(m.sharpe)}
          degerRenk={renk(m.sharpe)}
          alt={`Risk-free (1-month deposit) ${m.risksiz_yillik.toFixed(1)}% · bench ${sayi(m.bench_sharpe)}`}
        />
        <Kutu baslik="Beta" deger={sayi(m.beta)} alt={`Tracking error ${sayi(m.tracking_error)}%`} />
        <Kutu baslik="Information ratio" deger={sayi(m.bilgi_orani)} alt="Active return / tracking error" />
        <Kutu baslik="Up / down capture" deger={`${m.yukari_yakalama}% / ${m.asagi_yakalama}%`} alt="When benchmark rises / falls" />
        <Kutu baslik="Positive days" deger={`${m.pozitif_gun}%`} alt={`Best ${yuzde(m.en_iyi_gun)} · worst ${yuzde(m.en_kotu_gun)}`} />
        <Kutu baslik="Benchmark" deger="BIST 100 + 5%" alt="BIST 100 index return plus 5% per year" />
      </div>

      <div className="overflow-hidden rounded-lg border border-line">
        <table className="w-full table-fixed text-[11px]">
          <colgroup>
            <col style={{ width: "22%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
          </colgroup>
          <thead>
            <tr className="bg-accent text-white">
              <th className="px-3 py-1 text-left text-[10px] font-semibold uppercase tracking-wide">Period</th>
              {["Account TRY", "Benchmark TRY", "Difference", "Account USD", "Benchmark USD", "USD/TRY"].map((h) => (
                <th key={h} className="px-1 py-1 text-center text-[10px] font-semibold uppercase tracking-wide">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.donemsel.map((r) => {
              const f = r.fark_tl;
              return (
                <tr key={r.donem} className="border-t border-line">
                  <td className="px-3 py-0.5 text-ink">
                    {r.donem === "SI" ? `Since inception (${kisaTarihEn(d.baslangic)})` : DONEM_ADI[r.donem]}
                  </td>
                  {[r.portfoy_tl, r.bench_tl].map((v, i) => (
                    <td key={i} className={`px-1 py-0.5 text-center font-data ${i === 1 ? renkBench(v) : renk(v)}`}>
                      {yuzde(v)}
                    </td>
                  ))}
                  <td className={`px-1 py-0.5 text-center font-data ${renk(f)}`}>
                    {f > 0 ? "+" : ""}
                    {sayi(f)} pts
                  </td>
                  {[r.portfoy_usd, r.bench_usd].map((v, i) => (
                    <td key={i} className={`px-1 py-0.5 text-center font-data ${i === 1 ? renkBench(v) : renk(v)}`}>
                      {yuzde(v)}
                    </td>
                  ))}
                  <td className="px-1 py-0.5 text-center font-data text-ink-soft">{yuzde(r.usdtry)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-1.5 text-[9px] leading-snug text-ink-faint">
        Time-weighted returns before tax, adjusted for deposits and withdrawals. Risk measures use daily business-day returns annualized with √252;
        Sharpe ratio uses the 1-month TRY deposit index as the risk-free rate. USD returns convert the TRY series at the daily USD/TRY rate.
        The account is shown from its start date; shorter periods are omitted where it did not yet exist. Past performance is not indicative of future results.
      </p>
    </div>
  );
}
