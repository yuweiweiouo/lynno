# Invoice Web UI Standardization Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 將 `invoice-web` 的發票頁與廠商頁重整成一致、穩定、可持續擴充的薄荷櫻花系管理介面。

**Architecture:** 先在 `invoice-web/src/routes/layout.css` 建立全站設計 token 與共用版面 class，再讓 `+layout.svelte`、`+page.svelte`、`vendors/+page.svelte` 套用同一套 app shell、card、form、filter 與 table 規格。維持既有資料流與功能邏輯，只針對畫面骨架、視覺風格與關鍵互動測試做重整。

**Tech Stack:** SvelteKit、Svelte 5、Tailwind CSS 4、Flowbite Svelte、Vitest Browser、PocketBase JS SDK

---

### Task 1: Define Shared Design Tokens And Layout Classes

**Files:**
- Modify: `invoice-web/src/routes/layout.css`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test for shared shell styling hooks**

Update `invoice-web/src/routes/invoice-page.svelte.test.ts` with an assertion that the page root uses the shared page-shell class rather than a page-local background wrapper.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL，因為目前頁面仍使用自己拼出的背景與容器 class

**Step 3: Add shared design tokens in `layout.css`**

Define the mint / sakura palette and shared classes for:

- app shell background
- content container
- card
- section header / title / description
- form field grid
- filter field grid
- primary / secondary / destructive button variants
- shared input/select/table surface styles

**Step 4: Run test to verify the style hook can now be used**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS or move to next failure caused by page markup not yet updated

**Step 5: Commit**

```bash
git add invoice-web/src/routes/layout.css invoice-web/src/routes/invoice-page.svelte.test.ts
git commit -m "refactor: define shared invoice web ui tokens"
```

### Task 2: Standardize The Global App Shell

**Files:**
- Modify: `invoice-web/src/routes/+layout.svelte`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test for shared shell structure**

Add a test that renders the invoice page and asserts:

- app shell root exists
- sidebar nav exists
- main content container uses shared shell classes

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL，因為目前 shell 缺少新的共用 class 鉤子

**Step 3: Update `+layout.svelte` to use the new shell classes**

Refactor the layout to be the only source of:

- page background
- max width
- outer padding
- sidebar card styling
- nav item active / hover styling
- main content spacing

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add invoice-web/src/routes/+layout.svelte invoice-web/src/routes/invoice-page.svelte.test.ts
git commit -m "refactor: standardize invoice web app shell"
```

### Task 3: Lock The Invoice Page Layout Contract With Tests

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write failing tests for invoice page layout structure**

Add tests asserting:

- page root does not create a second full-screen background shell
- create section and list section both use shared card classes
- vendor field, invoice number field, date field, and create button use the shared field-row structure
- filter toolbar fields and reset button use the same shared field-row structure

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL，因為目前發票頁仍使用大量頁內一次性 class

**Step 3: Keep existing behavior assertions intact**

Do not remove current tests for vendor selection, filtering, sorting, and submit behavior. The new tests must extend the contract, not replace it.

**Step 4: Re-run to verify the failures are layout-related**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL，且失敗點集中在結構 / class 鉤子缺失

**Step 5: Commit**

```bash
git add invoice-web/src/routes/invoice-page.svelte.test.ts
git commit -m "test: lock invoice page layout contract"
```

### Task 4: Refactor The Invoice Page To Shared Layout Rules

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Update the page root to rely on the shared shell**

Remove the page-local `min-h-screen`, page-local background, and duplicated content width wrappers.

**Step 2: Refactor both cards to use shared card classes**

Apply the shared section header / body / status structure to:

- create invoice section
- invoice list section

**Step 3: Refactor the create form into the shared field-grid pattern**

Ensure vendor, invoice number, price, invoice date, and submit button all use the same row rhythm:

- label row
- control row
- helper row

**Step 4: Refactor the filter toolbar into the shared field-grid pattern**

Use the same field structure for search, vendor filter, invoiced month, created month, and reset button.

**Step 5: Retain the fixed vendor menu behavior**

Do not change the `mousedown`-based vendor selection fix except where required by shared styling.

**Step 6: Run the invoice page tests**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

**Step 7: Commit**

```bash
git add invoice-web/src/routes/+page.svelte invoice-web/src/routes/invoice-page.svelte.test.ts
git commit -m "refactor: standardize invoice page layout and theme"
```

### Task 5: Add Vendor Page Layout Regression Tests

**Files:**
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`
- Test: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Write failing tests for vendor page shared structure**

Add assertions that the vendor page:

- uses the shared card classes
- uses the same section title structure as invoice page
- uses the same form field / action alignment pattern for the create vendor form
- uses the shared table surface styling hooks

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL，因為目前 vendor page 尚未套用新的規格

**Step 3: Verify failures are layout-specific**

Keep the current create / delete behavior expectations unchanged.

**Step 4: Commit**

```bash
git add invoice-web/src/routes/vendors/vendors-page.svelte.test.ts
git commit -m "test: lock vendor page layout contract"
```

### Task 6: Refactor The Vendor Page To Match The Shared System

**Files:**
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Test: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Apply the shared page section pattern**

Update the create vendor card and vendor list card to use the same structure as the invoice page.

**Step 2: Refactor the create vendor form to the shared field/action rhythm**

Ensure the vendor input and submit button use the same alignment logic and spacing conventions as the invoice create form.

**Step 3: Refactor the vendor list toolbar and table surface**

Apply the same summary row, delete action styling, and table surface classes used in the invoice page.

**Step 4: Run the vendor page tests**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add invoice-web/src/routes/vendors/+page.svelte invoice-web/src/routes/vendors/vendors-page.svelte.test.ts
git commit -m "refactor: align vendor page with shared ui system"
```

### Task 7: Full Verification And Responsive Review

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Modify: `invoice-web/src/routes/+layout.svelte`
- Modify: `invoice-web/src/routes/layout.css`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Test: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Run the full test suite**

Run: `npm test`
Expected: 全部測試通過

**Step 2: Run type and Svelte checks**

Run: `npm run check`
Expected: `svelte-check found 0 errors and 0 warnings`

**Step 3: Build manual responsive checklist**

Review these states manually in browser devtools:

- desktop width
- tablet width
- mobile width

Confirm:

- sidebar and content spacing stay consistent
- create and filter rows do not misalign
- buttons do not overflow or float awkwardly
- cards, tables, and headers match across invoice and vendor pages

**Step 4: Make only minimal responsive follow-up fixes if needed**

If a manual issue is found, write the smallest regression test first, then patch the relevant page or shared class.

**Step 5: Final commit**

```bash
git add invoice-web/src/routes/+layout.svelte invoice-web/src/routes/+page.svelte invoice-web/src/routes/vendors/+page.svelte invoice-web/src/routes/layout.css invoice-web/src/routes/invoice-page.svelte.test.ts invoice-web/src/routes/vendors/vendors-page.svelte.test.ts
git commit -m "feat: standardize invoice web interface"
```
