# İngilizce yabancı yatırımcı sunumu — nerede kaldık (4 Aralık 2026)

Etem Bey'in talebi: potansiyel yabancı yatırımcılar için kısa İngilizce tanıtım. Haftalık Türkçe deck'ten ayrı, ona dokunmaz.

## Durum
- **Hazır:** 22 slayt, PDF ve PPTX → `Sunum Dosyaları\PDF6\` ve `\PowerPoint6\`, dosya adı `Ata Portfoy Investor Presentation - 30 November 2026`.
- **Kod:** `ingilizce-yatirimci-sunumu` dalı. 2026-12-04 akşamı yapılan Etem Bey yorumları ve DPM slaytları henüz commit edilmedi.
- **Slaytlar:** 1 Kapak · 2 Ata Group · 3 About Ata Portföy · 4 Our Funds (16 fon) · 5 Fund Performance (2024–2026 YTD) · 6 DPM (özet + hesap sonuçları) · 7–21 DPM hesabı paneli (aşağıya bak) · 22 İletişim.
- **Etem Bey'in 4 Aralık yorumları uygulandı:** AUM büyük USD 433 mn / altında TRY 22 bn (Kapak_Ozet'te 18 mr yazıyor, İngilizce deck'te Etem Bey'in rakamı kullanılır, Türkçe deck'e dokunulmadı); Fund Performance'ta yalnızca 2024-25-26; DPM slaydı zenginleştirildi; son sayfaya Samet Zağlı ve Farshad Mirzazadeh eklendi.

## DPM hesabı paneli (7–21. slaytlar)
Kaynak: `Z:\portfolio_allocation_v2.html` ("ÖPY Hesaplar Analizi"), seçilen müşteri hesabı, **adı ve numarası gizli**. Hesap kodu repoda YOK (public): `dpm_hesap.txt` dosyasında (gitignored) ya da `DPM_HESAP` ortam değişkeninde. `build_dpm_panel.py` hesabı HTML'den okur, panelin formülleriyle hesaplar, `ata-portfoy-web/data/dpm_panel.json`'a yazar. Dosya `.gitignore`'da: yoksa slaytlar otomatik çıkmaz. İçerik: getiri ve risk, drawdown, portföy dağılımı, güncel portföy, exposure, aktif ağırlık, atıf, nakit akışı, menkul geçmişi (elde tutulan 14 kıymet), kıymet getiri özeti, hisse K/Z (adet/fiyat yok).
- Hesap 03.02.2026'da başladı: 2021–2025 takvim yılı DPM getirisi yok ve artık istenmiyor (Etem Bey'in yeni talebi bu paneldi). `dpm_getirileri_girdi.json` yolu kullanılmıyor.
- Renk kararı: bizim hesap/fon negatifleri nötr renkte, yalnızca benchmark negatifleri kırmızı.
- Bilerek alınmadı: Matris/Yatırımcı varlık dağılımı (diğer müşteri hesapları), FIFO satış listesi, elden çıkmış menkullerin geçmişi.
- Veriyi yenilemek için: `python build_dpm_panel.py` (Z: erişimi gerekir), sonra export. Başka bilgisayarda Z: yoksa bu slaytlar çıkmaz.

## Bekleyen
1. Etem Bey'in dashboard raporu için "ek olarak mı, ana akışta mı" kararı (şu an ana akışta).
2. DPM tanımı ve slayt 3 hizmet açıklamaları: Etem Bey teyit edecek.
3. Fon kataloğu (slayt 4): hangi fonların yurt dışına gösterileceği ve resmi İngilizce adlar Etem Bey'in kararı.

## Yorum gelirse nereyi değiştireceğim?
| Ne | Nerede |
|---|---|
| Slayt metinleri, fon adları, kapak, başlıklar | `ata-portfoy-web/app/sunum-en/page.tsx` |
| Getiri tablosunun görünümü | `ata-portfoy-web/components/YabanciGetiriTablosu.tsx` |
| DPM hesabı slaytları (7–21) | `components/DpmHesapPaneli.tsx`, `DpmDetaySlaytlari.tsx`, `DpmGrafikleri.tsx`; veri `build_dpm_panel.py` |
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
