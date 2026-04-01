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


<div class="app-shell">
	<div class="app-shell-inner">
		<aside class="app-sidebar">
			<div class="app-brand">Lynno</div>
			<nav class="space-y-2">
				{#each navItems as item}
					<a
						class={`app-nav-link ${page.url.pathname === item.href ? 'app-nav-link-active' : 'app-nav-link-idle'}`}
						href={item.href}
					>
						{item.label}
					</a>
				{/each}
			</nav>
		</aside>

		<main class="app-main">
			{@render children()}
		</main>
	</div>
</div>
