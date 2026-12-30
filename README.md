# 從熱帶到寒帶的植物特有種

一座山，走過半個地球。這是一個在瀏覽器中執行的 3D 教育網站，把臺灣從海岸到玉山頂的垂直氣候帶做成一塊可以旋轉、縮放、走進去的山地剖面，介紹十二種臺灣特有植物的生態意義與保育行動。

**線上瀏覽：<https://isvincent.github.io/3D-EndemicPlantSpecies-02/>**

適合高中生物、地理、環境教育課程，也適合大螢幕導覽展示。

## 內容架構

每個海拔帶都依「認知、信念、行動」三層引導：

| 層次 | 做法 |
|---|---|
| 認知 | 氣候、適應方式、生態意義、威脅，以及每種植物的辨識特徵、分布與保育狀態 |
| 信念 | 兩難情境選擇（沒有標準答案）與個人反思筆記 |
| 行動 | 今天、本週、長期可做到的事，勾選後可產生「守護承諾卡」圖片 |

| 展區 | 海拔 | 特有植物 |
|---|---|---|
| 保育行動中心 | 海岸 | 種子庫與行動整理 |
| 熱帶低地 | 0–500 m | 臺灣欒樹、臺東蘇鐵、臺灣百合 |
| 亞熱帶溪谷 | 500–1,500 m | 烏來杜鵑、臺灣油杉 |
| 雲霧森林 | 1,500–2,500 m | 紅檜、臺灣扁柏 |
| 冷杉針葉林 | 2,500–3,600 m | 臺灣雲杉、臺灣冷杉 |
| 高山寒原 | 3,600–3,952 m | 玉山圓柏、玉山杜鵑、玉山薄雪草 |

臺灣沒有極地氣候。「寒帶」在這裡指高海拔、低溫、接近寒帶環境的高山寒原。

## 功能

- **自動語音導覽**：完整版 37 段、精簡版 20 段，鏡頭自動移動並同步字幕。預設使用臺灣華語（zh-TW）語音，可換聲音、調語速、暫停續播。
- **手動導覽**：海拔尺、場景標籤、植物、人物、設備都能點選。
- **六位可對話的人物**：會走動、打招呼、回答問題，每位有一題田野問答。
- **十種可運轉的設備**：保種溫室、解說船、水車、無人機、霧水收集網、風力機、氣象雷達、增溫罩、氣象站、種子庫。
- **可移動的物品**：把烏來杜鵑花盆拖到溪岸種下（也有按鈕可用）。
- **纜車**：以乘客視角從海岸搭到山頂。
- **儀表板**：暖化模擬器、四個海拔的氣候圖、場景內即時更新的顯示器。
- **種子實驗**：用物理引擎比較四種種子在不同風速下的傳播距離。
- **立體地圖**：在臺灣真實地形上查看各物種的代表地點。
- **白天、黃昏、夜晚**，以及隨海拔變化的音景。
- **RWD**：桌機側邊面板、手機底部面板、橫式手機版面。
- **PWA**：可安裝，開過一次後可離線使用（地圖除外）。

## 操作

| 動作 | 桌機 | 手機 |
|---|---|---|
| 旋轉 | 左鍵拖曳 | 單指滑動 |
| 縮放 | 滾輪 | 雙指開合 |
| 平移 | 右鍵拖曳 | 雙指移動 |
| 回到全景 | 「回到全景」按鈕 | 山形圖示 |
| 播放或暫停 | 播放鍵或空白鍵 | 播放鍵 |
| 前後段 | 左右方向鍵 | 前後鍵 |

可用網址直接開到指定展區，例如 `#alpine`、`#cloudforest`、`#tropical`。

## 技術

| 技術 | 用途 |
|---|---|
| Three.js 0.188 | 3D 幾何、光影、水面、實例化森林、鏡頭控制 |
| GSAP 3.15 | 導覽運鏡與物件動畫 |
| Tone.js 15 | 即時合成的海浪、溪流、風聲、蟲鳴、鳥鳴與音效 |
| Rapier 0.21 | 種子傳播的剛體物理 |
| MapLibre GL JS 6 | 臺灣 3D 地形地圖 |
| Web Speech API | 臺灣華語語音導覽 |

沒有同時使用 Babylon.js 與 CesiumJS：Babylon.js 與 Three.js 功能重複，兩套引擎會讓載入量加倍；CesiumJS 的地形服務需要存取權杖，不適合公開的靜態網站，因此以 MapLibre 的 3D 地形取代。

所有植物、建築、人物都由程式產生幾何模型，沒有外部模型檔。函式庫放在 `vendor/`，不需建置步驟。

## 檔案結構

```
├── index.html                 首頁
├── manifest.webmanifest       PWA 設定
├── sw.js                      離線快取
├── css/styles.css             版面與 RWD
├── js/
│   ├── main.js                主程式與導覽流程
│   ├── data/content.js        所有教學內容、氣候資料、導覽稿
│   ├── scene/
│   │   ├── world.js           渲染、光照、鏡頭、點選與拖曳
│   │   ├── terrain.js         地形、地層、溪流、海面
│   │   ├── flora.js           十二種植物與森林
│   │   ├── sites.js           建築、設備、步道、纜車
│   │   ├── people.js          人物與動作
│   │   ├── kit.js             材質、構件、顯示器
│   │   └── lab.js             Rapier 種子實驗
│   ├── audio/                 narrator.js 語音、soundscape.js 音景
│   └── ui/                    ui.js 面板、charts.js 圖表、map.js 地圖
├── vendor/                    第三方函式庫與授權
├── assets/icons/              圖示
└── .github/workflows/         GitHub Pages 自動部署
```

修改教學文字只需編輯 `js/data/content.js`。更新網站後，請把 `sw.js` 的 `VERSION` 加一號。

## 在本機執行

ES 模組不能直接用檔案總管開啟，需要本機伺服器：

```bash
python -m http.server 8000
```

然後開啟 <http://localhost:8000>。本機不會註冊 Service Worker，方便開發。

## 部署到 GitHub Pages

推送到 `main` 分支後會自動部署。若是複製到新的 Repo，請先到 Settings → Pages，把 Source 設為 **GitHub Actions**。

## 語音說明

語音由裝置提供，網站只會選用臺灣華語。Microsoft Edge 與 Google Chrome 通常內建；若裝置沒有臺灣語音，導覽會改以字幕自動播放，不會改用其他口音。

## 資料與限制

- 氣候圖使用中央氣象署恆春、日月潭、阿里山、玉山四站 1991–2020 年平均值。
- 標示「模擬」的儀表數值是教學模型，不是即時觀測。
- 暖化模擬以恆春與玉山的年均溫差推算：每 100 公尺約降 0.55°C，每升溫 1°C 等溫線約上移 181 公尺。未計入水分、土壤與物種競爭。
- 種子的終端速度為估計值，用來比較不同形態，不是實測結果。
- 3D 剖面的水平與垂直距離不是等比例。
- 地圖標記是代表地點，稀有植物位置已刻意模糊。
- 人物為虛構角色。
- 筆記與進度只存在使用者的瀏覽器中。

## 參考資料

- [中央氣象署・月平均氣候統計（1991–2020）](https://www.cwa.gov.tw/V8/C/C/Statistics/monthlymean.html)
- [2017 臺灣維管束植物紅皮書名錄](https://conservation.forest.gov.tw/File.aspx?fno=89716)
- [Threatened Conifers of the World・紅檜](https://threatenedconifers.rbge.org.uk/conifers/chamaecyparis-formosensis)
- [Threatened Conifers of the World・臺灣油杉](https://threatenedconifers.rbge.org.uk/conifers/keteleeria-davidiana-var.-formosana)
- [臺灣大學植物標本館・臺灣水青岡](https://tai2.ntu.edu.tw/species/306%20004%2001%200)
- [中研院植物標本館・玉山薄雪草](https://hast.biodiv.tw/specimens/HAST:90098)
- [風傳媒・烏來杜鵑實生苗復育](https://www.storm.mg/article/233039)
- [報導者・霧林帶在氣候變遷下的考驗](https://www.twreporter.org/a/climate-change-and-cloud-forests-botanic-conservation)
- [林業及自然保育署・高山植群長期監測](https://conservation.forest.gov.tw/File.aspx?fno=62322)

地圖影像：內政部國土測繪中心。地形：Mapzen／AWS Terrain Tiles。

## 第三方授權

Three.js、Tone.js（MIT）、Rapier（Apache-2.0）、MapLibre GL JS（BSD-3-Clause），授權文字在 `vendor/`。GSAP 依其 [Standard License](https://gsap.com/standard-license/) 免費使用。字型為 Google Fonts 的 Huninn 與 Noto Sans TC（SIL OFL）。
