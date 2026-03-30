<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button } from '$lib/components/ui/button';
	import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';

	type InvoicePayload = {
		vendor: string;
		invoiceNumber: string;
		invoicedAt: string;
		price?: number;
	};

	type CreateInvoice = (payload: InvoicePayload) => Promise<{ id: string }>;

	type Props = {
		createInvoice?: CreateInvoice;
	};

	const pb = new PocketBase('/');

	async function defaultCreateInvoice(payload: InvoicePayload) {
		return pb.collection('invoice').create(payload);
	}

	const props = $props<Props>();

	let vendor = $state('');
	let invoiceNumber = $state('');
	let price = $state('');
	let invoicedAt = $state('');

	let vendorError = $state('');
	let invoiceNumberError = $state('');
	let invoicedAtError = $state('');
	let submitStatus = $state('');
	let isSubmitting = $state(false);

	function validateForm() {
		vendorError = vendor.trim() ? '' : 'Vendor 為必填';
		invoiceNumberError = invoiceNumber.trim() ? '' : 'Invoice Number 為必填';
		invoicedAtError = invoicedAt.trim() ? '' : 'Invoice Date 為必填';

		return !vendorError && !invoiceNumberError && !invoicedAtError;
	}

	function buildPayload(): InvoicePayload {
		const payload: InvoicePayload = {
			vendor: vendor.trim(),
			invoiceNumber: invoiceNumber.trim(),
			invoicedAt
		};

		if (price.trim()) {
			payload.price = Number.parseInt(price, 10);
		}

		return payload;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		submitStatus = '';

		if (!validateForm()) {
			return;
		}

		isSubmitting = true;

		try {
			const record = await (props.createInvoice ?? defaultCreateInvoice)(buildPayload());
			submitStatus = `建立成功：${record.id}`;
		} catch (error) {
			submitStatus = error instanceof Error ? error.message : '建立失敗';
		} finally {
			isSubmitting = false;
		}
	}
</script>

<svelte:head>
	<title>建立發票</title>
</svelte:head>

<div class="bg-muted/30 flex min-h-screen items-center justify-center px-4 py-10">
	<Card class="w-full max-w-2xl border-border/60 shadow-sm">
		<CardHeader class="space-y-2">
			<h1>
				<CardTitle class="text-3xl font-semibold tracking-tight">建立發票</CardTitle>
			</h1>
			<CardDescription>資料會直接寫入本機 PocketBase 的 `invoice` collection。</CardDescription>
		</CardHeader>
		<CardContent>
			<form class="space-y-6" onsubmit={handleSubmit}>
				<div class="grid gap-5 md:grid-cols-2">
					<div class="space-y-2 md:col-span-2">
						<Label for="vendor">Vendor</Label>
						<Input id="vendor" bind:value={vendor} placeholder="Acme Corp." />
						{#if vendorError}
							<p class="text-sm text-red-600">{vendorError}</p>
						{/if}
					</div>

					<div class="space-y-2">
						<Label for="invoice-number">Invoice Number</Label>
						<Input id="invoice-number" bind:value={invoiceNumber} placeholder="INV-001" />
						{#if invoiceNumberError}
							<p class="text-sm text-red-600">{invoiceNumberError}</p>
						{/if}
					</div>

					<div class="space-y-2">
						<Label for="price">Price</Label>
						<Input id="price" bind:value={price} inputmode="numeric" placeholder="1200" type="number" />
					</div>

					<div class="space-y-2 md:col-span-2">
						<Label for="invoice-date">Invoice Date</Label>
						<Input id="invoice-date" bind:value={invoicedAt} placeholder="2026-03-31" />
						{#if invoicedAtError}
							<p class="text-sm text-red-600">{invoicedAtError}</p>
						{/if}
					</div>
				</div>

				<div class="flex flex-col gap-3 border-t pt-4">
					<Button class="w-full md:w-auto" disabled={isSubmitting} type="submit">建立發票</Button>

					{#if submitStatus}
						<p class="text-sm text-muted-foreground">{submitStatus}</p>
					{/if}
				</div>
			</form>
		</CardContent>
	</Card>
</div>
