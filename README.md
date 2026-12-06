# 詞境 LexiAtlas — 高中生 AI 英漢字典與間隔重複背單字

專為台灣高中生（學測 GSAT / 分科測驗 / 教育部 7000 單字）設計的英漢學習字典與 SM-2 間隔重複單字記憶網頁應用程式。

## 核心功能

- **AI 整理英漢字典查詢**：透過伺服器端 `@google/genai` 呼叫 Gemini 模型，即時產生符合高中課綱分級（CEFR + Level 1–6）、道地繁體中文釋義、大考高頻搭配詞、字根字首記憶法、3 句學測語境例句與易混淆字辨析。
- **SM-2 間隔重複記憶系統**：支援「翻卡記憶模式」與「克漏字拼寫實戰模式」，提供鍵盤快捷鍵（`Space` 翻卡、`1–4` 評分、`R` 朗讀），依個人記憶曲線排程最佳複習時間。
- **單字庫與 7 天複習預測**：內建未來 7 天複習數量視覺化長條圖、個人筆記、進度重設與 JSON 匯出／匯入備份。
- **支援 GitHub + Vercel 部署**：同時相容本機全端伺服器（`server.ts`）與 Vercel Serverless Functions（`api/lookup.ts`）。

## 本機開發

```bash
npm install
# 設定環境變數 GEMINI_API_KEY
npm run dev
```

## 部署至 GitHub 與 Vercel

1. 將專案推送至 GitHub 儲存庫。
2. 在 [Vercel](https://vercel.com) 匯入該 GitHub 儲存庫（Framework Preset 選擇 **Vite**）。
3. 在 Vercel 專案設定 **Environment Variables** 中新增 `GEMINI_API_KEY`。
4. 點擊 Deploy 即可完成上線。
