# Dark SaaS Admin Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 將 `invoice-web` 從現有淺色卡片式管理頁完整重做成深色高密度 SaaS 後台，並保留既有資料操作功能與 vendor 名稱解析邏輯。

**Architecture:** 保留現有 SvelteKit 路由與 PocketBase 資料流，先用頁面測試鎖住新的殼層與核心互動，再重做 `layout.css` 的 dark surface token、workspace layout 與資料元件樣式，最後重新組織三個頁面的資訊結構。發票列表維持現有資料來源，但顯示、搜尋與篩選仍統一優先解析 `vendor_id` 對應的最新廠商主檔名稱。

**Tech Stack:** SvelteKit、Svelte 5、Tailwind CSS 4、Flowbite Svelte、Vitest Browser、PocketBase JS SDK

---

### Task 1: Lock the new shell and invoice page structure with tests

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/invoices/new/invoice-create-page.svelte.test.ts`

**Step 1: Write the failing test**

更新三個頁面測試，讓它們期待新的 dark admin shell、主要 workspace 區塊、發票頁的篩選面板與結果區、建立發票頁的分群表單、廠商頁的快速建立區與主檔列表區。

**Step 2: Run test to verify it fails**

Run:
- `npm run test -- src/routes/invoice-page.svelte.test.ts`
- `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
- `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`

Expected: FAIL，因為目前標記與 class hook 仍是舊版淺色結構。

**Step 3: Write minimal implementation**

先只在頁面與 layout 標記加上新 shell / panel / workspace hook，讓測試能描述新骨架。

**Step 4: Run test to verify it passes**

Run the same three commands above.
Expected: PASS

### Task 2: Rebuild the shared dark SaaS design system

**Files:**
- Modify: `invoice-web/src/routes/layout.css`
- Modify: `invoice-web/src/routes/+layout.svelte`

**Step 1: Write the failing test**

如果 Task 1 還不足以鎖住殼層，補上對導覽、頂部工作列與主要 workspace class 的斷言。

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL when shell hooks are missing.

**Step 3: Write minimal implementation**

重做全域 token、深色背景、panel surface、導航、workspace grid、table shell、form control、buttons、status UI 與 mobile drawer-friendly layout。

**Step 4: Run related tests**

Run:
- `npm run test -- src/routes/invoice-page.svelte.test.ts`
- `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
- `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`

Expected: PASS

### Task 3: Restructure the invoice workspace

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Modify: `invoice-web/src/lib/invoices/shared.ts` if a shared resolver helper is needed
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test**

補強發票頁測試，覆蓋：

- 左側篩選面板與右側結果區
- selection state bar 的存在條件
- vendor 主檔名稱優先顯示與搜尋/篩選一致

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL

**Step 3: Write minimal implementation**

重排發票頁成雙欄 workspace，保留現有篩選與刪除行為，必要時抽出共用 vendor 名稱解析邏輯，讓顯示與篩選一致。

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

### Task 4: Restructure the vendor and invoice-create workspaces

**Files:**
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Modify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/invoices/new/invoice-create-page.svelte.test.ts`

**Step 1: Write the failing test**

更新測試，覆蓋：

- 廠商頁的快速建立區與 active row 編輯狀態
- 建立發票頁的表單分群與側邊摘要面板
- 新的 CTA / 返回 / 狀態 UI hook

**Step 2: Run test to verify it fails**

Run:
- `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
- `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`

Expected: FAIL

**Step 3: Write minimal implementation**

將廠商頁改成主檔管理工作台，維持列內編輯；將建立發票頁改成單頁 form workspace，保留 autocomplete 與 toast 行為。

**Step 4: Run test to verify it passes**

Run the same two commands above.
Expected: PASS

### Task 5: Full verification

**Files:**
- Modify: none unless verification reveals issues

**Step 1: Run full tests**

Run: `npm test`
Expected: PASS

**Step 2: Run Svelte checks**

Run: `npm run check`
Expected: PASS

**Step 3: Verify production build**

Run: `npm run build`
Expected: PASS
