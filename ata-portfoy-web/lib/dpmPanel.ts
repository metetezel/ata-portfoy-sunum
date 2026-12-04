import "server-only";
import path from "node:path";
import fs from "node:fs";

// Yabancı yatırımcı sunumu, slayt 7 — bir DPM müşteri hesabının getiri paneli. build_dpm_panel.py
// üretir; dosya .gitignore'da (repo public, müşteri verisi). Dosya yoksa null döner ve slayt atlanır.
export type DpmPanelVerisi = {
  baslangic: string;
  bitis: string;
  benchmark_tanim: string | null;
  tarihler: string[];
  portfoy: number[];
  benchmark: number[];
  metrikler: {
    donem_getirisi: number;
    bench_donem_getirisi: number;
    yillik_getiri: number;
    bench_yillik_getiri: number;
    volatilite: number;
    bench_volatilite: number;
    maks_dusus: number;
    maks_dusus_bas: string;
    maks_dusus_bit: string;
    bench_maks_dusus: number;
    sharpe: number;
    bench_sharpe: number;
    risksiz_yillik: number;
    beta: number;
    tracking_error: number;
    bilgi_orani: number;
    yukari_yakalama: number;
    asagi_yakalama: number;
    pozitif_gun: number;
    en_iyi_gun: number;
    en_kotu_gun: number;
  };
  donemsel: {
    donem: string;
    baslangic: string;
    portfoy_tl: number;
    bench_tl: number;
    fark_tl: number;
    portfoy_usd: number;
    bench_usd: number;
    usdtry: number;
  }[];
  // Getiri dışındaki bölümler (build_dpm_panel.py > detay_bolumleri)
  dagilim: SeriGrubu[];
  exposure: SeriGrubu[];
  karsilastirma: { ad: string; portfoy: number; bench_efektif: number; bench_nominal: number }[];
  aktif_agirlik: SeriGrubu[];
  atif: {
    ad: string;
    bas: string;
    bit: string;
    rp: number;
    rb: number;
    aktif: number;
    aa: number;
    ss: number;
    ek: number;
    ek_yillik: number | null;
    satirlar: { ad: string; wp: number; wb: number; rp: number; rb: number; aa: number; ss: number }[];
  }[];
  nakit: {
    giris: number;
    cikis: number;
    ayni_giris: number;
    ayni_cikis: number;
    gelir: number;
    ucret: number;
    komisyon: number;
    brut: number;
    net: number;
    bas: string;
    bitis: string;
  };
  guncel: { tarih: string; gruplar: { ad: string; agirlik: number; kalemler: { ad: string; kod: string | null; agirlik: number }[] }[] };
  getiri_ozeti: {
    ad: string;
    oran: number;
    kalemler: {
      kod: string;
      oran: number;
      bas: number | null;
      ay1: number | null;
      ay3: number | null;
      bas_div: number | null;
      ay1_div: number | null;
      ay3_div: number | null;
    }[];
  }[];
  bench_bilesen: { ad: string; agirlik: number; efektif: number | null; bas: number | null; ay1: number | null; ay3: number | null }[];
  gecmis: { kod: string; son: number; agirlik: number[]; fiyat: (number | null)[] }[];
  drawdown: { portfoy: number[]; benchmark: number[] };
  kz: {
    bas: string;
    bitis: string;
    islem_sayisi: number;
    satirlar: { kod: string; maliyet: number; temettu: number; gerceklesen: number; gerceklesmeyen: number; kz: number; getiri: number | null; acik: boolean }[];
    toplam: { maliyet: number; temettu: number; gerceklesen: number; gerceklesmeyen: number; kz: number; getiri: number };
  };
};

export type SeriGrubu = { ad: string; son: number; degerler: number[] };

export function getDpmPanel(): DpmPanelVerisi | null {
  const dosya = path.join(process.cwd(), "data", "dpm_panel.json");
  if (!fs.existsSync(dosya)) return null;
  return JSON.parse(fs.readFileSync(dosya, "utf-8"));
}
