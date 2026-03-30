# Invoice Create Page Design

## 目標

在 PocketBase 本地專案中新增一個以 Svelte 製作的靜態網站，build 後輸出到 `pb_public`，先完成第一版「建立發票」頁面。

這個頁面只服務本地使用情境，因此 `invoice` collection 採用公開建立的方式，不先導入登入流程。

## 已確認條件

- `invoice` collection 已存在
- 目前欄位為：`vendor`、`invoiceNumber`、`price`、`invoicedAt`
- 本地使用，不對外網公開
- 前端技術指定為 Svelte
- UI 元件指定搭配 shadcn-svelte
- 第一個功能是建立發票

## 推薦方案

採用 `SvelteKit + adapter-static + shadcn-svelte + PocketBase JS SDK`。

原因：

- SvelteKit 比純 Vite 更適合後續擴充成多頁或加入流程頁
- `adapter-static` 可直接輸出靜態檔到 `pb_public`
- shadcn-svelte 適合快速建立一致的表單介面
- PocketBase JS SDK 可直接在靜態頁呼叫本地 API，整體結構簡單

## 不採用方案

### 純 Svelte + Vite

可行，但未來若加入更多頁面、路由或表單流程，可維護性不如 SvelteKit。

### 直接手寫 HTML/JS

雖然最快，但不符合技術方向，也不利後續功能延伸。

## 架構設計

新增一個前端專案目錄，作為 Svelte 原始碼位置。

- 原始碼：前端專案資料夾
- build 輸出：`pb_public`
- API：沿用本機 PocketBase

PocketBase 繼續同時負責：

- 提供靜態頁
- 提供 `invoice` collection API

## 資料與權限設計

`invoice` 第一版使用以下欄位：

- `vendor`：文字，必填
- `invoiceNumber`：文字，必填
- `price`：整數，選填
- `invoicedAt`：日期，必填

PocketBase rules 調整為：

- `createRule`：開放公開建立
- `listRule`：維持關閉
- `viewRule`：維持關閉
- `updateRule`：維持關閉
- `deleteRule`：維持關閉

這樣可以滿足本地工具建立資料，同時避免先暴露查詢與修改能力。

## UI 設計

首頁先做成單頁表單。

頁面區塊：

- 頁首標題：`建立發票`
- 說明文字：提示資料會直接寫入本機 PocketBase
- 發票表單
- 提交結果訊息區

表單欄位：

- `vendor`
- `invoiceNumber`
- `price`
- `invoicedAt`

互動：

- 欄位驗證失敗時顯示訊息
- 送出中按鈕進入 loading 狀態
- 成功後顯示成功訊息與建立出的 record id
- 失敗時顯示 PocketBase 回傳的錯誤

## 資料流

1. 使用者輸入表單資料
2. 前端做基本驗證
3. 驗證通過後呼叫 PocketBase SDK 建立 record
4. API 成功則更新成功訊息
5. API 失敗則將錯誤顯示在頁面上

輸入轉換規則：

- `price` 轉為整數，空值時不送或送空值
- `invoicedAt` 轉為 PocketBase 可接受的日期字串

## 驗證策略

採最小但可重複驗證的方式：

- 元件 smoke test：確認表單可 render
- 表單互動測試：至少涵蓋必填欄位驗證
- build 驗證：確認靜態檔成功輸出到 `pb_public`

如果當前初始化工具鏈使自動化測試成本過高，至少要補上可執行的基本測試與完整手動驗證。

## 實作邊界

第一版不包含：

- 發票列表
- 發票編輯
- 發票刪除
- 使用者登入
- 多 collection 關聯
- PDF 匯出

## 後續實作順序

1. 建立 SvelteKit 專案並設定輸出到 `pb_public`
2. 安裝與初始化 shadcn-svelte 所需基礎
3. 安裝 PocketBase JS SDK
4. 調整 `invoice` collection 的 `createRule`
5. 先寫表單與驗證測試
6. 實作建立發票頁面
7. 執行測試與 build 驗證
