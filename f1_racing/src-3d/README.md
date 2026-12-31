# Apex GP 3D 原始碼

`../index.html` 是由這個資料夾產生的，請不要直接修改它，否則下次產生時會被蓋掉。

- `base/index-2d.html`：原本的 2D 版。遊戲規則、物理、選單都在這裡，不支援 WebGL 時也會用它的 2D 畫面。
- 所有畫面文字都在 `base/index-2d.html` 的 `I18N` 表（中文、英文、越南文），要改字或加語言請改那裡
- `base/circuits.json`：五條真實賽道的中線與高度
- `src/lands.js`：真實賽道周圍的建築、看台、水域和地表（由地圖資料產生）
- `src/side.js`：真實賽道的路緣石、圍牆、圍網、觀眾山坡，以及圍牆離路面多遠
- `src/carmesh.js`：用 Blender 做好的賽車模型
- `src/themes.js`：每條賽道的天空、光線、地形、植物設定
- `src/decor.js`：每條賽道的地標和景物
- `src/world.js`、`src/car.js`、`src/sky.js`、`src/main.js`：場景、賽車、天空、主程式與畫質控制
- `build.js`：把 3D 畫面和 2D 版合併成一個檔案

## 重新產生

```
cd f1_racing/src-3d
npm i --prefix . three@0.188.0 esbuild@0.28.2
node build.js release
```

不加 `release` 會產生試作版 `../apex3d_proto.html`，它的紀錄和正式版分開存。

three.js 採用 MIT 授權：https://threejs.org

賽道與地圖資料的來源和授權列在 [`../README.md`](../README.md) 文末。`base/circuits.json` 的中線取自 TUMFTM racetrack-database（LGPL-3.0），地圖資料 © OpenStreetMap contributors（ODbL）。
