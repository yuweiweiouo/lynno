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

<div class="space-y-6">
	<Card size="xl" class="!max-w-none w-full border-[#f3e6d8] bg-[#fffdf9] shadow-[0_16px_40px_rgba(212,178,146,0.12)]">
		<div class="space-y-2 px-6 pt-6">
			<h1><div class="text-3xl font-semibold tracking-tight text-[#6f4e37]">廠商管理</div></h1>
		</div>
		<div class="px-6 pb-6 pt-2">
			<form class="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end" onsubmit={createVendor}>
				<div class="space-y-2">
					<Label for="vendor-name">廠商名稱</Label>
					<Input id="vendor-name" bind:value={name} />
				</div>
				<Button pill size="md" type="submit">新增廠商</Button>
			</form>
			{#if status}
				<p class="pt-4 text-sm text-[#8a6b55]">{status}</p>
			{/if}
		</div>
	</Card>

	<Card size="xl" class="!max-w-none w-full border-[#f3e6d8] bg-[#fffdf9] shadow-[0_16px_40px_rgba(212,178,146,0.12)]">
		<div class="space-y-2 px-6 pt-6">
			<h2><div class="text-2xl font-semibold tracking-tight text-[#6f4e37]">廠商列表</div></h2>
		</div>
		<div class="space-y-4 px-6 pb-6 pt-2">
			<div class="flex items-center justify-between gap-4">
				<div class="text-sm text-[#a0826c]">共 {vendors.length} 筆資料</div>
				{#if selectedIds.length > 0}
					<Button color="red" pill size="md" onclick={deleteSelectedVendors} type="button">刪除 {selectedIds.length} 筆</Button>
				{/if}
			</div>

			{#if isLoading}
				<p class="text-sm text-[#a0826c]">讀取廠商中...</p>
			{:else if vendors.length === 0}
				<p class="text-sm text-[#a0826c]">目前沒有廠商資料。</p>
			{:else}
				<Table class="overflow-hidden rounded-2xl border border-[#f0dfcf] bg-[#fffaf5]" striped hoverable>
					<TableHead class="bg-[#f9efe3] text-left text-[#7b5c47]">
						<TableHeadCell></TableHeadCell>
						<TableHeadCell>廠商名稱</TableHeadCell>
						<TableHeadCell>建立時間</TableHeadCell>
					</TableHead>
					<TableBody>
						{#each vendors as vendor}
							<TableBodyRow class="bg-[#fffdf9]">
								<TableBodyCell>
									<Checkbox aria-label={`選取 ${vendor.id}`} checked={selectedIds.includes(vendor.id)} onchange={(event) => toggleVendorSelection(vendor.id, (event.currentTarget as HTMLInputElement).checked)} />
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
