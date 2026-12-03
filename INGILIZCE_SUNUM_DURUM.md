# İngilizce yabancı yatırımcı sunumu — nerede kaldık (4 Aralık 2026)

Etem Bey'in talebi: potansiyel yabancı yatırımcılar için kısa İngilizce tanıtım. Haftalık Türkçe deck'ten ayrı, ona dokunmaz.

## Durum
- **Hazır:** 7 slayt, PDF ve PPTX → `Sunum Dosyaları\PDF\2026\` ve `\PowerPoint\2026\`, dosya adı `Ata Portfoy Investor Presentation - 30 November 2026`.
- **Kod:** `ingilizce-yatirimci-sunumu` dalı, commit `94900be` (henüz push/merge edilmedi).
- **Slaytlar:** 1 Kapak · 2 Ata Group · 3 About Ata Portföy · 4 Our Funds (16 fon) · 5 Fund Performance · 6 DPM · 7 İletişim.

## Bekleyen (Etem Bey'in cevabına bağlı)
1. **DPM getirileri** (slayt 6): yıllık TL getirileri (2021–2025, 2026 YTD) gelince `dpm_getirileri_girdi.json`'a yaz → `python build_yabanci_getiriler.py` → deck'i yeniden üret. Şu an genel bir DPM açıklaması + "DRAFT" kutusu var.
2. **DPM tanımı** ve **slayt 3 hizmet açıklamaları**: Etem Bey teyit edecek (Ata'nın gerçek DPM şartlarını bilmiyoruz, genel tanım yazıldı).
3. **Fon kataloğu** (slayt 4): hangi fonların yurt dışına gösterileceği ve resmi İngilizce adlar Etem Bey'in kararı. LRT/AI1 risk ve ücret bilgisi elle girildi (`Fon_Katalog`'da yok).

## Yorum gelirse nereyi değiştireceğim?
| Ne | Nerede |
|---|---|
| Slayt metinleri, fon adları, kapak, başlıklar | `ata-portfoy-web/app/sunum-en/page.tsx` |
| Getiri tablosunun görünümü | `ata-portfoy-web/components/YabanciGetiriTablosu.tsx` |
| Getiri rakamları (yeni tarih, yeni fon) | `build_yabanci_getiriler.py` → `data/yabanci_getiriler.json` |
| Fon risk/ücret (katalog) | `Veri_Kaynagi.xlsx` > `Fon_Katalog` (risk otomatik, `guncelle_fon_risk_degerleri.py`) |

## Değişikliği görmek ve çıktı üretmek
1. `Haftalik Rutin\2 - Web Sunucusunu Baslat.bat` (kodu Z:'den yerel diske kopyalar, sunucuyu açar). Sayfa: **http://localhost:3000/sunum-en**
2. Sunucu açıkken, `%USERPROFILE%\ata-portfoy-web` içinde: `npm run export -- --en` → PDF + PPTX.
3. PDF/PPTX açıksa yazılamaz (`EBUSY`): önce kapat.

## Dikkat
- **GitHub repo'su PUBLIC.** DPM getirisi bir müşteri hesabından geleceği için `dpm_getirileri_girdi.json` `.gitignore`'da; DPM girildikten sonra `ata-portfoy-web/data/yabanci_getiriler.json` da müşteri getirisi içerir → **o hâli commit etme.**
- Tabloda font/boşluk değiştirirsen mutlaka çıktıyı (PDF) kontrol et: son satır ("USD/TRY change") sayfa dışına taşabiliyor.
- Getiri tablosunda AYA temettü dahil gösteriliyor (alt satırda yalnızca fiyat). Diğer fonlarda temettü yok.
- Sunumdaki "TRY 18 bn / 24 funds" bilerek değiştirilmedi (Farshad Bey'in günlük raporundan; dışarıya kapalı fonlar dahil).

## Başka bir bilgisayardan çalışmak
Kod GitHub'da: `github.com/metetezel/ata-portfoy-sunum`, dal **`ingilizce-yatirimci-sunumu`** (henüz `master`'a birleşmedi).

**A) O bilgisayarda Z: (VPN) erişimi varsa — en kolayı:** Proje Z:'de, hepsi orada hazır (DPM girdi dosyası dahil). Z:'deki klasör **`ingilizce-yatirimci-sunumu` dalında** olmalı (`git branch --show-current`). Sonra `Haftalik Rutin\2 - Web Sunucusunu Baslat.bat` → http://localhost:3000/sunum-en → `npm run export -- --en`. (Node/Python/Playwright kurulumu için `BASLANGIC.md` → "İlk kurulum".)

**B) Z: erişimi yoksa:** GitHub'dan indir — **ZIP indirirken dal listesinden `ingilizce-yatirimci-sunumu`'nu seç** (varsayılan `master`'da İngilizce sunum yok!) ya da `git clone -b ingilizce-yatirimci-sunumu https://github.com/metetezel/ata-portfoy-sunum.git`. Sınırlar: fiyat verisi Broşür'den (`\atafiles\...\COPY Fon Broşür.xlsx`) geldiği için `python build_yabanci_getiriler.py` Z:/VPN olmadan çalışmaz; repodaki `data/yabanci_getiriler.json` son hâlin anlık görüntüsü, onunla sayfa ve export yine çalışır.

**DPM girdisi GitHub'da YOK** (`dpm_getirileri_girdi.json` `.gitignore`'da, repo public). Başka bilgisayarda DPM verisi girecekseniz dosyayı elle taşıyın ya da orada yeniden doldurun; müşteri verisini GitHub'a göndermeyin.

**Değişiklik yaptıysan:** o bilgisayarda commit + push yap, bu bilgisayarda `git pull`. İki yerde aynı anda farklı değişiklik yapma (çakışır).
