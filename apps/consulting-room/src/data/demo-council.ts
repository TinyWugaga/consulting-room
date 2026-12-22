export const demoQuestion =
  '我 30 歲，前端工程師，存了 200 萬，每月房貸 2.5 萬、生活費 3 萬。想辭職做補習班排課 SaaS，已經有 2 家補習班老闆說有興趣。現在該辭嗎？';

export type DemoTurn = { round?: { n: number; title: string }; speaker: string; text: string };

export const demoCouncil: DemoTurn[] = [
  {
    round: { n: 0, title: '定義議題' },
    speaker: 'host',
    text: '這題卡在兩件事：存款能撐多久，以及產品證據夠不夠強。請個人財務與產品開發兩位導師出席。',
  },
  {
    round: { n: 1, title: '獨立分析' },
    speaker: 'personal-finance',
    text: '每月必要支出抓 6 萬（房貸、生活費、自付勞健保與雜支）。單一收入又有房貸，預備金保留 6 個月，也就是 36 萬，不算進跑道。基本跑道是 (200 − 36) ÷ 6，約 27 個月；支出多 20% 也還有約 23 個月。財務上撐得住。',
  },
  {
    speaker: 'product-development',
    text: '「2 家老闆說有興趣」是讚美，不是驗證：沒人付錢，也沒人承諾。市場上已經有 Excel、通用預約系統和補教全模組系統。真正要回答的是：只做排課，是不是夠痛的單點需求？',
  },
  {
    round: { n: 2, title: '交叉質詢' },
    speaker: 'personal-finance',
    text: '回應產品導師：同意證據不夠。我補一點，跑道長反而容易讓人慢慢做產品。每晚辭一個月，淨資產差距大約 9 萬，比起白燒一兩年，這個代價小很多。',
  },
  {
    speaker: 'product-development',
    text: '回應財務導師：那就在職驗證。用特休加視訊，訪談 20 位老闆大約 4 到 6 個半天。先賣再寫，先手動幫那 2 家排課，看他們願不願意付錢。',
  },
  {
    round: { n: 3, title: '整合裁決' },
    speaker: 'host',
    text: '結論：錢夠，但證據不夠，現在先別辭。在職做 8 到 12 週的付費驗證，門檻是至少 5 家不認識的補習班付了預付款。通過再辭，辭職後最多用 18 個月，每半年檢查一次。',
  },
];
