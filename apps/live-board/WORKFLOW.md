# 即時諮詢討論串流程

Tiny 在專案對話提出需要專業判斷的問題時，協調者開一條新討論串，任務寫「依 `apps/live-board/WORKFLOW.md` 諮詢：<問題>」並附上 Tiny 的原訊息。接手的討論串照下面做。

目標：討論過程直接出現在**這條討論串**裡，每則導師發言是一張帶頭像的卡片，**結論出來才用 `post_message` 通知 Tiny**。看板 artifact 是選用的歷史總覽。

## 固定資訊

| 項目 | 值 |
|---|---|
| 看板 artifact | https://claude.ai/artifact/2MTTX2p3uFvUaf9ysyJ4B7 （slug `0af451a2-d271-4737-988d-61f01be2611e`） |
| 討論紀錄（共用） | `/mnt/project-files/live-board/data/`，`sessions/<id>.json` 與 `index.json` |
| 寫紀錄的工具 | `python3 apps/live-board/board.py`（repo main 還沒有時用 `/mnt/project-files/live-board/board.py`） |
| 完整報告 | `/mnt/project-files/consultations/<id>.md` |

## 步驟

```mermaid
flowchart LR
  A[讀 mentor-council SKILL.md] --> B[board.py new + kit]
  B --> C[每位導師發言：board.py turn]
  C --> D[直接組卡片 → post_widget]
  D -->|還有發言| C
  D -->|裁決完成| E[board.py conclude]
  E --> F[post_message 通知 Tiny]
```

1. **讀 skill**：照 `skills/mentor-council/SKILL.md` 判斷模式與導師。需要的領域沒有知識包時，**先停下來問 Tiny 要不要先訓練新導師**（Tiny 2026-12-20 決定）：`board.py status <id> waiting --note "<缺哪些導師>"`，用決策卡問一次（選項：這場用臨時導師、會後再訓練／先訓練再繼續），收到答案後 `status <id> discussing` 繼續。
2. **開紀錄**：
   ```bash
   python3 apps/live-board/board.py new --slug <ascii-短名> --mode council|single|light \
     --mentors "product-development,personal-finance,career:職涯導師!" \
     --question "<Tiny 的問題，一兩句>" --thread-url "<這條討論串的網址>"
   ```
   討論串網址是 `https://claude.ai/code/project/<專案 id>?thread=<討論串第一則訊息 id>`。印出的 id 就是之後的 `<id>`。`slug:名稱!` 表示臨時導師。
3. **每一則發言寫一筆**，照 `council-protocol.md` 的輪次：
   | round | kind | 誰 |
   |---|---|---|
   | 0 | `topic` | `moderator`：一句話議題與成功標準 |
   | 1 | `analysis` | 每位導師各一則，標題寫結論 |
   | 2 | `challenge`／`response` | 加 `--to <被質詢的導師>` |
   | 3 | `verdict` | `moderator`：取捨表與裁決 |

   單一導師或輕量模式只寫 round 1 一則 `analysis`。內文用 `--body-file -` 從 stdin 給，支援段落、清單、表格、粗體、斜體、`code`、`[文字](https://…)` 連結。一則控制在 15 行內，細節放完整報告。
   ```bash
   python3 apps/live-board/board.py turn <id> --round 1 --kind analysis \
     --mentor personal-finance --title "<一句話結論>" --body-file - <<'EOF'
   - ...
   EOF
   ```
4. **把這則發言貼進討論串**（每則都做）。為了省 token，卡片由你直接組，不要把 `board.py widget` 的輸出讀回來再貼（同樣內容會多走兩趟）：
   - 每場開會前跑一次 `python3 apps/live-board/board.py kit <id>`，記下印出的 CSS、各導師名稱與頭像片段（32px，約 0.3 KB）。
   - 每則發言用剛寫進 `turn` 的內容組卡片：`CSS + <div class="mc">{頭像}<div><small><b>{名}</b>・{輪次}</small><h3>{標題}</h3>{內文 HTML}</div></div>`，以 `post_widget`（`widget: show_widget`，`input.title` 用 `<slug>-r<輪>-<序>`，`text` 用「名：標題」）送出。輪次標籤：議題、第 1 輪・獨立分析、質詢 → X、回應 → X、第 3 輪・整合裁決。
   - 中文直接送原文，不要寫成 `\uXXXX` 跳脫字元，否則 token 約膨脹 3 倍。
   - 不要另外用 `post_message` 說明卡片。`board.py widget <id> -1` 保留給除錯，或需要確認渲染結果時用。
   選用：要同步看板 artifact 時，`board.py stage <id>` 後 `get_artifact` 取版本再 `publish_files`（slug 見上表，衝突就重取版本重發）。
5. **需要 Tiny 補資訊**（SKILL.md 步驟 2，缺的資訊會讓方向完全不同）：`board.py status <id> waiting --note "<要問什麼>"`，然後 `post_message` 一次問完。這和步驟 1 的「缺導師」是結論前唯二會打斷 Tiny 的情況。收到回答後 `status <id> discussing` 繼續。
6. **結論**：
   - 完整輸出（SKILL.md 的輸出格式）寫到 `/mnt/project-files/consultations/<id>.md`。
   - `board.py conclude <id> --summary "<一兩句結論>" --body-file -`，內文放「下一步」與「停損／改變結論的條件」。
7. **通知**：`post_message` 一則，80 字內：結論一句話與下一步，附上完整報告檔。討論串保持開著，Tiny 可能追問；追問的回答也照步驟 3–4 追加並貼卡片（round 用 4 以後，kind 用 `note` 或導師的 `analysis`）。

## 進度清單

討論串的 checklist 一輪一行（議題、獨立分析、交叉質詢、整合裁決、結論），它不會通知 Tiny。過程中只貼導師卡片，不要用 `post_message` 回報進度。
