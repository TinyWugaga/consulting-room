# live-board

即時導師諮詢室：每個問題由 Claude 專案的一條討論串用 mentor-council 開會，每則導師發言以帶頭像的卡片貼在討論串裡，有結論才通知 Tiny。`site/` 是選用的看板 artifact，彙整所有諮詢紀錄。

- 討論串要照的流程：[WORKFLOW.md](WORKFLOW.md)
- `board.py`：新增紀錄、追加發言、標記結論、`stage` 出發布用的檔案清單（`python3 board.py -h`）
- `avatars-sm/`：64px 頭像（原始小圖）
- `avatars-xs/`：討論串卡片用的 32px 頭像（`board.py kit`／`widget` 使用）
- `site/`：看板的靜態頁（純 HTML／CSS／JS，不需建置），資料從同層的 `index.json` 與 `sessions/<id>.json` 讀取
- 改了 `site/` 要重新發布那幾個檔；頭像對應在 `site/mentors.js`
