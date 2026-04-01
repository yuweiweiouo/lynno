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

const { createInvoiceMock, listInvoicesMock, deleteInvoiceMock, listVendorsMock } = vi.hoisted(() => ({
	createInvoiceMock: vi.fn(),
	listInvoicesMock: vi.fn(),
	deleteInvoiceMock: vi.fn(),
	listVendorsMock: vi.fn()
}));

vi.mock('pocketbase', () => ({
	default: class PocketBase {
		collection(name: string) {
			if (name === 'invoice') {
				return {
					create: createInvoiceMock,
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

describe('invoice page', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-18T10:00:00.000Z'));
		createInvoiceMock.mockReset();
		listInvoicesMock.mockReset();
		deleteInvoiceMock.mockReset();
		listVendorsMock.mockReset();
		listInvoicesMock.mockResolvedValue(invoices);
		listVendorsMock.mockResolvedValue(vendors);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('renders create form and invoice list on the same page', async () => {
		await render(InvoicePage);
		const invoicedAtInput = document.getElementById('invoice-date') as HTMLInputElement | null;
		const paidAtInput = document.getElementById('paid-at') as HTMLInputElement | null;

		await expect.element(page.getByRole('heading', { level: 1, name: '建立發票' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '廠商' })).toBeVisible();
		await page.getByRole('textbox', { name: '廠商' }).click();
		await expect.element(page.getByRole('button', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '發票號碼' })).toBeVisible();
		await expect.element(page.getByRole('spinbutton', { name: '金額' })).toBeVisible();
		expect(invoicedAtInput).not.toBeNull();
		expect(paidAtInput).not.toBeNull();
		await expect.element(page.getByRole('heading', { level: 2, name: '發票列表' })).toBeVisible();
		expect(document.body.textContent).not.toContain('資料會直接寫入本機 PocketBase 的發票資料表。');
		expect(document.body.textContent).not.toContain('檢視已建立的發票，並使用搜尋、篩選與排序快速找到資料。');

		const headers = Array.from(document.querySelectorAll('thead th')).map((header) => header.textContent?.trim());
		expect(headers[0]).toBe('');
		expect(headers[1]).toBe('廠商');
		expect(headers[2]).toBe('發票號碼');
		expect(headers[3]?.startsWith('金額')).toBe(true);
		expect(headers[4]?.startsWith('開立日期')).toBe(true);
		expect(headers[5]?.startsWith('付款日期')).toBe(true);
		expect(headers[6]?.startsWith('建立時間')).toBe(true);
	});

	it('uses the shared shell and section layout hooks', async () => {
		await render(InvoicePage);

		expect(document.querySelector('.page-stack')).not.toBeNull();
		expect(document.querySelectorAll('.section-card')).toHaveLength(2);
		expect(document.querySelectorAll('.section-card-header')).toHaveLength(2);
		expect(document.querySelectorAll('.section-card-body')).toHaveLength(2);
	});

	it('uses the shared sky blue theme tokens', async () => {
		await render(InvoicePage);

		expect(layoutCss).toContain('--app-primary: #8fd3ff');
		expect(layoutCss).toContain('--app-primary-strong: #6dbdf2');
	});

	it('disables browser autocomplete and keeps scrollbar layout stable', async () => {
		await render(InvoicePage);

		const form = document.querySelector('form') as HTMLFormElement | null;
		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;
		const invoiceNumberInput = document.getElementById('invoice-number') as HTMLInputElement | null;
		const keywordInput = document.getElementById('keyword') as HTMLInputElement | null;

		expect(form?.getAttribute('autocomplete')).toBe('off');
		expect(vendorInput?.getAttribute('autocomplete')).toBe('off');
		expect(invoiceNumberInput?.getAttribute('autocomplete')).toBe('off');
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

	it('uses shared field layout hooks for create and filter controls', async () => {
		await render(InvoicePage);

		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;
		const searchInput = document.getElementById('keyword') as HTMLInputElement | null;
		const createButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '建立發票'
		) as HTMLButtonElement | undefined;
		const resetButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '重設篩選'
		) as HTMLButtonElement | undefined;

		expect(vendorInput?.closest('.field-stack')).not.toBeNull();
		expect(searchInput?.closest('.field-stack')).not.toBeNull();
		expect(createButton?.closest('.action-row')).not.toBeNull();
		expect(resetButton?.closest('.action-row')).not.toBeNull();
	});

	it('keeps the vendor menu above the card clipping boundary', async () => {
		await render(InvoicePage);

		const firstSectionCard = document.querySelector('.section-card') as HTMLDivElement | null;
		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;

		expect(firstSectionCard?.className).not.toContain('overflow-hidden');
		vendorInput?.focus();
		await expect.element(page.getByRole('button', { name: 'Acme' })).toBeVisible();

		const menu = document.querySelector('#vendor-menu') as HTMLDivElement | null;
		expect(menu).not.toBeNull();
		expect(menu?.className).toContain('z-50');
	});

	it('places the create submit action on its own row', async () => {
		await render(InvoicePage);

		const createButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '建立發票'
		) as HTMLButtonElement | undefined;

		expect(createButton).toBeDefined();
		expect(createButton?.closest('.action-row')).not.toBeNull();
	});

	it('places the reset filters action on its own row', async () => {
		await render(InvoicePage);

		const resetButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '重設篩選'
		) as HTMLButtonElement | undefined;

		expect(resetButton).toBeDefined();
		expect(resetButton?.closest('.action-row')).not.toBeNull();
	});

	it('keeps the selected vendor visible when the menu interaction blurs the input', async () => {
		await render(InvoicePage);

		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;
		expect(vendorInput).not.toBeNull();

		vendorInput?.focus();
		await expect.element(page.getByRole('button', { name: 'Acme' })).toBeVisible();

		const vendorOption = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === 'Acme'
		) as HTMLButtonElement | undefined;

		expect(vendorOption).toBeDefined();
		vendorOption?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
		vendorInput?.dispatchEvent(new FocusEvent('blur'));

		await expect.element(page.getByRole('textbox', { name: '廠商' })).toHaveValue('Acme');
	});

	it('uses a native date input for invoiced date', async () => {
		await render(InvoicePage);

		const dateInput = document.getElementById('invoice-date') as HTMLInputElement | null;
		const paidAtInput = document.getElementById('paid-at') as HTMLInputElement | null;
		expect(dateInput).not.toBeNull();
		expect(paidAtInput).not.toBeNull();
		await expect.element(dateInput).toHaveAttribute('type', 'date');
		await expect.element(paidAtInput).toHaveAttribute('type', 'date');
	});

	it('defaults invoiced month filter to the current month instead of a hardcoded value', async () => {
		vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
		await render(InvoicePage);

		await expect.element(page.getByLabelText('開立月份')).toHaveValue('2026-04');
	});

	it('filters invoices by invoiced month and created month', async () => {
		await render(InvoicePage);

		expect(document.getElementById('date-from')).toBeNull();
		expect(document.getElementById('date-to')).toBeNull();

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

		expect(document.getElementById('sort')).toBeNull();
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

	it('submits normalized invoice payload, shows success message, and refreshes list', async () => {
		createInvoiceMock.mockResolvedValue({ id: 'abc123' });
		listInvoicesMock.mockResolvedValueOnce(invoices).mockResolvedValueOnce([
			{
				id: 'abc123',
				vendor: 'Acme',
				invoiceNumber: 'INV-003',
				price: 500,
				invoicedAt: '2026-04-01',
				paidAt: '2026-04-15',
				created: '2026-04-01 09:00:00.000Z'
			},
			...invoices
		]);

		await render(InvoicePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-003');
		await page.getByRole('spinbutton', { name: '金額' }).fill('500');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-04-01');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-15');
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('建立成功：abc123')).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'INV-003' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '廠商' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '發票號碼' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '開立日期' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '付款日期' })).toHaveValue('');
		await expect.element(page.getByLabelText('開立月份')).toHaveValue('2026-04');

		const priceInput = document.getElementById('price') as HTMLInputElement | null;
		expect(priceInput?.value ?? '').toBe('');

		expect(createInvoiceMock).toHaveBeenCalledWith({
			vendor: 'Acme',
			vendor_id: 'vendor-1',
			invoiceNumber: 'INV-003',
			price: 500,
			invoicedAt: '2026-04-01',
			paidAt: '2026-04-15'
		});
		expect(listInvoicesMock).toHaveBeenCalledTimes(2);
	});

	it('shows the actual error reason when create fails', async () => {
		createInvoiceMock.mockRejectedValue({
			message: 'Failed to create record.',
			status: 400,
			data: {
				invoiceNumber: {
					code: 'validation_not_unique',
					message: 'Value must be unique.'
				}
			}
		});

		await render(InvoicePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-001');
		await page.getByRole('spinbutton', { name: '金額' }).fill('1200');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-03-31');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-05');
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('發票重覆，請勿重複輸入')).toBeVisible();
	});

	it('shows the mapped duplicate invoice message for PocketBase ClientResponseError shape', async () => {
		createInvoiceMock.mockRejectedValue({
			message: 'Failed to create record.',
			status: 400,
			response: {
				message: 'Failed to create record.',
				status: 400,
				data: {
					invoiceNumber: {
						code: 'validation_not_unique',
						message: 'Value must be unique.'
					}
				}
			}
		});

		await render(InvoicePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-001');
		await page.getByRole('spinbutton', { name: '金額' }).fill('1200');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-03-31');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-05');
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('發票重覆，請勿重複輸入')).toBeVisible();
		await expect.element(page.getByText('Failed to create record.')).not.toBeInTheDocument();
	});
});
