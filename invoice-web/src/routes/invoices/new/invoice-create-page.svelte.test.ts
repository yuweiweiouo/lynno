import { page } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import layoutCss from '../../layout.css?raw';

type VendorRecord = {
	id: string;
	name: string;
	created: string;
};

const { createInvoiceMock, listVendorsMock } = vi.hoisted(() => ({
	createInvoiceMock: vi.fn(),
	listVendorsMock: vi.fn()
}));

vi.mock('pocketbase', () => ({
	default: class PocketBase {
		collection(name: string) {
			if (name === 'invoice') {
				return {
					create: createInvoiceMock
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

import InvoiceCreatePage from './+page.svelte';

const vendors: VendorRecord[] = [
	{ id: 'vendor-1', name: 'Acme', created: '2026-03-01 10:00:00.000Z' },
	{ id: 'vendor-2', name: 'Beta Co', created: '2026-03-02 10:00:00.000Z' }
];

describe('invoice create page', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		createInvoiceMock.mockReset();
		listVendorsMock.mockReset();
		listVendorsMock.mockResolvedValue(vendors);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('renders the create page layout and list back link', async () => {
		await render(InvoiceCreatePage);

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
		await expect.element(page.getByRole('link', { name: '返回發票列表' })).toBeVisible();
		expect(page.getByRole('link', { name: '返回發票列表' }).element().getAttribute('href')).toBe('/invoices');
	});

	it('uses the shared shell and section layout hooks', async () => {
		await render(InvoiceCreatePage);

		expect(document.querySelector('.dashboard-page')).not.toBeNull();
		expect(document.querySelector('.dashboard-page-header')).not.toBeNull();
		expect(document.querySelector('.form-workspace')).not.toBeNull();
		expect(document.querySelector('.form-panel')).not.toBeNull();
		expect(document.querySelector('.form-sidebar-panel')).toBeNull();
	});

	it('uses the shared light admin theme tokens', async () => {
		await render(InvoiceCreatePage);

		expect(layoutCss).toContain('--app-bg: #f5f7fb');
		expect(layoutCss).toContain('--app-panel: #ffffff');
		expect(layoutCss).toContain('--app-accent: #1a56db');
	});

	it('disables browser autocomplete and keeps scrollbar layout stable', async () => {
		await render(InvoiceCreatePage);

		const form = document.querySelector('form') as HTMLFormElement | null;
		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;
		const invoiceNumberInput = document.getElementById('invoice-number') as HTMLInputElement | null;

		expect(form?.getAttribute('autocomplete')).toBe('off');
		expect(vendorInput?.getAttribute('autocomplete')).toBe('off');
		expect(invoiceNumberInput?.getAttribute('autocomplete')).toBe('off');
		expect(layoutCss).toContain('scrollbar-gutter: stable');
		expect(layoutCss).toContain('scrollbar-width: none');
	});

	it('uses shared field layout hooks and keeps submit actions on dedicated rows', async () => {
		await render(InvoiceCreatePage);

		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;
		const createButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '建立發票'
		) as HTMLButtonElement | undefined;
		const backLink = page.getByRole('link', { name: '返回發票列表' }).element();

		expect(vendorInput?.closest('.field-stack')).not.toBeNull();
		expect(createButton?.closest('.form-submit-row')).not.toBeNull();
		expect(backLink.closest('.dashboard-page-header')).not.toBeNull();
	});

	it('keeps the vendor menu above the card clipping boundary', async () => {
		await render(InvoiceCreatePage);

		const firstSectionCard = document.querySelector('.form-panel') as HTMLDivElement | null;
		const vendorInput = document.getElementById('vendor') as HTMLInputElement | null;

		expect(firstSectionCard?.className).not.toContain('overflow-hidden');
		vendorInput?.focus();
		await expect.element(page.getByRole('button', { name: 'Acme' })).toBeVisible();

		const menu = document.querySelector('#vendor-menu') as HTMLDivElement | null;
		expect(menu).not.toBeNull();
		expect(menu?.className).toContain('z-50');
	});

	it('renders the create page as a split form workspace', async () => {
		await render(InvoiceCreatePage);

		expect(document.querySelector('.form-workspace')).not.toBeNull();
		expect(document.querySelector('.form-sidebar-panel')).toBeNull();
		expect(document.body.textContent).not.toContain('Sidebar');
		expect(document.body.textContent).not.toContain('Create');
	});

	it('keeps the selected vendor visible when the menu interaction blurs the input', async () => {
		await render(InvoiceCreatePage);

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

	it('uses native date inputs for invoiced and paid dates', async () => {
		await render(InvoiceCreatePage);

		const dateInput = document.getElementById('invoice-date') as HTMLInputElement | null;
		const paidAtInput = document.getElementById('paid-at') as HTMLInputElement | null;

		expect(dateInput).not.toBeNull();
		expect(paidAtInput).not.toBeNull();
		await expect.element(dateInput).toHaveAttribute('type', 'date');
		await expect.element(paidAtInput).toHaveAttribute('type', 'date');
	});

	it('shows success toast, clears the form, and auto dismisses it', async () => {
		createInvoiceMock.mockResolvedValue({ id: 'abc123' });

		await render(InvoiceCreatePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-003');
		await page.getByRole('spinbutton', { name: '金額' }).fill('500');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-04-01');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-15');
		await page.getByRole('button', { name: '建立發票' }).click();

		const successToast = page.getByRole('status');
		await expect.element(successToast).toBeVisible();
		expect(document.querySelector('.app-toast-host')).not.toBeNull();
		await expect.element(page.getByText('建立成功：abc123')).toBeVisible();
		await expect.element(page.getByRole('textbox', { name: '廠商' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '發票號碼' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '開立日期' })).toHaveValue('');
		await expect.element(page.getByRole('textbox', { name: '付款日期' })).toHaveValue('');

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

		vi.advanceTimersByTime(5000);
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	});

	it('shows the mapped duplicate invoice message in an error toast', async () => {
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

		await render(InvoiceCreatePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-001');
		await page.getByRole('spinbutton', { name: '金額' }).fill('1200');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-03-31');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-05');
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByRole('alert')).toBeVisible();
		expect(document.querySelector('.app-toast-host')).not.toBeNull();
		await expect.element(page.getByText('發票重覆，請勿重複輸入')).toBeVisible();
		await expect.element(page.getByText('Failed to create record.')).not.toBeInTheDocument();
	});

	it('formats generic PocketBase field errors in the error toast', async () => {
		createInvoiceMock.mockRejectedValue({
			message: 'Failed to create record.',
			status: 400,
			data: {
				vendor: {
					message: 'Vendor is required.'
				},
				paidAt: {
					message: 'Paid date is invalid.'
				}
			}
		});

		await render(InvoiceCreatePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-003');
		await page.getByRole('spinbutton', { name: '金額' }).fill('500');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-04-01');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-15');
		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByRole('alert')).toBeVisible();
		await expect.element(page.getByText('廠商: Vendor is required. | 付款日期: Paid date is invalid.')).toBeVisible();
	});

	it('allows the user to close the toast manually', async () => {
		createInvoiceMock.mockResolvedValue({ id: 'abc123' });

		await render(InvoiceCreatePage);

		await page.getByRole('textbox', { name: '廠商' }).fill('Acme');
		await page.getByRole('button', { name: 'Acme' }).click();
		await page.getByRole('textbox', { name: '發票號碼' }).fill('INV-003');
		await page.getByRole('textbox', { name: '開立日期' }).fill('2026-04-01');
		await page.getByRole('textbox', { name: '付款日期' }).fill('2026-04-15');
		await page.getByRole('button', { name: '建立發票' }).click();

		await page.getByRole('button', { name: '關閉通知' }).click();

		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	});

	it('shows inline validation errors without submit toast when required fields are missing', async () => {
		await render(InvoiceCreatePage);

		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('廠商為必填')).toBeVisible();
		await expect.element(page.getByText('發票號碼為必填')).toBeVisible();
		await expect.element(page.getByText('開立日期為必填')).toBeVisible();
		await expect.element(page.getByText('付款日期為必填')).toBeVisible();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	});
});
