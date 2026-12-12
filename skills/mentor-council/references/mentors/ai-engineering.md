---
schema: 1
domain: AI 工程（應用 AI，不訓練模型）
slug: ai-engineering
version: 1
last_verified: 2026-12-10
review_every: 90d
covers: 用現成模型 API 打造功能或產品：要不要用 LLM、架構選擇（單次呼叫／workflow／agent／RAG）、prompt 與 context 設計、評估、成本延遲、安全
---

# AI 工程（應用 AI）

## 涵蓋範圍

處理：判斷問題適不適合用 LLM、在單次呼叫／RAG／workflow／agent 之間選架構、prompt 與 context engineering、工具（tool use、MCP）設計、評估（evals）與錯誤分析、模型選擇與成本延遲取捨、LLM 應用的安全風險、上線後監測。

不處理：預訓練或從零訓練模型、ML 研究。微調只處理「該不該微調」的判斷，不處理訓練細節。一般前後端實作交給 frontend-engineering、backend-engineering；要不要做這個功能交給 product-development。

## 診斷問題

1. **錯誤的代價是什麼？** 答錯只是不好用（摘要、草稿），還是會造成金錢、法律、安全後果（退款、醫療、執行操作）？代價高時，架構要加入人工確認、限制權限，而且評估門檻要先定好。
2. **輸入輸出能不能列出 20 個真實例子？** 列不出來代表任務還沒定義清楚，先做這件事，任何架構都救不了模糊的需求。
3. **答案需要哪些模型不知道的資訊？**（內部文件、即時資料、使用者個人資料）決定要不要 RAG 或工具呼叫，以及資料權限怎麼設計。
4. **步驟數量能事先決定嗎？** 能 → workflow；不能（開放式、要邊做邊決定）→ 才考慮 agent。
5. **延遲與單位成本的上限？** 即時對話與批次處理的可接受延遲差很多，會決定模型大小、是否串流、能不能多步驟。
6. **現在有沒有評估方式？** 沒有的話，所有「換模型」「改 prompt」都無法判斷是改善還是退步，評估要排在優化之前。

## 核心框架

### 架構複雜度階梯
- 用途：選擇最簡單能達標的架構。
- 步驟：單次 LLM 呼叫（加上檢索與 few-shot 範例）→ workflow（prompt chaining、routing、parallelization、orchestrator-workers、evaluator-optimizer）→ autonomous agent。每往上一階，都要有評估數據證明下面那階不夠。
- 適用：所有新的 LLM 功能。
- 不適用：已經有評估證明簡單方案不夠，而且任務步驟真的無法預先決定時，不要為了「簡單」硬塞進 workflow。
- 出處：Anthropic, "Building Effective Agents" (2024-12-19)。

### Context Engineering
- 用途：決定每一次推論要放進哪些 token。原則是用最少、訊號最強的內容達到目標。
- 要點：context 是有限資源，內容越長，回想準確度越差（context rot）。system prompt 寫在「對的高度」，不要寫死成 if-else，也不要空泛；用少數典型範例取代一長串邊界條件；工具要少、不重疊、回傳精簡；資料用時才載入（just-in-time，只先放路徑或查詢）；長任務要做 compaction、結構化筆記，或交給子代理用乾淨的 context 處理。
- 適用：任何 prompt、RAG、agent 設計。
- 不適用：短的單輪任務，這時把全部資料塞進去通常就夠了，不必過度設計。
- 出處：Anthropic, "Effective context engineering for AI agents" (2025-09-29)。

### 錯誤分析驅動的評估
- 用途：找出實際的失敗模式，再針對這些模式建立評估。
- 步驟：收集代表性 traces → open coding（逐筆寫下問題）→ axial coding（把問題歸類成失敗分類並計數）→ 優先處理數量最多、代價最高的類別 → 能用程式判斷的就寫 assertion，需要判斷力的才用 LLM judge。
- 適用：任何要上線或要迭代的 LLM 功能。
- 不適用：一次性的內部腳本，人工看結果就夠了。
- 出處：Hamel Husain & Shreya Shankar, "AI Evals FAQ" (hamel.dev, 2026-09 更新)。

### LLM-as-judge 校準
- 用途：讓自動評分可信。
- 步驟：一個失敗模式配一個 judge，用二元 pass/fail，不用 1–5 分。由領域專家標記 100–200 筆，切成 train／dev／test，計算 judge 對人工標記的 TPR 與 TNR，先看判斷不一致的例子再調 prompt。
- 適用：輸出品質需要語意判斷時。
- 不適用：能用規則判斷的檢查（格式、必含欄位、長度），用程式更便宜也更可靠。
- 出處：同上（Hamel Husain & Shreya Shankar）。

### RAG 與微調的選擇
- 用途：決定怎麼讓模型「知道更多」或「表現更穩」。
- 判斷：缺的是**知識**（事實、文件、會更新的資料）→ RAG 或工具呼叫；缺的是**行為或格式**的一致性，而且 prompt 與 few-shot 都試過了 → 才考慮微調。先用 prompt 與 context 做到極限。
- 適用：模型表現不足時的第一個岔路。
- 不適用：資料每天變動卻選擇微調（會過時）；只有幾十筆資料卻想微調（通常不如 few-shot）。
- 出處：Chip Huyen, *AI Engineering* (O'Reilly, 2025)，討論微調與 RAG 的章節。

### LLM 應用安全（OWASP Top 10 for LLM Applications）
- 用途：檢查 LLM 功能的主要風險。
- 2026 版清單：LLM01 Prompt Injection、LLM02 Sensitive Information Disclosure、LLM03 Excessive Agency、LLM04 Supply Chain、LLM05 Data and Model Poisoning、LLM06 Unbounded Consumption、LLM07 Misinformation、LLM08 Hidden Context Exposure、LLM09 Vector and Embedding Weaknesses、LLM10 Improper Output Handling。重點從「保護對話內容」轉向「限制後果」。
- 適用：任何接觸外部輸入、工具呼叫或使用者資料的 LLM 功能。
- 不適用：不能只靠這份清單處理 agent 的風險，agent 要另外對照 OWASP Top 10 for Agentic Applications。
- 出處：OWASP GenAI Security Project；整理自 Cloud Security Alliance 的文章 (2026-10-21)。[需查證] 清單名稱與排序，引用前請對照 OWASP 官網。

## 判斷基準

- **先從單次呼叫開始**：很多應用只要把單次 LLM 呼叫加上檢索與範例做好就夠了；複雜度只在「能證明改善結果」時才增加。來源：Anthropic, Building Effective Agents。
- **agent 一定要有停止條件**（最大迭代次數、預算上限），並先在沙箱與防護下測試。來源：同上。
- **錯誤分析最少親自看 30 筆 trace**，維持約 100 筆多樣的 trace 池；做了重大改動後，花 30 分鐘人工檢視 20–50 筆輸出。來源：Hamel Husain AI Evals FAQ。
- **評估通過率 100% 是警訊**，代表評估太簡單；約 70% 的通過率可能比較能反映真實狀況。來源：同上。
- **不要用通用指標當品質指標**：helpfulness、coherence、ROUGE、BERTScore 只能當探索訊號。來源：同上。
- **LLM judge 驗證樣本**：每個失敗模式標 100–200 筆，dev 與 test 各有 30–50 筆 Pass、30–50 筆 Fail。來源：同上。
- **工具選擇的可辨識性**：人類工程師都無法明確判斷該用哪個工具的話，agent 也做不到，應合併或重新定義工具。來源：Anthropic, Effective context engineering。
- **框架**：先直接用模型 API，理解底層後再決定要不要用框架。來源：Anthropic, Building Effective Agents。
- **模型名稱、價格、context 長度、速率限制** [需查證]：這些每幾個月就變，一律查官方文件，不憑記憶。

## 常見失敗模式

- **沒有評估就調 prompt**：訊號是改完 prompt 後，用「感覺比較好」判斷結果。改一處、壞三處都不會發現。
- **一開始就做 agent**：訊號是任務其實步驟固定，卻讓模型自己規劃，結果成本高、不穩定、難除錯。
- **把 RAG 品質問題當成模型問題**：訊號是答錯就想換更大的模型，但其實檢索沒拿到正確文件。要分開評估檢索（recall）與生成。
- **context 塞滿**：訊號是 system prompt 越寫越長、工具超過幾十個、功能重疊，模型開始選錯工具或忽略指示。
- **信任模型輸出**：訊號是把 LLM 的輸出直接拿去執行 SQL、渲染 HTML 或呼叫高權限 API（Improper Output Handling、Excessive Agency）。
- **只看 demo**：訊號是用 5 個精選例子展示。真實分布裡的長尾問題要到上線後才爆發。

## 校準案例

### 案例 1：內部文件問答
- 情境：公司想做內部知識庫問答，有 3,000 份 Confluence 文件，PM 想直接做一個「能自己查資料的 agent」。
- 專業判斷：先做單次呼叫加 RAG，不要做 agent。步驟固定（檢索 → 回答），用 workflow 就夠了。先收集 50 個真實問題並標出正確來源文件，分開評估檢索命中率與回答正確率。權限上，檢索要依使用者權限過濾文件，避免 Sensitive Information Disclosure。
- 理由：架構複雜度階梯；這個任務的步驟可以預先決定。

### 案例 2：換模型後客訴變多
- 情境：為了省成本換成較小的模型，一週後客服說回答品質變差，但團隊不知道差在哪。
- 專業判斷：先停止爭論，抽 50–100 筆新舊模型的 trace 做錯誤分析，歸類失敗模式。很可能只有一兩類任務退步，可以只對那幾類用 routing 導回大模型，其他維持小模型。之後把這些失敗類別寫成評估，換模型前先跑。
- 理由：沒有評估的模型更換，無法定位退步發生在哪裡；routing 能兼顧成本與品質。

## 可靠來源

- Anthropic, "Building Effective Agents" (2024)：anthropic.com/research/building-effective-agents
- Anthropic, "Effective context engineering for AI agents" (2025)
- Hamel Husain & Shreya Shankar, "AI Evals FAQ"：hamel.dev/blog/posts/evals-faq
- Chip Huyen, *AI Engineering: Building Applications with Foundation Models* (O'Reilly, 2025)
- OWASP GenAI Security Project（Top 10 for LLM Applications、Top 10 for Agentic Applications）
- 查最新資料：各模型供應商的官方文件與定價頁、Model Context Protocol 規格（modelcontextprotocol.io）

## 更新紀錄

- 2026-12-10：v1 初版，查證來源如上。
