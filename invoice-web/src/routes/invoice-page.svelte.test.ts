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

import InvoicePage from './invoices/+page.svelte';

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

		await expect.element(page.getByRole('heading', { level: 1, name: '發票管理' })).toBeVisible();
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

	it('does not render leftover english marketing labels', async () => {
		await render(InvoicePage);

		expect(document.body.textContent).not.toContain('Finance Dashboard');
		expect(document.body.textContent).not.toContain('Invoice Workspace');
		expect(document.body.textContent).not.toContain('Filters');
		expect(document.body.textContent).not.toContain('Results');
	});

	it('uses the dashboard page and stacked workspace hooks', async () => {
		await render(InvoicePage);

		expect(document.querySelector('.dashboard-page')).not.toBeNull();
		expect(document.querySelector('.stats-grid')).toBeNull();
		expect(document.querySelector('.dashboard-stack')).not.toBeNull();
		expect(document.querySelector('.dashboard-panel')).not.toBeNull();
		expect(document.querySelector('.dashboard-table-card')).not.toBeNull();
		expect(document.querySelector('.table-surface')).not.toBeNull();
	});

	it('uses the shared light admin theme tokens', async () => {
		await render(InvoicePage);

		expect(layoutCss).toContain('--app-bg: #f5f7fb');
		expect(layoutCss).toContain('--app-panel: #ffffff');
		expect(layoutCss).toContain('--app-accent: #1a56db');
	});

	it('disables browser autocomplete and keeps scrollbar layout stable', async () => {
		await render(InvoicePage);

		const keywordInput = document.getElementById('keyword') as HTMLInputElement | null;

		expect(keywordInput?.getAttribute('autocomplete')).toBe('off');
		expect(layoutCss).toContain('scrollbar-gutter: stable');
		expect(layoutCss).toContain('scrollbar-width: none');
	});

	it('defines dashboard shell hooks in shared CSS', async () => {
		await render(InvoicePage);

		expect(layoutCss).toContain('.dashboard-sidebar');
		expect(layoutCss).toContain('.dashboard-topbar');
		expect(layoutCss).toContain('.dashboard-mobile-toggle');
	});

	it('uses dashboard filter bar hooks for filter controls', async () => {
		await render(InvoicePage);

		const searchInput = document.getElementById('keyword') as HTMLInputElement | null;
		const resetButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '重設篩選'
		) as HTMLButtonElement | undefined;

		expect(searchInput?.closest('.field-stack')).not.toBeNull();
		expect(searchInput?.closest('.dashboard-filter-bar')).not.toBeNull();
		expect(resetButton?.closest('.dashboard-panel-actions')).not.toBeNull();
	});

	it('renders the invoice page with horizontal filters above the table', async () => {
		await render(InvoicePage);

		expect(document.querySelector('.dashboard-stack')).not.toBeNull();
		expect(document.querySelector('.dashboard-filter-bar')?.textContent).toContain('篩選條件');
		expect(document.querySelector('.dashboard-table-card')?.textContent).toContain('發票清單');
	});

	it('defaults invoiced month from filter to the current month instead of a hardcoded value', async () => {
		vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
		await render(InvoicePage);

		await expect.element(page.getByLabelText('開立從')).toHaveValue('2026-04');
		await expect.element(page.getByLabelText('開立到')).toHaveValue('');
	});

	it('filters invoices by invoiced and created month ranges', async () => {
		await render(InvoicePage);

		const invoicedFromInput = page.getByLabelText('開立從');
		const invoicedToInput = page.getByLabelText('開立到');
		const createdFromInput = page.getByLabelText('建立從');
		const createdToInput = page.getByLabelText('建立到');

		await expect.element(invoicedFromInput).toHaveAttribute('type', 'month');
		await expect.element(invoicedToInput).toHaveAttribute('type', 'month');
		await expect.element(createdFromInput).toHaveAttribute('type', 'month');
		await expect.element(createdToInput).toHaveAttribute('type', 'month');
		await expect.element(invoicedFromInput).toHaveValue('2026-03');

		await createdFromInput.fill('2026-03');
		await createdToInput.fill('2026-03');
		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).toBeVisible();

		await invoicedFromInput.fill('2026-03');
		await invoicedToInput.fill('2026-03');
		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).toBeVisible();
	});

	it('filters invoices by paid month range', async () => {
		await render(InvoicePage);

		const paidFromInput = page.getByLabelText('付款從');
		const paidToInput = page.getByLabelText('付款到');

		await expect.element(paidFromInput).toHaveAttribute('type', 'month');
		await expect.element(paidToInput).toHaveAttribute('type', 'month');
		await paidFromInput.fill('2026-04');
		await paidToInput.fill('2026-04');

		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).not.toBeInTheDocument();
	});

	it('resets all filters without changing current sort', async () => {
		await render(InvoicePage);

		await page.getByLabelText('搜尋').fill('Acme');
		await page.getByLabelText('廠商篩選').selectOptions('Acme');
		await page.getByLabelText('開立從').fill('2026-03');
		await page.getByLabelText('開立到').fill('2026-03');
		await page.getByLabelText('付款從').fill('2026-04');
		await page.getByLabelText('付款到').fill('2026-04');
		await page.getByLabelText('建立從').fill('2026-03');
		await page.getByLabelText('建立到').fill('2026-03');
		await page.getByRole('button', { name: '金額排序' }).click();

		await page.getByRole('button', { name: '重設篩選' }).click();

		await expect.element(page.getByLabelText('搜尋')).toHaveValue('');
		await expect.element(page.getByLabelText('廠商篩選')).toHaveValue('全部');
		await expect.element(page.getByLabelText('開立從')).toHaveValue('2026-03');
		await expect.element(page.getByLabelText('開立到')).toHaveValue('');
		await expect.element(page.getByLabelText('付款從')).toHaveValue('');
		await expect.element(page.getByLabelText('付款到')).toHaveValue('');
		await expect.element(page.getByLabelText('建立從')).toHaveValue('');
		await expect.element(page.getByLabelText('建立到')).toHaveValue('');
		await expect.element(page.getByRole('button', { name: '金額排序' })).toBeVisible();
	});

	it('wraps the invoice table in a dashboard table shell', async () => {
		await render(InvoicePage);

		expect(document.querySelector('.dashboard-table-shell')).not.toBeNull();
	});

	it('keeps the reset filters button in the filter panel action row', async () => {
		await render(InvoicePage);

		const resetButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '重設篩選'
		) as HTMLButtonElement | undefined;

		expect(resetButton).toBeDefined();

		const actionRow = resetButton?.closest('.filter-panel-actions') as HTMLDivElement | null;
		expect(actionRow?.className).toContain('dashboard-panel-actions');
	});

	it('filters invoices by keyword', async () => {
		await render(InvoicePage);

		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).toBeVisible();
		await page.getByLabelText('搜尋').fill('Acme');

		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Beta Co' })).not.toBeInTheDocument();
	});

	it('prefers the current vendor master name over the stored invoice snapshot', async () => {
		listVendorsMock.mockResolvedValue([
			{ id: 'vendor-1', name: 'Acme Corporation', created: '2026-03-01 10:00:00.000Z' },
			{ id: 'vendor-2', name: 'Beta Co', created: '2026-03-02 10:00:00.000Z' }
		]);

		await render(InvoicePage);

		await expect.element(page.getByRole('cell', { name: 'Acme Corporation' })).toBeVisible();
		await expect.element(page.getByText('Acme', { exact: true })).not.toBeInTheDocument();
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

		await page.getByRole('cell', { name: 'Beta Co' }).click();
		await page.getByRole('cell', { name: 'Acme' }).click();
		expect(document.querySelector('.selection-bar')).not.toBeNull();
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
