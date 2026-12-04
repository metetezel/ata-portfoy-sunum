// Yabancı yatırımcı sunumu eki: "ÖPY Hesaplar Analizi" dashboard'unun (portfolio_allocation_v2.html) tek bir
// hesap için, olduğu gibi (Türkçe) PDF'e çevrilmesi. Hesap adı/numarası ve şirket içi alanlar gizlenir.
//
// Hesap kodu repoda tutulmaz (repo PUBLIC): DPM_HESAP ortam değişkeni ya da projenin kökündeki dpm_hesap.txt
// (gitignored). Hesabın adı sayfanın kendi ETIKET verisinden okunur ve metinden maskelenir.
//
// Kullanım:  node scripts/dpm-dashboard-pdf.mjs <cikti.pdf> [html-yolu]
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { SOZLUK, AYLAR } from "./dpm-dashboard-en.mjs";

const cikti = process.argv[2];
if (!cikti) throw new Error("Kullanım: node scripts/dpm-dashboard-pdf.mjs <cikti.pdf> [html-yolu]");
const htmlYolu = process.argv[3] || process.env.PORTFOLIO_HTML || "Z:\\portfolio_allocation_v2.html";

function hesapKodu() {
  if (process.env.DPM_HESAP) return process.env.DPM_HESAP.trim();
  for (const d of [process.cwd(), path.join(process.cwd(), ".."), path.join(process.cwd(), "..", "..")]) {
    const f = path.join(d, "dpm_hesap.txt");
    if (fs.existsSync(f)) return fs.readFileSync(f, "utf-8").trim();
  }
  throw new Error("Hesap kodu yok: dpm_hesap.txt (gitignored) ya da DPM_HESAP.");
}
const HESAP = hesapKodu();

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1240, height: 1700 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const hatalar = [];
page.on("pageerror", (e) => hatalar.push(e.message));
await page.goto("file:///" + htmlYolu.replace(/\\/g, "/"), { waitUntil: "load" });
await page.waitForFunction(() => typeof Chart !== "undefined" && typeof ACCOUNTS !== "undefined", null, { timeout: 60000 });

// Hesabı seç (sekme/grup mantığını sayfanın kendi input işleyicisi yürütür). Açık tema: baskıya uygun.
await page.evaluate((kod) => {
  Chart.defaults.animation = false;
  const inp = document.getElementById("hesapInput");
  inp.value = kod;
  inp.dispatchEvent(new Event("input", { bubbles: true }));
}, HESAP);
await page.waitForTimeout(1500);
// Koyu tema korunur: açık tema html{filter:invert} ile sayfayı rasterleştirir (PDF'te metin aranamaz olur)
await page.waitForTimeout(1500);

// "Menkul bazında tarihsel dağılım": en büyük pozisyonu seç (butonlar güncel ağırlığa göre sıralı; ilki en büyük)
await page.evaluate(() => {
  const b = document.querySelector("#katBtns button");
  if (b) b.click();
});
await page.waitForTimeout(1200);

// Maskeleme: kimlik (hesap kodu, ad) ve şirket içi / diğer müşterilere ait alanlar.
const rapor = await page.evaluate((kod) => {
  const etiket = typeof ETIKET !== "undefined" ? ETIKET[kod] || "" : "";
  const ad = etiket.split(" - ").slice(1).join(" - ").replace(/\s*\([^)]*\)\s*$/, "").trim();
  const trRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[iİıI]/g, "[iİıI]");
  const kaliplar = [new RegExp(trRe(kod), "g")];
  if (ad) {
    kaliplar.push(new RegExp(trRe(ad), "gi"));
    const ilk = ad.split(/\s+/)[0];
    if (ilk.length >= 4) kaliplar.push(new RegExp(trRe(ilk), "gi"));
  }
  // Gizlenecek bloklar: diğer hesaplara/menülere dair kontroller, toplam AUM, performans komisyonu, 3. taraf görünümleri
  const css = `
    #matrisBtn,#yatvarBtn,#temaBtn,.tabs,.selector-row,#yatvarWrap,#matrisWrap,#fifoBtn,#fifoWrap{display:none !important}
    .kpi.kom{display:none !important}
    .card{break-inside:avoid; page-break-inside:avoid}
    #nakitTbl{max-height:none !important; overflow:visible !important}
    body{-webkit-print-color-adjust:exact; print-color-adjust:exact}
  `;
  const st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);
  // Toplam AUM / performans komisyonu bloğu (başlıktan sonraki 2. div) — emin olmak için id'lerinden de gizle
  for (const id of ["aumToplam", "perfKomToplam"]) {
    const el = document.getElementById(id);
    if (el) el.closest("div").style.display = "none";
  }
  // Hesap büyüklüğü ("42.8 Mn TL |") tanımlayıcı olabilir: başlık etiketinden çıkar
  const bl = document.getElementById("buyuklukLabel");
  if (bl) {
    const w0 = document.createTreeWalker(bl, NodeFilter.SHOW_TEXT);
    while (w0.nextNode()) w0.currentNode.nodeValue = w0.currentNode.nodeValue.replace(/^\s*[\d.,]+\s*(Mn|Mr|Bn|K)?\s*TL\s*\|\s*/i, "");
  }
  // Metin düğümlerinde maskeleme
  let degisen = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const dugumler = [];
  while (w.nextNode()) dugumler.push(w.currentNode);
  for (const d of dugumler) {
    let t = d.nodeValue;
    const eski = t;
    for (const k of kaliplar) t = t.replace(k, "—");
    if (t !== eski) {
      d.nodeValue = t;
      degisen++;
    }
  }
  // Sekme/hesap değişikliği kalıntılarına karşı title özniteliklerinde de maskele
  document.querySelectorAll("[title]").forEach((el) => {
    let t = el.getAttribute("title");
    for (const k of kaliplar) t = t.replace(k, "—");
    el.setAttribute("title", t);
  });
  return { maskelenen: degisen, adVar: !!ad };
}, HESAP);
console.log("Maskelenen metin düğümü:", rapor.maskelenen, "| hesap adı bulundu:", rapor.adVar);

if (process.env.DUMP) {
  const d = await page.evaluate(() => {
    const t = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { const v = w.currentNode.nodeValue.trim(); if (v && /[A-Za-zÇĞİÖŞÜçğıöşü]{2,}/.test(v) && w.currentNode.parentElement.tagName !== "SCRIPT" && w.currentNode.parentElement.tagName !== "STYLE") t.add(v); }
    const c = new Set();
    for (const id in Chart.instances) {
      const ch = Chart.instances[id];
      ch.data.datasets.forEach((ds) => ds.label && c.add("DS:" + ds.label));
      for (const k in ch.options.scales || {}) { const tt = ch.options.scales[k].title; if (tt && tt.text) c.add("AX:" + tt.text); }
    }
    return { text: [...t], chart: [...c] };
  });
  fs.writeFileSync(process.env.DUMP, JSON.stringify(d, null, 1), "utf-8");
}
// İngilizce çeviri (varsayılan; DPM_DIL=tr ile Türkçe bırakılır)
if ((process.env.DPM_DIL || "en") !== "tr") {
  const kayit = await page.evaluate(({ sozluk, aylar }) => {
    const sirali = [...sozluk].sort((x, y) => y[0].length - x[0].length);
    const H = "A-Za-zÇĞİÖŞÜçğıöşü";
    const ayRe = new RegExp("(?<![" + H + "])(" + Object.keys(aylar).join("|") + ")(?![" + H + "])", "g");
    const tum = (t) => {
      for (const [a, b] of sirali) if (t.includes(a)) t = t.split(a).join(b);
      return t.replace(ayRe, (m) => aylar[m]).replace(/(?<![\d\w])%(\d+(?:[.,]\d+)?)/g, "$1%");
    };
    // TL tutar/adet sayıları (1.234.567,89 → 1,234,567.89): yalnızca nakit ve K/Z kartlarında
    const sayi = (t) =>
      t.replace(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+,\d+)(?![\d])/g, (m) =>
        m.replace(/[.,]/g, (c) => (c === "." ? "," : ".")));
    // Hesap büyüklüğünü ele veren "toplam 42.818.858 TL · " ifadesi
    const gizle = (t) => t.replace(/toplam\s+[\d.,]+\s*TL\s*·\s*/i, "");
    let n = 0;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const dugumler = [];
    while (w.nextNode()) dugumler.push(w.currentNode);
    for (const d of dugumler) {
      const el = d.parentElement;
      if (!el || /^(SCRIPT|STYLE)$/.test(el.tagName)) continue;
      let t = gizle(d.nodeValue);
      t = tum(t);
      if (el.closest("#nakitCard,#kzCard")) t = sayi(t);
      if (t !== d.nodeValue) { d.nodeValue = t; n++; }
    }
    // Chart.js: seri adları, eksen başlıkları, tarih etiketleri
    for (const id in Chart.instances) {
      const ch = Chart.instances[id];
      ch.data.datasets.forEach((ds) => { if (typeof ds.label === "string") ds.label = tum(ds.label); });
      if (Array.isArray(ch.data.labels)) ch.data.labels = ch.data.labels.map((l) => (typeof l === "string" ? tum(l) : l));
      for (const k in ch.options.scales || {}) {
        const sc = ch.options.scales[k];
        if (sc.title && sc.title.text) sc.title.text = tum(sc.title.text).replace("portföy", "portfolio");
        if (sc.ticks && typeof sc.ticks.callback === "function") {
          const eski = sc.ticks.callback;
          sc.ticks.callback = function (...a) { const v = eski.apply(this, a); return typeof v === "string" ? tum(v) : v; };
        }
      }
      ch.update("none");
    }
    // Düğme/başlık metinleri HTML'de oluşturulan legend ve butonlar zaten düğüm olarak çevrildi
    return n;
  }, { sozluk: SOZLUK, aylar: AYLAR });
  console.log("Çevrilen metin düğümü:", kayit);
}
// Anonimlik denetimi: görünür metinde kimlik kalıntısı olmamalı
const sizinti = await page.evaluate((kod) => {
  const t = document.body.innerText;
  const etiket = typeof ETIKET !== "undefined" ? ETIKET[kod] || "" : "";
  const ad = etiket.split(" - ").slice(1).join(" - ").replace(/\s*\([^)]*\)\s*$/, "").trim();
  const adlar = ad ? [ad, ad.split(/\s+/)[0]].filter((x) => x.length >= 4) : [];
  const bul = [kod, kod.split("-")[0], ...adlar].filter((k) => new RegExp(k.replace(/[.*+?^${}()|[\]\]/g, "\$&").replace(/[iİıI]/g, "[iİıI]"), "i").test(t));
  return bul;
}, HESAP);
if (sizinti.length) throw new Error("Kimlik kalıntısı bulundu: " + sizinti.join(", "));
// Geniş tablolar (K/Z vb.) sayfaya sığsın: taşan kaydırma alanlarındaki tabloyu orantılı küçült
await page.evaluate(() => {
  document.querySelectorAll("#kzTableWrap, #nakitTbl, #sonPortfoyWrap, #attrTable, #kiymetOzetWrap, #tradeTableWrap, #getiriTable, #cmpTable").forEach((w) => {
    w.style.overflow = "visible";
    const t = w.querySelector("table");
    if (!t) return;
    const oran = w.clientWidth / t.scrollWidth;
    if (oran < 1) t.style.zoom = String(Math.floor(oran * 100) / 100);
  });
});
await page.waitForTimeout(300);
await page.emulateMedia({ media: "screen" });
await page.waitForTimeout(500);
await page.pdf({
  path: cikti,
  width: "1240px",
  height: "1754px",
  printBackground: true,
  margin: { top: "24px", bottom: "24px", left: "20px", right: "20px" },
});
console.log("PDF yazıldı:", cikti, "| sayfa hataları:", hatalar.length ? hatalar.slice(0, 3).join(" | ") : "yok");
await browser.close();
