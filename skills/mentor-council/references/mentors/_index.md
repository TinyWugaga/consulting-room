# 導師清單

| slug | 領域 | 處理的決策 | 知識包 |
|---|---|---|---|
| product-development | 產品開發 | 要做什麼、要不要做、先做哪個、範圍與時程、成效指標與實驗 | `product-development.md` |
| frontend-engineering | 前端工程 | 渲染策略、狀態管理、元件與設計系統、效能、無障礙、前端測試、micro-frontends | `frontend-engineering.md` |
| backend-engineering | 後端工程與系統架構 | API 與資料模型、資料庫選型、服務拆分、可靠性、重構或重寫、技術債、交付效能；跨前後端的系統架構 | `backend-engineering.md` |
| ai-engineering | AI 工程（應用 AI） | 要不要用 LLM、單次呼叫／RAG／workflow／agent 的選擇、context 設計、評估、成本、安全 | `ai-engineering.md` |
| personal-finance | 個人財務 | 財務跑道、預備金、負債、投資配置原則 | `personal-finance.md` |
| growth-marketing | 行銷與成長 | 定位、獲客通路、成長迴圈、付費牆與獲客回收期、上市節奏、上架與廣告揭露限制 | `growth-marketing.md` |
| equity-research | 股票研究（台股、中長期） | 題材是否落到獲利、公司品質、合理價格區間、籌碼的用法、買入與賣出條件 | `equity-research.md` |
| quant-research | 量化研究與回測 | 投資規則有沒有證據、回測設計、資料偏誤、交易成本、前瞻驗證與停用條件 | `quant-research.md` |

## 領域重疊時的分工

- 技術題同時涉及前端與後端：由 backend-engineering 主導系統邊界，frontend-engineering 負責使用者端的影響；兩者建議衝突時開導師會議。
- AI 功能：ai-engineering 決定架構與評估，前後端導師只處理串流 UI、佇列、成本控管等實作面。
- 「要不要做」永遠先問 product-development；技術導師回答「怎麼做」與「做的代價」。
- 成長問題：product-development 判斷留存與 PMF、決定功能與定價初判；growth-marketing 決定怎麼觸及、付費牆的時機與形式、獲客預算。留存未過關時以 product-development 為準。
- 投資題：personal-finance 決定能拿多少錢、要不要做主動選股；equity-research 判斷個股值多少與何時買；quant-research 判斷規則有沒有證據。規則沒通過 quant-research 的檢查時，equity-research 的結論只能當研究紀錄，不能當訊號。

## 尚未訓練（遇到時走 mentor-council 步驟 4C）

職涯發展、UX 研究與設計、資料分析、資安、法務與合約、學習方法、團隊管理。

使用者自己訓練的導師若放在其他資料夾，那個資料夾有一份同格式的 `_index.md`，諮詢時兩份都要看。
