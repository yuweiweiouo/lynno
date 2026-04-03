# Row Selection Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Allow invoice and vendor rows to be selected by clicking anywhere on the row while preserving existing button and form interactions.

**Architecture:** Keep the existing checkbox-based selection state as the source of truth, but add guarded row click handlers that ignore interactive descendants. Reuse the current selected-row highlight so the larger click target feels consistent with the current batch-action model.

**Tech Stack:** SvelteKit, Svelte 5 runes, TypeScript, Flowbite Svelte

---

### Task 1: Update invoice and vendor tests for row-click selection

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Write the failing test**

Update selection tests so they click row cells/text instead of only clicking the checkbox.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise the existing browser environment blocker remains documented.

**Step 3: Write minimal implementation**

Adjust only the assertions needed for row-click selection behavior.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 2: Add guarded row-click selection to invoices and vendors

**Files:**
- Modify: `invoice-web/src/routes/invoices/+page.svelte`
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Modify: `invoice-web/src/routes/layout.css`

**Step 1: Write the failing test**

Capture that clicking row text toggles selection while interactive controls keep their own behavior.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise document the blocker.

**Step 3: Write minimal implementation**

Add row click handlers with interactive-element guards and a pointer cursor hook for selectable rows.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 3: Verify

**Files:**
- Verify: `invoice-web/src/routes/invoices/+page.svelte`
- Verify: `invoice-web/src/routes/vendors/+page.svelte`
- Verify: `invoice-web/src/routes/layout.css`

**Step 1: Run type and Svelte checks**

Run: `npm run check`
Expected: PASS.

**Step 2: Run production build**

Run: `npm run build`
Expected: PASS.

**Step 3: Commit**

Do not commit automatically unless the user explicitly asks.
