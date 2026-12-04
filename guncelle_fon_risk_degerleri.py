"""
Fon_Katalog!Risk_Degeri_1_7 sutununu canli kaynaktan gunceller.

Kaynak: COPY Fon Brosur.xlsx > "ATA FON PERFORMANS (A-S-U)" sayfasi, "Risk Degeri*" sutunu
(Rasyonet/EquityRT ile canli beslenir — Mete'nin 2026-12-04 notu). Sheet'in basligi:
Fon Adi | Varlik Sinifi (fon kodu) | Standart Sapma | Risk Degeri* | Sharpe ...

Neden: Risk degeri SPK/KAP'ta donemsel degisir. Fon_Katalog ilk kurulumda (build_veri_kaynagi.py)
bir kere elle dolduruldu ve hicbir script guncellemedi; 2026-12-04'te AED (5 -> 6) ve YLC (6 -> 5)
eski kalmisti (TEFAS fon detay sayfasi ve Brosur ile karsilastirilarak dogrulandi).

Davranis: Sadece Fon_Katalog'da zaten olan fon kodlarinin risk degerini gunceller; yeni satir
eklemez, baska sutuna dokunmaz. Degisen her fonu yazdirir. Sheet'te olmayan fon (ör. LRT)
atlanir.
"""
import os
import re
import sys

import openpyxl

FON_BROSUR_YOLU = os.environ.get("FON_BROSUR_YOLU", r"\\atafiles\Ata.Portföy\Farshad\Fonlar\COPY Fon Broşür.xlsx")
VERI_KAYNAGI_YOLU = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Veri_Kaynagi.xlsx")
SAYFA = "ATA FON PERFORMANS (A-S-U)"


def brosurden_riskleri_oku():
    wb = openpyxl.load_workbook(FON_BROSUR_YOLU, read_only=True, data_only=True)
    ws = wb[SAYFA]
    riskler = {}
    baslik_bulundu = False
    for r in ws.iter_rows(values_only=True):
        if not baslik_bulundu:
            if len(r) > 4 and r[1] == "Fon Adı" and str(r[4]).startswith("Risk"):
                baslik_bulundu = True
            continue
        if len(r) < 5 or r[2] is None or r[4] is None:
            continue
        kod = re.split(r"[:\s]", str(r[2]).strip())[0].upper()  # "AAL:TMF" -> "AAL"
        try:
            risk = int(float(str(r[4]).replace(",", ".")))
        except ValueError:
            continue
        if kod.isalnum() and 1 <= risk <= 7 and len(kod) <= 4:
            riskler.setdefault(kod, risk)  # ilk satir kazanir (UANZ gibi ikinci satirlari ezme)
    return riskler


def main():
    riskler = brosurden_riskleri_oku()
    if not riskler:
        sys.exit(f"'{SAYFA}' sayfasinda risk degeri okunamadi — sayfa yapisi degismis olabilir.")
    wb = openpyxl.load_workbook(VERI_KAYNAGI_YOLU)
    ws = wb["Fon_Katalog"]
    basliklar = [c.value for c in ws[1]]
    kod_i = basliklar.index("Fon_Kodu")
    risk_i = basliklar.index("Risk_Degeri_1_7")
    degisen = 0
    for satir in ws.iter_rows(min_row=2):
        kod = satir[kod_i].value
        if kod not in riskler:
            print(f"  {kod}: A-S-U sayfasinda yok, atlandi.")
            continue
        eski = satir[risk_i].value
        if eski != riskler[kod]:
            print(f"  {kod}: risk {eski} -> {riskler[kod]}")
            satir[risk_i].value = riskler[kod]
            degisen += 1
    if degisen:
        wb.save(VERI_KAYNAGI_YOLU)
    print(f"Fon_Katalog risk degerleri: {degisen} fon guncellendi ({len(riskler)} fon A-S-U'da).")


if __name__ == "__main__":
    main()
