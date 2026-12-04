// Ata Holding's sector/subsidiary structure — static reference data, doesn't
// change on any weekly cadence. Logo files sourced directly from Mete
// (downloaded from ataholding.com.tr/sektorler) and copied to
// public/sirketler/; the Ata Holding masthead itself was cropped from the
// legacy deck's PDF since it isn't one of the "sektörler" page's own assets.
export type SirketSektoru = {
  ad: string;
  // English sector label (yabancı yatırımcı sunumu, /sunum-en).
  adEn: string;
  logolar: string[];
  // Companies with no logo asset (rendered as styled text instead) — e.g.
  // İzmir Enternasyonel Otelcilik only ever appeared as plain text, even in
  // the legacy deck.
  metinler?: string[];
};

export const ataGrubuSektorleri: SirketSektoru[] = [
  { ad: "Dış Ticaret", adEn: "Foreign Trade", logolar: ["ata-bridge.svg"] },
  { ad: "Enerji", adEn: "Energy", logolar: ["atp-greenx.svg"] },
  {
    ad: "Gıda", adEn: "Food",
    logolar: [
      "tfi.svg", "tab.svg", "mes.svg", "atasancak.svg", "ekmek.svg",
      "milgo.svg", "fasdat-gida.svg", "ekur-gida.svg", "atakey.svg", "reklam-ussu.svg",
    ],
  },
  { ad: "Finans", adEn: "Finance", logolar: ["ata-yatirim.svg", "ata-portfoy.svg", "ata-gyo.svg"] },
  { ad: "Teslimat & E-Ticaret", adEn: "Delivery & E-Commerce", logolar: ["fiyuu-tikla-gelsin.svg"] },
  { ad: "Moda", adEn: "Fashion", logolar: ["donna.svg"] },
  {
    ad: "Teknoloji", adEn: "Technology",
    logolar: ["atp.svg", "atp-tradesoft.svg", "atp-zenia.svg", "atp-digital.svg", "atp-china.svg", "ka.svg"],
  },
  { ad: "Lojistik", adEn: "Logistics", logolar: ["fasdat-lojistik.svg"] },
  { ad: "Turizm", adEn: "Tourism", logolar: ["arbeta.svg"], metinler: ["İzmir Enternasyonel Otelcilik A.Ş."] },
  { ad: "İnşaat", adEn: "Construction", logolar: ["ata-gayrimenkul.svg", "ekur-insaat.svg", "entegre.svg"] },
  { ad: "Hizmet", adEn: "Services", logolar: ["seras.svg"] },
  { ad: "Yatırım", adEn: "Investment", logolar: ["atp-capital.svg"] },
];
