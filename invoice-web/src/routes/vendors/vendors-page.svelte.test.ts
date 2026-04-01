import { page } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

type VendorRecord = {
	id: string;
	name: string;
	created: string;
};

const { createVendorMock, listVendorsMock, deleteVendorMock } = vi.hoisted(() => ({
	createVendorMock: vi.fn(),
	listVendorsMock: vi.fn(),
	deleteVendorMock: vi.fn()
}));

vi.mock('pocketbase', () => ({
	default: class PocketBase {
		collection(name: string) {
			if (name === 'vendor') {
				return {
					create: createVendorMock,
					getFullList: listVendorsMock,
					delete: deleteVendorMock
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
		listVendorsMock.mockResolvedValue(vendors);
	});

	it('renders vendor management layout', async () => {
		await render(VendorsPage);

		await expect.element(page.getByRole('heading', { level: 1, name: '廠商管理' })).toBeVisible();
		await expect.element(page.getByLabelText('廠商名稱')).toBeVisible();
		await expect.element(page.getByRole('button', { name: '新增廠商' })).toBeVisible();
		await expect.element(page.getByRole('heading', { level: 2, name: '廠商列表' })).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Acme' })).toBeVisible();
	});

	it('creates a vendor and reloads the list', async () => {
		createVendorMock.mockResolvedValue({ id: 'vendor-3' });
		listVendorsMock.mockResolvedValueOnce(vendors).mockResolvedValueOnce([
			{ id: 'vendor-3', name: 'Gamma Inc', created: '2026-03-03 10:00:00.000Z' },
			...vendors
		]);

		await render(VendorsPage);

		await page.getByLabelText('廠商名稱').fill('Gamma Inc');
		await page.getByRole('button', { name: '新增廠商' }).click();

		expect(createVendorMock).toHaveBeenCalledWith({ name: 'Gamma Inc' });
		await expect.element(page.getByText('廠商建立成功')).toBeVisible();
		await expect.element(page.getByRole('cell', { name: 'Gamma Inc' })).toBeVisible();
	});

	it('deletes selected vendors', async () => {
		deleteVendorMock.mockResolvedValue(undefined);
		listVendorsMock.mockResolvedValueOnce(vendors).mockResolvedValueOnce([]);

		await render(VendorsPage);

		await page.getByLabelText('選取 vendor-1').click();
		await page.getByLabelText('選取 vendor-2').click();
		await page.getByRole('button', { name: '刪除 2 筆' }).click();

		expect(deleteVendorMock).toHaveBeenCalledTimes(2);
		await expect.element(page.getByText('已刪除 2 筆廠商')).toBeVisible();
	});
});
