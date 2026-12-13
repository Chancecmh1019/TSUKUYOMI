# PROJECT TSUKUYOMI｜GitHub × Vercel

這是六個展區與 360° 虛擬搖桿的網站原始碼，可用 Vercel 的 Vite 設定部署。沒有後端、資料庫、API Key 或環境變數。四個 GLB 模型會建置成獨立的靜態資源，進入對應展區才載入。原本的離線 HTML 與 Blender 編輯檔不需上傳。

## 1. 上傳到 GitHub

1. 解壓縮 ZIP。在 GitHub 建立自己的 **Private** repository。不要上傳 ZIP 本身。
2. 進入 repository 選 **Add file → Upload files**；將解壓縮後看得到 `package.json`、`package-lock.json`、`vercel.json` 的**那一層內容**全部上傳，保留 `src/`、`scripts/`、`tests/` 的目錄結構。畫面上必須能在 repo 最上層看到上述三個檔案。
3. 按 **Commit changes**。GitHub 網頁每個檔案上限為 25 MiB；本包內每個檔案均低於此限。如選檔對話框無法一次保留資料夾結構，優先用 GitHub Desktop 或下面的 Git 指令。

## 2. 連接到 Vercel

先處理存取權限：**Private GitHub repo 不等於私人網站**。如果尚未獲得公開授權，請先確認 Vercel 的 **Deployment Protection → Vercel Authentication → All Deployments** 已在首個部署前生效；可先在 Vercel 的團隊設定把它設成預設，再匯入專案。若無法先確保 Production 網域也受保護，先不要按 Deploy。頁面的 noindex 只能請搜尋引擎不要索引，不能限制誰能開啟網址。

在 Vercel 選 **Add New → Project**，連接 GitHub 並匯入剛建立的 repo。若只授權部分 repositories，授權這一個即可。以下已寫進交付配置，匯入時核對即可：

| 設定 | 值 |
|---|---|
| Framework Preset | Vite |
| Root Directory | repo 根目錄（保持預設） |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Node.js Version | `24.x`（`package.json` 已指定） |
| Environment Variables | 不用新增 |

在權限設定確認後按 **Deploy**。首個成功部署後，登入核對根網域能開；另用登出或無痕視窗核對根網域應要求登入。可開 `/?zone=garden` 檢查花影運河、`/?zone=tea&view=teaRoomAlcove` 檢查茶室近景。瀏覽器能進入展區，且 Network 中的 `.glb` 回應正常，才算部署驗證完成。之後 GitHub 的提交會依 Vercel 設定觸發對應部署。

## Git 推送方式（選用）

若剛建立的是空白 repository，從解壓縮後含 package.json 的目錄執行：

```sh
git init -b main
git add .
git commit -m "Add Tsukuyomi exhibition"
git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPO.git
git push -u origin main
```

如果 GitHub 已有 README 或其他提交，先 clone 該 repo，再把這個包的內容複製到 clone 的根目錄後提交，不要強制推送。更換 `YOUR_ACCOUNT`、`YOUR_REPO` 為自己的名稱。

## 本機驗證

使用 Node.js 24：

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

要執行瀏覽器流程與靜態資源檢查，先裝 Chromium，再執行：

```sh
npx playwright install chromium
npm run test:web
```

指令以 HTTP 伺服正式建置的 `dist/`，實際切換展區、讀取 GLB，測試搖桿、雙指環顧、鍵盤、導覽、返回入口和畫質設定。畫面與記錄寫到系統暫存目錄，或由 `QA_OUT` 指定目錄。

## 排錯

- Vercel 找不到 `package.json`：確認解壓後不是把整個外層資料夾多上傳一層，或把 Root Directory 指到有 `package.json` 的位置。
- `.glb` 顯示 404：確認 `src/world/assets/` 四個 GLB 都已上傳，不要只上傳 HTML 或 JS。
- GitHub repo 沒出現：確認 Vercel 的 GitHub App 有這個 repo 的權限。
- 畫面不支援 WebGL：更新瀏覽器、開啟硬體加速再試；地圖與文字會提供替代介面。
- 不要手動上傳 `node_modules/` 或 `dist/`；Vercel 會自己產生。

本作品為非官方同人展覽。公開前請先完成 `LEGAL_AND_RIGHTS.md` 的發佈檢核。本包不會自行推送或發佈。

官方文件：[Vercel 的 Vite 指南](https://vercel.com/docs/frameworks/frontend/vite) · [從 GitHub 匯入](https://vercel.com/docs/git/vercel-for-github) · [Vercel 保護正式部署](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan) · [GitHub 網頁上傳](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
