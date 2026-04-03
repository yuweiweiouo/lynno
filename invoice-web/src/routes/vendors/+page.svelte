<script lang="ts">
	import PocketBase from 'pocketbase';
	import { Button, Checkbox, Input, Label, Table, TableBody, TableBodyCell, TableBodyRow, TableHead, TableHeadCell } from 'flowbite-svelte';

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
	let editingVendorId = $state('');
	let editingName = $state('');
	let isSavingEdit = $state(false);
	let isCreatePanelOpen = $state(false);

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
			isCreatePanelOpen = false;
			status = '廠商建立成功';
			await loadVendors();
		} catch (error) {
			status = error instanceof Error ? error.message : '建立廠商失敗';
		}
	}

	function startEditingVendor(vendor: VendorRecord) {
		status = '';
		editingVendorId = vendor.id;
		editingName = vendor.name;
	}

	function cancelEditingVendor() {
		editingVendorId = '';
		editingName = '';
	}

	async function saveEditingVendor(vendorId: string) {
		status = '';

		if (!editingName.trim()) {
			status = '廠商名稱為必填';
			return;
		}

		isSavingEdit = true;

		try {
			await pb.collection('vendor').update(vendorId, { name: editingName.trim() });
			status = '廠商名稱已更新';
			cancelEditingVendor();
			await loadVendors();
		} catch (error) {
			status = error instanceof Error ? error.message : '更新廠商失敗';
		} finally {
			isSavingEdit = false;
		}
	}

	function toggleVendorSelection(id: string, checked: boolean) {
		selectedIds = checked ? [...selectedIds, id] : selectedIds.filter((selectedId) => selectedId !== id);
	}

	function handleVendorRowClick(event: MouseEvent, id: string) {
		const target = event.target as HTMLElement | null;

		if (target?.closest('button, a, input, select, textarea, label')) {
			return;
		}

		toggleVendorSelection(id, !selectedIds.includes(id));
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

<div class="dashboard-page">
	<div class="dashboard-page-header">
		<div class="dashboard-page-copy">
			<h1 class="dashboard-page-title">廠商管理</h1>
		</div>
		<div class="dashboard-page-actions">
			<Button class="primary-action" size="md" type="button" onclick={() => {
				isCreatePanelOpen = !isCreatePanelOpen;
			}}>{isCreatePanelOpen ? '收合新增' : '新增廠商'}</Button>
		</div>
	</div>

	{#if isCreatePanelOpen}
		<section class="dashboard-panel inline-create-panel">
			<form autocomplete="off" class="compact-form-grid" onsubmit={createVendor}>
				<div class="field-stack">
					<div class="field-label-row">
						<Label for="vendor-name">廠商名稱</Label>
					</div>
					<div class="field-control-row">
						<Input autocomplete="off" class="input-surface !w-full" id="vendor-name" bind:value={name} />
					</div>
					<div class="field-helper-row"></div>
				</div>

				<div class="compact-form-actions">
					<Button class="primary-action" size="md" type="submit">建立</Button>
				</div>
			</form>
		</section>
	{/if}

	{#if status}
		<p class="status-message">{status}</p>
	{/if}

	<section class="dashboard-panel dashboard-data-card master-list-panel">
		<div class="panel-header">
			<div>
				<div class="panel-title">廠商資料</div>
			</div>
		</div>

		{#if selectedIds.length > 0}
			<div class="selection-bar">
				<div class="list-summary">已選取 {selectedIds.length} 筆廠商資料。</div>
				<Button class="danger-action" color="red" size="md" onclick={deleteSelectedVendors} type="button">刪除 {selectedIds.length} 筆</Button>
			</div>
		{/if}

		{#if isLoading}
			<p class="section-note">讀取廠商中...</p>
		{:else if vendors.length === 0}
			<p class="section-note">目前沒有廠商資料。</p>
		{:else}
			<div class="table-shell">
				<Table class="table-surface overflow-hidden rounded-sm border" striped hoverable>
					<TableHead class="table-head-surface text-left">
						<TableHeadCell></TableHeadCell>
						<TableHeadCell>廠商名稱</TableHeadCell>
						<TableHeadCell>建立時間</TableHeadCell>
						<TableHeadCell>操作</TableHeadCell>
					</TableHead>
					<TableBody>
						{#each vendors as vendor}
							<TableBodyRow class={`table-row-surface table-row-selectable ${selectedIds.includes(vendor.id) || editingVendorId === vendor.id ? 'vendor-row-active' : ''}`} onclick={(event) => handleVendorRowClick(event, vendor.id)}>
								<TableBodyCell>
									<Checkbox aria-label={`選取 ${vendor.id}`} checked={selectedIds.includes(vendor.id)} class="checkbox-accent" onchange={(event) => toggleVendorSelection(vendor.id, (event.currentTarget as HTMLInputElement).checked)} />
								</TableBodyCell>
								<TableBodyCell>
									{#if editingVendorId === vendor.id}
										<Input aria-label="編輯廠商名稱" autocomplete="off" class="input-surface !w-full" bind:value={editingName} />
									{:else}
										{vendor.name}
									{/if}
								</TableBodyCell>
								<TableBodyCell>{formatCreatedAt(vendor.created)}</TableBodyCell>
								<TableBodyCell>
									<div class="inline-actions">
										{#if editingVendorId === vendor.id}
											<Button aria-label={`儲存 ${vendor.name}`} class="primary-action" disabled={isSavingEdit} size="xs" type="button" onclick={() => saveEditingVendor(vendor.id)}>儲存</Button>
											<Button aria-label={`取消編輯 ${vendor.name}`} class="secondary-action" color="light" size="xs" type="button" onclick={cancelEditingVendor}>取消</Button>
										{:else}
											<Button aria-label={`編輯 ${vendor.name}`} class="secondary-action" color="light" size="xs" type="button" onclick={() => startEditingVendor(vendor)}>編輯</Button>
										{/if}
									</div>
								</TableBodyCell>
							</TableBodyRow>
						{/each}
					</TableBody>
				</Table>
			</div>
		{/if}
	</section>
</div>
