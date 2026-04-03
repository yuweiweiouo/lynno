# Lynno Geeker-Admin Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在 `lynno/` 建立一個完整對齊 `invoice-web/` 功能的 Vue Geeker-Admin 前台，並讓 `npm run build` 直接輸出到 `pb_public/`。

**Architecture:** 以 Geeker-Admin 原生工程結構為基底建立獨立 Vue 3 + TypeScript 專案，移除 auth/demo 頁面，只保留 Lynno 所需 layout、router、store 與共用元件。業務邏輯集中在 `src/api`、`src/typings`、`src/utils`，頁面層完全透過 Geeker-Admin 組件與 `ProTable` 組裝。

**Tech Stack:** Vue 3、TypeScript、Vite、Geeker-Admin、Element Plus、Pinia、PocketBase JS SDK、Vitest、Node 24、npm

---

### Task 1: 建立 Geeker-Admin 基底專案與 Node 24 / build 配置

**Files:**
- Create: `lynno/package.json`
- Create: `lynno/package-lock.json`
- Create: `lynno/index.html`
- Create: `lynno/tsconfig.json`
- Create: `lynno/vite.config.ts`
- Create: `lynno/vitest.config.ts`
- Create: `lynno/src/main.ts`
- Create: `lynno/src/App.vue`
- Create: `lynno/src/layouts/index.vue`
- Create: `lynno/src/routers/index.ts`
- Create: `lynno/src/routers/modules/staticRouter.ts`
- Create: `lynno/src/styles/index.scss`
- Create: `lynno/src/utils/business/runtime.ts`
- Test: `lynno/src/utils/business/__tests__/runtime.spec.ts`

**Step 1: Write the failing test**

在 `lynno/src/utils/business/__tests__/runtime.spec.ts` 先寫兩個 smoke tests，鎖住：

- `resolveBuildOutDir()` 回傳 `../pb_public`
- `resolvePocketBaseBaseUrl()` 在未設定 env 時回傳 `/`

```ts
import { describe, expect, it } from "vitest";
import { resolveBuildOutDir, resolvePocketBaseBaseUrl } from "../runtime";

describe("runtime config", () => {
  it("uses pb_public as build outDir", () => {
    expect(resolveBuildOutDir()).toBe("../pb_public");
  });

  it("defaults PocketBase base url to root", () => {
    expect(resolvePocketBaseBaseUrl()).toBe("/");
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm run test -- --run src/utils/business/__tests__/runtime.spec.ts`
Expected: FAIL，因為 `lynno/` 專案與 `runtime.ts` 尚未建立。

**Step 3: Write minimal implementation**

把 Geeker-Admin scaffold 匯入 `lynno/`，至少保留其 `src/components`、`src/layouts`、`src/stores`、`src/styles`、`src/routers` 的標準結構，並同步完成：

- `package.json` 改為 `npm` 工作流，補 `dev`、`build`、`type:check`、`test`
- `vite.config.ts` 將 `build.outDir` 設為 `../pb_public`
- 加入 `vitest.config.ts`
- 建立 `runtime.ts` 讓 build 路徑與 PocketBase base URL 有單一來源
- 先移除或停用 Geeker-Admin 預設 auth / demo routes，保留最小可運作 layout

**Step 4: Run test to verify it passes**

Run: `npm run test -- --run src/utils/business/__tests__/runtime.spec.ts`
Expected: PASS.

**Step 5: Verify scaffold works**

Run: `npm run type:check`
Expected: PASS，確認 Node 24 下專案可完成 TypeScript 檢查。

### Task 2: 建立 PocketBase 型別、錯誤轉換與發票業務純函式

**Files:**
- Create: `lynno/src/typings/business/invoice.ts`
- Create: `lynno/src/typings/business/vendor.ts`
- Create: `lynno/src/api/modules/invoice.ts`
- Create: `lynno/src/api/modules/vendor.ts`
- Create: `lynno/src/utils/business/invoice.ts`
- Test: `lynno/src/utils/business/__tests__/invoice.spec.ts`

**Step 1: Write the failing test**

在 `invoice.spec.ts` 先覆蓋 `invoice-web` 目前最核心的純邏輯：

- `validateInvoiceForm()` 遇到空白欄位會回傳對應錯誤
- `buildInvoicePayload()` 會正確處理 `vendor_id` 與 `price`
- `formatRecordErrorMessage()` 會把 `validation_not_unique` 轉成 `發票重覆，請勿重複輸入`
- `filterAndSortInvoices()` 會依關鍵字、月份區間、排序選項回傳正確列表

```ts
it("maps duplicate invoice error", () => {
  expect(
    formatRecordErrorMessage({
      response: { data: { invoiceNumber: { code: "validation_not_unique" } } }
    })
  ).toBe("發票重覆，請勿重複輸入");
});
```

**Step 2: Run test to verify it fails**

Run: `npm run test -- --run src/utils/business/__tests__/invoice.spec.ts`
Expected: FAIL，因為業務型別與 helper 尚未存在。

**Step 3: Write minimal implementation**

從 `invoice-web/src/lib/invoices/shared.ts` 與 `create-form.ts` 抽取最小可重用邏輯，建立：

- 發票與廠商型別
- PocketBase collection API modules
- 發票表單驗證
- payload 組裝
- 錯誤訊息格式化
- 列表篩選與排序 helper

**Step 4: Run test to verify it passes**

Run: `npm run test -- --run src/utils/business/__tests__/invoice.spec.ts`
Expected: PASS.

**Step 5: Run type check**

Run: `npm run type:check`
Expected: PASS.

### Task 3: 建立 Lynno 路由、選單與首頁儀表板

**Files:**
- Modify: `lynno/src/routers/modules/staticRouter.ts`
- Modify: `lynno/src/layouts/index.vue`
- Create: `lynno/src/views/dashboard/index.vue`
- Create: `lynno/src/views/dashboard/components/StatCard.vue`
- Test: `lynno/src/utils/business/__tests__/dashboard.spec.ts`

**Step 1: Write the failing test**

新增 `dashboard.spec.ts`，先鎖住首頁統計邏輯：

- `buildDashboardStats()` 會回傳全部發票、本月開立、全部廠商三個數值
- 當清單讀取失敗時，頁面可顯示對應狀態訊息

```ts
it("counts current month invoices", () => {
  expect(buildDashboardStats(invoices, vendors, "2026-04").currentMonthInvoiceCount).toBe(2);
});
```

**Step 2: Run test to verify it fails**

Run: `npm run test -- --run src/utils/business/__tests__/dashboard.spec.ts`
Expected: FAIL，因為首頁統計 helper 與 Lynno route 尚未建立。

**Step 3: Write minimal implementation**

完成：

- 將靜態選單縮成 `主控版 / 發票管理 / 建立發票 / 廠商管理`
- 用 Geeker-Admin 版型承接首頁
- 建立統計卡片與快捷入口
- 透過 `invoice`、`vendor` API modules 載入資料並處理 Promise 失敗狀態

**Step 4: Run test to verify it passes**

Run: `npm run test -- --run src/utils/business/__tests__/dashboard.spec.ts`
Expected: PASS.

**Step 5: Verify the page compiles**

Run: `npm run type:check`
Expected: PASS.

### Task 4: 用 ProTable 實作發票管理頁

**Files:**
- Create: `lynno/src/views/invoices/index.vue`
- Create: `lynno/src/views/invoices/components/InvoiceFilters.vue`
- Create: `lynno/src/views/invoices/components/invoiceColumns.ts`
- Modify: `lynno/src/routers/modules/staticRouter.ts`
- Test: `lynno/src/utils/business/__tests__/invoice-list.spec.ts`

**Step 1: Write the failing test**

在 `invoice-list.spec.ts` 先鎖住列表行為：

- 關鍵字會比對廠商名稱與發票號碼
- 廠商篩選與月份區間可同時生效
- `created-desc`、`price-desc`、`date-asc` 排序結果正確
- 選取多筆後 `buildDeleteSummary()` 回傳 `已刪除 X 筆發票`

**Step 2: Run test to verify it fails**

Run: `npm run test -- --run src/utils/business/__tests__/invoice-list.spec.ts`
Expected: FAIL，因為列表 helper 與頁面整合尚未完成。

**Step 3: Write minimal implementation**

使用 Geeker-Admin `ProTable` 組出完整發票管理頁，包含：

- 搜尋列與篩選表單
- 日期與金額排序
- vendor 名稱解析
- 勾選多筆與批次刪除
- 讀取中、空狀態、錯誤訊息

欄位定義集中在 `invoiceColumns.ts`，頁面內僅保留資料載入與互動流程。

**Step 4: Run test to verify it passes**

Run: `npm run test -- --run src/utils/business/__tests__/invoice-list.spec.ts`
Expected: PASS.

**Step 5: Verify route and page**

Run: `npm run type:check`
Expected: PASS.

### Task 5: 實作建立發票頁與供應商搜尋表單

**Files:**
- Create: `lynno/src/views/invoices/create.vue`
- Create: `lynno/src/views/invoices/components/InvoiceForm.vue`
- Modify: `lynno/src/utils/business/invoice.ts`
- Modify: `lynno/src/routers/modules/staticRouter.ts`
- Test: `lynno/src/utils/business/__tests__/invoice-form.spec.ts`

**Step 1: Write the failing test**

在 `invoice-form.spec.ts` 鎖住表單層業務行為：

- 廠商輸入關鍵字後能正確篩出 `vendor` options
- 未選廠商 / 發票號碼 / 開立日期 / 付款日期時會回傳必填錯誤
- 成功建立後 `resetInvoiceFormState()` 會把表單與錯誤清空

**Step 2: Run test to verify it fails**

Run: `npm run test -- --run src/utils/business/__tests__/invoice-form.spec.ts`
Expected: FAIL，因為表單專用 helper 尚未補齊。

**Step 3: Write minimal implementation**

用 Geeker-Admin 既有表單元件建立 `/invoices/create`：

- 供應商搜尋與選取
- 發票資料輸入
- 表單送出與 loading 狀態
- 成功 / 失敗 toast 或 message
- 成功後表單重置

**Step 4: Run test to verify it passes**

Run: `npm run test -- --run src/utils/business/__tests__/invoice-form.spec.ts`
Expected: PASS.

**Step 5: Verify the form page**

Run: `npm run type:check`
Expected: PASS.

### Task 6: 用 ProTable + Dialog 實作廠商管理頁

**Files:**
- Create: `lynno/src/views/vendors/index.vue`
- Create: `lynno/src/views/vendors/components/VendorFormDialog.vue`
- Create: `lynno/src/views/vendors/components/vendorColumns.ts`
- Create: `lynno/src/utils/business/vendor.ts`
- Test: `lynno/src/utils/business/__tests__/vendor.spec.ts`

**Step 1: Write the failing test**

在 `vendor.spec.ts` 鎖住：

- `validateVendorName()` 會阻擋空白名稱
- `buildVendorSuccessMessage("create")` 回傳 `廠商建立成功`
- `buildVendorSuccessMessage("update")` 回傳 `廠商名稱已更新`
- `buildVendorDeleteMessage(3)` 回傳 `已刪除 3 筆廠商`

**Step 2: Run test to verify it fails**

Run: `npm run test -- --run src/utils/business/__tests__/vendor.spec.ts`
Expected: FAIL，因為 vendor helper 與管理頁尚未建立。

**Step 3: Write minimal implementation**

使用 Geeker-Admin `ProTable` 與 dialog 完成：

- 廠商列表
- 新增廠商
- 編輯廠商
- 多選批次刪除
- 成功 / 失敗訊息顯示

**Step 4: Run test to verify it passes**

Run: `npm run test -- --run src/utils/business/__tests__/vendor.spec.ts`
Expected: PASS.

**Step 5: Verify the vendor page**

Run: `npm run type:check`
Expected: PASS.

### Task 7: 產線驗證與 `pb_public/` 輸出確認

**Files:**
- Verify: `lynno/vite.config.ts`
- Verify: `lynno/package.json`
- Verify: `pb_public/index.html`
- Verify: `pb_public/assets/*`

**Step 1: Run all targeted tests**

Run: `npm run test -- --run`
Expected: PASS，所有新增的業務 helper 測試皆通過。

**Step 2: Run type check**

Run: `npm run type:check`
Expected: PASS.

**Step 3: Run production build**

Run: `npm run build`
Expected: PASS，且產物寫入 `../pb_public`。

**Step 4: Verify build artifacts**

Run: `Get-ChildItem ..\pb_public`
Expected: 可看到 `index.html` 與對應 `assets` 靜態檔。

**Step 5: Smoke-check the deployed entry**

Run: `pwsh -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://127.0.0.1:8090/' -TimeoutSec 4).StatusCode } catch { 'offline' }"`
Expected: 若 PocketBase 正在執行，回傳 `200`；否則至少確認 `pb_public/index.html` 已存在且資源路徑正確。

**Step 6: Commit**

Do not commit automatically in this session unless the user explicitly asks.
