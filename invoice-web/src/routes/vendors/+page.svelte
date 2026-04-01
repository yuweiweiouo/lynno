<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Card, Checkbox, Input, Label, Table, TableBody, TableBodyCell, TableBodyRow, TableHead, TableHeadCell } from 'flowbite-svelte';

	type VendorRecord = {
		id: string;
		name: string;
		created: string;
	};

	const pb = new PocketBase('/');

	let name = $state('');
	let status = $state('');
	let vendors = $state<VendorRecord[]>([]);
	let selectedIds = $state<string[]>([]);
	let isLoading = $state(true);

	async function loadVendors() {
		isLoading = true;
		try {
			vendors = await pb.collection('vendor').getFullList<VendorRecord>({ sort: '-created' });
		} catch (error) {
			status = error instanceof Error ? error.message : '讀取廠商失敗';
		} finally {
			isLoading = false;
		}
	}

	async function createVendor(event: SubmitEvent) {
		event.preventDefault();
		status = '';

		if (!name.trim()) {
			status = '廠商名稱為必填';
			return;
		}

		try {
			await pb.collection('vendor').create({ name: name.trim() });
			name = '';
			status = '廠商建立成功';
			await loadVendors();
		} catch (error) {
			status = error instanceof Error ? error.message : '建立廠商失敗';
		}
	}

	function toggleVendorSelection(id: string, checked: boolean) {
		selectedIds = checked ? [...selectedIds, id] : selectedIds.filter((selectedId) => selectedId !== id);
	}

	async function deleteSelectedVendors() {
		if (selectedIds.length === 0) {
			return;
		}

		status = '';

		try {
			for (const id of selectedIds) {
				await pb.collection('vendor').delete(id);
			}
			status = `已刪除 ${selectedIds.length} 筆廠商`;
			selectedIds = [];
			await loadVendors();
		} catch (error) {
			status = error instanceof Error ? error.message : '刪除廠商失敗';
		}
	}

	function formatCreatedAt(value: string) {
		return value.replace('T', ' ').slice(0, 16);
	}

	loadVendors();
</script>

<svelte:head>
	<title>廠商管理</title>
</svelte:head>

<div class="page-stack">
	<Card size="xl" class="section-card">
		<div class="section-card-header">
			<h1><div class="section-title">廠商管理</div></h1>
		</div>
		<div class="section-card-body">
			<form autocomplete="off" class="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end" onsubmit={createVendor}>
				<div class="field-stack">
					<div class="field-label-row">
						<Label for="vendor-name">廠商名稱</Label>
					</div>
					<div class="field-control-row">
						<Input autocomplete="off" class="input-surface !w-full" id="vendor-name" bind:value={name} />
					</div>
					<div class="field-helper-row"></div>
				</div>
				<div class="field-stack">
					<div aria-hidden="true" class="field-label-row field-action-label">新增廠商</div>
					<div class="field-control-row">
						<Button class="primary-action !h-full !w-full rounded-full md:!w-auto" pill size="md" type="submit">新增廠商</Button>
					</div>
					<div class="field-helper-row"></div>
				</div>
			</form>
			{#if status}
				<p class="status-message">{status}</p>
			{/if}
		</div>
	</Card>

	<Card size="xl" class="section-card">
		<div class="section-card-header">
			<h2><div class="section-title-secondary">廠商列表</div></h2>
		</div>
		<div class="section-card-body">
			<div class="list-toolbar">
				<div class="list-summary">共 {vendors.length} 筆資料</div>
				{#if selectedIds.length > 0}
					<Button class="danger-action rounded-full" color="red" pill size="md" onclick={deleteSelectedVendors} type="button">刪除 {selectedIds.length} 筆</Button>
				{/if}
			</div>

			{#if isLoading}
				<p class="section-note">讀取廠商中...</p>
			{:else if vendors.length === 0}
				<p class="section-note">目前沒有廠商資料。</p>
			{:else}
				<Table class="table-surface overflow-hidden rounded-sm border" striped hoverable>
					<TableHead class="table-head-surface text-left">
						<TableHeadCell></TableHeadCell>
						<TableHeadCell>廠商名稱</TableHeadCell>
						<TableHeadCell>建立時間</TableHeadCell>
					</TableHead>
					<TableBody>
						{#each vendors as vendor}
							<TableBodyRow class="table-row-surface">
								<TableBodyCell>
									<Checkbox aria-label={`選取 ${vendor.id}`} checked={selectedIds.includes(vendor.id)} class="checkbox-accent" onchange={(event) => toggleVendorSelection(vendor.id, (event.currentTarget as HTMLInputElement).checked)} />
								</TableBodyCell>
								<TableBodyCell>{vendor.name}</TableBodyCell>
								<TableBodyCell>{formatCreatedAt(vendor.created)}</TableBodyCell>
							</TableBodyRow>
						{/each}
					</TableBody>
				</Table>
			{/if}
		</div>
	</Card>
</div>
