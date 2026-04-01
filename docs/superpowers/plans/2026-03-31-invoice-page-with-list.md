# Invoice Page With List Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 將建立發票頁改成同頁包含建立表單與發票列表，並提供搜尋、篩選、排序與原生日期選擇器。

**Architecture:** 保持單一路由 `invoice-web/src/routes/+page.svelte`，在頁面中注入兩個 PocketBase 行為：建立發票與讀取列表。UI 採上下堆疊，上方表單、下方列表卡片；列表資料先在客戶端載入並在本地做搜尋、篩選、排序，以最小修改完成第一版。

**Tech Stack:** SvelteKit、Svelte 5 runes、Vitest Browser、PocketBase、Tailwind/shadcn-svelte 元件

---

## Chunk 1: Tests First

### Task 1: 擴充頁面測試覆蓋新資訊架構

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

- [ ] **Step 1: 寫會失敗的測試**

加入以下行為測試：

- 頁面同時顯示建立表單與 `發票列表`
- `開立日期` 欄位是原生日期輸入
- 初始會顯示列表資料
- 搜尋可依 `廠商` / `發票號碼` 過濾
- 排序可改變列表順序
- 建立成功後列表會刷新並顯示新資料

- [ ] **Step 2: 跑目標測試確認失敗**

Run: `npm test -- src/routes/invoice-page.svelte.test.ts --project client`
Expected: FAIL，因為頁面還沒有列表、filter/sort 與 date input

## Chunk 2: Page Implementation

### Task 2: 在單一路由中加入列表載入與工具列

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`

- [ ] **Step 1: 實作最小資料模型**

在 `+page.svelte` 中加入：

- `InvoiceRecord` 型別
- `listInvoices` 讀取函式
- 頁面初始載入列表
- 本地狀態：搜尋字串、篩選、排序、載入中、錯誤狀態

- [ ] **Step 2: 實作同頁 UI**

在同一頁中調整成：

- 上方建立發票卡片
- 下方發票列表卡片
- 工具列：搜尋、廠商 filter、日期區間 filter、排序 select
- 表格欄位：廠商、發票號碼、金額、開立日期、建立時間

- [ ] **Step 3: 將開立日期改成原生日期選擇器**

把 `開立日期` 欄位改成 `type="date"`

- [ ] **Step 4: 建立成功後刷新列表**

送出成功後重新抓一次列表，讓新資料直接出現在下方表格

- [ ] **Step 5: 跑目標測試確認通過**

Run: `npm test -- src/routes/invoice-page.svelte.test.ts --project client`
Expected: PASS

## Chunk 3: Design Sync And Verification

### Task 3: 更新設計檔與完整驗證

**Files:**
- Modify: `design/invoice-create.pen`
- Verify: `docs/superpowers/specs/2026-03-31-invoice-page-with-list-design.md`

- [ ] **Step 1: 更新 `pen` 設計檔**

把 `design/invoice-create.pen` 更新為：

- 上方建立卡片
- 下方列表卡片
- 工具列與表格
- `開立日期` 欄位為日期選擇器外觀

- [ ] **Step 2: 跑完整驗證**

Run: `npm test`
Expected: PASS

Run: `npm run check`
Expected: PASS

Run: `npm run build`
Expected: PASS
