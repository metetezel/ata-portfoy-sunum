"""
Yabanci yatirimci (Ingilizce) sunumu - DPM hesap paneli (slayt 7).

Etem Oztekin'in istegi (2026-12-04): Z:\\portfolio_allocation_v2.html ("OPY Hesaplar Analizi")
sayfasindaki bir musteri hesabinin getiri paneli (TWR grafigi, getiri/risk kutulari, donemsel
getiri tablosu) hesap ADI gizlenerek, Ingilizce, yeni bir slayt olarak eklenecek. Hesap: Mete'nin secimi;
kodu `dpm_hesap.txt` dosyasindan (gitignored) ya da DPM_HESAP ortam degiskeninden okunur. REPO PUBLIC:
hesap numarasi/adi koda ya da nota YAZILMAZ.

Kaynak ve metodoloji
--------------------
* ACCOUNTS[hesap] serileri HTML'den okunur: perf (TWR, baz 100, vergi oncesi, dis akis duzeltmeli),
  bench (benchmark, baz 100), dates_full. USD_KUR ve RF_ENDEKS (KYD 1 Aylik Mevduat) ayni dosyada.
* Tum metrikler HTML'deki buildRisk() fonksiyonunun birebir Python karsiligidir (satir satir ayni
  formuller): is gunu getirileri, volatilite = sd*sqrt(252), maks. dusus, Sharpe = (yillik getiri -
  risksiz) / vol, beta, bilgi orani, yukari/asagi yakalama, donemsel getiri tablosu (baz = periyot
  baslangicindan onceki son gun; periyot hesap baslangicindan once basliyorsa gosterilmez).
* USD bazli seri = TL seri / USD_KUR (kurun olmadigi gunlerde bir onceki gun).
* Hesap numarasi, hesap adi, portfoy buyuklugu, performans komisyonu ve hareketler CIKTIYA
  YAZILMAZ - yalnizca anonim seriler ve oranlar.

Cikti: ata-portfoy-web/data/dpm_panel.json  (.gitignore'da: musteri hesabinin getiri serisi,
repo PUBLIC - COMMIT EDILMEZ).

Bilinen not: HTML bu hesapta benchmark'i PMS rakamina kalibre ETMIYOR (hesaplanan kistas
-15.62% vs PMS -17.35%, esik asildi; HTML'de "kistas +1.7 p" uyarisi). Slayt, panelin ekranda
gosterdigi hesaplanan seriyi kullanir.
"""
import datetime
import json
import math
import os
import re
import sys

KLASOR = os.path.dirname(os.path.abspath(__file__))
HTML_YOLLARI = [r"Z:\portfolio_allocation_v2.html", r"\\atafiles\Ata.Portföy\portfolio_allocation_v2.html"]
def hesap_kodu():
    k = os.environ.get("DPM_HESAP") or ""
    if not k:
        try:
            k = open(os.path.join(KLASOR, "dpm_hesap.txt"), encoding="utf-8").read().strip()
        except OSError:
            pass
    if not k:
        sys.exit("Hesap kodu yok: dpm_hesap.txt (gitignored) dosyasina yazin ya da DPM_HESAP ayarlayin.")
    return k


HESAP = hesap_kodu()
CIKTI = os.path.join(KLASOR, "ata-portfoy-web", "data", "dpm_panel.json")


def html_oku():
    env = os.environ.get("PORTFOLIO_HTML")
    for y in ([env] if env else []) + HTML_YOLLARI:
        if y and os.path.exists(y):
            return y, open(y, encoding="utf-8", errors="replace").read()
    sys.exit("portfolio_allocation_v2.html bulunamadi (PORTFOLIO_HTML ayarlayin).")


def degisken(s, ad):
    m = re.search(r"(?:const|let|var)\s+" + ad + r"\s*=\s*", s)
    return json.JSONDecoder().raw_decode(s[m.end():])[0]


def tarih(d):
    return datetime.date.fromisoformat(d)


def ay_geri(t, m):
    y, mo = t.year, t.month - m
    while mo <= 0:
        mo += 12
        y -= 1
    gun = t.day
    while True:  # JS setMonth tasmasi yerine ay sonuna kirp
        try:
            return datetime.date(y, mo, gun)
        except ValueError:
            gun -= 1


def ortalama(a):
    return sum(a) / len(a)


def sapma(a):
    m = ortalama(a)
    return math.sqrt(sum((v - m) ** 2 for v in a) / (len(a) - 1))


_TR = str.maketrans("çğıöşüÇĞİÖŞÜ", "cgiosuCGIOSU")


def asc(s):
    return s.translate(_TR)


# Panelin Turkce sinif / grup adlari -> Ingilizce (anahtarlar ASCII'ye cevrilmis halde aranir)
SINIF_EN = {"Yerli Hisse": "Domestic equities", "TL Sabit Getirili": "TRY fixed income",
            "Doviz Sbt. Get.": "FX fixed income", "Kiymetli Madenler": "Precious metals",
            "Yabanci Hisse/BYF": "Foreign equities / ETFs", "Gecelik ON": "Overnight repo", "Diger": "Other",
            "Mevduat": "Deposits", "TRY": "TRY cash"}
GRUP_EN = {"Yatirim Fonlari": "Mutual funds", "Hisse": "Equities", "Doviz": "FX",
           "Sabit Getirili (TL)": "TRY fixed income", "Sabit Getirili (Doviz)": "FX fixed income",
           "Kiymetli Maden": "Precious metals", "Tematik": "Thematic", "Degisken Fon": "Variable funds",
           "Serbest": "Hedge funds"}
BENCH_BILESEN_EN = {"Getiri_XU100": "BIST 100 index return"}
ATIF_DONEM_EN = ["Since inception", "Last 3 months", "Last 1 month"]


def en(sozluk, ad):
    return sozluk.get(asc(ad), sozluk.get(ad, ad))


def sinif_en(ad):
    return SINIF_EN.get(asc(ad), ad)


def detay_bolumleri(hesap, D):
    """Panelin getiri disindaki bolumleri (portfoy dagilimi, guncel portfoy, exposure, aktif agirlik, atif,
    nakit akisi, menkul bazinda tarihsel dagilim, kiymet bazinda getiri ozeti). Hesap adi/numarasi, TL tutarlari
    (nakit akisi ozeti haric) ve hareket listesi YAZILMAZ."""
    n = len(D)
    son = lambda a: (a[-1] or 0) if a else 0
    r1 = lambda a: [round(v or 0, 1) for v in a]

    def yigin(harita, ad_cevir):
        seriler = [(k, v) for k, v in harita.items() if max(v) > 0.05]
        lastof = lambda a: next((x for x in reversed(a) if x > 0), 0)
        seriler.sort(key=lambda kv: (-son(kv[1]), -lastof(kv[1]), -max(kv[1])))
        return [{"ad": ad_cevir(k), "son": round(son(v), 1), "degerler": r1(v)} for k, v in seriler]

    dagilim = yigin(hesap["kat"], sinif_en)
    exposure = yigin(hesap["exp"], sinif_en)

    # Sinif agirliklari (portClasses): Gecelik ON -> TL Sabit Getirili; exposure'da olmayan kisim nakit (TL sabit)
    ex = hesap["exp"]
    port = {}
    for k, v in ex.items():
        t = "TL Sabit Getirili" if k == "Gecelik ON" else k
        port.setdefault(t, [0.0] * n)
        for i, x in enumerate(v):
            port[t][i] += x or 0
    port.setdefault("TL Sabit Getirili", [0.0] * n)
    for i in range(n):
        tot = sum(port[k][i] for k in port)
        if tot < 100:
            port["TL Sabit Getirili"][i] += 100 - tot
        elif tot > 100:
            for k in port:
                port[k][i] = port[k][i] * 100 / tot
    be, bes = hesap["bench_exp"], hesap.get("bench_exp_seri")
    be_at = lambda k, i: (bes.get(k, [0] * n)[i] if bes else be.get(k, 0)) or 0
    sinif_sirasi = ["Yerli Hisse", "TL Sabit Getirili", "Doviz Sbt. Get.", "Kiymetli Madenler", "Yabanci Hisse/BYF", "Gecelik ON", "Diger"]
    siniflar = [k for k in sinif_sirasi if son(port.get(k, [])) > 0.05 or (be.get(k) or 0) > 0.05 or be_at(k, n - 1) > 0.05]
    karsilastirma = [{"ad": sinif_en(k), "portfoy": round(son(port.get(k, [])), 1), "bench_efektif": round(be_at(k, n - 1), 1),
                      "bench_nominal": round(be.get(k) or 0, 1)} for k in siniflar]
    aktif = []
    for k in sinif_sirasi:
        if k in port or be.get(k) or (bes and k in bes):
            v = [round(port.get(k, [0] * n)[i] - be_at(k, i), 2) for i in range(n)]
            if max(abs(x) for x in v) >= 0.3:
                aktif.append({"ad": sinif_en(k), "son": round(v[-1], 1), "degerler": [round(x, 1) for x in v]})

    atif = []
    for i, d in enumerate(hesap["attr"]["donemler"]):
        atif.append({"ad": ATIF_DONEM_EN[i] if i < len(ATIF_DONEM_EN) else d["ad"], "bas": d["bas"], "bit": d["bit"],
                     "rp": d["rp"], "rb": d["rb"], "aktif": round(d["aktif"], 2), "aa": round(d["aa"], 2), "ss": round(d["ss"], 2),
                     "ek": round(d["ek"], 2), "ek_yillik": d.get("ek_yillik"),
                     "satirlar": [{"ad": sinif_en(r["sinif"]), "wp": r["wp"], "wb": r["wb"], "rp": r["rp"], "rb": r["rb"],
                                   "aa": round(r["aa"], 2), "ss": round(r["ss"], 2)} for r in d["rows"]]})

    t = hesap["twr"]
    nakit = {k: round(t[k] / 1e6, 3) for k in ("giris", "cikis", "ayni_giris", "ayni_cikis", "gelir", "ucret", "komisyon")}
    nakit.update({"brut": t["brut"], "net": t["net"], "bas": t["bas"], "bitis": t["bitis"]})

    sp = hesap["son_portfoy"]
    guncel = {"tarih": sp["tarih"], "gruplar": [
        {"ad": en(GRUP_EN, g["grup"]), "agirlik": g["agirlik"],
         "kalemler": [{"ad": k[0], "kod": k[5], "agirlik": k[2]} for k in g["kalemler"]]} for g in sp["gruplar"]]}

    mg = hesap["menkul_getiri"]
    gruplar = {}
    for kod, v in mg.items():
        gruplar.setdefault(v.get("grup") or "Serbest", []).append((kod, v))
    sira = ["Hisse", "Sabit Getirili (TL)", "Sabit Getirili (Döviz)", "Kıymetli Maden", "Tematik", "Değişken Fon", "Serbest", "Döviz"]
    ozet = []
    for g in sira:
        if g not in gruplar:
            continue
        kal = sorted(gruplar[g], key=lambda kv: -(kv[1].get("oran") or 0))
        ozet.append({"ad": en(GRUP_EN, g), "oran": round(sum(v.get("oran") or 0 for _, v in kal), 1),
                     "kalemler": [{"kod": k, "oran": v["oran"], "bas": v.get("g_baslangic"), "ay1": v.get("g_1ay"), "ay3": v.get("g_3ay"),
                                   "bas_div": v.get("g_baslangic_div"), "ay1_div": v.get("g_1ay_div"), "ay3_div": v.get("g_3ay_div")}
                                  for k, v in kal]})
    bilesen = [{"ad": BENCH_BILESEN_EN.get(b["isim"], b["isim"]), "agirlik": b["agirlik"], "efektif": b.get("agirlik_efektif"),
                "bas": b.get("g_baslangic"), "ay1": b.get("g_1ay"), "ay3": b.get("g_3ay")} for b in (hesap.get("bench_bilesen") or [])]

    # Menkul bazinda tarihsel dagilim: elde tutulan tum kiymetler (son agirlik > 0), agirlik (%) ve fiyat serisi
    detay, fiyat = hesap["detay"], hesap["menkul_fiyat"]
    ilk = [k for k, v in sorted(detay.items(), key=lambda kv: -son(kv[1])) if son(v) > 0 and k in fiyat]
    gecmis = [{"kod": k, "son": round(son(detay[k]), 1), "agirlik": [round(x or 0, 2) for x in detay[k]],
               "fiyat": [None if x is None else round(x, 4) for x in fiyat[k]]} for k in ilk]

    kz = hesap["kz"]
    kz_satirlar = sorted(
        [{"kod": r["hisse"], "maliyet": r["maliyet"], "temettu": r["temettu"], "gerceklesen": r["gerceklesen"],
          "gerceklesmeyen": r["gerceklesmeyen"], "kz": r["kz"], "getiri": r["getiri"], "acik": (r["q1"] or 0) > 0}
         for r in kz["rows"]], key=lambda r: -r["kz"])
    kz_toplam = {k: kz["toplam"][k] for k in ("maliyet", "temettu", "gerceklesen", "gerceklesmeyen", "kz", "getiri")}
    kz_ozet = {"bas": kz["bas"], "bitis": kz["bitis"], "islem_sayisi": kz["islem_sayisi"], "satirlar": kz_satirlar, "toplam": kz_toplam}

    return {"kz": kz_ozet, "dagilim": dagilim, "exposure": exposure, "karsilastirma": karsilastirma, "aktif_agirlik": aktif, "atif": atif,
            "nakit": nakit, "guncel": guncel, "getiri_ozeti": ozet, "bench_bilesen": bilesen, "gecmis": gecmis}


def main():
    yol, s = html_oku()
    hesap = degisken(s, "ACCOUNTS")[HESAP]
    usd_kur = degisken(s, "USD_KUR")
    rf_endeks = degisken(s, "RF_ENDEKS")
    P, B, D = hesap["perf"], hesap["bench"], hesap["dates_full"]
    n = len(P)
    assert len(B) == n == len(D) and n > 5, "seri uzunluklari tutmuyor"

    t_son, t_bas = tarih(D[-1]), tarih(D[0])
    kur = []
    for i, d in enumerate(D):
        k = usd_kur.get(d)
        kur.append(k if k is not None else (kur[i - 1] if i else None))
    k0 = next(v for v in kur if v is not None)
    Pu = [v / (kur[i] or k0) * k0 for i, v in enumerate(P)]
    Bu = [v / (kur[i] or k0) * k0 for i, v in enumerate(B)]

    def idx_at(t):
        i = 0
        while i < n and tarih(D[i]) < t:
            i += 1
        return i - 1 if i else 0

    def getiri(S, i0):
        return (S[-1] / S[i0] - 1) * 100

    periyotlar = [("1M", ay_geri(t_son, 1)), ("3M", ay_geri(t_son, 3)), ("6M", ay_geri(t_son, 6)),
                  ("YTD", datetime.date(t_son.year, 1, 1)), ("1Y", ay_geri(t_son, 12)), ("SI", t_bas)]
    tablo, d_p, d_b = [], None, None
    for kod, t in periyotlar:
        if t < t_bas and kod != "SI":
            continue
        i0 = idx_at(t)
        p, b = getiri(P, i0), getiri(B, i0)
        tablo.append({"donem": kod, "baslangic": D[i0], "portfoy_tl": round(p, 2), "bench_tl": round(b, 2), "fark_tl": round(p - b, 2),
                      "portfoy_usd": round(getiri(Pu, i0), 2), "bench_usd": round(getiri(Bu, i0), 2),
                      "usdtry": round((kur[-1] / (kur[i0] or k0) - 1) * 100, 2)})
        if kod == "SI":
            d_p, d_b = p, b

    # Risk: is gunu getirileri
    rP, rB, rA = [], [], []
    for i in range(1, n):
        if tarih(D[i]).weekday() >= 5:
            continue
        a, b = P[i] / P[i - 1] - 1, B[i] / B[i - 1] - 1
        rP.append(a); rB.append(b); rA.append(a - b)

    def dusus(S):
        pk, w, wi, pi, ti = S[0], 0.0, 0, 0, 0
        for i, v in enumerate(S):
            if v > pk:
                pk, pi = v, i
            d = v / pk - 1
            if d < w:
                w, wi, ti = d, i, pi
        return w * 100, wi, ti

    vol = lambda a: sapma(a) * math.sqrt(252) * 100
    yil = max((t_son - t_bas).days, 1) / 365
    yillik = lambda S: ((S[-1] / S[0]) ** (1 / yil) - 1) * 100
    aP, aB = yillik(P), yillik(B)
    volP, volB, te = vol(rP), vol(rB), vol(rA)

    def rf_at(d):
        if d in rf_endeks:
            return rf_endeks[d]
        ks = sorted(k for k in rf_endeks if k <= d)
        return rf_endeks[ks[-1]] if ks else None

    rf0, rf1 = rf_at(D[0]), rf_at(D[-1])
    aRF = ((rf1 / rf0) ** (1 / yil) - 1) * 100
    mB, mP = ortalama(rB), ortalama(rP)
    cov = sum((rP[i] - mP) * (rB[i] - mB) for i in range(len(rB)))
    var = sum((rB[i] - mB) ** 2 for i in range(len(rB)))
    beta = cov / var
    up = [(b, rP[i]) for i, b in enumerate(rB) if b > 0]
    dn = [(b, rP[i]) for i, b in enumerate(rB) if b < 0]
    yakalama = lambda x: ortalama([v[1] for v in x]) / ortalama([v[0] for v in x]) * 100
    ddP, ddPi, ddPt = dusus(P)
    ddB = dusus(B)[0]

    metrikler = {
        "donem_getirisi": round(d_p, 2), "bench_donem_getirisi": round(d_b, 2),
        "yillik_getiri": round(aP, 2), "bench_yillik_getiri": round(aB, 2),
        "volatilite": round(volP, 2), "bench_volatilite": round(volB, 2),
        "maks_dusus": round(ddP, 2), "maks_dusus_bas": D[ddPt], "maks_dusus_bit": D[ddPi], "bench_maks_dusus": round(ddB, 2),
        "sharpe": round((aP - aRF) / volP, 2), "bench_sharpe": round((aB - aRF) / volB, 2), "risksiz_yillik": round(aRF, 1),
        "beta": round(beta, 2), "tracking_error": round(te, 2),
        "bilgi_orani": round((aP - aB) / te, 2),
        "yukari_yakalama": round(yakalama(up)), "asagi_yakalama": round(yakalama(dn)),
        "pozitif_gun": round(sum(1 for v in rP if v > 0) / len(rP) * 100),
        "en_iyi_gun": round(max(rP) * 100, 2), "en_kotu_gun": round(min(rP) * 100, 2),
    }
    cikti = {
        "baslangic": D[0], "bitis": D[-1], "benchmark_tanim": hesap.get("bench_tanim"),
        "tarihler": D, "portfoy": [round(v, 3) for v in P], "benchmark": [round(v, 3) for v in B],
        "metrikler": metrikler, "donemsel": tablo,
    }
    cikti.update(detay_bolumleri(hesap, D))

    def zirveden(S):
        pk, out = S[0], []
        for v in S:
            pk = max(pk, v)
            out.append(round((v / pk - 1) * 100, 2))
        return out
    cikti["drawdown"] = {"portfoy": zirveden(P), "benchmark": zirveden(B)}
    json.dump(cikti, open(CIKTI, "w", encoding="utf-8"), ensure_ascii=False)
    print("Kaynak:", yol, "| Yazildi:", CIKTI)
    print(json.dumps(metrikler, indent=1))
    for r in tablo:
        print(r)


if __name__ == "__main__":
    main()
