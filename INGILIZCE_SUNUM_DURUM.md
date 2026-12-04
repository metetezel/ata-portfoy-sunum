# İngilizce yabancı yatırımcı sunumu — nerede kaldık (4 Aralık 2026)

Etem Bey'in talebi: potansiyel yabancı yatırımcılar için kısa İngilizce tanıtım. Haftalık Türkçe deck'ten ayrı, ona dokunmaz.

## Durum
- **Hazır:** 7 slayt, PDF ve PPTX → `Sunum Dosyaları\PDF6\` ve `\PowerPoint6\`, dosya adı `Ata Portfoy Investor Presentation - 30 November 2026`. Etem Bey'e 4 Aralık 2026 15:30 sonrası gönderildi (bkz. aşağıdaki son karar).
- **Slaytlar:** 1 Kapak · 2 Ata Group · 3 About Ata Portföy · 4 Our Funds (16 fon) · 5 Fund Performance (2024–2026 YTD) · 6 DPM (4 açıklama kartı + Mutual fund/DPM tablosu) · 7 İletişim (Etem, Şebnem, Funda, Farshad, Samet).
- **Son karar (Etem Bey, 4 Aralık 2026):** "DPM örneği koymaktan vazgeçtim, bu program için fazla detay olacak." DPM slaydındaki sayısal kutular ve sonraki tüm slaytlar çıkarıldı, en sonda İletişim kaldı. DPM hesabı paneli ve appendix artık sunumda yok.
- **Etem Bey'in önceki yorumları uygulandı:** AUM büyük USD 433 mn / altında TRY 22 bn (Kapak_Ozet'te 18 mr yazıyor, İngilizce deck'te Etem Bey'in rakamı kullanılır, Türkçe deck'e dokunulmadı); Fund Performance'ta yalnızca 2024-25-26; iletişimde Samet Zağlı, Farshad Mirzazadeh; Şebnem Kaya "Deputy General Manager, Portfolio Manager, Sales & Marketing", Funda Sevgi Tunal "Director, Sales & Marketing".
- **Renk kararı:** bizim getiri negatifleri nötr renkte, yalnızca benchmark negatifleri kırmızı.

## Kullanılmayan ama repoda duran DPM hesabı işi
Etem Bey vazgeçti, ama kod silinmedi: `build_dpm_panel.py`, `components/Dpm*.tsx`, `lib/dpmPanel.ts` (sayfaya bağlı DEĞİL) ve `ata-portfoy-web/scripts/dpm-dashboard-pdf.mjs` (+ `dpm-dashboard-en.mjs`): `Z:\portfolio_allocation_v2.html` dashboard'unu tek hesap için anonim, İngilizce PDF'e çevirir. Hesap kodu repoda YOK (public): `dpm_hesap.txt` (gitignored) ya da `DPM_HESAP` ortam değişkeni. Yeniden istenirse: slaytlar için `page.tsx`'e geri bağlanır, ek PDF için `node scripts/dpm-dashboard-pdf.mjs <cikti.pdf>` (Z: erişimi gerekir).

## Bekleyen
1. DPM tanımı ve slayt 3 hizmet açıklamaları: Etem Bey teyit edecek.
2. Fon kataloğu (slayt 4): hangi fonların yurt dışına gösterileceği ve resmi İngilizce adlar Etem Bey'in kararı.

## Yorum gelirse nereyi değiştireceğim?
| Ne | Nerede |
|---|---|
| Slayt metinleri, fon adları, kapak, başlıklar | `ata-portfoy-web/app/sunum-en/page.tsx` |
| Getiri tablosunun görünümü | `ata-portfoy-web/components/YabanciGetiriTablosu.tsx` |
| DPM hesabı slaytları (şu an sunumda yok) | `components/DpmHesapPaneli.tsx`, `DpmDetaySlaytlari.tsx`, `DpmGrafikleri.tsx`; veri `build_dpm_panel.py` |
| Getiri rakamları (yeni tarih, yeni fon) | `build_yabanci_getiriler.py` → `data/yabanci_getiriler.json` |
| Fon risk/ücret (katalog) | `Veri_Kaynagi.xlsx` > `Fon_Katalog` (risk otomatik, `guncelle_fon_risk_degerleri.py`) |

## Değişikliği görmek ve çıktı üretmek
1. `Haftalik Rutin\2 - Web Sunucusunu Baslat.bat` (kodu Z:'den yerel diske kopyalar, sunucuyu açar). Sayfa: **http://localhost:3000/sunum-en**
2. Sunucu açıkken, `%USERPROFILE%\ata-portfoy-web` içinde: `npm run export -- --en` → PDF + PPTX.
3. PDF/PPTX açıksa yazılamaz (`EBUSY`): önce kapat.

## Dikkat
- **GitHub repo'su PUBLIC.** Müşteri hesabı verisi (`data/dpm_panel.json`, `dpm_getirileri_girdi.json`) `.gitignore`'da; **hiçbir müşteri verisini commit etme.**
- Dev sunucu, yeni eklenen Tailwind sınıflarını dosya kopyalamadan sonra algılamıyor: yeni sınıf eklediysen sunucuyu durdurup `.next` klasörünü silerek yeniden başlat.
- Tabloda font/boşluk değiştirirsen mutlaka çıktıyı (PDF) kontrol et: son satır ("USD/TRY change") sayfa dışına taşabiliyor.
- Getiri tablosunda AYA temettü dahil gösteriliyor (alt satırda yalnızca fiyat). Diğer fonlarda temettü yok.
- Sunumdaki "TRY 18 bn / 24 funds" bilerek değiştirilmedi (Farshad Bey'in günlük raporundan; dışarıya kapalı fonlar dahil).

## Başka bir bilgisayardan çalışmak
Kod GitHub'da: `github.com/metetezel/ata-portfoy-sunum`, dal **`ingilizce-yatirimci-sunumu`** (henüz `master`'a birleşmedi).

**A) O bilgisayarda Z: (VPN) erişimi varsa — en kolayı:** Proje Z:'de, hepsi orada hazır (DPM girdi dosyası dahil). Z:'deki klasör **`ingilizce-yatirimci-sunumu` dalında** olmalı (`git branch --show-current`). Sonra `Haftalik Rutin\2 - Web Sunucusunu Baslat.bat` → http://localhost:3000/sunum-en → `npm run export -- --en`. (Node/Python/Playwright kurulumu için `BASLANGIC.md` → "İlk kurulum".)

**B) Z: erişimi yoksa:** GitHub'dan indir — **ZIP indirirken dal listesinden `ingilizce-yatirimci-sunumu`'nu seç** (varsayılan `master`'da İngilizce sunum yok!) ya da `git clone -b ingilizce-yatirimci-sunumu https://github.com/metetezel/ata-portfoy-sunum.git`. Sınırlar: fiyat verisi Broşür'den (`\atafiles\...\COPY Fon Broşür.xlsx`) geldiği için `python build_yabanci_getiriler.py` Z:/VPN olmadan çalışmaz; repodaki `data/yabanci_getiriler.json` son hâlin anlık görüntüsü, onunla sayfa ve export yine çalışır.

**DPM girdisi GitHub'da YOK** (`dpm_getirileri_girdi.json` `.gitignore`'da, repo public). Başka bilgisayarda DPM verisi girecekseniz dosyayı elle taşıyın ya da orada yeniden doldurun; müşteri verisini GitHub'a göndermeyin.

**Değişiklik yaptıysan:** o bilgisayarda commit + push yap, bu bilgisayarda `git pull`. İki yerde aynı anda farklı değişiklik yapma (çakışır).
