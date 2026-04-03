# Invoice Range And Compact UI Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace single-month invoice filters with inclusive month ranges and tighten the overall dashboard density.

**Architecture:** Keep the current invoice filtering model, but split each month filter into `from` and `to` state values and apply lexicographic `YYYY-MM` range checks. Rebalance shared CSS spacing, control heights, and table density so the UI feels more compact across invoice, vendor, and form pages without changing underlying behavior.

**Tech Stack:** SvelteKit, Svelte 5 runes, TypeScript, Flowbite Svelte, Tailwind CSS v4

---

### Task 1: Update invoice tests for month ranges

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test**

Replace the single-month assertions with `from` / `to` labels and range behavior expectations.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise the existing browser environment blocker remains documented.

**Step 3: Write minimal implementation**

Adjust only the assertions needed for range-based filtering.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 2: Implement invoice month ranges

**Files:**
- Modify: `invoice-web/src/routes/invoices/+page.svelte`

**Step 1: Write the failing test**

Capture that invoice filtering accepts inclusive `from` / `to` month ranges for invoiced, paid, and created dates.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise document the blocker.

**Step 3: Write minimal implementation**

Split month states, update reset logic, and replace the month checks with range checks.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 3: Tighten UI density

**Files:**
- Modify: `invoice-web/src/routes/layout.css`

**Step 1: Write the failing test**

If the suite already checks shared CSS hooks, adjust expectations for tighter spacing and control density.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise document the blocker.

**Step 3: Write minimal implementation**

Reduce gaps, paddings, control heights, and row density to create a more compact admin layout.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 4: Verify

**Files:**
- Verify: `invoice-web/src/routes/invoices/+page.svelte`
- Verify: `invoice-web/src/routes/layout.css`

**Step 1: Run type and Svelte checks**

Run: `npm run check`
Expected: PASS.

**Step 2: Run production build**

Run: `npm run build`
Expected: PASS.

**Step 3: Commit**

Do not commit automatically unless the user explicitly asks.
