<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Card, Input, Label } from 'flowbite-svelte';
	import Toast from '$lib/components/Toast.svelte';
	import { buildInvoicePayload, resetInvoiceForm, validateInvoiceForm } from '$lib/invoices/create-form';
	import { formatErrorMessage, type InvoicePayload, type VendorRecord } from '$lib/invoices/shared';

	type CreateInvoice = (payload: InvoicePayload) => Promise<{ id: string }>;
	type ListVendors = () => Promise<VendorRecord[]>;
	type ToastState = { id: number; message: string; variant: 'success' | 'error' } | null;

	type Props = {
		createInvoice?: CreateInvoice;
		listVendors?: ListVendors;
	};

	const pb = new PocketBase('/');

	async function defaultCreateInvoice(payload: InvoicePayload) {
		return pb.collection('invoice').create(payload);
	}

	async function defaultListVendors() {
		return pb.collection('vendor').getFullList<VendorRecord>({ sort: 'name' });
	}

	let { createInvoice = defaultCreateInvoice, listVendors = defaultListVendors }: Props = $props();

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
	let isSubmitting = $state(false);
	let vendors = $state<VendorRecord[]>([]);
	let toast = $state<ToastState>(null);

	function dismissToast() {
		toast = null;
	}

	function showToast(message: string, variant: 'success' | 'error') {
		toast = { id: Date.now(), message, variant };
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
		dismissToast();

		const formState = {
			vendor,
			vendorId,
			invoiceNumber,
			price,
			invoicedAt,
			paidAt,
			vendorError,
			invoiceNumberError,
			invoicedAtError,
			paidAtError,
			isVendorMenuOpen
		};

		if (!validateInvoiceForm(formState)) {
			vendorError = formState.vendorError;
			invoiceNumberError = formState.invoiceNumberError;
			invoicedAtError = formState.invoicedAtError;
			paidAtError = formState.paidAtError;
			return;
		}

		isSubmitting = true;

		try {
			const record = await createInvoice(buildInvoicePayload(formState));
			showToast(`建立成功：${record.id}`, 'success');
			resetInvoiceForm(formState);
			vendor = formState.vendor;
			vendorId = formState.vendorId;
			isVendorMenuOpen = formState.isVendorMenuOpen;
			invoiceNumber = formState.invoiceNumber;
			price = formState.price;
			invoicedAt = formState.invoicedAt;
			paidAt = formState.paidAt;
			vendorError = formState.vendorError;
			invoiceNumberError = formState.invoiceNumberError;
			invoicedAtError = formState.invoicedAtError;
			paidAtError = formState.paidAtError;
		} catch (error) {
			showToast(formatErrorMessage(error), 'error');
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

	const filteredVendorChoices = $derived(
		vendors.filter((option) => (option.name ?? '').toLowerCase().includes(vendor.trim().toLowerCase()))
	);

	loadVendors();
</script>

<svelte:head>
	<title>建立發票</title>
</svelte:head>

<div class="page-stack">
	{#if toast}
		{#key toast.id}
			<Toast message={toast.message} onClose={dismissToast} variant={toast.variant} />
		{/key}
	{/if}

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

				<div class="action-row">
					<a class="secondary-link" href="/">返回發票列表</a>
				</div>
			</form>
		</div>
	</Card>
</div>
