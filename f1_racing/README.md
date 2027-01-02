# 🏁 Apex GP — Racing Sim 賽車模擬

A first-person **3D** racing **simulator** (not an arcade game): real tyre grip and slip,
weight transfer, lock-ups and catchable slides — you really *drive* it, from the
cockpit with a steering wheel, **racing up to 7 AI rivals** styled after real 2026
F1 teams, on five real circuits rebuilt at true scale and one practice track.

第一人稱 **3D** 賽車**模擬**(不是街機):真實的輪胎抓地與滑移、配重轉移、煞車鎖死與可控甩尾
— 你是真的在「開」車,從座艙裡握著方向盤,跟**最多 7 台 AI 對手**(取材自 2026 真實 F1 車隊)同場競速,五條依真實比例重建的賽道,加一條練習賽道。

![Apex GP — Spa, cockpit view 斯帕座艙視角](screenshot.png)

## ▶️ Play 開始玩

Double-click `index.html`, or play online:
點兩下 `index.html`,或線上玩:
https://javisofweiyen.github.io/my_games/f1_racing/

Still a single file: no server, nothing to install. The 3D view uses **WebGL**; if your
browser can't provide it, the game falls back to the original 2D view.
一樣只有一個檔案,不用伺服器、不用安裝。3D 畫面使用 **WebGL**;瀏覽器不支援時,會自動改用原本的 2D 畫面。

New to it? Read **[`the-science.html`](the-science.html)** — the physics & cornering
explained in plain language. 第一次玩?先看 **[`the-science.html`](the-science.html)**:用白話講解背後的物理與過彎技巧。

## 🕹️ From the main menu 主選單可選

- **Language 語言** — 中文, English or Tiếng Việt (top right), one at a time. The first visit follows your browser's
  language; your pick is remembered and shared with The Science and The Making Of pages.
  右上角可切換中文、英文、越南文,一次只顯示一種。第一次會依瀏覽器語言自動選擇,之後記住你的選擇,「賽車的科學」和「開發歷程」兩頁也會跟著換。
- **Mode 模式** — a **single race**, or a **6-round championship** with points for each
  round; your progress is saved, so you can stop and carry on later. 單場比賽,或六站**錦標賽**:每站依名次積分,進度會自動儲存,可以下次再繼續。
- **Circuit 賽道** — six tracks to choose from (see below). 六條賽道任選(見下表)。
- **Rivals 對手** — race **0 to 7** opponents (default 5). 同場對手 0–7 台(預設 5 台)。
- **Difficulty 難度** — **Easy 容易** (clean, careful AI) or **Hard 困難** (aggressive,
  fastest-lap AI that brakes late and runs to — sometimes past — the limit). 容易(乾淨保守)或困難(積極、晚煞車、逼極限、偶爾跑寬)。
- **Qualifying 排位賽** — on by default: two timed laps decide your grid position. Turn it
  off to go straight to the race. 預設開啟:跑兩圈計時圈決定起跑順位;關閉就直接開始比賽。
- **Controls 操作說明** — the key list opens under the start button. 按鍵說明在開始按鈕下方,點開就能看。
- **Graphics 畫質** — opens under the start button too: **auto / low / mid / high**. Auto measures your machine and picks a
  level. The **speed test** button (about 15 s) shows where the graphics time goes. Adding
  `?q=low`, `?q=mid` or `?q=high` to the address forces a level.
  同樣在開始按鈕下方展開:自動/低/中/高,「自動」會依你的電腦挑選;**測速**按鈕(約 15 秒)會列出畫面各部分花的時間;
  網址加上 `?q=low`、`?q=mid` 或 `?q=high` 可以指定畫質。

## 🗺️ Circuits 賽道

| Circuit 賽道 | Laps 圈數 | Scenery 風景 |
|---|---|---|
| **Apex GP 頂點** | 3 | Fictional practice track at golden hour 虛構的練習賽道,黃昏時分 |
| **Spa 斯帕** | 2 | Misty Ardennes hills, Eau Rouge and Raidillon 霧中的山丘、紅水彎與 Raidillon |
| **Sepang 雪邦** | 2 | Leaf-shaped stand roofs, palms, teal kerbs 葉片造型看台、棕櫚樹、藍綠色路緣石 |
| **Monza 蒙札** | 2 | Dense woods and long straights 濃密森林與長直線 |
| **Silverstone 銀石** | 2 | An old airfield with fast S-bends 舊機場與高速 S 彎 |
| **Monaco 摩納哥** | 2 | Walls close to the road, harbour and tunnel 貼近路面的圍牆、港口與隧道 |

The five real circuits follow the real centreline and hills at true scale; the kerbs, walls and
stands were checked against onboard laps. A few things differ on purpose: the road is wider than in
real life so there is room to race, Monaco is enlarged 1.3×, and the sponsors are made up.
Credits for the map data are [at the end](#-map-data-賽道資料來源).
五條真實賽道依實際中線與高低起伏、以真實比例重建,路緣石、圍牆和看台對照過車載影片。有幾處是刻意不同:
路面比實際寬(才有空間超車)、Monaco 放大 1.3 倍、廣告品牌都是虛構的。地圖資料的來源列在[文末](#-map-data-賽道資料來源)。

## 🚦 A race 一場比賽

Lights out after a 3-second countdown → race the set number of laps → the race ends when
the **first car** completes the last one, and a **standings screen** shows the finishing
order (your row highlighted) and your best lap. Press **R** to race again; in qualifying
and the championship, **Enter** continues. 3 秒燈滅起跑 → 跑設定圈數 → **第一台車**跑完最後一圈時比賽結束,顯示**名次結算畫面**(你的列會highlight)+最佳單圈。按 **R** 再比一場;排位賽和錦標賽按 **Enter** 繼續。

A lap counts only when you have driven all the way round; crossing the line back and forth does not count. While the
game is paused the clock stands still and the race settings are locked: choose **Main menu** on the pause screen to change them.
要完整繞一圈才算一圈,在終點線來回不算。暫停時計時也會停住,比賽設定會鎖定;想改設定,請按暫停畫面上的**「回主選單」**。

The field lines up in a **proper grid behind the start line** and accelerates across
it when the lights go out. Rivals appear both on the **minimap** and in the cockpit
view, and you can **bump and trade paint** — contact shoves cars around and a
side-swipe twists them off line. 車隊在**起跑線後**排成正規起跑格,燈滅後一起衝線;對手會出現在**小地圖**與座艙視野中,而且**會碰撞卡位**——追撞會推擠、側撞會把車轉歪。

**On screen 畫面資訊** — gear and speed are on the panel behind the steering wheel; the lap
time, position, ERS, fuel and tyres are in the top-left block. 檔位與時速在方向盤前的面板上;單圈時間、名次、ERS、油量與輪胎在左上角。

**Sector timing 分段計時** — the lap is split into S1/S2/S3; each split flashes your
gap to the session best (green = personal best). 每圈分三段計時,過分段點會顯示與該節最佳的差距(綠色=個人最佳)。

**Pit stops 進站換胎** — tyres are changed only while stopped in the pits. Press **T** to
choose the compound for your next stop, then dive into the **pit lane**
(follow the yellow `PIT →` board before the main straight). The limiter caps you at
90 km/h; stop inside the **yellow box** and the crew bolts on fresh tyres in ~2.6 s.
只有停在維修區才能換胎:按 **T** 先選好下次要換的配方,沿著黃色 `PIT →` 指示牌進入**維修車道**(自動限速 90),停進**黃色停車格**,
約 2.6 秒換上新胎再出站。

## 🎮 Controls 操作

| Action 動作 | Keyboard 鍵盤 | Touch 觸控 |
|---|---|---|
| Throttle 油門 | `W` / `↑` | ▲ |
| Brake 煞車 | `S` / `↓` | ▼ |
| Steer 轉向 | `A` `D` / `←` `→` | ◀ ▶ |
| Handbrake 手煞 | `Space` | 手煞 HAND |
| ERS boost 能量加速 | `Shift` | ERS ⚡ |
| DRS (low drag) 低阻力 | `F` | DRS |
| Pick pit-stop tyre 選進站胎 | `T` | 輪胎 TYRE |
| Cockpit / chase view 切換視角 | `V` | 🎥 視角 View |
| Reset / race again 回起點/再比 | `R` | Reset |
| Pause 暫停 | `P` | Pause |
| Export telemetry 匯出數據 | `G` | 📊 匯出數據 Export |
| Continue 繼續 | `Enter` | — |

## 💡 Tips 小技巧

- **Brake before the corner, not in it. 進彎前先煞車,別在彎中才煞。** Braking and turning
  at the same time uses up all the grip and pushes you wide. 邊煞邊轉會用光抓地力而推頭跑寬。
- **Hairpins 髮夾彎**: brake down to about 60 km/h in a straight line, then turn — no handbrake needed.
  先直線煞到時速約 60 公里再轉,不必用手煞甩尾。
- Hit the **apex** (clip the inside kerb) and feed the throttle back in on the way out.
  切 **Apex**(貼著內側路肩),出彎再慢慢補油。
- Run onto the grass and you'll slow right down — lift off and steer back onto the
  asphalt to recover. 跑到草地上會大減速 — 先鬆油、把車轉回柏油路面就能恢復。
- **Soft tyres** grip best but wear and overheat fastest; **hard** last longest. Sliding
  cooks and wears them — watch the TYRE bar. 軟胎抓地最好但磨耗/過熱最快,硬胎最耐;猛滑會把胎搞爛,注意 TYRE 條。
- Save **ERS** for corner exits and the straight, harvest it back under braking; pop **DRS**
  on the straights for more top speed. ERS 留到出彎和直線放、煞車回充;直線開 DRS 拉極速。

## 🛠️ How It's Made 怎麼做的

One self-contained **HTML** file, drawn in 3D with **WebGL** through
[three.js](https://threejs.org) r188 (MIT), which is bundled inside. Highlights:

- **Physics** — a two-axle (bicycle) model with per-tyre slip angles and a
  friction-circle grip limit; power-limited engine, rolling + aero drag, weight
  transfer, tyre temperature/wear, ERS & DRS.
- **Tracks as data** — a circuit is a centreline: a few control points splined together for
  the practice track, measured points and heights for the real ones; the same physics & renderer drive any track,
  and each circuit adds its own sky, light, plants and landmarks.
- **AI rivals** — every car (player and AI) runs the *same* `step()` physics; an AI
  driver reads the track ahead, computes a safe corner speed and decides
  brake/throttle/steer. Cars collide with momentum + side-swipe deflection.
- **Rendering** — a 3D scene with cockpit and chase cameras; the HUD is drawn on top with
  Canvas 2D. The original 2D view is still inside as the fallback.

單一 **HTML** 檔,用 **WebGL** 畫 3D,three.js r188(MIT 授權)已經打包在裡面。重點:雙軸(自行車)物理模型+每輪滑移角
與抓地力圓、功率受限引擎、配重轉移、輪胎溫度磨耗、ERS/DRS;賽道資料化(練習賽道用控制點,真實賽道用實測中線與高度),每條賽道另有自己的天空、光線、植物與地標;
所有車共用同一套物理,AI 看前方算安全速度再決定油門煞車轉向,並有動量碰撞與側撞偏轉;
3D 場景有座艙與追車兩種視角,儀表資訊用 Canvas 2D 疊在上面,原本的 2D 畫面保留作為備用。

> ⚠️ **Don't edit `index.html` by hand.** It is generated from [`src-3d/`](src-3d/), and the
> next build overwrites it. Build steps: [`src-3d/README.md`](src-3d/README.md).
> **請不要直接修改 `index.html`**:它由 [`src-3d/`](src-3d/) 產生,下次產生時會被蓋掉。步驟見 [`src-3d/README.md`](src-3d/README.md)。

**Translations 翻譯** — the game's text is in the `I18N` table of `src-3d/src/ui/i18n.js`. In `the-science.html` and
`the-making-of.html`, the Chinese is in the page and the other languages are in the `I18N` table at the end of the file;
`lang.js` switches them. 遊戲文字在 `src-3d/src/ui/i18n.js` 的 `I18N` 表;兩個說明頁的中文寫在頁面裡,其他語言在檔案最後的 `I18N` 表,由 `lang.js` 切換。改中文時,記得一起改翻譯。

See the **[development log](the-making-of.html)** for how it was built, step by step,
and [`SPEC.md`](SPEC.md) for the original design spec. 逐步開發歷程見
**[開發歷程](the-making-of.html)**,原始設計規格見 [`SPEC.md`](SPEC.md)。

## 🌍 Map data 賽道資料來源

- **Centrelines 賽道中線** (Spa, Sepang, Monza, Silverstone): [TUMFTM racetrack-database](https://github.com/TUMFTM/racetrack-database), LGPL-3.0,
  derived from OpenStreetMap. Monaco was traced along the streets in OpenStreetMap / Overture Maps. Monaco 沿街道描繪而成。
- **Buildings, stands, land use, water, streets 建築、看台、用地、水域、街道**: [Overture Maps Foundation](https://overturemaps.org)
  and © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL.
- **Land cover 地表**: contains modified Copernicus Sentinel-2 data.
- **Heights 高度**: Copernicus DEM GLO-30, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under
  COPERNICUS by the European Union and ESA; all rights reserved. Adjusted by hand along the lap. 沿賽道以手動修正。

This is a fan project with no connection to Formula 1, the teams or the circuits.
這是愛好者作品,與 Formula 1、各車隊及賽道沒有任何關係。
