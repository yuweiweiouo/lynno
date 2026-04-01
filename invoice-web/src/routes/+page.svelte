<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Card, Checkbox, Input, Label, Select, Table, TableBody, TableBodyCell, TableBodyRow, TableHead, TableHeadCell } from 'flowbite-svelte';

	type InvoicePayload = {
		vendor: string;
		vendor_id?: string;
		invoiceNumber: string;
		invoicedAt: string;
		paidAt: string;
		price?: number;
	};

	type VendorRecord = {
		id: string;
		name: string;
		created: string;
	};

	type InvoiceRecord = InvoicePayload & {
		id: string;
		created: string;
	};

	type CreateInvoice = (payload: InvoicePayload) => Promise<{ id: string }>;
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
		createInvoice?: CreateInvoice;
		listInvoices?: ListInvoices;
		deleteInvoice?: DeleteInvoice;
		listVendors?: ListVendors;
	};

	type RecordFieldError = {
		code?: string;
		message?: string;
	};

	type RecordErrorResponse = {
		message?: string;
		status?: number;
		data?: Record<string, RecordFieldError>;
		response?: {
			message?: string;
			status?: number;
			data?: Record<string, RecordFieldError>;
		};
	};

	const FIELD_LABELS: Record<string, string> = {
		vendor: '廠商',
		invoiceNumber: '發票號碼',
		price: '金額',
		invoicedAt: '開立日期',
		paidAt: '付款日期'
	};

	const pb = new PocketBase('/');

	function getCurrentYearMonth() {
		const now = new Date();
		const year = now.getFullYear();
		const month = String(now.getMonth() + 1).padStart(2, '0');

		return `${year}-${month}`;
	}

	async function defaultCreateInvoice(payload: InvoicePayload) {
		return pb.collection('invoice').create(payload);
	}

	async function defaultListInvoices() {
		return pb.collection('invoice').getFullList<InvoiceRecord>({
			sort: '-created'
		});
	}

	async function defaultDeleteInvoice(id: string) {
		await pb.collection('invoice').delete(id);
	}

	async function defaultListVendors() {
		return pb.collection('vendor').getFullList<VendorRecord>({ sort: 'name' });
	}

	let { createInvoice = defaultCreateInvoice, listInvoices = defaultListInvoices, deleteInvoice = defaultDeleteInvoice, listVendors = defaultListVendors }: Props = $props();

	let vendor = $state('');
	let vendorId = $state('');
	let isVendorMenuOpen = $state(false);
	let invoiceNumber = $state('');
	let price = $state('');
	let invoicedAt = $state('');
	let paidAt = $state('');

	let vendorError = $state('');
	let invoiceNumberError = $state('');
	let invoicedAtError = $state('');
	let paidAtError = $state('');
	let submitStatus = $state('');
	let isSubmitting = $state(false);

	let invoices = $state<InvoiceRecord[]>([]);
	let vendors = $state<VendorRecord[]>([]);
	let listError = $state('');
	let isLoadingInvoices = $state(true);
	let keyword = $state('');
	let vendorFilter = $state('全部');
	let invoicedMonth = $state(getCurrentYearMonth());
	let paidMonth = $state('');
	let createdMonth = $state('');
	let sortOption = $state<SortOption>('created-desc');
	let selectedInvoiceIds = $state<string[]>([]);

	function validateForm() {
		vendorError = vendor.trim() ? '' : '廠商為必填';
		invoiceNumberError = invoiceNumber.trim() ? '' : '發票號碼為必填';
		invoicedAtError = invoicedAt.trim() ? '' : '開立日期為必填';
		paidAtError = paidAt.trim() ? '' : '付款日期為必填';

		return !vendorError && !invoiceNumberError && !invoicedAtError && !paidAtError;
	}

	function buildPayload(): InvoicePayload {
		const payload: InvoicePayload = {
			vendor: vendor.trim(),
			invoiceNumber: invoiceNumber.trim(),
			invoicedAt,
			paidAt
		};

		if (vendorId) {
			payload.vendor_id = vendorId;
		}

		if (price.trim()) {
			payload.price = Number.parseInt(price, 10);
		}

		return payload;
	}

	function resetForm() {
		vendor = '';
		vendorId = '';
		isVendorMenuOpen = false;
		invoiceNumber = '';
		price = '';
		invoicedAt = '';
		paidAt = '';
		vendorError = '';
		invoiceNumberError = '';
		invoicedAtError = '';
		paidAtError = '';
	}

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

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		submitStatus = '';

		if (!validateForm()) {
			return;
		}

		isSubmitting = true;

		try {
			const record = await createInvoice(buildPayload());
			submitStatus = `建立成功：${record.id}`;
			invoicedMonth = getYearMonth(invoicedAt);
			resetForm();
			await loadInvoices();
		} catch (error) {
			submitStatus = formatErrorMessage(error);
		} finally {
			isSubmitting = false;
		}
	}

	function updateVendor(event: Event) {
		const nextVendor = (event.currentTarget as HTMLInputElement).value;
		const selectedVendorName = vendors.find((option) => option.id === vendorId)?.name ?? '';

		vendor = nextVendor;

		if (nextVendor !== selectedVendorName) {
			vendorId = '';
		}
	}

	function selectVendor(option: VendorRecord) {
		vendor = option.name;
		vendorId = option.id;
		isVendorMenuOpen = false;
	}

	function openVendorMenu() {
		isVendorMenuOpen = true;
	}

	function closeVendorMenu() {
		setTimeout(() => {
			isVendorMenuOpen = false;
		}, 100);
	}

	function updateInvoiceNumber(event: Event) {
		invoiceNumber = (event.currentTarget as HTMLInputElement).value;
	}

	function updatePrice(event: Event) {
		price = (event.currentTarget as HTMLInputElement).value;
	}

	function updateInvoicedAt(event: Event) {
		invoicedAt = (event.currentTarget as HTMLInputElement).value;
	}

	function updatePaidAt(event: Event) {
		paidAt = (event.currentTarget as HTMLInputElement).value;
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

	function getYearMonth(value: string) {
		return value.slice(0, 7);
	}

	function formatErrorMessage(error: unknown) {
		if (error && typeof error === 'object') {
			const recordError = error as RecordErrorResponse;
			const responseData =
				recordError.response?.data ??
				(recordError.data && 'invoiceNumber' in recordError.data ? recordError.data : undefined) ??
				recordError.data;
			const responseMessage = recordError.response?.message;

			if (responseData?.invoiceNumber?.code === 'validation_not_unique') {
				return '發票重覆，請勿重複輸入';
			}

			const fieldEntries = Object.entries(responseData ?? {}).filter(([, value]) => value?.message);

			if (fieldEntries.length > 0) {
				return fieldEntries.map(([field, value]) => `${FIELD_LABELS[field] ?? field}: ${value.message}`).join(' | ');
			}

			if (typeof responseMessage === 'string' && responseMessage.trim()) {
				return responseMessage;
			}

			if (typeof recordError.message === 'string' && recordError.message.trim()) {
				return recordError.message;
			}
		}

		if (error instanceof Error && error.message.trim()) {
			return error.message;
		}

		return '操作失敗';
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
		submitStatus = '';

		try {
			for (const id of selectedInvoiceIds) {
				await deleteInvoice(id);
			}

			submitStatus = `已刪除 ${selectedInvoiceIds.length} 筆發票`;
			selectedInvoiceIds = [];
			await loadInvoices();
		} catch (error) {
			submitStatus = formatErrorMessage(error);
			isLoadingInvoices = false;
		}
	}

	const vendorOptions = $derived(['全部', ...vendors.map((option) => option.name)]);

	const filteredVendorChoices = $derived(
		vendors.filter((option) => (option.name ?? '').toLowerCase().includes(vendor.trim().toLowerCase()))
	);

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

	function formatCreatedAt(value: string) {
		return value.replace('T', ' ').slice(0, 16);
	}

	function formatDateOnly(value?: string) {
		return value ? value.slice(0, 10) : '-';
	}

	loadInvoices();
	loadVendors();
</script>

<svelte:head>
	<title>建立發票</title>
</svelte:head>


<div class="page-stack">
		<Card size="xl" class="section-card">
			<div class="section-card-header">
				<h1>
					<div class="section-title">建立發票</div>
				</h1>
			</div>
			<div class="section-card-body">
				<form autocomplete="off" class="space-y-4" onsubmit={handleSubmit}>
					<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
						<div class="field-stack">
							<div class="field-label-row">
								<Label for="vendor">廠商</Label>
							</div>
							<div class="field-control-row relative">
								<Input autocomplete="off" bind:value={vendor} class="input-surface !w-full" id="vendor" onblur={closeVendorMenu} onfocus={openVendorMenu} oninput={updateVendor} />
								{#if isVendorMenuOpen && filteredVendorChoices.length > 0}
									<div id="vendor-menu" class="absolute left-0 top-[calc(100%+0.5rem)] z-50 max-h-48 w-full overflow-y-auto rounded-sm border p-2 shadow-lg" style={`border-color: var(--app-border); background: rgba(255,255,255,0.98); box-shadow: var(--app-shadow);`}>
										{#each filteredVendorChoices as option}
											<button class="block w-full rounded-xl px-3 py-2 text-left text-sm transition-colors" style={`color: var(--app-text);`} onmousedown={(event) => {
												event.preventDefault();
												selectVendor(option);
											}} onclick={() => selectVendor(option)} onmouseover={(event) => {
												(event.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(143, 211, 255, 0.16)';
											}} onfocus={(event) => {
												(event.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(143, 211, 255, 0.16)';
											}} onmouseout={(event) => {
												(event.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent';
											}} onblur={(event) => {
												(event.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent';
											}} type="button">
												{option.name}
											</button>
										{/each}
									</div>
								{/if}
							</div>
							<div class="field-helper-row">
								{#if vendorError}
									<p class="text-sm text-red-600">{vendorError}</p>
								{/if}
							</div>
						</div>

						<div class="field-stack">
							<div class="field-label-row">
								<Label for="invoice-number">發票號碼</Label>
							</div>
							<div class="field-control-row">
								<Input autocomplete="off" class="input-surface !w-full" id="invoice-number" value={invoiceNumber} oninput={updateInvoiceNumber} />
							</div>
							<div class="field-helper-row">
								{#if invoiceNumberError}
									<p class="text-sm text-red-600">{invoiceNumberError}</p>
								{/if}
							</div>
						</div>

						<div class="field-stack">
							<div class="field-label-row">
								<Label for="price">金額</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="price" value={price} oninput={updatePrice} inputmode="numeric" type="number" />
							</div>
							<div class="field-helper-row"></div>
						</div>

						<div class="field-stack">
							<div class="field-label-row">
								<Label for="invoice-date">開立日期</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="invoice-date" value={invoicedAt} oninput={updateInvoicedAt} type="date" />
							</div>
							<div class="field-helper-row">
								{#if invoicedAtError}
									<p class="text-sm text-red-600">{invoicedAtError}</p>
								{/if}
							</div>
						</div>

						<div class="field-stack">
							<div class="field-label-row">
								<Label for="paid-at">付款日期</Label>
							</div>
							<div class="field-control-row">
								<Input class="input-surface !w-full" id="paid-at" value={paidAt} oninput={updatePaidAt} type="date" />
							</div>
							<div class="field-helper-row">
								{#if paidAtError}
									<p class="text-sm text-red-600">{paidAtError}</p>
								{/if}
							</div>
						</div>
					</div>

					<div class="action-row">
						<Button class="primary-action !w-full rounded-full md:!w-auto" disabled={isSubmitting} pill size="md" type="submit">建立發票</Button>
					</div>

					{#if submitStatus}
						<p class="status-message">{submitStatus}</p>
					{/if}
				</form>
			</div>
		</Card>

		<Card size="xl" class="section-card">
			<div class="section-card-header">
				<h2>
					<div class="section-title-secondary">發票列表</div>
				</h2>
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
							<Select
								id="vendor-filter"
								class="select-surface !w-full"
								onchange={updateVendorFilter}
								placeholder=""
								value={vendorFilter}
							>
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
