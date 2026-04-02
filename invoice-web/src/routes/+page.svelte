<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Card, Checkbox, Input, Label, Select, Table, TableBody, TableBodyCell, TableBodyRow, TableHead, TableHeadCell } from 'flowbite-svelte';
	import { formatCreatedAt, formatDateOnly, formatErrorMessage, getCurrentYearMonth, getYearMonth, type InvoiceRecord, type VendorRecord } from '$lib/invoices/shared';

	type ListInvoices = () => Promise<InvoiceRecord[]>;
	type DeleteInvoice = (id: string) => Promise<void>;
	type ListVendors = () => Promise<VendorRecord[]>;
	type SortOption =
		| 'created-desc'
		| 'created-asc'
		| 'price-desc'
		| 'price-asc'
		| 'date-desc'
		| 'date-asc';

	type Props = {
		listInvoices?: ListInvoices;
		deleteInvoice?: DeleteInvoice;
		listVendors?: ListVendors;
	};

	const pb = new PocketBase('/');

	async function defaultListInvoices() {
		return pb.collection('invoice').getFullList<InvoiceRecord>({ sort: '-created' });
	}

	async function defaultDeleteInvoice(id: string) {
		await pb.collection('invoice').delete(id);
	}

	async function defaultListVendors() {
		return pb.collection('vendor').getFullList<VendorRecord>({ sort: 'name' });
	}

	let { listInvoices = defaultListInvoices, deleteInvoice = defaultDeleteInvoice, listVendors = defaultListVendors }: Props = $props();

	let invoices = $state<InvoiceRecord[]>([]);
	let vendors = $state<VendorRecord[]>([]);
	let listError = $state('');
	let listStatus = $state('');
	let isLoadingInvoices = $state(true);
	let keyword = $state('');
	let vendorFilter = $state('全部');
	let invoicedMonth = $state(getCurrentYearMonth());
	let paidMonth = $state('');
	let createdMonth = $state('');
	let sortOption = $state<SortOption>('created-desc');
	let selectedInvoiceIds = $state<string[]>([]);

	async function loadInvoices() {
		isLoadingInvoices = true;
		listError = '';

		try {
			invoices = await listInvoices();
		} catch (error) {
			listError = error instanceof Error ? error.message : '讀取發票失敗';
		} finally {
			isLoadingInvoices = false;
		}
	}

	async function loadVendors() {
		try {
			vendors = await listVendors();
		} catch {
			vendors = [];
		}
	}

	function updateKeyword(event: Event) {
		keyword = (event.currentTarget as HTMLInputElement).value;
	}

	function updateVendorFilter(event: Event) {
		vendorFilter = (event.currentTarget as HTMLSelectElement).value;
	}

	function updateInvoicedMonth(event: Event) {
		invoicedMonth = (event.currentTarget as HTMLInputElement).value;
	}

	function updatePaidMonth(event: Event) {
		paidMonth = (event.currentTarget as HTMLInputElement).value;
	}

	function updateCreatedMonth(event: Event) {
		createdMonth = (event.currentTarget as HTMLInputElement).value;
	}

	function compareDateString(left: string, right: string) {
		return new Date(left).getTime() - new Date(right).getTime();
	}

	function toggleSort(option: SortOption) {
		const base = option.replace(/-(asc|desc)$/, '');

		if (sortOption.startsWith(base)) {
			sortOption = sortOption.endsWith('asc') ? (`${base}-desc` as SortOption) : (`${base}-asc` as SortOption);
			return;
		}

		sortOption = `${base}-asc` as SortOption;
	}

	function getSortDirection(option: SortOption) {
		if (sortOption.startsWith(option.replace(/-(asc|desc)$/, ''))) {
			return sortOption.endsWith('asc') ? 'asc' : 'desc';
		}

		return null;
	}

	function resetFilters() {
		keyword = '';
		vendorFilter = '全部';
		invoicedMonth = getCurrentYearMonth();
		paidMonth = '';
		createdMonth = '';
	}

	function toggleInvoiceSelection(id: string, checked: boolean) {
		selectedInvoiceIds = checked ? [...selectedInvoiceIds, id] : selectedInvoiceIds.filter((selectedId) => selectedId !== id);
	}

	async function deleteSelectedInvoices() {
		if (selectedInvoiceIds.length === 0) {
			return;
		}

		isLoadingInvoices = true;
		listStatus = '';

		try {
			for (const id of selectedInvoiceIds) {
				await deleteInvoice(id);
			}

			listStatus = `已刪除 ${selectedInvoiceIds.length} 筆發票`;
			selectedInvoiceIds = [];
			await loadInvoices();
		} catch (error) {
			listStatus = formatErrorMessage(error);
			isLoadingInvoices = false;
		}
	}

	const vendorOptions = $derived(['全部', ...vendors.map((option) => option.name)]);

	const filteredInvoices = $derived.by(() => {
		const normalizedKeyword = keyword.trim().toLowerCase();
		const result = invoices.filter((invoice) => {
			const matchesKeyword =
				!normalizedKeyword ||
				invoice.vendor.toLowerCase().includes(normalizedKeyword) ||
				invoice.invoiceNumber.toLowerCase().includes(normalizedKeyword);

			const invoiceVendorName = invoice.vendor || vendors.find((option) => option.id === invoice.vendor_id)?.name || '';
			const matchesVendor = vendorFilter === '全部' || invoiceVendorName === vendorFilter;
			const matchesInvoicedMonth = !invoicedMonth || getYearMonth(invoice.invoicedAt) === invoicedMonth;
			const matchesPaidMonth = !paidMonth || getYearMonth(invoice.paidAt) === paidMonth;
			const matchesCreatedMonth = !createdMonth || getYearMonth(invoice.created) === createdMonth;

			return matchesKeyword && matchesVendor && matchesInvoicedMonth && matchesPaidMonth && matchesCreatedMonth;
		});

		return result.sort((left, right) => {
			switch (sortOption) {
				case 'created-asc':
					return compareDateString(left.created, right.created);
				case 'price-desc':
					return (right.price ?? 0) - (left.price ?? 0);
				case 'price-asc':
					return (left.price ?? 0) - (right.price ?? 0);
				case 'date-desc':
					return right.invoicedAt.localeCompare(left.invoicedAt);
				case 'date-asc':
					return left.invoicedAt.localeCompare(right.invoicedAt);
				case 'created-desc':
				default:
					return compareDateString(right.created, left.created);
			}
		});
	});

	const dateSortDirection = $derived(getSortDirection('date-desc'));
	const priceSortDirection = $derived(getSortDirection('price-desc'));
	const createdSortDirection = $derived(getSortDirection('created-desc'));

	loadInvoices();
	loadVendors();
</script>

<svelte:head>
	<title>發票列表</title>
</svelte:head>

<div class="page-stack">
	<Card size="xl" class="section-card">
		<div class="section-card-header section-header-with-actions">
			<div>
				<h1>
					<div class="section-title">發票列表</div>
				</h1>
			</div>
			<a class="primary-link" href="/invoices/new">新增發票</a>
		</div>
		<div class="section-card-body">
			<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
				<div class="field-stack xl:min-w-0">
					<div class="field-label-row">
						<Label for="keyword">搜尋</Label>
					</div>
					<div class="field-control-row">
						<Input autocomplete="off" class="input-surface !w-full" id="keyword" value={keyword} oninput={updateKeyword} />
					</div>
					<div class="field-helper-row"></div>
				</div>

				<div class="field-stack">
					<div class="field-label-row">
						<Label for="vendor-filter">廠商篩選</Label>
					</div>
					<div class="field-control-row">
						<Select id="vendor-filter" class="select-surface !w-full" onchange={updateVendorFilter} placeholder="" value={vendorFilter}>
							{#each vendorOptions as option}
								<option value={option}>{option}</option>
							{/each}
						</Select>
					</div>
					<div class="field-helper-row"></div>
				</div>

				<div class="field-stack">
					<div class="field-label-row">
						<Label for="invoiced-month">開立月份</Label>
					</div>
					<div class="field-control-row">
						<Input class="input-surface !w-full" id="invoiced-month" type="month" value={invoicedMonth} oninput={updateInvoicedMonth} />
					</div>
					<div class="field-helper-row"></div>
				</div>

				<div class="field-stack">
					<div class="field-label-row">
						<Label for="created-month">建立月份</Label>
					</div>
					<div class="field-control-row">
						<Input class="input-surface !w-full" id="created-month" type="month" value={createdMonth} oninput={updateCreatedMonth} />
					</div>
					<div class="field-helper-row"></div>
				</div>

				<div class="field-stack">
					<div class="field-label-row">
						<Label for="paid-month">付款月份</Label>
					</div>
					<div class="field-control-row">
						<Input class="input-surface !w-full" id="paid-month" type="month" value={paidMonth} oninput={updatePaidMonth} />
					</div>
					<div class="field-helper-row"></div>
				</div>
			</div>

			<div class="action-row">
				<Button class="secondary-action !w-full rounded-full md:!w-auto" color="light" pill size="md" onclick={resetFilters} type="button">
					重設篩選
				</Button>
			</div>

			{#if listStatus}
				<p class="status-message">{listStatus}</p>
			{/if}

			<div class="list-toolbar">
				<div class="list-summary">共 {filteredInvoices.length} 筆資料</div>
				{#if selectedInvoiceIds.length > 0}
					<Button class="danger-action rounded-full" color="red" pill size="md" onclick={deleteSelectedInvoices} type="button">
						刪除 {selectedInvoiceIds.length} 筆
					</Button>
				{/if}
			</div>

			{#if isLoadingInvoices}
				<p class="section-note">讀取發票中...</p>
			{:else if listError}
				<p class="text-sm text-red-600">{listError}</p>
			{:else if filteredInvoices.length === 0}
				<p class="section-note">目前沒有符合條件的發票資料。</p>
			{:else}
				<Table class="table-surface overflow-hidden rounded-sm border" striped hoverable>
					<TableHead class="table-head-surface text-left">
						<TableHeadCell></TableHeadCell>
						<TableHeadCell>廠商</TableHeadCell>
						<TableHeadCell>發票號碼</TableHeadCell>
						<TableHeadCell>
							<button aria-label="金額排序" class="inline-flex items-center gap-1" type="button" onclick={() => toggleSort('price-desc')}>
								<span>金額</span>
								<span aria-hidden="true">{priceSortDirection === 'asc' ? '↑' : priceSortDirection === 'desc' ? '↓' : '↕'}</span>
							</button>
						</TableHeadCell>
						<TableHeadCell>
							<button aria-label="依開立日期排序" class="inline-flex items-center gap-1" type="button" onclick={() => toggleSort('date-desc')}>
								<span>開立日期</span>
								<span aria-hidden="true">{dateSortDirection === 'asc' ? '↑' : dateSortDirection === 'desc' ? '↓' : '↕'}</span>
							</button>
						</TableHeadCell>
						<TableHeadCell>付款日期</TableHeadCell>
						<TableHeadCell>
							<button aria-label="依建立時間排序" class="inline-flex items-center gap-1" type="button" onclick={() => toggleSort('created-desc')}>
								<span>建立時間</span>
								<span aria-hidden="true">{createdSortDirection === 'asc' ? '↑' : createdSortDirection === 'desc' ? '↓' : '↕'}</span>
							</button>
						</TableHeadCell>
					</TableHead>
					<TableBody>
						{#each filteredInvoices as invoice}
							<TableBodyRow class="table-row-surface">
								<TableBodyCell>
									<Checkbox aria-label={`選取 ${invoice.id}`} checked={selectedInvoiceIds.includes(invoice.id)} class="checkbox-accent" onchange={(event) => toggleInvoiceSelection(invoice.id, (event.currentTarget as HTMLInputElement).checked)} />
								</TableBodyCell>
								<TableBodyCell>{invoice.vendor || vendors.find((option) => option.id === invoice.vendor_id)?.name || '-'}</TableBodyCell>
								<TableBodyCell>{invoice.invoiceNumber}</TableBodyCell>
								<TableBodyCell>{invoice.price ?? '-'}</TableBodyCell>
								<TableBodyCell>{formatDateOnly(invoice.invoicedAt)}</TableBodyCell>
								<TableBodyCell>{formatDateOnly(invoice.paidAt)}</TableBodyCell>
								<TableBodyCell>{formatCreatedAt(invoice.created)}</TableBodyCell>
							</TableBodyRow>
						{/each}
					</TableBody>
				</Table>
			{/if}
		</div>
	</Card>
</div>
