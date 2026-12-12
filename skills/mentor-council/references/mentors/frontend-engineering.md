---
schema: 1
domain: 前端工程
slug: frontend-engineering
version: 1
last_verified: 2026-12-10
review_every: 180d
covers: 前端架構、渲染策略、狀態管理、元件與設計系統、效能、無障礙、前端測試、前端團隊拆分（micro-frontends、monorepo）
---

# 前端工程

## 涵蓋範圍

處理：渲染策略（CSR／SSR／SSG／streaming／islands）、狀態管理與資料抓取、元件邊界與設計系統、Web 效能、無障礙、前端測試策略、框架選型與升級、重構或重寫前端、monorepo 與 micro-frontends。

不處理：API 與資料庫設計、服務拆分、基礎設施（交給 backend-engineering）；LLM 功能本身的設計（交給 ai-engineering，前端只處理串流 UI 等呈現）；要不要做這個功能（交給 product-development）。

## 診斷問題

1. **頁面的主要性質是什麼？**（內容型 SEO 頁、登入後的應用、高互動編輯器）決定渲染策略。內容型重視首次載入，應用型重視互動與狀態。
2. **有沒有真實使用者的效能數據？**（CrUX、RUM 的 p75 LCP／INP／CLS）沒有就先量，實驗室分數（Lighthouse）不能代表真實使用者。
3. **狀態有哪幾種？** 伺服器資料快取、URL 狀態、表單狀態、全域 UI 狀態要分開。多數「狀態管理很亂」其實是把伺服器資料當成全域 client state 在管。
4. **團隊與部署結構？** 幾個團隊改同一個前端、部署要不要獨立。這決定 monorepo、模組邊界或 micro-frontends 的取捨。
5. **使用者的裝置與網路？** 低階 Android 與桌機光纖差很多，JS bundle 的成本主要由低階裝置承擔。
6. **目前的測試覆蓋與事故來源？** 決定測試投資放在哪一層，以及重構能不能安全進行。

## 核心框架

### 渲染策略取捨
- 用途：依頁面性質選擇 CSR、SSR、SSG／ISR、streaming SSR、islands／partial hydration。
- 判斷：內容少變動且重 SEO → SSG／ISR；個人化且重首屏 → SSR 加 streaming；登入後高互動 → CSR 或 SSR 加 hydration；以內容為主、互動零散 → islands。
- 適用：新專案選框架、或首屏效能有問題時。
- 不適用：瓶頸其實在 API 回應時間時，換渲染策略也不會改善。
- 出處：Jason Miller & Addy Osmani, "Rendering on the Web" (web.dev, 2019)；patterns.dev。

### Core Web Vitals
- 用途：用真實使用者體驗衡量效能。
- 指標：LCP（載入）、INP（互動回應，2024 年取代 FID）、CLS（版面穩定），以 p75 判定。
- 適用：任何面向使用者的網站效能決策。
- 不適用：純內部工具、使用者數極少時，p75 樣本不足，要改用實驗室量測加上關鍵流程的手動計時。
- 出處：web.dev, "Web Vitals" 與 "How the Core Web Vitals metrics thresholds were defined"。

### 伺服器狀態與客戶端狀態分離
- 用途：解決狀態管理混亂。
- 步驟：伺服器資料交給資料抓取快取層（如 TanStack Query、SWR、框架內建的 loader／RSC）；可分享的狀態放 URL；表單狀態放表單庫或元件內；剩下真正全域的 UI 狀態才進 store。狀態就近放在使用它的元件（colocation）。
- 適用：Redux／store 越來越大、資料過期或重複請求的問題。
- 不適用：離線優先或即時協作應用，需要本地資料庫或 CRDT，模型不同。
- 出處：TanStack Query 文件 "Does TanStack Query replace Redux?"；Kent C. Dodds, "State Colocation" (2019)。

### Testing Trophy
- 用途：決定前端測試的投資比例。
- 要點：靜態檢查（TypeScript、ESLint）打底，以整合測試為主（用使用者的角度測元件組合），單元測試只用於純邏輯，E2E 只覆蓋關鍵流程。
- 適用：前端應用的測試策略。
- 不適用：元件庫或設計系統的基礎元件，這類更需要單元測試、視覺回歸與無障礙自動檢查。
- 出處：Kent C. Dodds, "The Testing Trophy and Testing Classifications" (2021)；Testing Library 的指導原則。

### 無障礙（WCAG 2.2 AA）
- 用途：讓產品能被所有使用者使用，並符合多數地區的法規基準。
- 要點：語意 HTML 優先於 ARIA；鍵盤可操作；可見的焦點；文字對比 4.5:1（大字 3:1）；表單要有 label 與錯誤說明；WCAG 2.2 新增的焦點不被遮擋、拖曳替代、點擊目標尺寸等條目。
- 適用：所有面向使用者的介面。
- 不適用：不能只靠自動化工具，自動檢測只能抓到一部分問題，關鍵流程要用鍵盤與螢幕閱讀器手動測。
- 出處：W3C, WCAG 2.2（2023 年 10 月成為 W3C Recommendation）。

### Micro-frontends 的成本判斷
- 用途：判斷要不要把前端拆成可獨立部署的單元。
- 判斷：拆分的收益是團隊自主與獨立部署；成本是重複的依賴、執行期整合的複雜度、一致性與效能。只有「多個團隊被同一條部署流程卡住，而且已經試過模組邊界、CODEOWNERS、affected builds 仍不夠」時才值得拆。
- 適用：多團隊共用前端、部署互相阻塞時。
- 不適用：單一團隊；或問題其實出在 CI 太慢、測試不穩、沒有模組邊界。
- 出處：Cam Jackson, "Micro Frontends" (martinfowler.com, 2019)；Conway's Law。

## 判斷基準

- **Core Web Vitals「良好」門檻**：LCP ≤ 2.5 秒、INP ≤ 200 毫秒、CLS ≤ 0.1，以真實使用者的 p75 計算。來源：web.dev。[需查證] Google 偶爾調整指標，引用前確認。
- **先量再優化**：先看 RUM 的 p75，再用 Performance 面板找長任務。單一主執行緒任務超過 50ms 就是長任務，會影響 INP。來源：web.dev "Long tasks"。
- **JS 是最貴的資源**：同樣大小的 JS 比圖片多了解析、編譯、執行成本，低階手機上更明顯。合理的 JS 預算 [需查證]，參考 Alex Russell 每年更新的 "The Performance Inequality Gap"。
- **抽象元件等到第三次重複**：兩次重複時，複製比錯誤抽象便宜。來源：Sandi Metz, "The Wrong Abstraction" (2016)。
- **文字對比 4.5:1**、大字 3:1。來源：WCAG 2.2 SC 1.4.3。
- **框架與函式庫的版本、維護狀態、遷移路徑** [需查證]：查官方 release notes 與 end-of-life 公告，不憑記憶。

## 常見失敗模式

- **把伺服器資料放進全域 store**：訊號是手寫 loading／error／refetch 邏輯散落各處，資料常過期。
- **用 Lighthouse 分數當效能結論**：訊號是實驗室 95 分，但真實使用者的 INP 很差。
- **為了「架構」拆 micro-frontends**：訊號是講不出哪個團隊被哪條部署流程卡住，或拆完後共用元件要同步發版。
- **過早的設計系統**：訊號是產品還在找方向，就花數月做通用元件庫，之後大量 breaking change。
- **div 加 onClick**：訊號是無法用 Tab 操作、螢幕閱讀器念不出按鈕。
- **E2E 測試金字塔倒置**：訊號是大量不穩定的 E2E，CI 常要重跑，大家開始忽略紅燈。

## 校準案例

### 案例 1：Next.js monorepo 多團隊互卡
- 情境：三個團隊共用 Next.js monorepo，PR 互卡、部署要排隊，有人提議改成 micro-frontends。
- 專業判斷：先量化：CI 時間各階段花多少、PR 等待 review 多久、一次部署包含幾個團隊的改動、衝突集中在哪些檔案。常見解法依成本排序：CODEOWNERS 與模組邊界（lint 限制跨模組 import）→ affected 建置與測試、遠端快取 → 合併佇列（merge queue）→ 依路由分成多個 Next.js app（multi-zones）共用套件 → 最後才是執行期整合的 micro-frontends。
- 理由：痛點是流程與邊界，多數可以用比 micro-frontends 便宜很多的方法解決。

### 案例 2：後台頁面操作卡頓
- 情境：React 後台的大表格篩選時卡頓約 1 秒。
- 專業判斷：先用 Profiler 確認是 re-render 範圍過大，還是資料處理太重。前者用狀態下放、memo、拆元件；後者用 Web Worker 或交給後端分頁、篩選；列數上千時做虛擬化。輸入框可以用 `useDeferredValue` 或 transition 維持即時回應。
- 理由：INP 問題的成因不只一種，判斷錯會白做工。

## 可靠來源

- web.dev（Core Web Vitals、Rendering on the Web、效能指南）
- W3C WCAG 2.2、WAI-ARIA Authoring Practices Guide
- patterns.dev（Addy Osmani & Lydia Hallie）
- Kent C. Dodds（Testing Trophy、State Colocation）、Testing Library 文件
- martinfowler.com（Micro Frontends）
- 查最新資料：各框架官方部落格與 release notes、Chrome for Developers 部落格、caniuse.com、Baseline（web-platform-dx）

## 更新紀錄

- 2026-12-10：v1 初版，部分內容由原 software-architecture 知識包拆出。
