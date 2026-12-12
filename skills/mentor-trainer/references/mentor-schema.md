# 導師知識包 schema（schema: 1）

這份檔案是 mentor-trainer 與 mentor-council 之間的介面。trainer 照它寫，council 照它讀。`scripts/validate_mentor.py` 依這裡的規則檢查。

## 目錄

1. 知識包檔案
2. 導師清單 `_index.md`
3. 品質標準
4. 版本規則

## 1. 知識包檔案

每份知識包是一個 Markdown 檔，檔名為 `<slug>.md`，放在導師資料夾（內建為 `skills/mentor-council/references/mentors/`，使用者自訂預設為 `./mentors/`）。章節標題固定。

```markdown
---
schema: 1
domain: 領域名稱
slug: domain-slug
version: 1
last_verified: YYYY-MM-DD
review_every: 180d
covers: 這位導師處理的決策類型，一行
---

# <領域名稱>

## 涵蓋範圍
處理哪些決策；明確不處理什麼（交給哪位導師）。

## 診斷問題
給建議前必須知道的事。每題附「答案不同會怎麼改變建議」。

## 核心框架
每個框架一個 ### 小節：名稱、用途、步驟摘要、適用條件、不適用條件、出處。

## 判斷基準
經驗法則與量化門檻。每條附來源與「是否會隨時間變動」。會變動的標 [需查證]。

## 常見失敗模式
新手或非專業者在這個領域最常犯的錯，以及識別訊號。

## 校準案例
每個案例一個 ### 小節：情境 → 專業判斷 → 理由 → 實際結果（若有）。

## 可靠來源
教科書、官方文件、專業協會、研究。標明哪些適合查最新資料。

## 更新紀錄
日期與改了什麼。
```

### frontmatter 欄位

| 欄位 | 意義 | council 怎麼用 |
|---|---|---|
| `schema` | 本規格的主版本 | 大於 council 認得的版本時，照常使用並提醒一行 |
| `domain` | 領域名稱 | 顯示用 |
| `slug` | 唯一識別，與檔名相同 | 路由與直接指定導師 |
| `version` | 知識包內容版本，每次改內容加 1 | 不讀 |
| `last_verified` | 最近一次查證判斷基準的日期 | 與 `review_every` 一起判斷是否過期 |
| `review_every` | 複查週期，格式 `<天數>d` | 同上 |
| `covers` | 處理的決策類型 | 不讀（路由看 `_index.md`） |

`review_every` 依領域變動速度設定：模型、工具、價格變得快的領域（例如 AI 工程）90 天；框架與基礎設施 180 天；方法論為主的領域 365 天。受年度法規影響的領域（例如個人財務、稅務）另在「判斷基準」註明法規公告後要複查。

## 2. 導師清單 `_index.md`

每個導師資料夾一份，三段，標題固定：

```markdown
# 導師清單

| slug | 領域 | 處理的決策 | 知識包 |
|---|---|---|---|
| frontend-engineering | 前端工程 | 渲染策略、狀態管理…… | `frontend-engineering.md` |

## 領域重疊時的分工
……

## 尚未訓練（遇到時走 mentor-council 步驟 4C）
……
```

council 在路由時只讀這份檔案，不打開知識包。新增導師或改動 `covers` 時同步更新這張表。

## 3. 品質標準

一份及格的知識包：

- 診斷問題至少 5 題，每題都說明會如何改變建議。
- 核心框架至少 3 個，每個都有不適用條件。
- 判斷基準至少 5 條，有量化門檻或明確判斷條件，有來源。
- 常見失敗模式至少 4 條。
- 校準案例至少 2 個。
- 可變動的事實都標了 [需查證]，並寫了 `last_verified` 與 `review_every`。

## 4. 版本規則

- 新增章節、放寬數量下限：`schema` 不變，只改 trainer。
- 改名或移除 council 讀的章節、改 `_index.md` 的表格欄位：`schema` 加 1，同一個 PR 同時改兩個 skill，並更新 `mentor-council/SKILL.md` 的「讀取契約」。
- council 讀的章節列在 `mentor-council/SKILL.md` 的「讀取契約」；repo 根目錄的 `scripts/check_contract.py` 檢查兩邊一致。
