# Header And Toast Refinement Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Remove duplicate page titles from the dashboard shell and replace the custom create-invoice toast with a Flowbite-styled notification.

**Architecture:** Keep page-level `h1` headers as the single visible title source, and simplify the shared `topbar` into a utility strip. For notifications, swap the custom toast shell implementation for `flowbite-svelte` toast primitives while preserving the existing create-page toast state and auto-dismiss behavior.

**Tech Stack:** SvelteKit, Svelte 5 runes, TypeScript, Tailwind CSS v4, Flowbite Svelte

---

### Task 1: Update tests for single-title layout and invoice back-link behavior

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/invoices/new/invoice-create-page.svelte.test.ts`

**Step 1: Write the failing test**

Capture that management pages no longer rely on the topbar for page titles and that the create page still exposes the correct back-link and toast surface.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise environment blocker remains documented.

**Step 3: Write minimal implementation**

Adjust only the assertions needed for the new topbar and toast structure.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 2: Remove duplicated topbar titles

**Files:**
- Modify: `invoice-web/src/routes/+layout.svelte`
- Modify: `invoice-web/src/routes/layout.css`

**Step 1: Write the failing test**

Assert that the shell topbar no longer renders page-title text for management pages.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise environment blocker remains documented.

**Step 3: Write minimal implementation**

Reduce the topbar to a utility row and remove page-title rendering from the shared shell.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 3: Replace custom create-page toast with Flowbite toast

**Files:**
- Modify: `invoice-web/src/lib/components/Toast.svelte`
- Modify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Modify: `invoice-web/src/routes/layout.css`

**Step 1: Write the failing test**

Capture the expected toast host hook and notification presence on the create page.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise environment blocker remains documented.

**Step 3: Write minimal implementation**

Swap the current toast shell to Flowbite toast primitives and keep the existing auto-dismiss behavior.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 4: Verify

**Files:**
- Verify: `invoice-web/src/routes/+layout.svelte`
- Verify: `invoice-web/src/lib/components/Toast.svelte`
- Verify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Verify: `invoice-web/src/routes/layout.css`

**Step 1: Run type and Svelte checks**

Run: `npm run check`
Expected: PASS.

**Step 2: Run production build**

Run: `npm run build`
Expected: PASS.

**Step 3: Commit**

Do not commit automatically unless the user explicitly asks.
