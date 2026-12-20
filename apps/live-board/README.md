# live-board

即時導師諮詢室看板：每個問題由專案的一條討論串用 mentor-council 開會，討論串把每則導師發言寫進共用資料夾並發布到看板 artifact，Tiny 開著看板就能看到導師頭像與各輪建議，有結論才收到通知。

- 討論串要照的流程：[WORKFLOW.md](WORKFLOW.md)
- `board.py`：新增紀錄、追加發言、標記結論、`stage` 出發布用的檔案清單（`python3 board.py -h`）
- `site/`：看板的靜態頁（純 HTML／CSS／JS，不需建置），資料從同層的 `index.json` 與 `sessions/<id>.json` 讀取
- 改了 `site/` 要重新發布那幾個檔；頭像對應在 `site/mentors.js`
