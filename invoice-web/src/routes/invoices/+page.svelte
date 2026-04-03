<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Checkbox, Input, Label, Select, Table, TableBody, TableBodyCell, TableBodyRow, TableHead, TableHeadCell } from 'flowbite-svelte';
	import { formatCreatedAt, formatDateOnly, formatErrorMessage, getCurrentYearMonth, getYearMonth, resolveInvoiceVendorName, type InvoiceRecord, type VendorRecord } from '$lib/invoices/shared';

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
	let invoicedMonthFrom = $state(getCurrentYearMonth());
	let invoicedMonthTo = $state('');
	let paidMonthFrom = $state('');
	let paidMonthTo = $state('');
	let createdMonthFrom = $state('');
	let createdMonthTo = $state('');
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

	function updateInvoicedMonthFrom(event: Event) {
		invoicedMonthFrom = (event.currentTarget as HTMLInputElement).value;
	}

	function updateInvoicedMonthTo(event: Event) {
		invoicedMonthTo = (event.currentTarget as HTMLInputElement).value;
	}

	function updatePaidMonthFrom(event: Event) {
		paidMonthFrom = (event.currentTarget as HTMLInputElement).value;
	}

	function updatePaidMonthTo(event: Event) {
		paidMonthTo = (event.currentTarget as HTMLInputElement).value;
	}

	function updateCreatedMonthFrom(event: Event) {
		createdMonthFrom = (event.currentTarget as HTMLInputElement).value;
	}

	function updateCreatedMonthTo(event: Event) {
		createdMonthTo = (event.currentTarget as HTMLInputElement).value;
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
		invoicedMonthFrom = getCurrentYearMonth();
		invoicedMonthTo = '';
		paidMonthFrom = '';
		paidMonthTo = '';
		createdMonthFrom = '';
		createdMonthTo = '';
	}

	function toggleInvoiceSelection(id: string, checked: boolean) {
		selectedInvoiceIds = checked ? [...selectedInvoiceIds, id] : selectedInvoiceIds.filter((selectedId) => selectedId !== id);
	}

	function handleInvoiceRowClick(event: MouseEvent, id: string) {
		const target = event.target as HTMLElement | null;

		if (target?.closest('button, a, input, select, textarea, label')) {
			return;
		}

		toggleInvoiceSelection(id, !selectedInvoiceIds.includes(id));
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

	function resolveVendorName(invoice: InvoiceRecord) {
		return resolveInvoiceVendorName(invoice, vendors);
	}

	function formatCurrency(value: number) {
		return new Intl.NumberFormat('zh-TW').format(value);
	}

	function monthInRange(value: string, from: string, to: string) {
		if (from && value < from) {
			return false;
		}

		if (to && value > to) {
			return false;
		}

		return true;
	}

	const vendorOptions = $derived(['全部', ...vendors.map((option) => option.name)]);

	const filteredInvoices = $derived.by(() => {
		const normalizedKeyword = keyword.trim().toLowerCase();
		const result = invoices.filter((invoice) => {
			const invoiceVendorName = resolveVendorName(invoice);
			const matchesKeyword =
				!normalizedKeyword ||
				invoiceVendorName.toLowerCase().includes(normalizedKeyword) ||
				invoice.invoiceNumber.toLowerCase().includes(normalizedKeyword);

			const matchesVendor = vendorFilter === '全部' || invoiceVendorName === vendorFilter;
			const matchesInvoicedMonth = monthInRange(getYearMonth(invoice.invoicedAt), invoicedMonthFrom, invoicedMonthTo);
			const matchesPaidMonth = monthInRange(getYearMonth(invoice.paidAt), paidMonthFrom, paidMonthTo);
			const matchesCreatedMonth = monthInRange(getYearMonth(invoice.created), createdMonthFrom, createdMonthTo);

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
	<title>發票管理</title>
</svelte:head>

<div class="dashboard-page">
	<div class="dashboard-page-header">
		<div class="dashboard-page-copy">
			<h1 class="dashboard-page-title">發票管理</h1>
		</div>
		<div class="dashboard-page-actions">
			<a class="primary-link" href="/invoices/new">新增發票</a>
		</div>
	</div>

	{#if listStatus}
		<p class="status-message">{listStatus}</p>
	{/if}

	<div class="dashboard-stack">
		<section class="dashboard-panel dashboard-filter-bar">
			<div class="panel-header">
				<div class="panel-title">篩選條件</div>
			</div>

			<div class="filter-grid invoice-filter-grid">
				<div class="field-stack">
					<div class="field-label-row">
						<Label for="keyword">搜尋</Label>
					</div>
					<div class="field-control-row">
						<Input autocomplete="off" class="input-surface !w-full" id="keyword" value={keyword} oninput={updateKeyword} />
					</div>
					<div class="field-helper-row"></div>
				</div>

				<div class="field-stack invoice-filter-vendor">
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

				<div class="month-range-group">
					<div class="month-range-title">開立</div>
					<div class="month-range-fields">
						<div class="field-stack month-range-field">
							<div class="field-label-row">
								<Label for="invoiced-month-from">開立從</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="invoiced-month-from" type="month" value={invoicedMonthFrom} oninput={updateInvoicedMonthFrom} />
							</div>
							<div class="field-helper-row"></div>
						</div>

						<div class="field-stack month-range-field">
							<div class="field-label-row">
								<Label for="invoiced-month-to">開立到</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="invoiced-month-to" type="month" value={invoicedMonthTo} oninput={updateInvoicedMonthTo} />
							</div>
							<div class="field-helper-row"></div>
						</div>
					</div>
				</div>

				<div class="month-range-group">
					<div class="month-range-title">付款</div>
					<div class="month-range-fields">
						<div class="field-stack month-range-field">
							<div class="field-label-row">
								<Label for="paid-month-from">付款從</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="paid-month-from" type="month" value={paidMonthFrom} oninput={updatePaidMonthFrom} />
							</div>
							<div class="field-helper-row"></div>
						</div>

						<div class="field-stack month-range-field">
							<div class="field-label-row">
								<Label for="paid-month-to">付款到</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="paid-month-to" type="month" value={paidMonthTo} oninput={updatePaidMonthTo} />
							</div>
							<div class="field-helper-row"></div>
						</div>
					</div>
				</div>

				<div class="month-range-group">
					<div class="month-range-title">建立</div>
					<div class="month-range-fields">
						<div class="field-stack month-range-field">
							<div class="field-label-row">
								<Label for="created-month-from">建立從</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="created-month-from" type="month" value={createdMonthFrom} oninput={updateCreatedMonthFrom} />
							</div>
							<div class="field-helper-row"></div>
						</div>

						<div class="field-stack month-range-field">
							<div class="field-label-row">
								<Label for="created-month-to">建立到</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="created-month-to" type="month" value={createdMonthTo} oninput={updateCreatedMonthTo} />
							</div>
							<div class="field-helper-row"></div>
						</div>
					</div>
				</div>
			</div>

			<div class="dashboard-panel-actions filter-panel-actions">
				<Button class="secondary-action !w-full md:!w-auto" color="light" size="md" onclick={resetFilters} type="button">
					重設篩選
				</Button>
			</div>
		</section>

		<section class="dashboard-panel dashboard-table-card result-panel">
			<div class="panel-header">
				<div class="panel-title">發票清單</div>
			</div>

			{#if selectedInvoiceIds.length > 0}
				<div class="selection-bar">
					<div class="list-summary">已選取 {selectedInvoiceIds.length} 筆資料</div>
					<Button class="danger-action" color="red" size="md" onclick={deleteSelectedInvoices} type="button">
						刪除 {selectedInvoiceIds.length} 筆
					</Button>
				</div>
			{/if}

			<div class="dashboard-toolbar">
				<div class="dashboard-toolbar-group">
					<div class="list-summary">共 {filteredInvoices.length} 筆結果</div>
				</div>
			</div>

			{#if isLoadingInvoices}
				<p class="section-note">讀取發票中...</p>
			{:else if listError}
				<p class="status-message status-message-error">{listError}</p>
			{:else if filteredInvoices.length === 0}
				<p class="section-note">目前沒有符合條件的發票資料。</p>
			{:else}
				<div class="dashboard-table-shell table-shell">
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
								<TableBodyRow class={`table-row-surface table-row-selectable ${selectedInvoiceIds.includes(invoice.id) ? 'vendor-row-active' : ''}`} onclick={(event) => handleInvoiceRowClick(event, invoice.id)}>
									<TableBodyCell>
										<Checkbox aria-label={`選取 ${invoice.id}`} checked={selectedInvoiceIds.includes(invoice.id)} class="checkbox-accent" onchange={(event) => toggleInvoiceSelection(invoice.id, (event.currentTarget as HTMLInputElement).checked)} />
									</TableBodyCell>
									<TableBodyCell>{resolveVendorName(invoice) || '-'}</TableBodyCell>
									<TableBodyCell>{invoice.invoiceNumber}</TableBodyCell>
									<TableBodyCell>{invoice.price ? formatCurrency(invoice.price) : '-'}</TableBodyCell>
									<TableBodyCell>{formatDateOnly(invoice.invoicedAt)}</TableBodyCell>
									<TableBodyCell>{formatDateOnly(invoice.paidAt)}</TableBodyCell>
									<TableBodyCell>{formatCreatedAt(invoice.created)}</TableBodyCell>
								</TableBodyRow>
							{/each}
						</TableBody>
					</Table>
				</div>
			{/if}
		</section>
	</div>
</div>
