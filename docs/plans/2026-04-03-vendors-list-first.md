# Vendors List-First Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make the vendors page list-first by removing the stats strip and moving vendor creation into a compact top-right action.

**Architecture:** Keep vendor CRUD behavior unchanged, but flatten the page hierarchy so the table card is the primary first-screen surface. Replace the full-width quick-create card with a compact toggleable create panel controlled from the page header.

**Tech Stack:** SvelteKit, Svelte 5 runes, TypeScript, Flowbite Svelte, Tailwind CSS v4

---

### Task 1: Update vendors page tests for list-first layout

**Files:**
- Modify: `invoice-web/src/routes/vendors/vendors-page.svelte.test.ts`

**Step 1: Write the failing test**

Update assertions so the page no longer expects stats cards or a large quick-create card ahead of the table, and instead expects a header action plus a compact create panel hook.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise the existing browser environment blocker remains documented.

**Step 3: Write minimal implementation**

Adjust only the expectations required for the new structure.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 2: Convert vendor page to list-first layout

**Files:**
- Modify: `invoice-web/src/routes/vendors/+page.svelte`
- Modify: `invoice-web/src/routes/layout.css`

**Step 1: Write the failing test**

Capture the new structure: page header with right-side create action, compact create panel below only when opened, and list card visible first.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: FAIL if browser environment is available; otherwise document the blocker.

**Step 3: Write minimal implementation**

Remove the stats section, move create action into the header, and render a compact create panel that can be toggled open without pushing the table too far down.

**Step 4: Run test to verify it passes**

Run: `npm run test -- src/routes/vendors/vendors-page.svelte.test.ts`
Expected: PASS if browser environment is available; otherwise document the blocker.

### Task 3: Verify

**Files:**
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
