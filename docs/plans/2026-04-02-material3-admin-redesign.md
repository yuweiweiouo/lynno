# Material 3 Admin Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 將 `invoice-web` 重做成 Google Material 3 風格的管理介面，並修正廠商主檔名稱與發票顯示名稱的同步邏輯。

**Architecture:** 保留現有 SvelteKit 路由與資料流，先以測試鎖住發票顯示名稱的正確邏輯，再重做 `layout.css` 的 container / surface / typography 系統，最後調整三個頁面的結構與說明文字，讓頁首、篩選區、建立區與表格區形成更清楚的產品節奏。

**Tech Stack:** SvelteKit、Svelte 5、Tailwind CSS 4、Flowbite Svelte、Vitest Browser、PocketBase JS SDK

---

### Task 1: Lock vendor name resolution behavior

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/+page.svelte`

**Step 1: Write the failing test**

新增測試，驗證當發票的 `vendor` 與 vendor 主檔名稱不同時，列表優先顯示最新主檔名稱。

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL

**Step 3: Write minimal implementation**

新增共用解析邏輯，讓列表顯示、搜尋與篩選統一優先使用 `vendor_id` 對應主檔名稱。

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

### Task 2: Redesign the shared Material 3 surface system

**Files:**
- Modify: `invoice-web/src/routes/layout.css`
- Modify: `invoice-web/src/routes/+layout.svelte`

**Step 1: Write the failing test**

沿用既有 shell 與 theme token 測試，讓新版樣式仍可由測試辨識。

**Step 2: Run test to verify it fails if needed**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL when expectations mismatch

**Step 3: Write minimal implementation**

重做背景、surface、panel、table-shell、page heading、中文導覽與 Material 3 層次。

**Step 4: Run related tests**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

### Task 3: Restructure invoice and vendor pages

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Modify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Modify: related test files if wording / structure assertions need updates

**Step 1: Write or update failing tests**

確保頁首、panel、table 結構與既有主要功能測試能反映新版骨架。

**Step 2: Run tests to verify failures**

Run focused tests for invoice page, vendor page, create page.

**Step 3: Write minimal implementation**

把頁面改成：頁首區、篩選/建立區、資料表區，並移除不必要英文裝飾字。

**Step 4: Run focused tests**

Run:
- `npm run test -- src/routes/invoice-page.svelte.test.ts`
- `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
- `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`

Expected: PASS

### Task 4: Full verification

**Files:**
- Modify: none unless verification reveals breakage

**Step 1: Run full tests**

Run: `npm test`
Expected: PASS

**Step 2: Run Svelte checks with corrected command**

Run: `npx -y -p node@22 node node_modules/@sveltejs/kit/svelte-kit.js sync && npx -y -p node@22 node node_modules/svelte-check/bin/svelte-check --tsconfig ./tsconfig.json`
Expected: PASS
