import { page } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import layoutCss from './layout.css?raw';

type InvoiceRecord = {
	id: string;
	vendor: string;
	vendor_id?: string;
	invoiceNumber: string;
	price?: number;
	invoicedAt: string;
	paidAt: string;
	created: string;
};

type VendorRecord = {
	id: string;
	name: string;
	created: string;
};

const { listInvoicesMock, deleteInvoiceMock, listVendorsMock } = vi.hoisted(() => ({
	listInvoicesMock: vi.fn(),
	deleteInvoiceMock: vi.fn(),
	listVendorsMock: vi.fn()
}));

vi.mock('pocketbase', () => ({
	default: class PocketBase {
		collection(name: string) {
			if (name === 'invoice') {
				return {
					getFullList: listInvoicesMock,
					delete: deleteInvoiceMock
				};
			}

			if (name === 'vendor') {
				return {
					getFullList: listVendorsMock
				};
			}

			return {
				create: vi.fn(),
				getFullList: vi.fn(),
				delete: vi.fn()
			};
		}
	}
}));

import InvoicePage from './+page.svelte';

const invoices: InvoiceRecord[] = [
	{
		id: 'inv-1',
		vendor: 'Beta Co',
		vendor_id: 'vendor-2',
		invoiceNumber: 'INV-002',
		price: 300,
		invoicedAt: '2026-03-10',
		paidAt: '2026-03-20',
		created: '2026-03-11 10:00:00.000Z'
	},
	{
		id: 'inv-2',
		vendor: 'Acme',
		vendor_id: 'vendor-1',
		invoiceNumber: 'INV-001',
		price: 1200,
		invoicedAt: '2026-03-31',
		paidAt: '2026-04-05',
		created: '2026-03-31 10:00:00.000Z'
	}
];

const vendors: VendorRecord[] = [
	{ id: 'vendor-1', name: 'Acme', created: '2026-03-01 10:00:00.000Z' },
	{ id: 'vendor-2', name: 'Beta Co', created: '2026-03-02 10:00:00.000Z' }
];

describe('invoice list page', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-18T10:00:00.000Z'));
		listInvoicesMock.mockReset();
		deleteInvoiceMock.mockReset();
		listVendorsMock.mockReset();
		listInvoicesMock.mockResolvedValue(invoices);
		listVendorsMock.mockResolvedValue(vendors);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('renders invoice list as the primary page and links to the create page', async () => {
		await render(InvoicePage);

		await expect.element(page.getByRole('heading', { level: 1, name: '發票列表' })).toBeVisible();
		await expect.element(page.getByRole('link', { name: '新增發票' })).toBeVisible();
		expect(page.getByRole('link', { name: '新增發票' }).element().getAttribute('href')).toBe('/invoices/new');
		await expect.element(page.getByRole('textbox', { name: '廠商' })).not.toBeInTheDocument();
		await expect.element(page.getByRole('textbox', { name: '發票號碼' })).not.toBeInTheDocument();

		const headers = Array.from(document.querySelectorAll('thead th')).map((header) => header.textContent?.trim());
		expect(headers[0]).toBe('');
		expect(headers[1]).toBe('廠商');
		expect(headers[2]).toBe('發票號碼');
		expect(headers[3]?.startsWith('金額')).toBe(true);
		expect(headers[4]?.startsWith('開立日期')).toBe(true);
		expect(headers[5]?.startsWith('付款日期')).toBe(true);
		expect(headers[6]?.startsWith('建立時間')).toBe(true);
	});

	it('uses the shared shell and list layout hooks', async () => {
		await render(InvoicePage);

		expect(document.querySelector('.page-stack')).not.toBeNull();
		expect(document.querySelectorAll('.section-card')).toHaveLength(1);
		expect(document.querySelectorAll('.section-card-header')).toHaveLength(1);
		expect(document.querySelectorAll('.section-card-body')).toHaveLength(1);
		expect(document.querySelector('.table-surface')).not.toBeNull();
	});

	it('uses the shared sky blue theme tokens', async () => {
		await render(InvoicePage);

		expect(layoutCss).toContain('--app-primary: #8fd3ff');
		expect(layoutCss).toContain('--app-primary-strong: #6dbdf2');
	});

	it('disables browser autocomplete and keeps scrollbar layout stable', async () => {
		await render(InvoicePage);

		const keywordInput = document.getElementById('keyword') as HTMLInputElement | null;

		expect(keywordInput?.getAttribute('autocomplete')).toBe('off');
		expect(layoutCss).toContain('scrollbar-gutter: stable');
		expect(layoutCss).toContain('scrollbar-width: none');
	});

	it('aligns the sidebar shell with the shared white card surface', async () => {
		await render(InvoicePage);

		expect(layoutCss).toContain('.app-sidebar');
		expect(layoutCss).toContain('background: var(--app-card);');
		expect(layoutCss).toContain('@apply shrink-0 rounded-sm border p-4 lg:w-60;');
	});

	it('uses shared field layout hooks for filter controls', async () => {
		await render(InvoicePage);

		const searchInput = document.getElementById('keyword') as HTMLInputElement | null;
		const resetButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '重設篩選'
		) as HTMLButtonElement | undefined;

		expect(searchInput?.closest('.field-stack')).not.toBeNull();
		expect(resetButton?.closest('.action-row')).not.toBeNull();
	});

	it('defaults invoiced month filter to the current month instead of a hardcoded value', async () => {
		vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
		await render(InvoicePage);

		await expect.element(page.getByLabelText('開立月份')).toHaveValue('2026-04');
	});

	it('filters invoices by invoiced month and created month', async () => {
		await render(InvoicePage);

		const invoicedMonthInput = page.getByLabelText('開立月份');
		const createdMonthInput = page.getByLabelText('建立月份');

		await expect.element(invoicedMonthInput).toHaveAttribute('type', 'month');
		await expect.element(createdMonthInput).toHaveAttribute('type', 'month');
		await expect.element(invoicedMonthInput).toHaveValue('2026-03');

		await createdMonthInput.fill('2026-03');
		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).toBeVisible();

		await invoicedMonthInput.fill('2026-03');
		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).toBeVisible();
	});

	it('filters invoices by paid month', async () => {
		await render(InvoicePage);

		const paidMonthInput = page.getByLabelText('付款月份');

		await expect.element(paidMonthInput).toHaveAttribute('type', 'month');
		await paidMonthInput.fill('2026-04');

		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).not.toBeInTheDocument();
	});

	it('resets all filters without changing current sort', async () => {
		await render(InvoicePage);

		await page.getByLabelText('搜尋').fill('Acme');
		await page.getByLabelText('廠商篩選').selectOptions('Acme');
		await page.getByLabelText('開立月份').fill('2026-03');
		await page.getByLabelText('付款月份').fill('2026-04');
		await page.getByLabelText('建立月份').fill('2026-03');
		await page.getByRole('button', { name: '金額排序' }).click();

		await page.getByRole('button', { name: '重設篩選' }).click();

		await expect.element(page.getByLabelText('搜尋')).toHaveValue('');
		await expect.element(page.getByLabelText('廠商篩選')).toHaveValue('全部');
		await expect.element(page.getByLabelText('開立月份')).toHaveValue('2026-03');
		await expect.element(page.getByLabelText('付款月份')).toHaveValue('');
		await expect.element(page.getByLabelText('建立月份')).toHaveValue('');
		await expect.element(page.getByRole('button', { name: '金額排序' })).toBeVisible();
	});

	it('uses a small radius on the invoice list table', async () => {
		await render(InvoicePage);

		const table = document.querySelector('.table-surface') as HTMLTableElement | null;
		expect(table).not.toBeNull();
		expect(table?.className).toContain('rounded-sm');
	});

	it('keeps the reset filters button in the parent grid end-alignment flow', async () => {
		await render(InvoicePage);

		const resetButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '重設篩選'
		) as HTMLButtonElement | undefined;

		expect(resetButton).toBeDefined();

		const actionRow = resetButton?.closest('.action-row') as HTMLDivElement | null;
		expect(actionRow?.className).toContain('action-row');
	});

	it('filters invoices by keyword', async () => {
		await render(InvoicePage);

		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).toBeVisible();
		await page.getByLabelText('搜尋').fill('Acme');

		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).not.toBeInTheDocument();
	});

	it('sorts invoices by clicking the price table header', async () => {
		await render(InvoicePage);

		await page.getByRole('button', { name: '金額排序' }).click();

		const rows = Array.from(document.querySelectorAll('tbody tr'));
		expect(rows[0]?.textContent).toContain('Beta Co');
		expect(rows[1]?.textContent).toContain('Acme');

		await page.getByRole('button', { name: '金額排序' }).click();

		const sortedRows = Array.from(document.querySelectorAll('tbody tr'));
		expect(sortedRows[0]?.textContent).toContain('Acme');
		expect(sortedRows[1]?.textContent).toContain('Beta Co');
	});

	it('renders invoiced and paid dates as yyyy-mm-dd in the list', async () => {
		await render(InvoicePage);

		const rows = Array.from(document.querySelectorAll('tbody tr'));
		expect(rows[0]?.textContent).toContain('2026-03-31');
		expect(rows[0]?.textContent).toContain('2026-04-05');
		expect(document.body.textContent).not.toContain('2026-03-20 00:00');
	});

	it('supports selecting multiple invoices and deleting them', async () => {
		deleteInvoiceMock.mockResolvedValue(undefined);
		listInvoicesMock.mockResolvedValueOnce(invoices).mockResolvedValueOnce([]);

		await render(InvoicePage);
		await expect.element(page.getByRole('button', { name: '刪除 0 筆' })).not.toBeInTheDocument();

		await page.getByLabelText('選取 inv-1').click();
		await page.getByLabelText('選取 inv-2').click();
		await page.getByRole('button', { name: '刪除 2 筆' }).click();

		expect(deleteInvoiceMock).toHaveBeenCalledTimes(2);
		expect(deleteInvoiceMock).toHaveBeenNthCalledWith(1, 'inv-1');
		expect(deleteInvoiceMock).toHaveBeenNthCalledWith(2, 'inv-2');
		await expect.element(page.getByText('已刪除 2 筆發票')).toBeVisible();
	});

	it('shows list errors when invoice loading fails', async () => {
		listInvoicesMock.mockRejectedValue(new Error('讀取失敗'));

		await render(InvoicePage);

		await expect.element(page.getByText('讀取失敗')).toBeVisible();
	});
});
