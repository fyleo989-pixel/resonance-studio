# 共鳴 Resonance Studio Web 0.3.8

GitHub Pages 網站搭配 Edge Manifest V3 連接器。支援 ChatGPT、Claude、Gemini，從網站提出問題，依序送出並收回答案。

- 依序接話，逐輪附上先前觀點
- 接話結束後回到第一位 AI
- 同題各答，每位收到相同問題與背景
- 自動收錄、暫停與繼續讀回、手動接管
- 討論室、專案背景、決策備註、明暗模式、JSON 備份

## 預定網址

https://fyleo989-pixel.github.io/resonance-studio/

連接器只接受上述網站路徑的請求。若變更帳號或專案名稱，需同步修改 extension/manifest.json 與 extension/worker.js 中的配對網址，重新執行 python3 build.py 並重新載入連接器。

## 部署到 GitHub Pages

1. 在 fyleo989-pixel 帳號下建立名為 resonance-studio 的空白公開 repository。
2. 將本專案完整檔案推送到 main，包含 .github/workflows/pages.yml。
3. 在 repository 的 Settings → Pages，Source 選 GitHub Actions。
4. 到 Actions 執行 Publish Resonance，等待成功後開啟網站。

也可在 Pages 選 Deploy from a branch，指定 main 的 /docs 資料夾，使用分支方式發佈。

如果使用 GitHub 網頁上傳，完整解壓縮包中的 .github 隱藏資料夾可能未被選到。可使用 main 的 /docs 分支部署方式。

## 安裝連接器

網站左側可下載 connector.zip。解壓縮後到 edge://extensions/ 開啟開發人員模式，載入含 manifest.json 的 extension 資料夾。重新整理共鳴網站，看到已連線後，從討論設定開啟各 AI 分頁並登入。

每次新討論建立新官方對話，在同一次討論中沿用對應 AI 分頁。官方分頁中的第一則訊息可能建立專屬網址，連接器會憑回合識別碼綁定這個網址。

請保持電腦、Edge、共鳴與 AI 分頁開啟。網站依序呼叫各位 AI。登入、驗證、額度與官方版型差異可能需要手動接管。實際三站連線需在使用者登入的 Edge 驗證。

## 資料

討論與回合進度保存在共鳴網站的 localStorage。舊版 Web v0.1/v0.2 的 JSON 備份可匯入。GitHub 提供靜態檔案。連接器將使用者選定的問題、背景與相關討論傳至所選 AI 官方分頁。重新整理網站後可查詢原回合，連接器更新或 session 任務清除後，可按繼續讀回，使用原分頁與本回合識別碼接回。分頁已關閉或識別碼不符時，可手動貼回。

## 驗證與打包

執行 node tests/regression.cjs。測試涵蓋接話、同題各答、暫停與重新整理後讀回、三站初次建立對話、切換對話、完成訊號、重送去重、背景程序重啟、網站來源與分頁歸屬。

執行 python3 build.py 更新網站可下載的連接器。這些測試使用 DOM 與瀏覽器訊息介面的替身，需要登入官方網站的端對端驗證仍待完成。

