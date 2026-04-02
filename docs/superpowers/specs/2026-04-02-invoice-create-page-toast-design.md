# Invoice Create Page Toast Design

## 目標

將目前 `invoice-web/src/routes/+page.svelte` 的「建立發票 + 發票列表」同頁流程拆成兩個獨立頁面，並把建立發票送出結果改成更顯眼的 toast 提示。

這次變更的核心目標如下：

- 首頁聚焦在 `發票列表` 的查找、篩選、排序與批次刪除
- 新增獨立建立頁 ` /invoices/new `，專門處理建立發票
- 建立成功後留在建立頁，方便連續輸入多筆資料
- 建立成功與建立失敗都改用 toast 呈現
- 保留現有欄位驗證與 PocketBase 錯誤訊息 mapping 行為

## 目前狀態

根據目前程式碼：

- `invoice-web/src/routes/+page.svelte` 同時負責建立表單、發票列表、篩選、排序、刪除與成功失敗訊息
- 建立發票結果目前透過頁面內的 `submitStatus` 文字區塊顯示
- 建立表單與列表共用同一支頁面檔案，導致責任過重
- `invoice-web/src/routes/+layout.svelte` 目前只有 `/` 與 `/vendors` 導覽
- `invoice-web/src/routes/invoice-page.svelte.test.ts` 目前也是以同頁模式驗證

## 使用者已確認的決策

- 建立頁路由使用 `/invoices/new`
- 建立成功後停留在建立頁
- toast 套用範圍為「建立成功」與「建立失敗」

## 頁面結構

### 1. 首頁 `/`

首頁調整為純列表頁，不再包含建立發票表單。

文件標題與主標題契約：

- `<title>` 使用 `發票列表`
- 頁面主標題 `h1` 使用 `發票列表`

保留內容：

- `發票列表` 卡片
- 搜尋、廠商篩選、開立月份、付款月份、建立月份
- 排序切換
- 多選與批次刪除
- 列表讀取狀態與空資料狀態

新增內容：

- 一個明顯的 `新增發票` 入口，連到 `/invoices/new`

移除內容：

- `建立發票` 表單
- 表單相關欄位錯誤 state
- 建立成功或失敗的頁內 `submitStatus` 顯示

列表頁狀態訊息契約：

- 列表頁仍保留一個頁內狀態訊息區，專門顯示批次刪除成功或失敗結果
- 列表頁的刪除訊息不得再共用建立頁的 submit state
- 建議將首頁狀態拆成列表專用 state，例如 `listStatus`
- 列表頁刪除訊息沿用現有 `.status-message` 呈現即可，不納入本次 toast 範圍

### 2. 建立頁 `/invoices/new`

新增專用建立頁，承接目前首頁上的建立表單互動。

文件標題與主標題契約：

- `<title>` 使用 `建立發票`
- 頁面主標題 `h1` 使用 `建立發票`

內容包含：

- 頁面標題：`建立發票`
- 欄位：`廠商`、`發票號碼`、`金額`、`開立日期`、`付款日期`
- 廠商 autocomplete / 下拉選單互動
- 主按鈕：`建立發票`
- 次要操作：`返回發票列表`
- toast 區塊，顯示建立成功或失敗結果

建立頁不包含：

- 發票列表
- 篩選與排序
- 批次刪除

## 互動設計

### 建立成功

- 送出成功後顯示 success toast
- success toast 文案延續目前行為，例如 `建立成功：{record.id}`
- 表單執行 `resetForm()` 清空輸入內容與欄位錯誤
- 頁面停留在 `/invoices/new`
- 不自動跳回首頁

### 建立失敗

- 送出失敗後顯示 error toast
- duplicate invoice 的情況維持現有 mapping：`發票重覆，請勿重複輸入`
- 其他 PocketBase record field error 維持現有 `FIELD_LABELS` 格式化策略
- 不清空使用者已輸入內容，方便修正後重送

### 欄位驗證

- `廠商`、`發票號碼`、`開立日期`、`付款日期` 繼續維持必填
- 欄位驗證錯誤仍使用欄位下方 inline error
- toast 只處理 submit 結果，不取代欄位層級錯誤

## Toast 設計

toast 需要比目前頁內文字訊息更顯眼，但仍沿用現有專案的卡片與色彩語彙。

可驗證契約：

- toast 固定在頁面右上角
- 一次只顯示一則 toast
- 成功 toast 使用 `role="status"`
- 失敗 toast 使用 `role="alert"`
- toast 需有可點擊的關閉按鈕，accessible name 固定為 `關閉通知`
- toast 會在顯示後約 `5` 秒自動消失
- 自動消失前若使用者再次送出，新的結果會覆蓋前一則 toast

視覺原則：

- 失敗 toast 使用比目前 `status-message` 更高對比的紅色系
- 成功 toast 使用明確成功色，需在 `layout.css` 新增對應 class 或 token
- 帶有足夠 padding、圓角與陰影，與一般段落訊息有明顯區隔

這次不要求把整個站所有狀態訊息都統一成 toast，只處理建立發票頁的 submit 結果。

## 程式結構

### 路由拆分

- 保留 `invoice-web/src/routes/+page.svelte` 作為列表頁
- 新增 `invoice-web/src/routes/invoices/new/+page.svelte` 作為建立頁

### 共用邏輯

把建立發票相關的最小共用邏輯從首頁抽離，避免新頁面再把所有邏輯塞回單一巨型檔案。

共用責任需分成兩層，避免首頁列表頁反向依賴建立頁模組。

中性共用模組可抽出：

- `FIELD_LABELS`
- `formatErrorMessage()`

建立頁專用模組可抽出：

- `InvoicePayload`、`VendorRecord`、建立頁使用到的型別
- `buildPayload()`、`validateForm()`、`resetForm()` 的建立流程輔助邏輯

實作形式可依最小改動原則選擇：

- `FIELD_LABELS` 與 `formatErrorMessage()` 優先考慮抽成中性模組，例如 `$lib/invoices/errors.ts`
- 建立頁流程輔助邏輯優先考慮抽成區域模組，例如 `$lib/invoices/create-form.ts`
- 若抽成元件比模組更自然，也可建立單一 `InvoiceCreateForm.svelte`

原則是：

- 列表頁不再持有建立表單專用 state
- 建立頁不需要知道列表頁的篩選與排序邏輯
- 共用只限於真正重用的建立邏輯與錯誤格式化，不做過度抽象

### 導覽

`invoice-web/src/routes/+layout.svelte` 的導覽項目維持最小變更。

建議行為：

- 側邊欄主導覽維持 `/` 與 `/vendors`
- `新增發票` 入口先放在首頁列表頁與建立頁內文按鈕中
- 這次不強制把 `/invoices/new` 加進全域主選單，避免讓主導覽出現兩個高度耦合的發票頁項目

active state 契約：

- `發票管理` 導覽項目在 `/` 與 `/invoices/*` 都視為 active
- 不再使用 `page.url.pathname === item.href` 的精確比對判斷發票區域 active state
- 建立頁另外提供 `返回發票列表` 的次要操作，補強區域導覽感

## 資料流

### 列表頁

- 初始化時載入發票與廠商資料
- 使用既有篩選、排序與刪除行為
- 刪除成功或失敗訊息先維持現況，不納入本次 toast 範圍

### 建立頁

- 初始化時載入廠商列表，供 autocomplete 使用
- 送出時建立 payload 並呼叫 `createInvoice`
- 根據結果切換 toast 狀態

建立頁不需要在送出成功後主動刷新首頁列表，因為成功後不跳頁。使用者返回首頁時，再由首頁原本的載入流程重新抓資料。

## 測試策略

### 1. 先改寫首頁測試

現有 `invoice-web/src/routes/invoice-page.svelte.test.ts` 需調整成首頁列表頁契約，至少驗證：

- 首頁不再顯示建立表單欄位
- 首頁保留 `發票列表`
- 首頁 `<title>` 與 `h1` 已從 `建立發票` 改為 `發票列表`
- 首頁存在 `新增發票` 入口，連到 `/invoices/new`
- 既有搜尋、篩選、排序、刪除流程仍正常
- 批次刪除成功與失敗訊息仍會顯示在列表頁頁內狀態區

### 2. 新增建立頁測試

新增建立頁專用測試，至少驗證：

- `/invoices/new` 會渲染建立表單
- `/invoices/new` 的 `<title>` 與 `h1` 為 `建立發票`
- 廠商 autocomplete 仍能正常選擇
- 建立成功後顯示 success toast
- 建立成功後表單被清空，且仍留在建立頁
- 建立失敗時顯示 error toast
- duplicate invoice error mapping 仍顯示 `發票重覆，請勿重複輸入`
- 一般 PocketBase field error 仍經過 `FIELD_LABELS` 格式化
- 欄位驗證錯誤仍顯示在欄位下方

### 3. 視覺契約

建立頁必須承接目前已被測試鎖定的建立表單互動契約，不能因拆頁而退化。至少保留以下測試意圖：

- `autocomplete="off"` 仍存在於表單與主要輸入欄位
- `開立日期` 與 `付款日期` 仍使用原生 `type="date"`
- vendor menu 不會被 card clipping 吃掉，且 menu 維持足夠層級
- vendor menu 在 blur 與 option click 的交界情況下，仍能保留已選廠商
- shared shell、section card、field layout hooks 延續既有版型語彙
- toast 的 role、關閉按鈕與自動消失行為可被測試驗證

首頁列表頁也必須承接目前已存在的 shared layout 與列表 hooks。至少保留以下測試意圖：

- `.page-stack`、`.section-card`、`.section-card-header`、`.section-card-body` 仍存在
- 列表表格仍使用 `.table-surface`
- 篩選欄位延續既有 field layout hooks
- `重設篩選` 仍位於 `.action-row`

### 4. 導覽契約

需補上導覽 active state 驗證，至少覆蓋：

- 進入 `/invoices/new` 時，`發票管理` 套用 active class
- 進入 `/invoices/new` 時，`廠商管理` 不為 active
- 進入 `/vendors` 時，`廠商管理` 套用 active class

## 不在本次範圍

- 廠商頁的通知模式改成 toast
- 首頁刪除訊息全面改成 toast
- 發票編輯頁
- 發票詳細頁
- 路由重整成完整 REST resource 結構
- 全站通知中心

## 成功標準

- 使用者可以從首頁明確進到 `/invoices/new`
- 首頁不再出現建立發票表單
- 建立頁可獨立完成新增發票
- 建立成功後停留在建立頁並清空表單
- 建立失敗時會用比目前更顯眼的 toast 顯示錯誤
- duplicate invoice 錯誤訊息仍維持中文友善文案
- 既有列表功能不回歸
