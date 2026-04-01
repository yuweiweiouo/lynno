<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Card, Checkbox, Input, Label, Select, Table, TableBody, TableBodyCell, TableBodyRow, TableHead, TableHeadCell } from 'flowbite-svelte';

	type InvoicePayload = {
		vendor: string;
		vendor_id?: string;
		invoiceNumber: string;
		invoicedAt: string;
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
	};

	const FIELD_LABELS: Record<string, string> = {
		vendor: '廠商',
		invoiceNumber: '發票號碼',
		price: '金額',
		invoicedAt: '開立日期'
	};

	const pb = new PocketBase('/');
	const DEFAULT_INVOICED_MONTH = '2026-03';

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
	let vendorSearch = $state('');
	let isVendorMenuOpen = $state(false);
	let invoiceNumber = $state('');
	let price = $state('');
	let invoicedAt = $state('');

	let vendorError = $state('');
	let invoiceNumberError = $state('');
	let invoicedAtError = $state('');
	let submitStatus = $state('');
	let isSubmitting = $state(false);

	let invoices = $state<InvoiceRecord[]>([]);
	let vendors = $state<VendorRecord[]>([]);
	let listError = $state('');
	let isLoadingInvoices = $state(true);
	let keyword = $state('');
	let vendorFilter = $state('全部');
	let invoicedMonth = $state(DEFAULT_INVOICED_MONTH);
	let createdMonth = $state('');
	let sortOption = $state<SortOption>('created-desc');
	let selectedInvoiceIds = $state<string[]>([]);

	function validateForm() {
		vendorError = vendor.trim() ? '' : '廠商為必填';
		invoiceNumberError = invoiceNumber.trim() ? '' : '發票號碼為必填';
		invoicedAtError = invoicedAt.trim() ? '' : '開立日期為必填';

		return !vendorError && !invoiceNumberError && !invoicedAtError;
	}

	function buildPayload(): InvoicePayload {
		const payload: InvoicePayload = {
			vendor: vendor.trim(),
			invoiceNumber: invoiceNumber.trim(),
			invoicedAt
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
		vendorSearch = '';
		isVendorMenuOpen = false;
		invoiceNumber = '';
		price = '';
		invoicedAt = '';
		vendorError = '';
		invoiceNumberError = '';
		invoicedAtError = '';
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
		vendorSearch = (event.currentTarget as HTMLInputElement).value;
	}

	function selectVendor(option: VendorRecord) {
		vendor = option.name;
		vendorId = option.id;
		vendorSearch = option.name;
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

	function updateKeyword(event: Event) {
		keyword = (event.currentTarget as HTMLInputElement).value;
	}

	function updateVendorFilter(event: Event) {
		vendorFilter = (event.currentTarget as HTMLSelectElement).value;
	}

	function updateInvoicedMonth(event: Event) {
		invoicedMonth = (event.currentTarget as HTMLInputElement).value;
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
			const fieldEntries = Object.entries(recordError.data ?? {}).filter(([, value]) => value?.message);

			if (fieldEntries.length > 0) {
				return fieldEntries.map(([field, value]) => `${FIELD_LABELS[field] ?? field}: ${value.message}`).join(' | ');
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
		invoicedMonth = DEFAULT_INVOICED_MONTH;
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
		vendors.filter((option) => (option.name ?? '').toLowerCase().includes(vendorSearch.trim().toLowerCase()))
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
			const matchesCreatedMonth = !createdMonth || getYearMonth(invoice.created) === createdMonth;

			return matchesKeyword && matchesVendor && matchesInvoicedMonth && matchesCreatedMonth;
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

	loadInvoices();
	loadVendors();
</script>

<svelte:head>
	<title>建立發票</title>
</svelte:head>

<div class="min-h-screen bg-[#fffaf4] px-4 py-8 text-slate-700 md:px-6 md:py-10">
	<div class="mx-auto flex w-full max-w-7xl flex-col gap-6">
		<Card size="xl" class="!max-w-none w-full border-[#f3e6d8] bg-[#fffdf9] shadow-[0_16px_40px_rgba(212,178,146,0.12)]">
			<div class="space-y-2 px-6 pt-6">
				<h1>
					<div class="text-3xl font-semibold tracking-tight text-[#6f4e37]">建立發票</div>
				</h1>
				<div class="text-[#9a7b65]"></div>
			</div>
			<div class="px-6 pb-6 pt-2">
				<form class="space-y-4" onsubmit={handleSubmit}>
					<div class="grid gap-4 xl:grid-cols-[minmax(12rem,1.4fr)_minmax(10rem,1fr)_minmax(8rem,0.8fr)_minmax(10rem,1fr)_auto] xl:items-start">
						<div class="grid min-w-0 grid-rows-[20px_auto_minmax(20px,auto)] gap-2">
							<div class="flex h-5 items-center">
								<Label for="vendor">廠商</Label>
							</div>
							<div class="relative">
								<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="vendor" onblur={closeVendorMenu} onfocus={openVendorMenu} value={vendorSearch} oninput={updateVendor} />
								{#if isVendorMenuOpen && filteredVendorChoices.length > 0}
									<div class="absolute left-0 top-[calc(100%+0.5rem)] z-20 max-h-48 w-full overflow-y-auto rounded-2xl border border-[#f0dfcf] bg-white p-2 shadow-lg">
										{#each filteredVendorChoices as option}
											<button class="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#6f4e37] hover:bg-[#fff7ef]" onclick={() => selectVendor(option)} type="button">
												{option.name}
											</button>
										{/each}
									</div>
								{/if}
							</div>
							<div class="pt-1">
								{#if vendorError}
									<p class="text-sm text-red-600">{vendorError}</p>
								{/if}
							</div>
						</div>

						<div class="grid min-w-0 grid-rows-[20px_42px_minmax(20px,auto)] gap-2">
							<div class="flex h-5 items-center">
								<Label for="invoice-number">發票號碼</Label>
							</div>
							<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="invoice-number" value={invoiceNumber} oninput={updateInvoiceNumber} />
							<div class="pt-1">
								{#if invoiceNumberError}
									<p class="text-sm text-red-600">{invoiceNumberError}</p>
								{/if}
							</div>
						</div>

						<div class="grid min-w-0 grid-rows-[20px_42px_minmax(20px,auto)] gap-2">
							<div class="flex h-5 items-center">
								<Label for="price">金額</Label>
							</div>
							<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="price" value={price} oninput={updatePrice} inputmode="numeric" type="number" />
							<div class="pt-1"></div>
						</div>

						<div class="grid min-w-0 grid-rows-[20px_42px_minmax(20px,auto)] gap-2">
							<div class="flex h-5 items-center">
								<Label for="invoice-date">開立日期</Label>
							</div>
							<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="invoice-date" value={invoicedAt} oninput={updateInvoicedAt} type="date" />
							<div class="pt-1">
								{#if invoicedAtError}
									<p class="text-sm text-red-600">{invoicedAtError}</p>
								{/if}
							</div>
						</div>

						<div class="grid min-w-0 grid-rows-[20px_42px_minmax(20px,auto)] gap-2 xl:self-start">
							<div aria-hidden="true" class="flex h-5 items-center text-sm leading-none font-medium text-transparent select-none">建立發票</div>
							<div class="flex h-[42px] items-stretch">
								<Button class="!h-full !w-full rounded-full !bg-[#f4b183] !text-[#5f3b23] shadow-none hover:!bg-[#eea470] xl:!w-auto" disabled={isSubmitting} pill size="md" type="submit">建立發票</Button>
							</div>
							<div class="pt-1"></div>
						</div>
					</div>

					{#if submitStatus}
						<p class="border-t border-[#f3e6d8] pt-4 text-sm text-[#8a6b55]">{submitStatus}</p>
					{/if}
				</form>
			</div>
		</Card>

		<Card size="xl" class="!max-w-none w-full border-[#f3e6d8] bg-[#fffdf9] shadow-[0_16px_40px_rgba(212,178,146,0.12)]">
			<div class="space-y-2 px-6 pt-6">
				<h2>
					<div class="text-2xl font-semibold tracking-tight text-[#6f4e37]">發票列表</div>
				</h2>
				<div class="text-[#9a7b65]"></div>
			</div>
			<div class="space-y-4 px-6 pb-6 pt-2">
				<div class="grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(14rem,1.6fr)_220px_180px_180px_auto] xl:items-end">
					<div class="space-y-2 xl:min-w-0">
						<Label for="keyword">搜尋</Label>
						<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="keyword" value={keyword} oninput={updateKeyword} />
					</div>

					<div class="space-y-2">
						<Label for="vendor-filter">廠商篩選</Label>
						<Select
							id="vendor-filter"
							class="!w-full border-[#eddcc9] bg-[#fffaf5]"
							onchange={updateVendorFilter}
							placeholder=""
							value={vendorFilter}
						>
							{#each vendorOptions as option}
								<option value={option}>{option}</option>
							{/each}
						</Select>
					</div>

					<div class="space-y-2">
						<Label for="invoiced-month">開立月份</Label>
						<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="invoiced-month" type="month" value={invoicedMonth} oninput={updateInvoicedMonth} />
					</div>

					<div class="space-y-2">
						<Label for="created-month">建立月份</Label>
						<Input class="!w-full border-[#eddcc9] bg-[#fffaf5] shadow-none" id="created-month" type="month" value={createdMonth} oninput={updateCreatedMonth} />
					</div>

					<div class="space-y-2 xl:self-end">
						<Button class="!w-full rounded-full border border-[#e7d2bd] bg-white !text-[#8c6d57] shadow-none hover:bg-[#fff7ef] xl:!w-auto" color="light" pill size="md" onclick={resetFilters} type="button">
							重設篩選
						</Button>
					</div>
				</div>

					<div class="flex items-center justify-between gap-4">
						<div class="text-sm text-[#a0826c]">共 {filteredInvoices.length} 筆資料</div>
						{#if selectedInvoiceIds.length > 0}
							<Button class="rounded-full shadow-none" color="red" pill size="md" onclick={deleteSelectedInvoices} type="button">
								刪除 {selectedInvoiceIds.length} 筆
							</Button>
						{/if}
					</div>

				{#if isLoadingInvoices}
					<p class="text-sm text-[#a0826c]">讀取發票中...</p>
				{:else if listError}
					<p class="text-sm text-red-600">{listError}</p>
				{:else if filteredInvoices.length === 0}
					<p class="text-sm text-[#a0826c]">目前沒有符合條件的發票資料。</p>
				{:else}
					<Table class="overflow-hidden rounded-2xl border border-[#f0dfcf] bg-[#fffaf5]" striped hoverable>
						<TableHead class="bg-[#f9efe3] text-left text-[#7b5c47]">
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
								<button aria-label="開立日期排序" class="inline-flex items-center gap-1" type="button" onclick={() => toggleSort('date-desc')}>
									<span>開立日期</span>
									<span aria-hidden="true">{dateSortDirection === 'asc' ? '↑' : dateSortDirection === 'desc' ? '↓' : '↕'}</span>
								</button>
							</TableHeadCell>
							<TableHeadCell>
								<button aria-label="建立時間排序" class="inline-flex items-center gap-1" type="button" onclick={() => toggleSort('created-desc')}>
									<span>建立時間</span>
									<span aria-hidden="true">{createdSortDirection === 'asc' ? '↑' : createdSortDirection === 'desc' ? '↓' : '↕'}</span>
								</button>
							</TableHeadCell>
						</TableHead>
						<TableBody>
							{#each filteredInvoices as invoice}
								<TableBodyRow class="bg-[#fffdf9]">
									<TableBodyCell>
										<Checkbox aria-label={`選取 ${invoice.id}`} checked={selectedInvoiceIds.includes(invoice.id)} class="text-[#d98853] focus:ring-[#f4b183]" onchange={(event) => toggleInvoiceSelection(invoice.id, (event.currentTarget as HTMLInputElement).checked)} />
									</TableBodyCell>
								<TableBodyCell>{invoice.vendor || vendors.find((option) => option.id === invoice.vendor_id)?.name || '-'}</TableBodyCell>
									<TableBodyCell>{invoice.invoiceNumber}</TableBodyCell>
									<TableBodyCell>{invoice.price ?? '-'}</TableBodyCell>
									<TableBodyCell>{invoice.invoicedAt}</TableBodyCell>
									<TableBodyCell>{formatCreatedAt(invoice.created)}</TableBodyCell>
								</TableBodyRow>
							{/each}
						</TableBody>
					</Table>
				{/if}
			</div>
		</Card>
	</div>
</div>
