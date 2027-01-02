# Apex GP 3D 原始碼

`../index.html` 是由這個資料夾產生的，請不要直接修改它，否則下次產生時會被蓋掉。

## 架構

遊戲規則和畫面是分開的。`src/core/Game.js` 是整場遊戲的狀態與規則，不碰網頁、不碰畫布，所以可以在 Node 裡直接測試；3D 和 2D 兩種畫面都讀同一個 `Game`。

| 資料夾 | 內容 |
|---|---|
| `src/main.js`、`src/app.js` | 主迴圈；建立唯一的 `game` 和存檔物件 |
| `src/core/` | `Game`（總流程）、`GameState`（選單／排位／排位結果／比賽／結果／賽季冠軍，以及暫停）、`RaceClock`（比賽時間，暫停時不走）、`Storage`（存檔，瀏覽器禁止儲存時改放記憶體）、`Telemetry`、`Effects`、設定與數學 |
| `src/tracks/` | 六條賽道、路面查詢、維修車道、2D 景物、路緣石與圍牆資料（`sides.js`） |
| `src/physics/` | 車輛、輪胎、空氣力學、出界與圍牆、碰撞 |
| `src/racing/` | 名次、有效圈判定（`LapValidator`）、分段計時、排位賽、錦標賽、進站 |
| `src/ai/` | 對手名單、AI 駕駛、進站策略 |
| `src/rendering/` | `renderer.js` 選 3D，失敗時改用 2D；`three/` 是 3D 場景（賽車、地標、天空、主題），`canvas2d/` 是 2D 畫面，`hud.js`、`panels.js` 是兩者共用的儀表與結果畫面 |
| `src/ui/` | 選單、鍵盤與觸控、聲音、翻譯 |
| `base/` | `template.html`（頁面骨架）、`style.css`、`circuits.json`（五條真實賽道的中線與高度） |
| `tests/` | 自動測試 |

畫面文字都在 `src/ui/i18n.js` 的 `I18N` 表（中文、英文、越南文），要改字或加語言請改那裡。

**有效圈**：一圈分成 12 個檢查點，依序通過再過終點線才算一圈。在終點線前後來回、倒車過線都不算。

**操作限制**：選單、暫停、排位、比賽各能做什麼，由 `GameState` 決定，按鈕、鍵盤和觸控都走同一套判斷。

**除錯**：在瀏覽器主控台可以用 `apexGP.game` 查看目前狀態。

## 建置

需要 Node.js 22 以上。

```
cd f1_racing/src-3d
npm ci
npm run build          # 正式版 ../index.html
npm run build:trial    # 試作版 ../apex3d_proto.html，紀錄和正式版分開存，不進版本控制
```

所有程式和資料都打包在同一個 HTML 裡，不會連到其他網站。同樣的原始碼每次產生的檔案完全相同。

## 測試

```
npm test                  # 規則測試，不需要瀏覽器，約 15 秒
npm run test:browser      # 真的開 Chrome 或 Edge 操作正式版，約 1 分半
npm run test:browser -- touch season   # 只跑指定的情境
```

- `legacy.test.js` 拿重構前錄下的行車資料逐格比對。**有意調整物理或 AI 時它會失敗**，確認是刻意的改動後再更新 `tests/fixtures/legacy-trace.json`。
- `browser.mjs` 測的是已經產生的 `../index.html`，請先建置。瀏覽器不在預設位置時用環境變數 `CHROME` 指定。截圖存在 `tests/out/`。
- 給 `BASELINE=舊版 index.html 的路徑`，`saves` 情境會先用舊版寫存檔，再用新版讀取。

## 發布

GitHub Pages 直接使用儲存庫裡的檔案，沒有 GitHub Actions，所以產生好的 `index.html` 也要一起提交。

1. `npm ci`、`npm test`
2. `npm run build`、`npm run test:browser`
3. 一起提交 `f1_racing/index.html` 和 `f1_racing/src-3d/` 的改動（`node_modules`、試作版、`tests/out/` 已設定忽略）
4. 合併到 `main` 並推送後，到 https://javisofweiyen.github.io/my_games/f1_racing/ 確認；看到舊畫面時先強制重新整理

## 授權

three.js 採用 MIT 授權：https://threejs.org

賽道與地圖資料的來源和授權列在 [`../README.md`](../README.md) 文末。`base/circuits.json` 的中線取自 TUMFTM racetrack-database（LGPL-3.0），地圖資料 © OpenStreetMap contributors（ODbL）。
