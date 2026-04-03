<script lang="ts">
	import PocketBase from 'pocketbase';
	import { getCurrentYearMonth, getYearMonth, type InvoiceRecord, type VendorRecord } from '$lib/invoices/shared';

	type ListInvoices = () => Promise<InvoiceRecord[]>;
	type ListVendors = () => Promise<VendorRecord[]>;

	type Props = {
		listInvoices?: ListInvoices;
		listVendors?: ListVendors;
	};

	const pb = new PocketBase('/');

	async function defaultListInvoices() {
		return pb.collection('invoice').getFullList<InvoiceRecord>({ sort: '-created' });
	}

	async function defaultListVendors() {
		return pb.collection('vendor').getFullList<VendorRecord>({ sort: 'name' });
	}

	let { listInvoices = defaultListInvoices, listVendors = defaultListVendors }: Props = $props();

	let invoices = $state<InvoiceRecord[]>([]);
	let vendors = $state<VendorRecord[]>([]);
	let isLoading = $state(true);
	let dashboardStatus = $state('');

	async function loadDashboard() {
		isLoading = true;
		dashboardStatus = '';

		const [invoiceResult, vendorResult] = await Promise.allSettled([listInvoices(), listVendors()]);

		if (invoiceResult.status === 'fulfilled') {
			invoices = invoiceResult.value;
		} else {
			invoices = [];
			dashboardStatus = '發票資料暫時無法讀取';
		}

		if (vendorResult.status === 'fulfilled') {
			vendors = vendorResult.value;
		} else {
			vendors = [];
			dashboardStatus = dashboardStatus ? `${dashboardStatus}，廠商資料暫時無法讀取` : '廠商資料暫時無法讀取';
		}

		isLoading = false;
	}

	const totalInvoices = $derived(invoices.length);
	const currentMonthInvoiceCount = $derived(
		invoices.filter((invoice) => getYearMonth(invoice.invoicedAt) === getCurrentYearMonth()).length
	);
	const totalVendors = $derived(vendors.length);

	loadDashboard();
</script>

<svelte:head>
	<title>主控版</title>
</svelte:head>

<div class="dashboard-page">
	<div class="dashboard-page-header">
		<div class="dashboard-page-copy">
			<h1 class="dashboard-page-title">主控版</h1>
		</div>
		<div class="dashboard-page-actions">
			<a class="primary-link" href="/invoices/new">新增發票</a>
		</div>
	</div>

	{#if dashboardStatus}
		<p class="status-message status-message-error">{dashboardStatus}</p>
	{/if}

	<div class="stats-grid dashboard-home-grid">
		<article class="dashboard-stat-card">
			<div class="dashboard-stat-label">全部發票</div>
			<div class="dashboard-stat-value">{isLoading ? '-' : totalInvoices}</div>
		</article>

		<article class="dashboard-stat-card">
			<div class="dashboard-stat-label">本月開立</div>
			<div class="dashboard-stat-value">{isLoading ? '-' : currentMonthInvoiceCount}</div>
		</article>

		<article class="dashboard-stat-card">
			<div class="dashboard-stat-label">全部廠商</div>
			<div class="dashboard-stat-value">{isLoading ? '-' : totalVendors}</div>
		</article>
	</div>

	<section class="dashboard-panel dashboard-home-actions">
		<div class="dashboard-action-grid">
			<a class="secondary-link" href="/invoices">發票管理</a>
			<a class="secondary-link" href="/invoices/new">建立發票</a>
			<a class="secondary-link" href="/vendors">廠商管理</a>
		</div>
	</section>
</div>
