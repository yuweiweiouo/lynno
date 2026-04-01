import { page } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

type InvoiceRecord = {
	id: string;
	vendor: string;
	vendor_id?: string;
	invoiceNumber: string;
	price?: number;
	invoicedAt: string;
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
		created: '2026-03-11 10:00:00.000Z'
	},
	{
		id: 'inv-2',
		vendor: 'Acme',
		vendor_id: 'vendor-1',
		invoiceNumber: 'INV-001',
		price: 1200,
		invoicedAt: '2026-03-31',
		created: '2026-03-31 10:00:00.000Z'
	}
];

const vendors: VendorRecord[] = [
	{ id: 'vendor-1', name: 'Acme', created: '2026-03-01 10:00:00.000Z' },
	{ id: 'vendor-2', name: 'Beta Co', created: '2026-03-02 10:00:00.000Z' }
];

describe('invoice page', () => {
	beforeEach(() => {
		createInvoiceMock.mockReset();
		listInvoicesMock.mockReset();
		deleteInvoiceMock.mockReset();
		listVendorsMock.mockReset();
		listInvoicesMock.mockResolvedValue(invoices);
		listVendorsMock.mockResolvedValue(vendors);
	});

	it('renders create form and invoice list on the same page', async () => {
		await render(InvoicePage);

		await expect.element(page.getByRole('heading', { level: 1, name: '建立發票' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '廠商' })).toBeVisible();
		await page.getByRole('textbox', { name: '廠商' }).click();
		await expect.element(page.getByRole('button', { name: 'Acme' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '發票號碼' })).toBeVisible();
		await expect.element(page.getByRole('spinbutton', { name: '金額' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '開立日期' })).toBeVisible();
		await expect.element(page.getByRole('heading', { level: 2, name: '發票列表' })).toBeVisible();
		expect(document.body.textContent).not.toContain('資料會直接寫入本機 PocketBase 的發票資料表。');
		expect(document.body.textContent).not.toContain('檢視已建立的發票，並使用搜尋、篩選與排序快速找到資料。');

		const headers = Array.from(document.querySelectorAll('thead th')).map((header) => header.textContent?.trim());
		expect(headers[0]).toBe('');
		expect(headers[1]).toBe('廠商');
		expect(headers[2]).toBe('發票號碼');
		expect(headers[3]?.startsWith('金額')).toBe(true);
		expect(headers[4]?.startsWith('開立日期')).toBe(true);
		expect(headers[5]?.startsWith('建立時間')).toBe(true);
	});

	it('uses a native date input for invoiced date', async () => {
		await render(InvoicePage);

		const dateInput = page.getByRole('textbox', { name: '開立日期' });
		await expect.element(dateInput).toHaveAttribute('type', 'date');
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

	it('resets all filters without changing current sort', async () => {
		await render(InvoicePage);

		await page.getByLabelText('搜尋').fill('Acme');
		await page.getByLabelText('廠商篩選').selectOptions('Acme');
		await page.getByLabelText('開立月份').fill('2026-03');
		await page.getByLabelText('建立月份').fill('2026-03');
		await page.getByRole('button', { name: '金額排序' }).click();

		await page.getByRole('button', { name: '重設篩選' }).click();

		await expect.element(page.getByLabelText('搜尋')).toHaveValue('');
		await expect.element(page.getByLabelText('廠商篩選')).toHaveValue('全部');
		await expect.element(page.getByLabelText('開立月份')).toHaveValue('2026-03');
		await expect.element(page.getByLabelText('建立月份')).toHaveValue('');
		await expect.element(page.getByRole('button', { name: '金額排序' })).toBeVisible();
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
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('建立成功：abc123')).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'INV-003' })).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '廠商' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '發票號碼' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '開立日期' })).toHaveValue('');
		await expect.element(page.getByLabelText('開立月份')).toHaveValue('2026-04');

		const priceInput = document.getElementById('price') as HTMLInputElement | null;
		expect(priceInput?.value ?? '').toBe('');

		expect(createInvoiceMock).toHaveBeenCalledWith({
			vendor: 'Acme',
			vendor_id: 'vendor-1',
			invoiceNumber: 'INV-003',
			price: 500,
			invoicedAt: '2026-04-01'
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
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('發票號碼: Value must be unique.')).toBeVisible();
	});
});
