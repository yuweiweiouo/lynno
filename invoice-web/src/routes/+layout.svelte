<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';

	let { children } = $props();

	const navItems = [
		{ href: '/', label: '發票管理' },
		{ href: '/vendors', label: '廠商管理' }
	];
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<div class="min-h-screen bg-[#fffaf4] text-slate-700">
	<div class="mx-auto flex min-h-screen w-full max-w-7xl gap-6 px-4 py-6 md:px-6">
		<aside class="w-56 shrink-0 rounded-3xl border border-[#f3e6d8] bg-[#fffdf9] p-4 shadow-[0_16px_40px_rgba(212,178,146,0.12)]">
			<div class="px-3 pb-4 text-lg font-semibold text-[#6f4e37]">Lynno</div>
			<nav class="space-y-2">
				{#each navItems as item}
					<a
						class={`block rounded-2xl px-3 py-2 text-sm font-medium transition ${page.url.pathname === item.href ? 'bg-[#f4b183] text-[#5f3b23]' : 'text-[#8c6d57] hover:bg-[#fff7ef]'}`}
						href={item.href}
					>
						{item.label}
					</a>
				{/each}
			</nav>
		</aside>

		<main class="min-w-0 flex-1">
			{@render children()}
		</main>
	</div>
</div>
