# Consulting Room

多領域導師 skill 的開發 repo。

| 路徑 | 內容 |
|---|---|
| `skills/mentor-council/` | 諮詢 skill：判斷問題、挑選導師、導師會議、輸出建議與計畫；擁有導師知識包 `references/mentors/` |
| `skills/mentor-trainer/` | 訓練 skill：新建、擴充、寫回與健檢知識包；擁有知識包 schema 與驗證腳本 |
| `apps/consulting-room/` | 導師會議室與專屬諮詢室的網頁介面，打包成單頁發布為 artifact；導師資料直接解析知識包 |
| `scripts/check_contract.py` | 檢查兩個 skill 之間的介面（讀取契約、schema、知識包、`_index.md`）一致 |

改動知識包或任一 skill 後執行：

```bash
python3 scripts/check_contract.py
```

只驗證單份知識包結構：

```bash
python3 skills/mentor-trainer/scripts/validate_mentor.py skills/mentor-council/references/mentors/<slug>.md
```

觸發測試（需要 `claude` CLI，每次約 3.5 美元）：

```bash
python3 scripts/run_trigger_eval.py [results.json]
```
