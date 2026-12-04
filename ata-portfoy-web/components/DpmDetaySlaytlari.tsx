import type { DpmPanelVerisi, SeriGrubu } from "@/lib/dpmPanel";
import { DpmYiginGrafigi, DpmAktifAgirlikGrafigi, DpmMiniGrafik, DpmDrawdownGrafigi } from "./DpmGrafikleri";

// Slides 8+ of the English deck: the remaining sections of the account analysis panel (allocation, current
// portfolio, exposure, active weight, attribution, cash flow & income, security-level history and returns).
// Same anonymized account as DpmHesapPaneli; one section per slide. Data: build_dpm_panel.py > detay_bolumleri.

const PALET = ["#036a7a", "#d77210", "#1baf7a", "#7a5c99", "#c9a227", "#5b8db8", "#b5483a", "#8a9aa0"];

// Fixed colour per asset class, so the same class has the same colour on every slide.
const SINIF_RENK: Record<string, string> = {
  "Domestic equities": "#036a7a",
  "TRY fixed income": "#d77210",
  "Overnight repo": "#1baf7a",
  "FX fixed income": "#7a5c99",
  "Precious metals": "#c9a227",
  "Foreign equities / ETFs": "#5b8db8",
  Other: "#8a9aa0",
};
const sinifRenkleri = (adlar: string[]) => adlar.map((a, j) => SINIF_RENK[a] ?? PALET[j % PALET.length]);

const kisaTarih = (t: string) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const uzunTarih = (t: string) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const n2 = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n1 = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const isaretli = (v: number, f: (x: number) => string = n2) => `${v > 0 ? "+" : ""}${f(v)}`;
const pct = (v: number | null | undefined) => (v == null ? "–" : `${isaretli(v)}%`);
// Our own figures stay neutral (the minus sign carries the meaning); only benchmark negatives are red.
const renk = (v: number | null | undefined) => (v == null ? "text-ink-faint" : "text-ink");
const renkBench = (v: number | null | undefined) => (v == null ? "text-ink-faint" : v < 0 ? "text-critical" : "text-ink");
const donem = (d: DpmPanelVerisi) => `${uzunTarih(d.baslangic)} – ${uzunTarih(d.bitis)}`;

function Baslik({ baslik, alt }: { baslik: string; alt: string }) {
  return (
    <>
      <h1 className="mb-1 font-display text-3xl font-bold text-ink">{baslik}</h1>
      <p className="mb-4 text-sm text-ink-soft">{alt}</p>
    </>
  );
}

function Dipnot({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-[9px] leading-snug text-ink-faint">{children}</p>;
}

function Lejant({ seriler, adlar, birim = "%", isaret, renkler }: { seriler: SeriGrubu[]; adlar?: Record<string, string>; birim?: string; isaret?: boolean; renkler?: string[] }) {
  return (
    <div className="space-y-1.5">
      {seriler.map((s, j) => (
        <div key={s.ad} className="flex items-start gap-2">
          <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: renkler?.[j] ?? PALET[j % PALET.length] }} />
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-semibold leading-tight text-ink">{s.ad}</div>
            {adlar?.[s.ad] && <div className="text-[10px] leading-tight text-ink-faint">{adlar[s.ad]}</div>}
          </div>
          <div className={`shrink-0 font-data text-[12px] ${s.son === 0 && !isaret ? "text-ink-faint" : "text-ink"}`}>
            {s.son === 0 && !isaret ? "closed" : `${isaret ? isaretli(s.son, n1) : n1(s.son)}${birim}`}
          </div>
        </div>
      ))}
    </div>
  );
}

// 8 — Portfolio allocation over time
export function DpmDagilimSlayti({ d, adlar }: { d: DpmPanelVerisi; adlar: Record<string, string> }) {
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Portfolio Allocation" alt={`Share of account value by holding, daily, ${donem(d)}`} />
      <div className="grid flex-1 gap-5" style={{ gridTemplateColumns: "minmax(0, 1fr) 62mm" }}>
        <div className="rounded-lg border border-line px-3 py-3">
          <DpmYiginGrafigi tarihler={d.tarihler} seriler={d.dagilim} renkler={PALET} yukseklik={440} />
        </div>
        <div className="rounded-lg border border-line px-4 py-3">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">As of {kisaTarih(d.bitis)}</div>
          <Lejant seriler={d.dagilim} adlar={adlar} />
        </div>
      </div>
      <Dipnot>
        Holdings are grouped as mutual funds (shown by fund code), domestic equities (aggregated), deposits and TRY cash. “Closed” marks positions held earlier in
        the period and fully sold by the end date.
      </Dipnot>
    </div>
  );
}

// 9 — Current portfolio
export function DpmGuncelPortfoySlayti({ d, adlar }: { d: DpmPanelVerisi; adlar: Record<string, string> }) {
  const gruplar = d.guncel.gruplar.map((g) => ({ ...g, kalemler: g.kalemler.filter((k) => k.agirlik > 0) })).filter((g) => g.kalemler.length > 0);
  const enBuyuk = Math.max(...gruplar.flatMap((g) => g.kalemler.map((k) => k.agirlik)));
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Current Portfolio" alt={`Holdings as of ${uzunTarih(d.guncel.tarih)}, weight in total account value (cash included)`} />
      <div className="grid flex-1 content-start gap-5" style={{ gridTemplateColumns: "1fr 1fr" }}>
        {gruplar.map((g) => (
          <div key={g.ad} className="overflow-hidden rounded-lg border border-line">
            <div className="flex items-center justify-between bg-accent px-4 py-2 text-white">
              <span className="text-xs font-semibold uppercase tracking-wide">{g.ad}</span>
              <span className="font-data text-sm font-bold">{n1(g.agirlik)}%</span>
            </div>
            <table className="w-full table-fixed text-[12px]">
              <colgroup>
                <col style={{ width: "58%" }} />
                <col style={{ width: "30%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <tbody>
                {g.kalemler.map((k) => {
                  const kod = k.kod ?? k.ad;
                  return (
                    <tr key={kod} className="border-t border-line">
                      <td className="px-4 py-1.5">
                        <div className="font-bold text-accent">{kod}</div>
                        {adlar[kod] && <div className="text-[10px] leading-tight text-ink-soft">{adlar[kod]}</div>}
                      </td>
                      <td className="py-1.5 pr-2">
                        <div className="h-2 rounded-sm bg-accent-soft">
                          <div className="h-2 rounded-sm bg-accent-warm" style={{ width: `${(k.agirlik / enBuyuk) * 100}%` }} />
                        </div>
                      </td>
                      <td className="px-3 py-1.5 text-right font-data text-ink">{n1(k.agirlik)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <Dipnot>Positions with a zero weight on the report date are omitted. Weights add up to 100% including cash balances.</Dipnot>
    </div>
  );
}

// 10 — Asset-class exposure and comparison with the benchmark
export function DpmExposureSlayti({ d }: { d: DpmPanelVerisi }) {
  const siniflar = d.karsilastirma;
  const sutunlar = [
    { ad: "Account", deger: (s: (typeof siniflar)[number]) => s.portfoy },
    { ad: "Benchmark (effective)", deger: (s: (typeof siniflar)[number]) => s.bench_efektif },
    { ad: "Benchmark (initial)", deger: (s: (typeof siniflar)[number]) => s.bench_nominal },
  ];
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Asset-Class Exposure" alt={`Look-through exposure of the account over time and versus its benchmark, ${donem(d)}`} />
      <div className="grid flex-1 gap-5" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="flex flex-col rounded-lg border border-line px-3 py-3">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">Exposure over time (funds looked through)</div>
          <DpmYiginGrafigi tarihler={d.tarihler} seriler={d.exposure} renkler={sinifRenkleri(d.exposure.map((x) => x.ad))} yukseklik={340} />
          <div className="mt-3 border-t border-line pt-3">
            <Lejant seriler={d.exposure} renkler={sinifRenkleri(d.exposure.map((x) => x.ad))} />
          </div>
        </div>
        <div className="flex flex-col rounded-lg border border-line px-3 py-3">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">Account vs benchmark, as of {kisaTarih(d.bitis)}</div>
          <div className="mb-3 grid gap-3" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {sutunlar.map((c) => (
              <div key={c.ad}>
                <div className="flex h-[210px] flex-col-reverse overflow-hidden rounded border border-line">
                  {siniflar.map((s, j) => (
                    <div key={s.ad} style={{ height: `${c.deger(s)}%`, background: SINIF_RENK[s.ad] ?? PALET[j % PALET.length] }} />
                  ))}
                </div>
                <div className="mt-1 text-center text-[10px] font-semibold leading-tight text-ink-soft">{c.ad}</div>
              </div>
            ))}
          </div>
          <table className="w-full table-fixed text-[11px]">
            <colgroup>
              <col style={{ width: "34%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "16%" }} />
            </colgroup>
            <thead>
              <tr className="bg-accent text-white">
                {["Asset class", "Account", "Bench. effective", "Bench. initial", "Diff. (pts)"].map((h, i) => (
                  <th key={h} className={`px-2 py-1 text-[10px] font-semibold ${i === 0 ? "text-left" : "text-right"}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {siniflar.map((s, j) => {
                const fark = s.portfoy - s.bench_efektif;
                return (
                  <tr key={s.ad} className="border-t border-line">
                    <td className="px-2 py-1">
                      <span className="mr-1.5 inline-block h-2 w-2 rounded-sm align-middle" style={{ background: SINIF_RENK[s.ad] ?? PALET[j % PALET.length] }} />
                      {s.ad}
                    </td>
                    <td className="px-2 py-1 text-right font-data">{n1(s.portfoy)}%</td>
                    <td className="px-2 py-1 text-right font-data">{n1(s.bench_efektif)}%</td>
                    <td className="px-2 py-1 text-right font-data text-ink-faint">{n1(s.bench_nominal)}%</td>
                    <td className={`px-2 py-1 text-right font-data ${renk(fark)}`}>{isaretli(fark, n1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Dipnot>
        Mutual funds are looked through to their asset classes; overnight repo and cash are counted as TRY fixed income in the benchmark comparison. The benchmark
        is buy-and-hold: its effective weights drift with component returns, while initial weights are those at the start of the period. Benchmark: BIST 100 index
        return plus 5% per year.
      </Dipnot>
    </div>
  );
}

// 11 — Active weight
export function DpmAktifAgirlikSlayti({ d }: { d: DpmPanelVerisi }) {
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Active Weight: Account − Benchmark" alt={`Percentage-point over/underweight by asset class versus the effective benchmark, ${donem(d)}`} />
      <div className="grid flex-1 gap-5" style={{ gridTemplateColumns: "minmax(0, 1fr) 62mm" }}>
        <div className="rounded-lg border border-line px-3 py-3">
          <DpmAktifAgirlikGrafigi tarihler={d.tarihler} seriler={d.aktif_agirlik} renkler={sinifRenkleri(d.aktif_agirlik.map((x) => x.ad))} yukseklik={440} />
        </div>
        <div className="rounded-lg border border-line px-4 py-3">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">As of {kisaTarih(d.bitis)} (pts)</div>
          <Lejant seriler={d.aktif_agirlik} birim="" isaret renkler={sinifRenkleri(d.aktif_agirlik.map((x) => x.ad))} />
        </div>
      </div>
      <Dipnot>
        Above zero: overweight versus the effective benchmark; below zero: underweight. Deviations sum to zero each day. Overnight repo is included in TRY fixed
        income.
      </Dipnot>
    </div>
  );
}

// 12 — Performance attribution
export function DpmAtifSlayti({ d }: { d: DpmPanelVerisi }) {
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Performance Attribution: Allocation / Selection" alt="Where the account's return versus its benchmark came from, by asset class" />
      <div className="space-y-3">
        {d.atif.map((p) => (
          <div key={p.ad} className="overflow-hidden rounded-lg border border-line">
            <div className="flex flex-wrap items-baseline justify-between gap-2 bg-accent-soft px-4 py-1.5 text-[11px]">
              <span className="font-bold text-accent">
                {p.ad} <span className="font-normal text-ink-soft">({kisaTarih(p.bas)} – {kisaTarih(p.bit)})</span>
              </span>
              <span className="text-ink-soft">
                Account <b className={renk(p.rp)}>{pct(p.rp)}</b> · Benchmark <b className={renkBench(p.rb)}>{pct(p.rb)}</b> · Active return{" "}
                <b className={renk(p.aktif)}>{isaretli(p.aktif)} pts</b>
              </span>
            </div>
            <table className="w-full table-fixed text-[11px]">
              <colgroup>
                <col style={{ width: "26%" }} />
                {Array.from({ length: 7 }).map((_, i) => (
                  <col key={i} style={{ width: `${74 / 7}%` }} />
                ))}
              </colgroup>
              <thead>
                <tr className="text-ink-faint">
                  {["Asset class", "Weight acct.", "Weight bench.", "Return acct.", "Return bench.", "Allocation", "Selection", "Total"].map((h, i) => (
                    <th key={h} className={`px-2 py-1 text-[10px] font-semibold ${i === 0 ? "text-left" : "text-right"}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.satirlar.map((r) => (
                  <tr key={r.ad} className="border-t border-line">
                    <td className="px-2 py-1">{r.ad}</td>
                    <td className="px-2 py-1 text-right font-data">{n1(r.wp)}%</td>
                    <td className="px-2 py-1 text-right font-data">{n1(r.wb)}%</td>
                    <td className={`px-2 py-1 text-right font-data ${renk(r.rp)}`}>{pct(r.rp)}</td>
                    <td className={`px-2 py-1 text-right font-data ${renkBench(r.rb)}`}>{pct(r.rb)}</td>
                    <td className={`px-2 py-1 text-right font-data ${renk(r.aa)}`}>{isaretli(r.aa)}</td>
                    <td className={`px-2 py-1 text-right font-data ${renk(r.ss)}`}>{isaretli(r.ss)}</td>
                    <td className={`px-2 py-1 text-right font-data font-bold ${renk(r.aa + r.ss)}`}>{isaretli(r.aa + r.ss)}</td>
                  </tr>
                ))}
                {Math.abs(p.ek) > 0.005 && (
                  <tr className="border-t border-line">
                    <td className="px-2 py-1" colSpan={7}>
                      Benchmark extra-return leg{p.ek_yillik ? ` (+${p.ek_yillik}% per year)` : ""}
                    </td>
                    <td className={`px-2 py-1 text-right font-data font-bold ${renk(p.ek)}`}>{isaretli(p.ek)}</td>
                  </tr>
                )}
                <tr className="border-t-2 border-line-strong bg-bg-sunken font-bold">
                  <td className="px-2 py-1">Total</td>
                  <td colSpan={2} />
                  <td className={`px-2 py-1 text-right font-data ${renk(p.rp)}`}>{pct(p.rp)}</td>
                  <td className={`px-2 py-1 text-right font-data ${renkBench(p.rb)}`}>{pct(p.rb)}</td>
                  <td className={`px-2 py-1 text-right font-data ${renk(p.aa)}`}>{isaretli(p.aa)}</td>
                  <td className={`px-2 py-1 text-right font-data ${renk(p.ss)}`}>{isaretli(p.ss)}</td>
                  <td className={`px-2 py-1 text-right font-data ${renk(p.aktif)}`}>{isaretli(p.aktif)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <Dipnot>
        Brinson-Fachler attribution, computed daily and chained with the Carino method; allocation, selection and the extra-return leg add up to the active
        return (percentage points). Allocation = (account weight − benchmark weight) × (asset-class benchmark return − total benchmark return). Selection
        (including interaction) = account weight × (asset-class account return − asset-class benchmark return). Weights are period averages; funds are
        looked through to their asset-class shares; cash is treated as TRY fixed income. Account returns are time-weighted, before tax.
      </Dipnot>
    </div>
  );
}

// 13 — Cash flow and income
export function DpmNakitSlayti({ d }: { d: DpmPanelVerisi }) {
  const k = d.nakit;
  const bin = (v: number) => (v === 0 ? "–" : isaretli(v * 1000, (x) => Math.round(x).toLocaleString("en-US")));
  const net = k.giris + k.cikis + k.ayni_giris + k.ayni_cikis;
  const satirlar: [string, number, boolean?][] = [
    ["Cash contributions", k.giris],
    ["Cash withdrawals", k.cikis],
    ["Securities transferred in", k.ayni_giris],
    ["Securities transferred out", k.ayni_cikis],
    ["Net external flow", net, true],
    ["Coupons, dividends and profit shares received", k.gelir],
    ["Withholding tax and fees", k.ucret],
    ["Equity trading commissions", k.komisyon],
  ];
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Cash Flow & Income" alt={`External flows, income and costs, ${donem(d)} (TRY thousands)`} />
      <div className="grid flex-1 content-start gap-5" style={{ gridTemplateColumns: "1.3fr 1fr" }}>
        <div className="overflow-hidden rounded-lg border border-line">
          <table className="w-full table-fixed text-[13px]">
            <colgroup>
              <col style={{ width: "68%" }} />
              <col style={{ width: "32%" }} />
            </colgroup>
            <thead>
              <tr className="bg-accent text-white">
                <th className="px-4 py-2 text-left text-xs font-semibold uppercase tracking-wide">Item</th>
                <th className="px-4 py-2 text-right text-xs font-semibold uppercase tracking-wide">TRY thousand</th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map(([ad, v, kalin]) => (
                <tr key={ad} className={`border-t border-line ${kalin ? "bg-bg-sunken font-bold" : ""}`}>
                  <td className="px-4 py-2">{ad}</td>
                  <td className={`px-4 py-2 text-right font-data ${renk(v)}`}>{bin(v)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-line-strong bg-accent-soft font-bold">
                <td className="px-4 py-2">Return before tax / after tax</td>
                <td className="px-4 py-2 text-right font-data">
                  {pct(k.brut)} / {pct(k.net)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="rounded-lg border border-line px-5 py-4 text-[12px] leading-relaxed text-ink-soft">
          <div className="mb-2 font-display text-base font-bold text-accent">How to read this</div>
          <p className="mb-2">
            Returns on the previous slides are time-weighted: deposits, withdrawals and securities transferred in or out are removed from the return, so the
            figures reflect investment performance rather than the size of client flows.
          </p>
          <p>
            Income (coupons, dividends, fund profit shares) is included in performance. Withholding tax and fees are deducted from the after-tax return only;
            the headline time-weighted series is shown before tax.
          </p>
        </div>
      </div>
      <Dipnot>Source: account transaction ledger, {kisaTarih(k.bas)} – {kisaTarih(k.bitis)}. Amounts in TRY thousands.</Dipnot>
    </div>
  );
}

// 14/15 — Security-level history (weight in account and price), 4 securities per slide
export function DpmMenkulGecmisSlayti({ d, adlar, bolum, toplamBolum }: { d: DpmPanelVerisi; adlar: Record<string, string>; bolum: number; toplamBolum: number }) {
  const kartlar = d.gecmis.slice(bolum * 4, bolum * 4 + 4);
  return (
    <div className="flex h-full flex-col">
      <Baslik
        baslik="Security-Level History"
        alt={`Weight in the account and price of the largest holdings, ${donem(d)} (${bolum + 1} of ${toplamBolum})`}
      />
      <div className="grid flex-1 content-start gap-4" style={{ gridTemplateColumns: "1fr 1fr" }}>
        {kartlar.map((s, j) => {
          const fiyatlar = s.fiyat.filter((x): x is number => x != null);
          const degisim = fiyatlar.length > 1 ? (fiyatlar[fiyatlar.length - 1] / fiyatlar[0] - 1) * 100 : null;
          const renkSeri = PALET[(bolum * 4 + j) % PALET.length];
          return (
            <div key={s.kod} className="rounded-lg border border-line px-4 py-3">
              <div className="mb-2">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-lg font-bold text-accent">{s.kod}</span>
                  <span className="font-data text-[11px] text-ink-soft">
                    Weight <b className="text-ink">{n1(s.son)}%</b> · Price since start{" "}
                    <b className={renk(degisim)}>{degisim == null ? "–" : pct(degisim)}</b>
                  </span>
                </div>
                <div className="h-3 text-[10px] leading-3 text-ink-soft">{adlar[s.kod] ?? "Listed equity"}</div>
              </div>
              <div className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-ink-faint">Weight in account (%)</div>
              <DpmMiniGrafik tarihler={d.tarihler} degerler={s.agirlik} renk={renkSeri} alan yukseklik={78} />
              <div className="mb-1 mt-2 text-[9px] font-semibold uppercase tracking-wide text-ink-faint">Price (TRY)</div>
              <DpmMiniGrafik tarihler={d.tarihler} degerler={s.fiyat} renk="#d77210" yukseklik={78} />
            </div>
          );
        })}
      </div>
      <Dipnot>Weights are shares of total account value. Fund prices are daily unit prices; equity prices are daily closes.</Dipnot>
    </div>
  );
}

// 16 — Return summary by security
export function DpmGetiriOzetiSlayti({ d, adlar }: { d: DpmPanelVerisi; adlar: Record<string, string> }) {
  const sutun = (v: number | null) => <span className={renk(v)}>{pct(v)}</span>;
  const sutunBench = (v: number | null) => <span className={renkBench(v)}>{pct(v)}</span>;
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Return Summary by Security" alt={`Price return of each holding since the start of the period, over the last month and the last three months, to ${uzunTarih(d.bitis)}`} />
      <div className="overflow-hidden rounded-lg border border-line">
        <table className="w-full table-fixed text-[11.5px]">
          <colgroup>
            <col style={{ width: "40%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "15%" }} />
            <col style={{ width: "15%" }} />
          </colgroup>
          <thead>
            <tr className="bg-accent text-white">
              {["Security", "Weight", "Since start", "Last 1 month", "Last 3 months"].map((h, i) => (
                <th key={h} className={`px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide ${i === 0 ? "text-left" : "text-right"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.getiri_ozeti.flatMap((g) => [
              <tr key={g.ad} className="border-t border-line-strong bg-accent-soft">
                <td className="px-3 py-1 font-bold text-accent" colSpan={5}>
                  {g.ad} <span className="ml-2 font-normal text-ink-soft">{n1(g.oran)}%</span>
                </td>
              </tr>,
              ...g.kalemler.flatMap((k) => {
                const temettu = k.bas_div != null || k.ay1_div != null || k.ay3_div != null;
                return [
                  <tr key={g.ad + k.kod} className="border-t border-line">
                    <td className="px-3 py-0.5 pl-6">
                      <b className="text-ink">{k.kod}</b>
                      {adlar[k.kod] && <span className="ml-2 text-[10px] text-ink-soft">{adlar[k.kod]}</span>}
                    </td>
                    <td className="px-3 py-0.5 text-right font-data">{n2(k.oran)}%</td>
                    <td className="px-3 py-0.5 text-right font-data font-semibold">{sutun(k.bas)}</td>
                    <td className="px-3 py-0.5 text-right font-data font-semibold">{sutun(k.ay1)}</td>
                    <td className="px-3 py-0.5 text-right font-data font-semibold">{sutun(k.ay3)}</td>
                  </tr>,
                  ...(temettu
                    ? [
                        <tr key={g.ad + k.kod + "d"}>
                          <td className="px-3 py-0.5 pl-10 text-[10px] italic text-ink-faint">↳ dividends included</td>
                          <td />
                          <td className="px-3 py-0.5 text-right font-data text-[10.5px] italic">{sutun(k.bas_div)}</td>
                          <td className="px-3 py-0.5 text-right font-data text-[10.5px] italic">{sutun(k.ay1_div)}</td>
                          <td className="px-3 py-0.5 text-right font-data text-[10.5px] italic">{sutun(k.ay3_div)}</td>
                        </tr>,
                      ]
                    : []),
                ];
              }),
            ])}
            {d.bench_bilesen.length > 0 && (
              <tr className="border-t-2 border-line-strong bg-bg-sunken">
                <td className="px-3 py-1 font-bold text-ink-soft" colSpan={5}>
                  Benchmark components
                </td>
              </tr>
            )}
            {d.bench_bilesen.map((b) => (
              <tr key={b.ad} className="border-t border-line">
                <td className="px-3 py-0.5 pl-6 text-ink-soft">{b.ad}</td>
                <td className="px-3 py-0.5 text-right font-data">{n1(b.agirlik)}%</td>
                <td className="px-3 py-0.5 text-right font-data font-semibold">{sutunBench(b.bas)}</td>
                <td className="px-3 py-0.5 text-right font-data font-semibold">{sutunBench(b.ay1)}</td>
                <td className="px-3 py-0.5 text-right font-data font-semibold">{sutunBench(b.ay3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dipnot>
        Weight = share of total account value on the report date. Fund returns are unit-price returns; for dividend-paying holdings a second line shows the
        return with dividends included. Benchmark: BIST 100 index return plus 5% per year (the extra return is applied outside the components).
      </Dipnot>
    </div>
  );
}

// Drawdown from peak
export function DpmDrawdownSlayti({ d }: { d: DpmPanelVerisi }) {
  const m = d.metrikler;
  return (
    <div className="flex h-full flex-col">
      <Baslik baslik="Drawdown from Peak" alt={`Decline from the running high of the time-weighted return index, account vs benchmark, ${donem(d)}`} />
      <div className="grid flex-1 gap-5" style={{ gridTemplateColumns: "minmax(0, 1fr) 62mm" }}>
        <div className="rounded-lg border border-line px-3 py-3">
          <div className="mb-1 flex gap-4 text-[11px] text-ink-soft">
            <span><span className="mr-1.5 inline-block h-0.5 w-5 align-middle" style={{ background: "var(--accent)" }} />Account</span>
            <span><span className="mr-1.5 inline-block h-0.5 w-5 align-middle" style={{ background: "var(--accent-warm)" }} />Benchmark</span>
          </div>
          <DpmDrawdownGrafigi tarihler={d.tarihler} portfoy={d.drawdown.portfoy} benchmark={d.drawdown.benchmark} yukseklik={410} />
        </div>
        <div className="space-y-3">
          <div className="rounded-lg border border-line bg-bg-sunken px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">Maximum drawdown · account</div>
            <div className="font-display text-3xl font-bold text-accent">{n2(m.maks_dusus)}%</div>
            <div className="text-[10px] text-ink-soft">
              {kisaTarih(m.maks_dusus_bas)} → {kisaTarih(m.maks_dusus_bit)}
            </div>
          </div>
          <div className="rounded-lg border border-line bg-bg-sunken px-4 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">Maximum drawdown · benchmark</div>
            <div className={`font-display text-3xl font-bold ${renkBench(m.bench_maks_dusus)}`}>{n2(m.bench_maks_dusus)}%</div>
            <div className="text-[10px] text-ink-soft">BIST 100 index return + 5% per year</div>
          </div>
          <div className="rounded-lg border border-line px-4 py-3 text-[11px] leading-snug text-ink-soft">
            The account&apos;s deepest decline was about {n1(Math.abs(m.maks_dusus / m.bench_maks_dusus) * 100)}% of the benchmark&apos;s.
          </div>
        </div>
      </div>
      <Dipnot>Drawdown = index level ÷ highest previous level − 1, computed daily on the time-weighted, before-tax return series.</Dipnot>
    </div>
  );
}

// Realized and unrealized profit/loss on the equity positions, TRY thousands (rows split across slides)
export function DpmKzSlayti({ d, bolum, toplamBolum, satirSayisi }: { d: DpmPanelVerisi; bolum: number; toplamBolum: number; satirSayisi: number }) {
  const k = d.kz;
  const satirlar = k.satirlar.slice(bolum * satirSayisi, (bolum + 1) * satirSayisi);
  const son = bolum === toplamBolum - 1;
  const bin = (v: number) => (v === 0 ? "–" : isaretli(v / 1000, (x) => Math.round(x).toLocaleString("en-US")));
  const baslik = ["Security", "Cost", "Dividends", "Realized P/L", "Unrealized P/L", "Total P/L", "Return"];
  const binIsaretsiz = (v: number) => (v === 0 ? "–" : Math.round(v / 1000).toLocaleString("en-US"));
  const hucre = (v: number, kalin?: boolean, isaretsiz?: boolean) => (
    <td className={`px-3 py-0.5 text-right font-data ${kalin ? "font-bold" : ""}`}>{isaretsiz ? binIsaretsiz(v) : bin(v)}</td>
  );
  return (
    <div className="flex h-full flex-col">
      <Baslik
        baslik="Equity Profit & Loss"
        alt={`Realized and unrealized profit and loss of the equity positions, ${kisaTarih(k.bas)} – ${kisaTarih(k.bitis)}, TRY thousands (${bolum + 1} of ${toplamBolum})`}
      />
      <div className="overflow-hidden rounded-lg border border-line">
        <table className="w-full table-fixed text-[11px]">
          <colgroup>
            <col style={{ width: "19%" }} />
            {Array.from({ length: 6 }).map((_, i) => (
              <col key={i} style={{ width: `${81 / 6}%` }} />
            ))}
          </colgroup>
          <thead>
            <tr className="bg-accent text-white">
              {baslik.map((h, i) => (
                <th key={h} className={`px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide ${i === 0 ? "text-left" : "text-right"}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {satirlar.map((r) => (
              <tr key={r.kod} className="border-t border-line">
                <td className="px-3 py-0.5 font-bold text-ink">
                  {r.kod}
                  {r.acik && <span className="ml-1.5 text-[9px] font-normal text-accent">● open</span>}
                </td>
                {hucre(r.maliyet, false, true)}
                {hucre(r.temettu, false, true)}
                {hucre(r.gerceklesen)}
                {hucre(r.gerceklesmeyen)}
                {hucre(r.kz, true)}
                <td className="px-3 py-0.5 text-right font-data font-semibold">{r.getiri == null ? "–" : pct(r.getiri)}</td>
              </tr>
            ))}
            {son && (
              <tr className="border-t-2 border-line-strong bg-bg-sunken font-bold">
                <td className="px-3 py-1">Total</td>
                {hucre(k.toplam.maliyet, true, true)}
                {hucre(k.toplam.temettu, true, true)}
                {hucre(k.toplam.gerceklesen, true)}
                {hucre(k.toplam.gerceklesmeyen, true)}
                {hucre(k.toplam.kz, true)}
                <td className="px-3 py-1 text-right font-data">{pct(k.toplam.getiri)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Dipnot>
        Based on the account&apos;s trade ledger ({k.islem_sayisi} buy/sell transactions). Cost = start-of-period value plus purchases; total P/L = sales proceeds + dividends +
        end-of-period value − cost. Realized P/L uses FIFO matching; unrealized P/L is on positions still open (● open). Return = total P/L ÷ cost. Commissions excluded.
        Quantities and prices are omitted. Sorted by total P/L.
      </Dipnot>
    </div>
  );
}
