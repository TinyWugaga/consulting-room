# 導師諮詢室

導師會議室（多位導師依 `council-protocol.md` 四輪流程討論，逐字串流顯示）與專屬諮詢室（單一導師問答＋導師資訊面板）的網頁介面。

目前是第一階段：回覆是預先寫好的示範稿，用 `createReplayStream` 模擬串流。之後會把同一個 `MentorStream` 介面換成 artifact 的 `sample` 呼叫，UI 不用改。

## 指令

```sh
pnpm install
pnpm dev     # 解析知識包後啟動 dev server
pnpm build   # 打包成單一 dist/index.html，可直接發布成 artifact
pnpm test    # 檢查每份知識包都能解析出面板需要的欄位
```

## 資料來源

- 導師資料：`scripts/build-mentors.mjs` 解析 `skills/mentor-council/references/mentors/*.md`，產生 `src/data/mentors.json`（不進 git）。知識包改了重新 build 即可。
- 頭像與顏色：`src/data/roster.ts`。新增導師時在 `looks` 加一筆；沒加的導師會用文字頭像。
- 頭像出自 2×5 合集，保留未用的角色：4 學者、6 調色盤、7 塔羅／占卜、8 天平、10 餐蓋。AI 導師暫用 9 號。
