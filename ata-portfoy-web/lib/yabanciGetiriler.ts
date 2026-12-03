import "server-only";
import path from "node:path";
import fs from "node:fs";

// Yabancı yatırımcı (İngilizce) sunumunun takvim yılı getirileri — build_yabanci_getiriler.py
// üretir (kaynak ve metodoloji o script'in docstring'inde). Elle düzenlenmez.
export type DonemGetirisi = {
  tl: number;
  usd: number;
  // Fon dönemin başında yoksa (ör. LRT 2023), getirinin hesaplandığı ilk fiyat günü.
  kismi_baslangic: string | null;
};

export type YabanciGetiriler = {
  bitis: string;
  donemler: string[];
  fonlar: Record<
    string,
    {
      ilk_fiyat_tarihi: string;
      getiriler: Record<string, DonemGetirisi | null>;
      // AYA: temettü dahil getirilerin yanında yalnızca fiyat bazlı (temettü hariç) getiri.
      temettu_dahil?: boolean;
      sadece_fiyat?: Record<string, DonemGetirisi | null>;
    }
  >;
  dpm: { veri_var: boolean; getiriler: Record<string, DonemGetirisi | null>; not?: string };
  usdtry: Record<string, number>;
};

export function getYabanciGetiriler(): YabanciGetiriler {
  const dosya = path.join(process.cwd(), "data", "yabanci_getiriler.json");
  return JSON.parse(fs.readFileSync(dosya, "utf-8"));
}
