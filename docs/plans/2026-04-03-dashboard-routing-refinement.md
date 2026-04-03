# Dashboard Routing Refinement Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Split the homepage into a true dashboard overview and move invoice management to `/invoices`, while tightening the UI geometry and reclaiming table space.

**Architecture:** Keep the existing PocketBase data flows, but reassign route responsibilities: root becomes a summary dashboard and `/invoices` becomes the full invoice workspace. Update navigation and route tests to follow the new IA, and reduce the shared border radius scale in `layout.css` so all dashboard surfaces feel more compact.

**Tech Stack:** SvelteKit, Svelte 5 runes, TypeScript, Tailwind CSS v4, Flowbite Svelte, Vitest Browser

---

### Task 1: Update route tests for the new IA

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/invoices/new/invoice-create-page.svelte.test.ts`
- Modify: `invoice-web/src/routes/+layout.svelte` (only after test intent is captured)

**Step 1: Write the failing test**

Update invoice tests so they import `src/routes/invoices/+page.svelte`, expect the list route to live under `/invoices`, and expect the create page back-link to return to `/invoices`.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: FAIL because the route structure has not moved yet, or environment still blocks browser test startup.

**Step 3: Write minimal implementation**

Adjust route imports and navigation targets only as required by the tests.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the environment blocker.

### Task 2: Create the new home dashboard and move invoice management to `/invoices`

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Create: `invoice-web/src/routes/invoices/+page.svelte`
- Modify: `invoice-web/src/routes/+layout.svelte`

**Step 1: Write the failing test**

Capture the expected split: root shows overview cards/quick actions, while `/invoices` owns the invoice list UI.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL because the invoice page still lives at root.

**Step 3: Write minimal implementation**

Create a compact dashboard home, move the current invoice list page to `src/routes/invoices/+page.svelte`, and update sidebar links/active state.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the environment blocker.

### Task 3: Convert invoice filters to a horizontal filter bar

**Files:**
- Modify: `invoice-web/src/routes/invoices/+page.svelte`
- Modify: `invoice-web/src/routes/layout.css`
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test**

Update assertions to expect the invoice filter area above the table, not in a sidebar layout.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL because the page still renders the old two-column layout.

**Step 3: Write minimal implementation**

Replace the two-column invoice workspace with a stacked layout: top filter bar, then result card with selection state and table.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the environment blocker.

### Task 4: Reduce global corner radius scale

**Files:**
- Modify: `invoice-web/src/routes/layout.css`

**Step 1: Write the failing test**

Add or update CSS expectations for tighter radii on cards, topbar, buttons, and table shells if the test suite already checks shared styling hooks.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: FAIL because the CSS still uses oversized radius tokens, or environment blocks browser startup.

**Step 3: Write minimal implementation**

Reduce the shared radius values and the explicit rounded classes for dashboard surfaces.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the environment blocker.

### Task 5: Verify the new structure

**Files:**
- Verify: `invoice-web/src/routes/+page.svelte`
- Verify: `invoice-web/src/routes/invoices/+page.svelte`
- Verify: `invoice-web/src/routes/+layout.svelte`
- Verify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Verify: `invoice-web/src/routes/layout.css`

**Step 1: Run type and Svelte checks**

Run: `npm run check`
Expected: PASS.

**Step 2: Run production build**

Run: `npm run build`
Expected: PASS.

**Step 3: Review final diff**

Run: `git diff -- invoice-web/src/routes/+page.svelte invoice-web/src/routes/invoices/+page.svelte invoice-web/src/routes/+layout.svelte invoice-web/src/routes/invoices/new/+page.svelte invoice-web/src/routes/layout.css`
Expected: only dashboard routing and density adjustments.

**Step 4: Commit**

Do not commit automatically unless the user explicitly asks.
