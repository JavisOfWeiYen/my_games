# Apex GP 3D 原始碼

`../index.html` 是由這個資料夾產生的，請不要直接修改它，否則下次產生時會被蓋掉。

- `base/index-2d.html`：原本的 2D 版。遊戲規則、物理、選單都在這裡，不支援 WebGL 時也會用它的 2D 畫面。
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
