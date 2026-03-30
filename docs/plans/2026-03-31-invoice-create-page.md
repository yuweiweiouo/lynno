# Invoice Create Page Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 建立一個以 SvelteKit 製作、build 到 `pb_public` 的本地靜態頁，提供建立 `invoice` record 的功能。

**Architecture:** 在專案根目錄新增 `invoice-web` 前端專案，使用 `SvelteKit + adapter-static` 輸出靜態檔到 `../pb_public`。表單頁只負責收集 `vendor`、`invoiceNumber`、`price`、`invoicedAt`，先做本地驗證，再透過 PocketBase JS SDK 直接建立資料；PocketBase 端另外新增 migration，只開放 `invoice.createRule`。

**Tech Stack:** SvelteKit、adapter-static、Tailwind CSS、shadcn-svelte、PocketBase JS SDK、Vitest、@testing-library/svelte

---

### Task 1: Scaffold Static Svelte App

**Files:**
- Create: `invoice-web/package.json`
- Create: `invoice-web/svelte.config.js`
- Create: `invoice-web/vite.config.ts`
- Create: `invoice-web/src/app.html`
- Create: `invoice-web/src/routes/+layout.ts`
- Create: `invoice-web/src/routes/+page.svelte`
- Create: `invoice-web/tsconfig.json`
- Create: `invoice-web/.gitignore`

**Step 1: Scaffold the SvelteKit project**

Run: `npm create svelte@latest invoice-web`
Expected: 建立標準 SvelteKit 專案骨架

**Step 2: Install static adapter and test tooling**

Run: `npm install -D @sveltejs/adapter-static vitest @vitest/browser jsdom @testing-library/svelte @testing-library/jest-dom`
Expected: 相依套件安裝完成

**Step 3: Configure static output to `pb_public`**

Modify `invoice-web/svelte.config.js`:

```js
import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({
      pages: '../pb_public',
      assets: '../pb_public'
    })
  }
};

export default config;
```

**Step 4: Force root page prerendering**

Create `invoice-web/src/routes/+layout.ts`:

```ts
export const prerender = true;
```

**Step 5: Verify the app builds into `pb_public`**

Run: `npm run build`
Expected: `pb_public/index.html` 與靜態資產被產出

**Step 6: Commit**

```bash
git add invoice-web pb_public
git commit -m "feat: scaffold static invoice web app"
```

### Task 2: Add Tailwind And shadcn-svelte Base UI

**Files:**
- Modify: `invoice-web/package.json`
- Modify: `invoice-web/src/app.html`
- Create: `invoice-web/src/app.css`
- Modify: `invoice-web/src/routes/+page.svelte`
- Create: `invoice-web/components.json`
- Create: `invoice-web/src/lib/components/ui/button/button.svelte`
- Create: `invoice-web/src/lib/components/ui/card/card.svelte`
- Create: `invoice-web/src/lib/components/ui/input/input.svelte`
- Create: `invoice-web/src/lib/components/ui/label/label.svelte`

**Step 1: Install Tailwind and shadcn prerequisites**

Run: `npm install -D tailwindcss @tailwindcss/vite clsx tailwind-merge lucide-svelte`
Expected: UI 基礎相依安裝完成

**Step 2: Initialize shadcn-svelte**

Run: `npx shadcn-svelte@latest init`
Expected: 產生 `components.json` 與基礎設定

**Step 3: Add the minimum UI components**

Run: `npx shadcn-svelte@latest add button card input label`
Expected: 只產生第一版表單需要的元件

**Step 4: Wire the global stylesheet**

Modify `invoice-web/src/routes/+page.svelte` to import the app stylesheet from the layout path if the scaffold does not do it automatically.

**Step 5: Verify the starter page still builds**

Run: `npm run build`
Expected: build 成功，`pb_public` 內容更新

**Step 6: Commit**

```bash
git add invoice-web
git commit -m "feat: add base shadcn styles for invoice page"
```

### Task 3: Write Failing Tests For Invoice Form Behavior

**Files:**
- Create: `invoice-web/src/lib/invoice-form.ts`
- Create: `invoice-web/src/lib/pocketbase.ts`
- Create: `invoice-web/src/routes/page.svelte.test.ts`
- Modify: `invoice-web/vite.config.ts`

**Step 1: Write the failing render and validation tests**

Create `invoice-web/src/routes/page.svelte.test.ts`:

```ts
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import Page from './+page.svelte';

describe('invoice create page', () => {
  it('shows all required fields', () => {
    render(Page);

    expect(screen.getByLabelText('Vendor')).toBeInTheDocument();
    expect(screen.getByLabelText('Invoice Number')).toBeInTheDocument();
    expect(screen.getByLabelText('Price')).toBeInTheDocument();
    expect(screen.getByLabelText('Invoice Date')).toBeInTheDocument();
  });

  it('blocks submit when required fields are empty', async () => {
    render(Page);

    await fireEvent.click(screen.getByRole('button', { name: '建立發票' }));

    expect(screen.getByText('Vendor 為必填')).toBeInTheDocument();
    expect(screen.getByText('Invoice Number 為必填')).toBeInTheDocument();
    expect(screen.getByText('Invoice Date 為必填')).toBeInTheDocument();
  });
});
```

**Step 2: Run the test to verify it fails**

Run: `npm run test -- src/routes/page.svelte.test.ts`
Expected: FAIL，因為頁面與驗證尚未完成

**Step 3: Write a second failing test for successful submit payload**

Extend `invoice-web/src/routes/page.svelte.test.ts`:

```ts
it('submits normalized invoice payload', async () => {
  const createInvoice = vi.fn().mockResolvedValue({ id: 'abc123' });

  render(Page, {
    props: {
      createInvoice
    }
  });

  await fireEvent.input(screen.getByLabelText('Vendor'), {
    target: { value: 'Acme' }
  });
  await fireEvent.input(screen.getByLabelText('Invoice Number'), {
    target: { value: 'INV-001' }
  });
  await fireEvent.input(screen.getByLabelText('Price'), {
    target: { value: '1200' }
  });
  await fireEvent.input(screen.getByLabelText('Invoice Date'), {
    target: { value: '2026-03-31' }
  });
  await fireEvent.click(screen.getByRole('button', { name: '建立發票' }));

  expect(createInvoice).toHaveBeenCalledWith({
    vendor: 'Acme',
    invoiceNumber: 'INV-001',
    price: 1200,
    invoicedAt: '2026-03-31'
  });
  expect(screen.getByText(/建立成功/)).toBeInTheDocument();
});
```

**Step 4: Run the test to verify it fails for the expected reason**

Run: `npm run test -- src/routes/page.svelte.test.ts`
Expected: FAIL，因為 submit 行為與成功訊息尚未實作

**Step 5: Commit**

```bash
git add invoice-web/src/routes/page.svelte.test.ts invoice-web/vite.config.ts
git commit -m "test: define invoice create page behavior"
```

### Task 4: Implement The Minimal Invoice Form

**Files:**
- Create: `invoice-web/src/lib/invoice-form.ts`
- Create: `invoice-web/src/lib/pocketbase.ts`
- Modify: `invoice-web/src/routes/+page.svelte`
- Modify: `invoice-web/src/routes/page.svelte.test.ts`

**Step 1: Add the smallest validation and payload normalizer**

Create `invoice-web/src/lib/invoice-form.ts`:

```ts
export type InvoiceInput = {
  vendor: string;
  invoiceNumber: string;
  price: string;
  invoicedAt: string;
};

export function validateInvoice(input: InvoiceInput) {
  return {
    vendor: input.vendor.trim() ? '' : 'Vendor 為必填',
    invoiceNumber: input.invoiceNumber.trim() ? '' : 'Invoice Number 為必填',
    invoicedAt: input.invoicedAt.trim() ? '' : 'Invoice Date 為必填'
  };
}

export function toInvoicePayload(input: InvoiceInput) {
  return {
    vendor: input.vendor.trim(),
    invoiceNumber: input.invoiceNumber.trim(),
    price: input.price.trim() ? Number.parseInt(input.price, 10) : undefined,
    invoicedAt: input.invoicedAt
  };
}
```

**Step 2: Add the PocketBase client wrapper**

Create `invoice-web/src/lib/pocketbase.ts`:

```ts
import PocketBase from 'pocketbase';

const pb = new PocketBase('/');

export async function createInvoice(payload: {
  vendor: string;
  invoiceNumber: string;
  price?: number;
  invoicedAt: string;
}) {
  return pb.collection('invoice').create(payload);
}
```

**Step 3: Implement the page with dependency-injected submit action**

Modify `invoice-web/src/routes/+page.svelte`:

```svelte
<script lang="ts">
  import { Button } from '$lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
  import { Input } from '$lib/components/ui/input';
  import { Label } from '$lib/components/ui/label';
  import { createInvoice as defaultCreateInvoice } from '$lib/pocketbase';
  import { toInvoicePayload, validateInvoice, type InvoiceInput } from '$lib/invoice-form';

  let { createInvoice = defaultCreateInvoice } = $props();

  let form: InvoiceInput = {
    vendor: '',
    invoiceNumber: '',
    price: '',
    invoicedAt: ''
  };

  let errors = {
    vendor: '',
    invoiceNumber: '',
    invoicedAt: ''
  };
  let status = '';
  let isSubmitting = false;

  async function handleSubmit() {
    errors = validateInvoice(form);
    status = '';

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    isSubmitting = true;

    try {
      const record = await createInvoice(toInvoicePayload(form));
      status = `建立成功：${record.id}`;
    } catch (error) {
      status = error instanceof Error ? error.message : '建立失敗';
    } finally {
      isSubmitting = false;
    }
  }
</script>
```

**Step 4: Run the targeted tests to verify they pass**

Run: `npm run test -- src/routes/page.svelte.test.ts`
Expected: PASS

**Step 5: Refactor only if duplication remains**

Keep the logic in `+page.svelte` unless a repeated pattern clearly appears.

**Step 6: Commit**

```bash
git add invoice-web/src/lib/invoice-form.ts invoice-web/src/lib/pocketbase.ts invoice-web/src/routes/+page.svelte invoice-web/src/routes/page.svelte.test.ts
git commit -m "feat: add invoice creation form"
```

### Task 5: Open The PocketBase Create Rule Safely

**Files:**
- Create: `pb_migrations/202603310001_open_invoice_create_rule.js`

**Step 1: Create a new migration instead of editing old applied migrations**

Create `pb_migrations/202603310001_open_invoice_create_rule.js`:

```js
/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId('pbc_20342958');

  collection.createRule = '';
  collection.listRule = null;
  collection.viewRule = null;
  collection.updateRule = null;
  collection.deleteRule = null;

  return app.save(collection);
}, (app) => {
  const collection = app.findCollectionByNameOrId('pbc_20342958');

  collection.createRule = null;

  return app.save(collection);
});
```

**Step 2: Apply the migration through PocketBase**

Run: `./pocketbase.exe migrate up`
Expected: migration 套用成功

**Step 3: Verify the rule state in admin UI or collection export**

Expected: `createRule` 為公開，其他 rules 仍關閉

**Step 4: Commit**

```bash
git add pb_migrations/202603310001_open_invoice_create_rule.js
git commit -m "feat: allow local invoice creation"
```

### Task 6: Final Verification

**Files:**
- Verify: `pb_public/index.html`
- Verify: `invoice-web/package.json`
- Verify: `invoice-web/src/routes/+page.svelte`
- Verify: `pb_migrations/202603310001_open_invoice_create_rule.js`

**Step 1: Run the focused test suite**

Run: `npm run test -- src/routes/page.svelte.test.ts`
Expected: PASS

**Step 2: Run the production build**

Run: `npm run build`
Expected: PASS，且 `pb_public` 內有最新輸出

**Step 3: Manually verify against local PocketBase**

Run PocketBase locally, 開啟首頁，填入：

- `Vendor`: `Acme`
- `Invoice Number`: `INV-001`
- `Price`: `1200`
- `Invoice Date`: `2026-03-31`

Expected: 頁面顯示成功訊息，PocketBase admin 可看到新 record

**Step 4: Check changed files**

Run: `git status --short`
Expected: 只有本功能相關檔案變更

**Step 5: Commit**

```bash
git add invoice-web pb_public pb_migrations/202603310001_open_invoice_create_rule.js
git commit -m "feat: ship local invoice creation page"
```
