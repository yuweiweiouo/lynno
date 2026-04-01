# Sidebar Card Alignment Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 讓 `invoice-web` 側邊欄容器與右側主卡片使用同一套白色卡片語言。

**Architecture:** 只調整 app shell 的 sidebar surface 樣式，不動導覽資訊架構。透過 `layout.css` 收斂 sidebar 和 section card 的背景、邊框、陰影與圓角 token，並用最小測試鎖住樣式契約。

**Tech Stack:** SvelteKit、Svelte 5、Tailwind CSS 4、Vitest Browser

---

### Task 1: Lock Sidebar Card Surface Contract

**Files:**
- Modify: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Write the failing test**

Add a test that inspects `layout.css` raw content and asserts `.app-sidebar` uses the shared white card surface styling rather than the old custom gradient shell.

**Step 2: Run test to verify it fails**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: FAIL because sidebar still uses the old gradient surface.

**Step 3: Commit**

```bash
git add invoice-web/src/routes/invoice-page.svelte.test.ts
git commit -m "test: lock sidebar card surface styles"
```

### Task 2: Align Sidebar Surface With Main Cards

**Files:**
- Modify: `invoice-web/src/routes/layout.css`
- Modify: `invoice-web/src/routes/+layout.svelte`
- Test: `invoice-web/src/routes/invoice-page.svelte.test.ts`

**Step 1: Implement the minimal CSS change**

Update `.app-sidebar` to use the same white card background, border, shadow, and a smaller radius consistent with the rest of the interface.

**Step 2: Re-run the test**

Run: `npm run test -- src/routes/invoice-page.svelte.test.ts`
Expected: PASS

**Step 3: Run verification**

Run: `npm test`
Run: `npm run check`
Run: `npm run build`
Expected: all pass
