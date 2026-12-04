"""
Yabanci yatirimci (Ingilizce) sunumu icin takvim yili getirileri.

Etem Oztekin'in 2026-12-03 tarihli talebi: AAL, DGH, AAV, AYA, LRT, ANZ fonlarinin
2021-2022-2023-2024-2025 tum yil + 2026 YTD getirileri, TL ve USD (iki kolon) +
isimsiz bir DPM hesabinin ayni donemdeki TL/USD getirisi.

Kaynak
------
* Fon TL fiyatlari: COPY Fon Brosur.xlsx / "Price" sayfasi (Farshad'in TEFAS-beslemeli
  dosyasi; build_fiyat_serisi.py ile ayni kaynak). Sutun konumlari "FON KODU"
  basliginda dogrulandi (2026-12-03): AAL=5, AYA=7, AAV=14, LRT=17, DGH=19, ANZ=21.
  TEFAS'in kendi API'si 5 yildan eski baslangic tarihi kabul etmedigi icin 2021
  tam yil getirisi (31.12.2020 baz fiyati) TEFAS'tan cekilemiyor — Brosur'de var.
* USD/TRY: Yahoo Finance TRY=X gunluk kapanis (build_endeks_serisi.py ile ayni kaynak).
  USD getiri = (fon_TL_fiyat / USDTRY) oraninin degisimi.
* DPM: dpm_getirileri_girdi.json (elle doldurulur, yillik TL getiriler %). USD
  getirisi ayni kurla bu script'te hesaplanir. Bos birakilirsa slayt "veri bekleniyor"
  gosterir — rakam UYDURULMAZ.

Bilinen durumlar
----------------
* LRT: fon 31.07.2023'te basladi (TEFAS'ta ondan onceki gunler 0.0; Mete teyit etti).
  Brosur'de 2020-03-30 ile 2023-07-28 arasi bosluk ve 28.07.2023'te 1.0 yer tutucu
  var — hepsi atilir, 2023 "kismi yil" (31.07.2023'ten) olarak isaretlenir,
  2021-2022 n/a.
* Fiyat tarihi: sunum kapagindaki tarih (Kapak_Ozet!Tarih) bitis tarihidir. TEFAS
  fiyatlari ertesi gun kesinlesir; haftalik PDF'teki rakamlarla ~0.3-0.5 puan fark
  buradan gelebilir (kontrol edildi: AAV 1Y 8.1 vs PDF 7.6, 5Y yillik 56.1 vs 56.3).
"""
import datetime
import json
import os
import re
import sys

import openpyxl
import requests

KLASOR = os.path.dirname(os.path.abspath(__file__))
CIKTI = os.path.join(KLASOR, "ata-portfoy-web", "data", "yabanci_getiriler.json")
DPM_GIRDI = os.path.join(KLASOR, "dpm_getirileri_girdi.json")
VERI_KAYNAGI = os.path.join(KLASOR, "Veri_Kaynagi.xlsx")

BROSUR_KLASORLERI = [
    r"\\atafiles\Ata.Portföy\Farshad\Fonlar",
    r"Z:\Farshad\Fonlar",
]
# Fon kodu -> Price sayfasindaki sutun konumu (0 tabanli, 1 = tarih sutunu)
SUTUNLAR = {"AAL": 5, "AYA": 7, "AAV": 14, "LRT": 17, "DGH": 19, "ANZ": 21}
YILLAR = [2021, 2022, 2023, 2024, 2025]
LRT_BASLANGIC = datetime.date(2023, 7, 31)


def brosur_yolu():
    env = os.environ.get("FON_BROSUR_YOLU")
    if env:
        return env
    # Dosya adinda Turkce karakter var — Unicode normalizasyon sorununa karsi
    # (bkz. Pazartesi_Rutini.md) regex ile eslestir, tam ad karsilastirma yok.
    desen = re.compile(r"^COPY Fon Bro.{2,3}r\.xlsx$")
    for k in BROSUR_KLASORLERI:
        try:
            for ad in os.listdir(k):
                if desen.match(ad):
                    return os.path.join(k, ad)
        except OSError:
            continue
    sys.exit("COPY Fon Brosur.xlsx bulunamadi (FON_BROSUR_YOLU ayarlayin).")


def bitis_tarihi():
    wb = openpyxl.load_workbook(VERI_KAYNAGI, read_only=True, data_only=True)
    satir = next(wb["Kapak_Ozet"].iter_rows(min_row=2, max_row=2, values_only=True))
    t = satir[0]
    return t.date() if isinstance(t, datetime.datetime) else datetime.date.fromisoformat(str(t)[:10])


def fon_serileri(yol, baslangic_yili):
    wb = openpyxl.load_workbook(yol, read_only=True, data_only=True)
    ws = wb["Price"]
    seri = {k: {} for k in SUTUNLAR}
    for r in ws.iter_rows(min_row=13, values_only=True):
        d = r[1]
        if not isinstance(d, datetime.datetime) or d.year < baslangic_yili:
            continue
        for kod, c in SUTUNLAR.items():
            v = r[c] if c < len(r) else None
            if isinstance(v, (int, float)) and v > 0:
                seri[kod][d.date()] = float(v)
    return seri


def aya_temettu_dahil_seri(yol, fiyat_serisi):
    """AYA "kar payi odeyen" fon: ceyreklik kar payi dagitir, dagitilan kar payi birim fiyattan
    dusuldugu icin SADECE fiyat bazli getiri temettuyu gostermez (2025: fiyat %12.0, temettu
    dahil %28.8). Brosur > "Temettu Dahil Getiri" sayfasi kar paylari yeniden yatirilmis
    "Temettu Dahil Fiyat Endeksi"ni (kolon 5, 100 = 2022-04-11) verir. Dogrulandi (2026-12-04):
    1 yillik fiyat -%4.11 / temettu dahil +%5.78, Brosur A-S-U sayfasiyla birebir ayni.
    Serinin basladigi 2022-04-11'e kadar fiyat serisi kullanilir (ilk kar payi 2022-07-01, oncesinde
    dagitim yok); sonrasi: fiyat(t0) * endeks(t) / 100 -> ayni birimde, kesintisiz seri."""
    wb = openpyxl.load_workbook(yol, read_only=True, data_only=True)
    ws = wb["Temettü Dahil Getiri"]
    fiyat, endeks = {}, {}
    for r in ws.iter_rows(min_row=4, values_only=True):
        d = r[0]
        if isinstance(d, datetime.datetime) and isinstance(r[1], (int, float)) and isinstance(r[5], (int, float)):
            fiyat[d.date()] = float(r[1])
            endeks[d.date()] = float(r[5])
    if not endeks:
        sys.exit("'Temettu Dahil Getiri' sayfasinda AYA endeksi okunamadi.")
    t0 = min(endeks)
    birlesik = {t: v for t, v in fiyat_serisi.items() if t < t0}
    for t, e in endeks.items():
        birlesik[t] = fiyat[t0] * e / 100.0
    return birlesik


def bosluk_sonrasi(seri, gun=20):
    """Son >gun gunluk veri bosluktan onceki kismi at (LRT icin)."""
    tarihler = sorted(seri)
    for i in range(len(tarihler) - 1, 0, -1):
        if (tarihler[i] - tarihler[i - 1]).days > gun:
            return {t: seri[t] for t in tarihler[i:]}
    return seri


def usdtry(baslangic, bitis):
    h = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
    p1 = int(datetime.datetime.combine(baslangic, datetime.time()).timestamp())
    p2 = int(datetime.datetime.combine(bitis + datetime.timedelta(days=5), datetime.time()).timestamp())
    url = f"https://query1.finance.yahoo.com/v8/finance/chart/TRY=X?period1={p1}&period2={p2}&interval=1d"
    r = requests.get(url, headers=h, timeout=30).json()["chart"]["result"][0]
    out = {}
    for t, c in zip(r["timestamp"], r["indicators"]["quote"][0]["close"]):
        if c:
            out[datetime.date.fromtimestamp(t)] = float(c)
    return out


def son_deger(seri, gun):
    """gun veya oncesindeki son gozlem (tarih, deger)."""
    adaylar = [t for t in seri if t <= gun]
    if not adaylar:
        return None
    t = max(adaylar)
    return t, seri[t]


def donem_getirisi(seri, fx, a, b):
    """(a, b] arasi TL ve USD getiri (%) ve kismi donem baslangici."""
    ilk = min(seri)
    kismi = None
    ba = son_deger(seri, a)
    if ba is None or (ilk > a and ba[0] == ilk and ilk > a):
        # baz tarihinde fon yok
        if ilk >= b:
            return None
        ba = (ilk, seri[ilk])
        kismi = ilk
    bb = son_deger(seri, b)
    if bb is None or bb[0] <= ba[0]:
        return None
    tl = bb[1] / ba[1] - 1
    usd = (bb[1] / son_deger(fx, bb[0])[1]) / (ba[1] / son_deger(fx, ba[0])[1]) - 1
    return {"tl": round(tl * 100, 1), "usd": round(usd * 100, 1),
            "kismi_baslangic": kismi.isoformat() if kismi else None}


def main():
    bitis = bitis_tarihi()
    sinirlar = [datetime.date(y, 12, 31) for y in [2020] + YILLAR] + [bitis]
    etiketler = [str(y) for y in YILLAR] + [f"{bitis.year} YTD"]
    yol = brosur_yolu()
    print("Brosur:", yol, "| bitis:", bitis)
    seri = fon_serileri(yol, 2020)
    seri["LRT"] = bosluk_sonrasi(seri["LRT"])
    # LRT'nin gercek baslangici 31.07.2023 (TEFAS: 18/19/28 Temmuz fiyati 0.0 = fon yok;
    # Brosur'un 28.07.2023'teki 1.0 degeri yer tutucu). Oncesini at.
    seri["LRT"] = {t: v for t, v in seri["LRT"].items() if t >= LRT_BASLANGIC}
    aya_sadece_fiyat = seri["AYA"]
    seri["AYA"] = aya_temettu_dahil_seri(yol, aya_sadece_fiyat)
    fx = usdtry(datetime.date(2019, 12, 1), bitis)

    def hesapla(s):
        return {e: donem_getirisi(s, fx, a, b) for e, a, b in zip(etiketler, sinirlar, sinirlar[1:])}

    fonlar = {kod: {"ilk_fiyat_tarihi": min(s).isoformat(), "getiriler": hesapla(s), "temettu_dahil": kod == "AYA"}
              for kod, s in seri.items()}

    # Temettu etkisini ayri gostermek icin AYA'nin yalnizca fiyat bazli (temettu haric) getirisi
    fonlar["AYA"]["sadece_fiyat"] = hesapla(aya_sadece_fiyat)

    dpm = {"veri_var": False, "getiriler": {}}
    if os.path.exists(DPM_GIRDI):
        girdi = json.load(open(DPM_GIRDI, encoding="utf-8"))
        tl = girdi.get("tl_getiri_yuzde", {})
        out = {}
        for e, a, b in zip(etiketler, sinirlar, sinirlar[1:]):
            v = tl.get(e)
            if v is None:
                out[e] = None
                continue
            usd = (1 + v / 100) / (son_deger(fx, b)[1] / son_deger(fx, a)[1]) - 1
            out[e] = {"tl": round(float(v), 1), "usd": round(usd * 100, 1), "kismi_baslangic": None}
        dpm = {"veri_var": any(x is not None for x in out.values()), "getiriler": out,
               "not": girdi.get("not", "")}

    kurlar = {str(b): round(son_deger(fx, b)[1], 4) for b in sinirlar}
    json.dump({"bitis": bitis.isoformat(), "donemler": etiketler, "fonlar": fonlar, "dpm": dpm, "usdtry": kurlar},
              open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Yazildi:", CIKTI)
    for kod, f in fonlar.items():
        print(kod, {e: (None if g is None else (g["tl"], g["usd"], g["kismi_baslangic"])) for e, g in f["getiriler"].items()})


if __name__ == "__main__":
    main()
