import { getRaporTarihi, getKapakOzet, getEkip, getFonKatalog } from "@/lib/veriKaynagi";
import { getYabanciGetiriler } from "@/lib/yabanciGetiriler";
import { Sayfa } from "@/components/Sayfa";
import { SirketlerSemasi } from "@/components/SirketlerSemasi";
import { YabanciGetiriTablosu, type YabanciGetiriSatiri } from "@/components/YabanciGetiriTablosu";
import { DpmBarGrafik } from "@/components/DpmBarGrafik";
import { getDpmPanel } from "@/lib/dpmPanel";
import { DpmHesapPaneli } from "@/components/DpmHesapPaneli";
import {
  DpmDagilimSlayti,
  DpmGuncelPortfoySlayti,
  DpmExposureSlayti,
  DpmAktifAgirlikSlayti,
  DpmAtifSlayti,
  DpmNakitSlayti,
  DpmMenkulGecmisSlayti,
  DpmDrawdownSlayti,
  DpmKzSlayti,
  DpmGetiriOzetiSlayti,
} from "@/components/DpmDetaySlaytlari";

// Yabancı yatırımcı için kısa (6 slayt) İngilizce tanıtım — Etem Öztekin'in
// 2026-12-03 talebi. Haftalık /sunum'dan bağımsız: mevcut Türkçe deck'e dokunmaz,
// aynı Sayfa kabuğunu ve export hattını kullanır. İçerik taslaktır; hizmet
// metinleri deck'teki mevcut bilgilerden türetildi (bkz. Pazartesi_Rutini.md
// "Yabancı yatırımcı sunumu").

const FONLAR: Omit<YabanciGetiriSatiri, "getiriler">[] = [
  { kod: "AAL", ad: "Ata Asset Management Money Market (TL) Fund", tur: "Money market fund" },
  { kod: "DGH", ad: "Ata Money Market Hedge Fund (TRY)", tur: "Hedge fund · TRY money market" },
  { kod: "AAV", ad: "Ata Asset Management Second Equity (TL) Fund", tur: "Equity fund" },
  { kod: "AYA", ad: "Ata Dividend-Paying Equity Fund (TRY)", tur: "Equity fund · dividends reinvested" },
  { kod: "LRT", ad: "Ata Algorithmic Strategies Hedge Fund", tur: "Hedge fund · algorithmic strategies" },
  { kod: "ANZ", ad: "Ata Fourth Hedge Fund (Eurobond)", tur: "Hedge fund · USD Eurobond" },
];

// Fon_Katalog (Veri_Kaynagi.xlsx) kodlarının İngilizce adları/türleri — katalog sayfası (3).
// TEFAS (fonGnlBlgSiraliGetir, dil="EN") resmi İngilizce adı yalnızca AAL, AAV, AED, AYA için veriyor (2026-12-04);
// AAL/AAV/AED aşağıda resmi adla yazıldı. AYA'nın TEFAS İngilizcesi "First Equity Fund" (eski ad, Türkçesi artık
// "Kar Payı Ödeyen") → çeviri korundu. Kalan fonlar için resmi İngilizce ad yok → kendi çevirimiz.
const KATALOG_EN: Record<string, { ad: string; tur: string }> = {
  AYA: { ad: "Ata Dividend-Paying Equity Fund (TRY)", tur: "Equity fund" },
  AAV: { ad: "Ata Asset Management Second Equity (TL) Fund", tur: "Equity fund" },
  TLZ: { ad: "Ata Participation Equity Fund (TRY)", tur: "Equity fund" },
  URA: { ad: "Ata Energy Variable Fund", tur: "Variable fund" },
  JET: { ad: "Ata Aerospace & Defense Technologies Variable Fund", tur: "Variable fund" },
  YLC: { ad: "Ata Agriculture & Food Variable Fund", tur: "Variable fund" },
  RTG: { ad: "Ata Robotics Technologies Variable Fund", tur: "Variable fund" },
  AED: { ad: "Ata Asset Management First Variable Fund", tur: "Variable fund" },
  AAS: { ad: "Ata Fund Basket Hedge Fund", tur: "Hedge fund" },
  AI1: { ad: "Ata First Statistical Arbitrage Hedge Fund", tur: "Hedge fund" },
  LRT: { ad: "Ata Algorithmic Strategies Hedge Fund", tur: "Hedge fund" },
  ANZ: { ad: "Ata Fourth Hedge Fund (Eurobond, USD)", tur: "Hedge fund" },
  DGH: { ad: "Ata Money Market Hedge Fund (TRY)", tur: "Hedge fund" },
  AAL: { ad: "Ata Asset Management Money Market (TL) Fund", tur: "Money market fund" },
  PKF: { ad: "Ata Gold Participation Fund", tur: "Participation fund" },
  PKP: { ad: "Ata Participation Money Market Hedge Fund (TRY)", tur: "Hedge fund" },
};

const UNVANLAR: Record<string, string> = {
  "Etem Öztekin": "CEO & Member of the Board",
  "Şebnem Kaya": "Deputy General Manager, Portfolio Manager, Sales & Marketing",
  "Funda Sevgi Tunal": "Director, Sales & Marketing",
};

const HIZMETLER = [
  {
    baslik: "Mutual Funds",
    metin: "Equity, dividend-paying, participation (interest-free), variable, money market and gold funds, available to investors through TEFAS.",
  },
  {
    baslik: "Hedge Funds",
    metin: "TRY money market, fund-of-funds, USD Eurobond and algorithmic-strategy funds with differentiated risk/return profiles.",
  },
  {
    baslik: "Thematic Global Funds",
    metin: "Access to global themes — robotics & AI, aerospace & defense, uranium & nuclear energy, agriculture & food — in funds managed from Türkiye.",
  },
  {
    baslik: "Client-Dedicated Funds",
    metin: "Funds allocated exclusively to an institution or group of investors, with tailored content, product flexibility and size-based management-fee advantages.",
  },
  {
    baslik: "Discretionary Portfolio Management",
    metin: "Individually managed portfolios built around each client's mandate, risk appetite and return objectives.",
  },
  {
    baslik: "Asset Management & Investment Advisory",
    metin: "A dedicated team serving institutional and individual investors, supported by in-house research, risk management and internal control functions.",
  },
];

function uzunTarihEn(t: string | Date) {
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default async function YabanciSunumSayfasi() {
  const tarih = getRaporTarihi();
  const kapakOzet = getKapakOzet();
  const toplamFon = (kapakOzet?.Yatirim_Fon_Sayisi ?? 0) + (kapakOzet?.Serbest_Fon_Sayisi ?? 0);
  // Ekip sayfası (Veri_Kaynagi > Ekip) Türkçe deck'le ortak; Samet ve Farshad yalnızca İngilizce deck'e eklendi
  // (Etem Bey, 2026-12-04). Unvan/telefon/e-posta Outlook kişi kartlarından (2026-12-04).
  const ekip = [
    ...getEkip(),
    { Ad_Soyad: "Farshad Mirzazadeh", Unvan: "Senior Manager & Portfolio Manager", Telefon: "0212 310 63 13", Eposta: "farshad.mirzazadeh@ataportfoy.com.tr" },
    { Ad_Soyad: "Samet Zağlı", Unvan: "Deputy General Manager & Portfolio Manager", Telefon: "0212 310 63 73", Eposta: "samet.zagli@ataportfoy.com.tr" },
  ];
  // Yurt dışına satılabilecek fonlar (Mete, 2026-12-04). AI1 ve LRT Fon_Katalog'da yok →
  // risk/ücret "—" (bilgi gelince Fon_Katalog'a eklenirse otomatik dolar).
  const KATALOG_SIRASI = ["AYA", "AAV", "TLZ", "URA", "JET", "YLC", "RTG", "AED", "AAS", "AI1", "LRT", "ANZ", "DGH", "AAL", "PKF", "PKP"];
  // Fon_Katalog'da olmayan fonların yıllık yönetim ücreti — KAP fon sayfası, "Annual Management Fee
  // Rate in Fund Rules" (2026-12-04, Mete'nin isteği üzerine KAP'tan doğrulandı). Risk değeri KAP'ın
  // bu sayfalarında yok (Yatırımcı Bilgi Formu'nda) → "—".
  const KAP_UCRET: Record<string, string> = { AI1: "1.50%", LRT: "1.50%" };
  // Risk değeri: COPY Fon Broşür.xlsx > "ATA FON PERFORMANS (A-S-U)" > "Risk Değeri*" (2026-12-03). LRT bu sayfada yok.
  // LRT: TEFAS fon detay sayfası "Fon Risk Değeri 2 / 7" (Mete'nin ekran görüntüsü, 2026-12-04).
  const BROSUR_RISK: Record<string, string> = { AI1: "2", LRT: "2" };
  const katalogSatirlari = getFonKatalog();
  const katalog = KATALOG_SIRASI.map((kod) => {
    const f = katalogSatirlari.find((r) => r.Fon_Kodu === kod);
    return {
      Fon_Kodu: kod,
      Risk_Degeri_1_7: f ? String(f.Risk_Degeri_1_7) : (BROSUR_RISK[kod] ?? "—"),
      Yonetim_Ucreti: f ? String(f.Yonetim_Ucreti).replace("%", "").replace(",", ".") + "%" : (KAP_UCRET[kod] ?? "—"),
    };
  });
  const g = getYabanciGetiriler();
  const bitisEn = uzunTarihEn(g.bitis);
  const ytdEtiket = g.donemler[g.donemler.length - 1];

  const kurBitis = g.usdtry[g.bitis];
  // AUM: Etem Bey'in 2026-12-04 yorumu — USD karşılığı büyük puntoyla, altında TRY 22 bn. Veri_Kaynagi > Kapak_Ozet'te
  // 18 mr yazıyor (Türkçe haftalık deck onu kullanır, dokunulmadı); İngilizce deck'te Etem Bey'in rakamı kullanılır.
  // 22 mr / 50.79 (30.11.2026 USD/TRY) = USD 433 mn, Etem Bey'in yazdığı rakamla aynı.
  const AUM_TL_MILYAR_EN = 22;
  const aumUsdMilyon = kurBitis ? Math.round((AUM_TL_MILYAR_EN * 1000) / kurBitis) : null;

  const fonSatirlari: YabanciGetiriSatiri[] = FONLAR.map((f) => ({
    ...f,
    getiriler: g.fonlar[f.kod].getiriler,
    altSatir: g.fonlar[f.kod].sadece_fiyat
      ? { etiket: "Price return only (excl. dividends)", getiriler: g.fonlar[f.kod].sadece_fiyat! }
      : undefined,
  }));

  // USD/TRY change per period — context for why USD returns trail TRY returns.
  const kurTarihleri = Object.keys(g.usdtry).sort();
  const kurDegisimi: Record<string, number> = {};
  g.donemler.forEach((d, i) => {
    const a = g.usdtry[kurTarihleri[i]];
    const b = g.usdtry[kurTarihleri[i + 1]];
    kurDegisimi[d] = Math.round((b / a - 1) * 1000) / 10;
  });

  // Fund Performance slaytı yalnızca son 3 dönemi gösterir (Etem Bey, 2026-12-04): 2024, 2025, 2026 YTD.
  const gosterilenDonemler = g.donemler.slice(-3);

  // Slayt 7: DPM hesap paneli (data/dpm_panel.json, gitignored). Dosya yoksa slayt hiç çıkmaz.
  const dpmPanel = getDpmPanel();
  // Sayfa numarası: 6. slayttan (DPM paneli) itibaren sırayla artar; paneldeki slayt sayısı veriye göre değişir.
  let sayfaNo = 5;
  const sn = () => ++sayfaNo;
  // Fund code -> English name, used where the account panel lists holdings by code.
  const fonAdlari: Record<string, string> = Object.fromEntries(Object.entries(KATALOG_EN).map(([kod, v]) => [kod, v.ad]));
  const dpmVar = g.dpm.veri_var;
  const dpmSI = dpmPanel?.donemsel.find((r) => r.donem === "SI") ?? null;
  const pctIsaret = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
  const dpmSatiri: YabanciGetiriSatiri = {
    kod: "DPM",
    ad: "Representative discretionary account (anonymized)",
    tur: "Discretionary portfolio management",
    getiriler: g.dpm.getiriler,
  };
  const dpmGrafikVeri = g.donemler.map((d) => ({
    donem: d,
    tl: g.dpm.getiriler[d]?.tl ?? null,
    usd: g.dpm.getiriler[d]?.usd ?? null,
  }));

  return (
    // lang="en": CSS uppercase on a lang="tr" page turns "i" into dotted "İ"
    // ("FOREİGN TRADE"); the English deck needs its own text-transform locale.
    <div className="sayfa-tuvali" lang="en">
      {/* 1 — Cover */}
      <Sayfa arkaPlanGorseli="/kapak-gorseli.jpg">
        <div className="flex h-full flex-col justify-center">
          <p className="mb-4 font-data text-sm uppercase tracking-[0.15em] text-ink-soft">Investor Presentation</p>
          <h1 className="font-display text-5xl font-bold leading-[1.12] whitespace-nowrap">
            <span className="block text-accent">Asset Management</span>
            <span className="block text-accent-warm">in Türkiye</span>
          </h1>
          <p className="mt-6 font-data text-sm uppercase tracking-[0.12em] text-ink-faint">Data as of {uzunTarihEn(tarih)}</p>
        </div>
      </Sayfa>

      {/* 2 — Ata Group */}
      <Sayfa numara={1}>
        <div className="grid h-full grid-cols-[80mm_1fr] gap-8">
          <div className="flex flex-col justify-center">
            <h1 className="mb-6 font-display text-3xl font-bold text-ink text-wrap-balance">Ata Group and Its Companies</h1>
            <p className="mb-4 text-sm leading-relaxed text-ink-soft">
              Ata Holding&apos;s roots go back to Ata İnşaat, the builder of the Atatürk Dam. Seri İnşaat — one of the three members of
              the consortium that completed the Atatürk Dam Hydroelectric Power Plant within the Southeastern Anatolia Project (GAP) —
              is the first engineering company, founded in 1969 by the Group&apos;s founder Mr. Ertuğrul Kurdoğlu.
            </p>
            <p className="mb-4 text-sm leading-relaxed text-ink-soft">
              Over time, the Group&apos;s activities expanded into finance, technology, food, logistics, real estate development,
              building materials, fashion, tourism and foreign trade. Led by ATA in finance and the TAB brand in food, Ata Holding is
              the Burger King master franchisee in Türkiye and many other countries.
            </p>
            <p className="mb-4 text-sm leading-relaxed text-ink-soft">
              With more than 30 companies operating across four continents and eight countries, Ata Holding&apos;s broad portfolio
              structure provides protection against risks. The Group employs more than 30,000 people.
            </p>
          </div>
          <SirketlerSemasi dil="en" />
        </div>
      </Sayfa>

      {/* 3 — Ata Portföy */}
      <Sayfa numara={2}>
        <div className="flex h-full flex-col">
          <h1 className="mb-1 font-display text-3xl font-bold text-ink">
            About <span className="text-accent">Ata</span> <span className="text-accent-warm">Portföy</span>
          </h1>
          <p className="mb-5 text-sm text-ink-soft">
            The asset management company of Ata Holding&apos;s finance group, alongside Ata Yatırım and Ata GYO.
          </p>
          <div className="mb-5 grid grid-cols-3 gap-4">
            <div className="rounded-lg border border-line bg-bg-sunken px-5 py-3">
              <div className="font-display text-3xl font-bold text-accent">{aumUsdMilyon ? `USD ${aumUsdMilyon} mn` : `TRY ${AUM_TL_MILYAR_EN} bn`}</div>
              <div className="text-xs text-ink-soft">Assets under management · TRY {AUM_TL_MILYAR_EN} bn</div>
            </div>
            <div className="rounded-lg border border-line bg-bg-sunken px-5 py-3">
              <div className="font-display text-3xl font-bold text-accent-warm">{toplamFon}</div>
              <div className="text-xs text-ink-soft">Funds under management</div>
            </div>
            <div className="rounded-lg border border-line bg-bg-sunken px-5 py-3">
              <div className="font-display text-3xl font-bold text-accent">
                {kapakOzet?.Yatirim_Fon_Sayisi} + {kapakOzet?.Serbest_Fon_Sayisi}
              </div>
              <div className="text-xs text-ink-soft">Mutual funds + hedge funds</div>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-3 gap-x-4 gap-y-3">
            {HIZMETLER.map((h) => (
              <div key={h.baslik} className="rounded-lg border border-line px-5 py-4">
                <div className="mb-2 font-display text-base font-bold text-accent">{h.baslik}</div>
                <p className="text-[13px] leading-relaxed text-ink-soft">{h.metin}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[9px] text-ink-faint">
            As of {bitisEn}. USD equivalent at the USD/TRY rate of {kurBitis?.toLocaleString("en-US", { maximumFractionDigits: 2 })}.
          </p>
        </div>
      </Sayfa>

      {/* 4 — Fund catalog */}
      <Sayfa numara={3}>
        <div className="flex h-full flex-col">
          <h1 className="mb-1 font-display text-3xl font-bold text-ink">Our Funds</h1>
          <p className="mb-3 text-sm text-ink-soft">Selected funds managed by Ata Portföy, as of {bitisEn}</p>
          <div className="overflow-hidden rounded-lg border border-line">
            <table className="w-full table-fixed text-[12px]">
              <colgroup>
                <col style={{ width: "8%" }} />
                <col style={{ width: "48%" }} />
                <col style={{ width: "21%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <thead>
                <tr className="bg-accent text-white">
                  <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide">Code</th>
                  <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide">Fund</th>
                  <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide">Type</th>
                  <th className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide">Risk (1-7)</th>
                  <th className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide">Mgmt fee</th>
                </tr>
              </thead>
              <tbody>
                {katalog.map((f) => (
                  <tr key={f.Fon_Kodu} className="border-t border-line">
                    <td className="break-words px-3 py-1 font-bold text-accent">{f.Fon_Kodu}</td>
                    <td className="break-words px-3 py-1 text-ink">{KATALOG_EN[f.Fon_Kodu].ad}</td>
                    <td className="break-words px-3 py-1 text-ink-soft">{KATALOG_EN[f.Fon_Kodu].tur}</td>
                    <td className="px-2 py-1 text-center font-data text-ink">{f.Risk_Degeri_1_7}</td>
                    <td className="whitespace-nowrap px-2 py-1 text-center font-data text-ink">
                      {f.Yonetim_Ucreti}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[10px] leading-snug text-ink-faint">
            Risk value on a scale of 1 (lowest) to 7 (highest). Management fee is the annual fee as a percentage of fund assets.
          </p>
        </div>
      </Sayfa>

      {/* 5 — Fund returns */}
      <Sayfa numara={4}>
        <div className="flex h-full flex-col">
          <h1 className="mb-1 font-display text-3xl font-bold text-ink">Fund Performance</h1>
          <p className="mb-4 text-sm text-ink-soft">Calendar-year returns in TRY and USD, {gosterilenDonemler[0]} – {bitisEn}</p>
          <YabanciGetiriTablosu satirlar={fonSatirlari} donemler={gosterilenDonemler} referansSatiri={{ ad: "USD/TRY change", degerler: kurDegisimi }} />
          <div className="mt-4 space-y-1 text-[10px] leading-snug text-ink-faint">
            <p>
              Calendar-year returns (1 January – 31 December), net of fund management fees, before taxes, based on daily fund unit prices published on TEFAS;
              AYA returns include its quarterly dividend distributions, assumed reinvested. USD returns are the TRY return adjusted for the change in
              USD/TRY over the same period; they show what a USD-based investor would have earned after TRY depreciation. {ytdEtiket}: 31 December {Number(ytdEtiket.slice(0, 4)) - 1} – {bitisEn}.
            </p>
            <p>Past performance is not indicative of future results.</p>
          </div>
        </div>
      </Sayfa>

      {/* 6 — DPM */}
      <Sayfa numara={5}>
        <div className="flex h-full flex-col">
          <h1 className="mb-1 font-display text-3xl font-bold text-ink">Discretionary Portfolio Management</h1>
          <p className="mb-4 text-sm text-ink-soft">
            {dpmVar
              ? `Calendar-year returns of a representative client account (anonymized), 2021 – ${bitisEn}`
              : "Individually managed portfolios tailored to each client"}
          </p>
          {dpmVar ? (
            <>
              <div className="mb-3">
                <DpmBarGrafik veri={dpmGrafikVeri} yukseklik={260} />
              </div>
              <YabanciGetiriTablosu satirlar={[dpmSatiri]} donemler={g.donemler} referansSatiri={{ ad: "USD/TRY change", degerler: kurDegisimi }} />
              <p className="mt-3 text-[9px] leading-snug text-ink-faint">
                {g.dpm.not ? g.dpm.not + " " : ""}USD returns are the TRY return adjusted for the change in USD/TRY over the same period. Past performance is not
                indicative of future results.
              </p>
            </>
          ) : (
            <div className="flex flex-1 flex-col gap-3">
              {dpmSI && (
                <div>
                  <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                    Representative client account (anonymized) · since {uzunTarihEn(dpmPanel!.baslangic)} · time-weighted, before tax
                  </div>
                  <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
                    {[
                      ["Return in TRY", dpmSI.portfoy_tl, `Benchmark ${pctIsaret(dpmSI.bench_tl)}`],
                      ["Return in USD", dpmSI.portfoy_usd, `Benchmark ${pctIsaret(dpmSI.bench_usd)}`],
                      ["Active return (TRY)", dpmSI.fark_tl, "points versus benchmark"],
                    ].map(([b, v, a]) => (
                      <div key={b as string} className="rounded-lg border border-line bg-bg-sunken px-4 py-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{b}</div>
                        <div className={`font-display text-2xl font-bold text-accent`}>
                          {b === "Active return (TRY)" ? `${(v as number) > 0 ? "+" : ""}${(v as number).toFixed(1)} pts` : pctIsaret(v as number)}
                        </div>
                        <div className="text-[10px] text-ink-soft">{a}</div>
                      </div>
                    ))}
                    <div className="rounded-lg border border-line bg-bg-sunken px-4 py-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">Volatility (annual)</div>
                      <div className="font-display text-2xl font-bold text-accent">{dpmPanel!.metrikler.volatilite.toFixed(1)}%</div>
                      <div className="text-[10px] text-ink-soft">Benchmark {dpmPanel!.metrikler.bench_volatilite.toFixed(1)}%</div>
                    </div>
                  </div>
                </div>
              )}
              <div className="grid flex-1 grid-cols-[1fr_1fr] gap-5">
                <div className="flex flex-col justify-between gap-3">
                  {[
                    ["Client mandate", "The portfolio is built around the client's objectives, risk appetite and investment constraints."],
                    ["Discretion", "The portfolio manager takes investment decisions within the agreed mandate, without needing approval for each trade."],
                    ["Investment universe", "Funds managed by Ata Portföy, listed equities, deposits and money-market instruments, as set out in the mandate."],
                    ["Transparent reporting", "Account-level time-weighted return, risk measures, allocation and performance attribution versus a benchmark, in TRY and USD."],
                  ].map(([b, m]) => (
                    <div key={b} className="flex-1 rounded-lg border border-line px-5 py-2.5">
                      <div className="mb-0.5 font-display text-base font-bold text-accent">{b}</div>
                      <p className="text-[12.5px] leading-snug text-ink-soft">{m}</p>
                    </div>
                  ))}
                </div>
                <div className="overflow-hidden rounded-lg border border-line">
                  <table className="h-full w-full table-fixed text-[12px]">
                    <colgroup>
                      <col style={{ width: "22%" }} />
                      <col style={{ width: "38%" }} />
                      <col style={{ width: "40%" }} />
                    </colgroup>
                    <thead>
                      <tr className="bg-accent text-white">
                        <th className="px-3 py-2 text-left text-xs font-semibold" />
                        <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide">Mutual fund</th>
                        <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide">DPM</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["Portfolio", "Same for all fund investors", "Tailored to each client"],
                        ["Decisions", "Within the fund's rules", "Within the client's mandate"],
                        ["Universe", "The fund's stated strategy", "As set out in the client's mandate"],
                        ["Benchmark", "The fund's own benchmark", "Set for the client's portfolio"],
                        ["Reporting", "Fund-level reports and factsheets", "Account-level return, risk and attribution"],
                      ].map(([a, f, d]) => (
                        <tr key={a} className="border-t border-line">
                          <td className="break-words bg-bg-sunken px-3 py-2 font-semibold text-accent">{a}</td>
                          <td className="break-words px-3 py-2 text-ink-soft">{f}</td>
                          <td className="break-words px-3 py-2 text-ink">{d}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              {dpmPanel ? (
                <p className="text-[9px] leading-snug text-ink-faint">
                  Benchmark of the account shown: BIST 100 index return plus 5% per year. Full return, risk and attribution report of the same account on the following pages.
                  Past performance is not indicative of future results.
                </p>
              ) : (
                <div className="rounded-lg border-2 border-dashed border-accent-warm bg-bg-sunken px-5 py-3 text-center">
                  <span className="font-display text-sm font-bold text-accent-warm">DRAFT — representative account returns (TRY / USD, 2021 – {bitisEn}) to be added</span>
                </div>
              )}
            </div>
          )}
        </div>
      </Sayfa>

      {/* 7+ — the same anonymized account's analysis, one section per slide (skipped if data/dpm_panel.json is absent) */}
      {dpmPanel && (
        <>
          <Sayfa numara={sn()}>
            <DpmHesapPaneli d={dpmPanel} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmDrawdownSlayti d={dpmPanel} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmDagilimSlayti d={dpmPanel} adlar={fonAdlari} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmGuncelPortfoySlayti d={dpmPanel} adlar={fonAdlari} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmExposureSlayti d={dpmPanel} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmAktifAgirlikSlayti d={dpmPanel} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmAtifSlayti d={dpmPanel} />
          </Sayfa>
          <Sayfa numara={sn()}>
            <DpmNakitSlayti d={dpmPanel} />
          </Sayfa>
          {Array.from({ length: Math.ceil(dpmPanel.gecmis.length / 4) }, (_, i) => (
            <Sayfa key={"g" + i} numara={sn()}>
              <DpmMenkulGecmisSlayti d={dpmPanel} adlar={fonAdlari} bolum={i} toplamBolum={Math.ceil(dpmPanel.gecmis.length / 4)} />
            </Sayfa>
          ))}
          <Sayfa numara={sn()}>
            <DpmGetiriOzetiSlayti d={dpmPanel} adlar={fonAdlari} />
          </Sayfa>
          {Array.from({ length: Math.ceil(dpmPanel.kz.satirlar.length / 24) }, (_, i) => (
            <Sayfa key={"k" + i} numara={sn()}>
              <DpmKzSlayti d={dpmPanel} bolum={i} toplamBolum={Math.ceil(dpmPanel.kz.satirlar.length / 24)} satirSayisi={24} />
            </Sayfa>
          ))}
        </>
      )}

      {/* 8 — Contact */}
      <Sayfa>
        <div className="flex h-full flex-col">
          <h1 className="mb-10 font-display text-3xl font-bold text-ink">Contact — Asset Management &amp; Investment Advisory</h1>
          <div className="flex flex-1 flex-col justify-center gap-14">
            <div className="grid grid-cols-3 gap-x-14 gap-y-12">
              {ekip.map((k) => (
                <div key={k.Ad_Soyad}>
                  <p className="font-display text-2xl font-bold text-accent">{k.Ad_Soyad}</p>
                  <p className="mt-1 text-base font-semibold text-ink-soft">{UNVANLAR[k.Ad_Soyad] ?? k.Unvan}</p>
                  <p className="mt-2 font-data text-base text-ink-soft">{k.Telefon.replace(/^0/, "+90 ")}</p>
                  <p className="font-data text-base text-ink-soft">{k.Eposta}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-base font-semibold text-accent-warm">
                Ata Portföy Yönetimi A.Ş. Emirhan Cad. No:109 Atakule Kat:12 34349 Beşiktaş / Istanbul, Türkiye
              </p>
              <p className="mt-2 text-base font-semibold text-accent-warm">Tel: +90 212 310 63 60</p>
              <p className="text-base font-semibold text-accent-warm">www.ataportfoy.com.tr</p>
            </div>
          </div>
          <p className="border-t border-line pt-4 text-[9px] leading-snug text-ink-faint">
            The information in this presentation has been prepared by Ata Portföy for informational purposes only. Investment information,
            comments and recommendations do not constitute investment advisory services. Investment advisory services are provided under an
            investment advisory agreement signed between the client and brokerage houses, portfolio management companies or banks that do
            not accept deposits. The comments and recommendations herein reflect the personal views of their authors. The information
            underlying these views has been obtained from sources believed to be reliable; however, Ata Portföy does not guarantee its
            accuracy. These views may not be suitable for your financial situation or your risk and return preferences. Therefore, making
            an investment decision based solely on the information herein may not produce results in line with your expectations. Ata
            Portföy accepts no responsibility for any consequences that may arise, and cannot be held liable for any loss or damage
            incurred in any way without prior notice.
          </p>
        </div>
      </Sayfa>
    </div>
  );
}
