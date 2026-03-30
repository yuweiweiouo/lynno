import { page } from 'vitest/browser';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

const { createInvoiceMock } = vi.hoisted(() => ({
	createInvoiceMock: vi.fn()
}));

vi.mock('pocketbase', () => ({
	default: class PocketBase {
		collection() {
			return {
				create: createInvoiceMock
			};
		}
	}
}));

import InvoicePage from './+page.svelte';

describe('invoice create page', () => {
	it('renders the invoice form fields', async () => {
		createInvoiceMock.mockReset();
		await render(InvoicePage);

		await expect.element(page.getByRole('heading', { level: 1, name: '建立發票' })).toBeVisible();
		await expect.element(page.getByLabelText('Vendor')).toBeVisible();
		await expect.element(page.getByLabelText('Invoice Number')).toBeVisible();
		await expect.element(page.getByLabelText('Price')).toBeVisible();
		await expect.element(page.getByLabelText('Invoice Date')).toBeVisible();
		await expect.element(page.getByRole('button', { name: '建立發票' })).toBeVisible();
	});

	it('validates required fields before submit', async () => {
		createInvoiceMock.mockReset();
		await render(InvoicePage);

		await page.getByRole('button', { name: '建立發票' }).click();

		await expect.element(page.getByText('Vendor 為必填')).toBeVisible();
		await expect.element(page.getByText('Invoice Number 為必填')).toBeVisible();
		await expect.element(page.getByText('Invoice Date 為必填')).toBeVisible();
	});

	it('submits normalized invoice payload and shows success message', async () => {
		createInvoiceMock.mockReset();
		createInvoiceMock.mockResolvedValue({ id: 'abc123' });

		await render(InvoicePage);

		await page.getByLabelText('Vendor').fill('Acme');
		await page.getByLabelText('Invoice Number').fill('INV-001');
		await page.getByLabelText('Price').fill('1200');
		await page.getByLabelText('Invoice Date').fill('2026-03-31');
		await page.getByRole('button', { name: '建立發票' }).click();
		console.log('status:', await page.locator('form p').textContent());

		await expect.element(page.getByText('建立成功：abc123')).toBeVisible();

		expect(createInvoiceMock).toHaveBeenCalledWith({
			vendor: 'Acme',
			invoiceNumber: 'INV-001',
			price: 1200,
			invoicedAt: '2026-03-31'
		});
	});
});
