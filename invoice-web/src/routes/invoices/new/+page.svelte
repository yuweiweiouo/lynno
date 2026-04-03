<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Input, Label } from 'flowbite-svelte';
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

<div class="dashboard-page">
	<div class="dashboard-page-header">
		<div class="dashboard-page-copy">
			<h1 class="dashboard-page-title">建立發票</h1>
		</div>
		<div class="dashboard-page-actions">
			<a class="secondary-link" href="/invoices">返回發票列表</a>
		</div>
	</div>

	{#if toast}
		{#key toast.id}
			<Toast message={toast.message} onClose={dismissToast} variant={toast.variant} />
		{/key}
	{/if}

	<div class="form-workspace">
		<section class="dashboard-panel form-panel">
			<div class="panel-header">
				<div>
					<div class="panel-title">發票資料</div>
				</div>
			</div>

			<form autocomplete="off" class="space-y-4" onsubmit={handleSubmit}>
				<div class="form-grid">
					<div class="field-stack">
						<div class="field-label-row">
							<Label for="vendor">廠商</Label>
						</div>
						<div class="field-control-row relative">
							<Input autocomplete="off" bind:value={vendor} class="input-surface !w-full" id="vendor" onblur={closeVendorMenu} onfocus={openVendorMenu} oninput={updateVendor} />
							{#if isVendorMenuOpen && filteredVendorChoices.length > 0}
								<div id="vendor-menu" class="vendor-menu">
									{#each filteredVendorChoices as option}
										<button class="vendor-menu-option" onmousedown={(event) => {
											event.preventDefault();
											selectVendor(option);
										}} onclick={() => selectVendor(option)} type="button">
											{option.name}
										</button>
									{/each}
								</div>
							{/if}
						</div>
						<div class="field-helper-row">
							{#if vendorError}
								<p>{vendorError}</p>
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
								<p>{invoiceNumberError}</p>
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
								<p>{invoicedAtError}</p>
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
								<p>{paidAtError}</p>
							{/if}
						</div>
					</div>
				</div>

				<div class="form-submit-row">
					<Button class="primary-action !w-full md:!w-auto" disabled={isSubmitting} size="md" type="submit">建立發票</Button>
				</div>
			</form>
		</section>
	</div>
</div>
