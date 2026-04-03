# Lynno Geeker-Admin Frontend Design

## 目標

在 `lynno/` 建立新的 Vue 3 前台專案，完整對齊 `invoice-web/` 現有功能，並全面採用 Geeker-Admin 的工程結構、版型與元件體系；`npm run build` 產物直接輸出到 repo 根目錄的 `pb_public/`。

## 已確認方向

- 新專案位置：`lynno/`
- 基底框架：Vue Geeker-Admin
- 第一版範圍：完整功能對齊 `invoice-web/`
- 第一版不做登入、權限、動態選單控制
- 仍直接讀寫 PocketBase 的 `invoice` 與 `vendor` collection
- 套件管理與指令以 `npm` 為主
- 開發環境使用目前工作站 Node `v24.12.0`
- `npm run build` 直接輸出到 `pb_public/`

## 現況整理

目前 `invoice-web/` 是 Svelte 專案，已實作以下頁面與資料流程：

- 主控版：顯示全部發票、本月開立、全部廠商三個統計值
- 發票管理：關鍵字搜尋、廠商篩選、開立/付款/建立月份區間、排序、批次刪除
- 建立發票：廠商快速搜尋、欄位驗證、建立成功/失敗提示
- 廠商管理：新增、編輯、批次刪除

資料來源直接連到 PocketBase：

- `vendor` collection：`id`、`name`、`created`
- `invoice` collection：`vendor`、`vendor_id`、`invoiceNumber`、`invoicedAt`、`paidAt`、`price`、`created`

## 架構設計

### 1. 專案形態

`lynno/` 會是獨立的 Vue 3 + TypeScript + Vite 專案，直接沿用 Geeker-Admin 的標準目錄：`src/api`、`src/components`、`src/layouts`、`src/routers`、`src/stores`、`src/styles`、`src/typings`、`src/views`。

第一版不保留 Geeker-Admin 的登入頁、權限守衛與動態選單邏輯，但保留它的 layout、主題、全域設定、路由結構與常用組件封裝，讓後續若要接 auth 可在同一骨架上擴充。

### 2. 頁面配置

#### 首頁儀表板

使用 Geeker-Admin 的 page container 與卡片區塊，呈現：

- 全部發票
- 本月開立
- 全部廠商

並提供三個快捷入口：

- 發票管理
- 建立發票
- 廠商管理

#### 發票管理頁

以 Geeker-Admin 的 `ProTable` 為核心，整合：

- 關鍵字搜尋
- 廠商篩選
- 開立月份區間
- 付款月份區間
- 建立月份區間
- 建立時間 / 金額 / 開立日期排序
- 多選與批次刪除

篩選列與批次工具列都優先使用 Geeker 既有表單與 table toolbar，不重新自造另一套視覺語言。

#### 建立發票頁

使用 Geeker-Admin 既有表單元件與 Element Plus 表單能力實作：

- 廠商搜尋/選取
- 發票號碼輸入
- 金額輸入
- 開立日期
- 付款日期
- 表單驗證
- 成功/失敗提示

#### 廠商管理頁

同樣以 `ProTable` 作為列表容器，搭配 Geeker 風格 dialog 或 drawer 完成：

- 新增廠商
- 編輯廠商
- 多選批次刪除

第一版會把 `invoice-web/` 目前的 inline edit 改為 Geeker-Admin 較一致的 dialog/drawer 互動。

## 資料流設計

### API 分層

PocketBase 呼叫不再直接寫在頁面元件中，而是收斂到：

- `src/api/modules/invoice.ts`
- `src/api/modules/vendor.ts`

頁面只負責：

- 畫面狀態
- 使用者互動
- 呼叫 API module
- 顯示表單與回饋訊息

### 型別與共用邏輯

以下內容抽為共用模組：

- `src/typings/business/invoice.ts`
- `src/typings/business/vendor.ts`
- `src/utils/business/invoice.ts`

共用邏輯包含：

- 發票 payload 組裝
- 建立表單驗證
- 列表篩選與排序
- 錯誤訊息轉換
- 日期與金額格式化
- `vendor_id` 與 vendor 名稱對應

這樣可把目前 `invoice-web` 散落在頁面內的業務邏輯集中，方便測試與未來重用。

## 路由與選單

靜態路由第一版固定為：

- `/`：儀表板
- `/invoices`：發票管理
- `/invoices/create`：建立發票
- `/vendors`：廠商管理

側邊選單僅保留這三組功能入口，避免把 Geeker-Admin 其他 demo 頁面一起帶入。

## 建置與部署

### Node 與 scripts

`lynno/` 的 scripts 會直接在 Node 24 環境下執行，不再額外透過 `npx -p node@22` 包一層。

會補齊至少以下 npm scripts：

- `npm run dev`
- `npm run build`
- `npm run type:check`
- `npm run test`

### Vite 輸出

`vite.config.ts` 會將 build `outDir` 指向 `../pb_public`，讓 PocketBase 可直接提供靜態檔。

由於輸出目錄位於專案外層，還需要一併確認：

- 靜態資源是否使用正確根路徑
- `index.html` 與資源連結是否能在 PocketBase 根路徑下正確載入
- build 是否會誤清空 `pb_public/` 既有非 Lynno 資產

## 測試與驗證策略

### 單元測試

採 TDD 先補核心純函式測試，優先鎖住：

- 建立發票表單驗證
- payload 組裝
- 發票列表篩選
- 發票列表排序
- PocketBase 錯誤訊息轉換

### 工程驗證

每個階段至少執行：

- `npm run test -- --run`
- `npm run type:check`
- `npm run build`

最終需確認：

- Node 24 下可成功安裝與開發
- `pb_public/` 能產出可直接部署的靜態檔
- 主要路由與資源載入正常

## 風險與注意事項

### 1. Geeker-Admin 原生定位是後台模板

本案雖然是前台專案，但已確認仍以 Geeker-Admin 為唯一工程基底，因此要主動清理其預設 demo、auth 與 mock 假資料，避免殘留無關頁面。

### 2. `pb_public/` 根目錄輸出風險

直接輸出到 `pb_public/` 代表 build 設定必須非常保守，否則可能影響根目錄既有靜態檔。實作時需要先盤點目前 `pb_public/` 現況，再決定 `emptyOutDir` 與靜態檔策略。

### 3. SPA 刷新行為

若直接使用前端路由，PocketBase 提供靜態檔時必須能把未知路徑回退到 `index.html`；若現況不支援，需在 build 或部署策略上補救。
