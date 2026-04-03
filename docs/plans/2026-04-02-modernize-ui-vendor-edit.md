# Modern UI And Vendor Name Editing Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 將 `invoice-web` 調整為冷白極簡 SaaS 風格，並在廠商管理頁加入 `name` 的表格內直接編輯。

**Architecture:** 保留現有 SvelteKit 路由與 PocketBase 資料流，先用測試鎖住新的頁面結構與廠商編輯行為，再在 `layout.css` 重整設計 token，最後讓 `+layout.svelte`、發票頁與廠商頁套用同一套視覺規格。廠商編輯維持單列編輯狀態，直接呼叫 `pb.collection('vendor').update(id, { name })`。

**Tech Stack:** SvelteKit、Svelte 5、Tailwind CSS 4、Flowbite Svelte、Vitest Browser、PocketBase JS SDK

---

### Task 1: Add failing tests for vendor inline editing

**Files:**
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Write the failing test**

新增測試覆蓋：

- 點擊某列編輯後，名稱欄位切成輸入框
- 輸入新名稱後可送出更新
- 更新成功後列表顯示新名稱

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL，因為目前尚未提供編輯功能。

**Step 3: Write minimal implementation**

在 `vendors/+page.svelte` 新增單列編輯狀態、取消與儲存流程。

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS

### Task 2: Refresh the shared visual system

**Files:**
- Modify: `invoice-web/src/routes/layout.css`
- Modify: `invoice-web/src/routes/+layout.svelte`

**Step 1: Write the failing test**

補上頁面結構或樣式 hook 測試，確認主要頁面仍使用共用 shell/card/table 結構。

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL 或在後續頁面更新前暴露新結構缺口。

**Step 3: Write minimal implementation**

更新全域 token、側邊欄、按鈕、表單、卡片與表格樣式，收斂為冷白極簡 SaaS 語言。

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

### Task 3: Apply the refreshed UI to invoice and vendor pages

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Modify: `invoice-web/src/routes/vendors/+page.svelte`

**Step 1: Write the failing test**

補強現有頁面測試，確認關鍵共用 class、按鈕與表格結構仍存在。

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL，直到頁面標記套用新的結構。

**Step 3: Write minimal implementation**

讓發票頁與廠商頁使用同一套節奏，並在廠商頁加上列內編輯操作欄。

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS

### Task 4: Run full verification

**Files:**
- Modify: none unless verification reveals issues

**Step 1: Run focused tests**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS

**Step 2: Run invoice page tests**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

**Step 3: Run type and Svelte checks**

Run: `npm run check`
Expected: PASS
