import { page } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

type VendorRecord = {
	id: string;
	name: string;
	created: string;
};

const { createVendorMock, listVendorsMock, deleteVendorMock, updateVendorMock } = vi.hoisted(() => ({
	createVendorMock: vi.fn(),
	listVendorsMock: vi.fn(),
	deleteVendorMock: vi.fn(),
	updateVendorMock: vi.fn()
}));

vi.mock('pocketbase', () => ({
	default: class PocketBase {
		collection(name: string) {
			if (name === 'vendor') {
				return {
					create: createVendorMock,
					getFullList: listVendorsMock,
					delete: deleteVendorMock,
					update: updateVendorMock
				};
			}

			return {
				create: vi.fn(),
				getFullList: vi.fn(),
				delete: vi.fn(),
				update: vi.fn()
			};
		}
	}
}));

import VendorsPage from './+page.svelte';

const vendors: VendorRecord[] = [
	{ id: 'vendor-1', name: 'Acme', created: '2026-03-01 10:00:00.000Z' },
	{ id: 'vendor-2', name: 'Beta Co', created: '2026-03-02 10:00:00.000Z' }
];

describe('vendors page', () => {
	beforeEach(() => {
		createVendorMock.mockReset();
		listVendorsMock.mockReset();
		deleteVendorMock.mockReset();
		updateVendorMock.mockReset();
		listVendorsMock.mockResolvedValue(vendors);
	});

	it('renders vendor management layout', async () => {
		await render(VendorsPage);

		await expect.element(page.getByRole('heading', { level: 1, name: '廠商管理' })).toBeVisible();
		await expect.element(page.getByRole('button', { name: '新增廠商' })).toBeVisible();
		await expect.element(page.getByText('廠商資料')).toBeVisible();
		await expect.element(page.getByText('Acme', { exact: true })).toBeVisible();
		await expect.element(page.getByRole('button', { name: '編輯 Acme' })).toBeVisible();
	});

	it('uses the shared page and list-first layout hooks', async () => {
		await render(VendorsPage);

		expect(document.querySelector('.dashboard-page')).not.toBeNull();
		expect(document.querySelector('.dashboard-page-header')).not.toBeNull();
		expect(document.querySelector('.stats-grid')).toBeNull();
		expect(document.querySelector('.quick-create-panel')).toBeNull();
		expect(document.querySelector('.inline-create-panel')).toBeNull();
		expect(document.querySelector('.dashboard-data-card')).not.toBeNull();
	});

	it('opens a compact create panel from the header action', async () => {
		await render(VendorsPage);

		await page.getByRole('button', { name: '新增廠商' }).click();

		const vendorInput = document.getElementById('vendor-name') as HTMLInputElement | null;
		const submitButton = Array.from(document.querySelectorAll('button')).find(
			(button) => button.textContent?.trim() === '建立'
		) as HTMLButtonElement | undefined;

		expect(vendorInput?.closest('.field-stack')).not.toBeNull();
		expect(submitButton?.closest('.inline-create-panel')).not.toBeNull();
		expect(document.querySelector('.table-surface')).not.toBeNull();
		expect(document.querySelector('.table-head-surface')).not.toBeNull();
	});

	it('highlights the active row while inline editing', async () => {
		await render(VendorsPage);

		await page.getByRole('button', { name: '編輯 Acme' }).click();

		expect(document.querySelector('.vendor-row-active')).not.toBeNull();
	});

	it('disables browser autocomplete on the vendor form', async () => {
		await render(VendorsPage);
		await page.getByRole('button', { name: '新增廠商' }).click();

		const form = document.querySelector('form') as HTMLFormElement | null;
		const vendorInput = document.getElementById('vendor-name') as HTMLInputElement | null;

		expect(form?.getAttribute('autocomplete')).toBe('off');
		expect(vendorInput?.getAttribute('autocomplete')).toBe('off');
	});

	it('creates a vendor and reloads the list', async () => {
		createVendorMock.mockResolvedValue({ id: 'vendor-3' });
		listVendorsMock.mockResolvedValueOnce(vendors).mockResolvedValueOnce([
			{ id: 'vendor-3', name: 'Gamma Inc', created: '2026-03-03 10:00:00.000Z' },
			...vendors
		]);

		await render(VendorsPage);

		await page.getByRole('button', { name: '新增廠商' }).click();
		await page.getByLabelText('廠商名稱').fill('Gamma Inc');
		await page.getByRole('button', { name: '建立' }).click();

		expect(createVendorMock).toHaveBeenCalledWith({ name: 'Gamma Inc' });
		await expect.element(page.getByText('廠商建立成功')).toBeVisible();
		await expect.element(page.getByText('Gamma Inc', { exact: true })).toBeVisible();
	});

	it('deletes selected vendors', async () => {
		deleteVendorMock.mockResolvedValue(undefined);
		listVendorsMock.mockResolvedValueOnce(vendors).mockResolvedValueOnce([]);

		await render(VendorsPage);

		await page.getByRole('cell', { name: 'Acme' }).click();
		await page.getByRole('cell', { name: 'Beta Co' }).click();
		await page.getByRole('button', { name: '刪除 2 筆' }).click();

		expect(deleteVendorMock).toHaveBeenCalledTimes(2);
		await expect.element(page.getByText('已刪除 2 筆廠商')).toBeVisible();
	});

	it('edits vendor name inline and reloads the list', async () => {
		updateVendorMock.mockResolvedValue({ id: 'vendor-1' });
		listVendorsMock
			.mockResolvedValueOnce(vendors)
			.mockResolvedValueOnce([
				{ id: 'vendor-1', name: 'Acme Labs', created: '2026-03-01 10:00:00.000Z' },
				vendors[1]
			]);

		await render(VendorsPage);

		await page.getByRole('button', { name: '編輯 Acme' }).click();
		await page.getByLabelText('編輯廠商名稱').fill('Acme Labs');
		await page.getByRole('button', { name: '儲存 Acme' }).click();

		expect(updateVendorMock).toHaveBeenCalledWith('vendor-1', { name: 'Acme Labs' });
		await expect.element(page.getByText('廠商名稱已更新')).toBeVisible();
		await expect.element(page.getByText('Acme Labs', { exact: true })).toBeVisible();
	});
});
