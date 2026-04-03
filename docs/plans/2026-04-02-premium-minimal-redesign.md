# Premium Minimal Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 將 `invoice-web` 重做成高級極簡產品介面，移除舊後台卡片語言與多餘說明，同時保留廠商名稱同步與列內編輯功能。

**Architecture:** 保留現有 SvelteKit 路由與資料流，先用測試鎖住廠商名稱解析與必要頁面結構，再重做 `layout.css` 的整體設計系統，最後重排三個主要頁面，讓它們統一進入高級極簡的產品語言。畫面結構從 hero/card 驅動改成 header/toolbar/canvas 驅動。

**Tech Stack:** SvelteKit、Svelte 5、Tailwind CSS 4、Flowbite Svelte、Vitest Browser、PocketBase JS SDK

---

### Task 1: Lock essential behavior with tests

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/invoices/new/invoice-create-page.svelte.test.ts`

**Step 1: Write the failing test**

新增或更新測試，確認：
- 頁面不再渲染多餘英文裝飾文字
- 發票列表仍優先使用最新廠商主檔名稱
- 廠商列內編輯仍可運作

**Step 2: Run test to verify it fails**

Run focused test files.
Expected: FAIL when old structure or text remains.

**Step 3: Write minimal implementation**

移除舊結構與舊文案，改用新骨架。

**Step 4: Run test to verify it passes**

Run focused test files.
Expected: PASS

### Task 2: Rebuild shared premium minimal style system

**Files:**
- Modify: `invoice-web/src/routes/layout.css`
- Modify: `invoice-web/src/routes/+layout.svelte`

**Step 1: Write/update failing test expectations**

更新共用樣式 token 與 shell 測試，讓測試對齊新主題。

**Step 2: Run test to verify failures**

Run invoice/create page tests.

**Step 3: Write minimal implementation**

重做背景、側欄、工具列、畫布、表格、表單與按鈕樣式，移除舊 hero / panel 重感。

**Step 4: Run related tests**

Expected: PASS

### Task 3: Rebuild page layouts

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Modify: `invoice-web/src/routes/invoices/new/+page.svelte`

**Step 1: Write/update failing tests**

確認新的 header / toolbar / canvas 結構與既有核心功能都被覆蓋。

**Step 2: Run tests to verify failures**

Run focused page tests.

**Step 3: Write minimal implementation**

把三頁全部改成更克制的高級極簡骨架，刪除多餘說明，保留核心操作。

**Step 4: Run focused tests**

Expected: PASS

### Task 4: Full verification

**Files:** none unless verification reveals issues

**Step 1: Run full tests**

Run: `npm test`
Expected: PASS

**Step 2: Run Svelte checks**

Run: `npx -y -p node@22 node node_modules/@sveltejs/kit/svelte-kit.js sync && npx -y -p node@22 node node_modules/svelte-check/bin/svelte-check --tsconfig ./tsconfig.json`
Expected: PASS
