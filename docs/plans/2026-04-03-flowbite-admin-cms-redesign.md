# Invoice Web Flowbite Admin CMS Redesign Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Rebuild the `invoice-web` UI into a light Flowbite-style admin dashboard while preserving current invoice and vendor behaviors.

**Architecture:** Keep the current SvelteKit routes and PocketBase data flow, but replace the shared shell and page composition with a dashboard layout built from `flowbite-svelte`, Tailwind utilities, and shared CSS hooks. Drive the redesign through test-first updates on the existing route tests so layout changes remain behavior-safe.

**Tech Stack:** SvelteKit, Svelte 5 runes, TypeScript, Tailwind CSS v4, Flowbite, Flowbite Svelte, Vitest Browser

---

### Task 1: Rebuild shared dashboard shell

**Files:**
- Modify: `invoice-web/src/routes/+layout.svelte`
- Modify: `invoice-web/src/routes/layout.css`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test**

Add or update assertions that expect a Flowbite-style dashboard shell: mobile sidebar toggle, dashboard sidebar hooks, topbar hooks, and light theme tokens.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL because the old shell does not expose the new structure.

**Step 3: Write minimal implementation**

Replace the current layout shell with a dashboard-style sidebar + topbar scaffold and update shared CSS tokens/components to match the Flowbite admin direction.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS.

### Task 2: Rebuild invoice list page as dashboard workspace

**Files:**
- Modify: `invoice-web/src/routes/+page.svelte`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test**

Update tests to assert summary cards, filter card, result card, dashboard toolbar content, and absence of old shell-specific hooks.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL because the old page structure does not match.

**Step 3: Write minimal implementation**

Restructure the page into summary cards plus filter/results cards while preserving filters, sorting, selection, and deletion behavior.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS.

### Task 3: Rebuild create invoice page as dashboard form page

**Files:**
- Modify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Test: `invoice-web/src/routes/invoices/new/invoice-create-page.svelte.test.ts`

**Step 1: Write the failing test**

Update tests to assert split dashboard form layout, help sidebar card, improved vendor dropdown surface, and stable submit area.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: FAIL because the current page does not render the new card structure.

**Step 3: Write minimal implementation**

Rebuild the create page into a main form card plus supporting info card while preserving validation, autocomplete, submit, and toast behavior.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/invoices/new/invoice-create-page.svelte.test.ts`
Expected: PASS.

### Task 4: Rebuild vendor page as master data dashboard

**Files:**
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Test: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Write the failing test**

Update tests to assert quick-create card, stats summary, master data card, and inline-edit row highlight in the new dashboard structure.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL because the current page structure does not match.

**Step 3: Write minimal implementation**

Restructure the vendor page into dashboard cards while preserving create, delete, and inline edit behavior.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS.

### Task 5: Full verification

**Files:**
- Verify: `invoice-web/src/routes/+layout.svelte`
- Verify: `invoice-web/src/routes/+page.svelte`
- Verify: `invoice-web/src/routes/invoices/new/+page.svelte`
- Verify: `invoice-web/src/routes/vendors/+page.svelte`
- Verify: `invoice-web/src/routes/layout.css`

**Step 1: Run targeted tests**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts src/routes/invoices/new/invoice-create-page.svelte.test.ts src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS.

**Step 2: Run type and Svelte checks**

Run: `npm run check`
Expected: PASS.

**Step 3: Review final diff**

Run: `git diff -- invoice-web/src/routes/+layout.svelte invoice-web/src/routes/+page.svelte invoice-web/src/routes/invoices/new/+page.svelte invoice-web/src/routes/vendors/+page.svelte invoice-web/src/routes/layout.css`
Expected: only dashboard redesign changes.

**Step 4: Commit**

Do not commit automatically in this session unless the user explicitly asks.
