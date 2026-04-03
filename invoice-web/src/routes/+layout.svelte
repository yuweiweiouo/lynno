<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { page } from '$app/state';
	import Building2 from '@lucide/svelte/icons/building-2';
	import FileText from '@lucide/svelte/icons/file-text';
	import LayoutDashboard from '@lucide/svelte/icons/layout-dashboard';
	import Menu from '@lucide/svelte/icons/menu';

	let { children } = $props();
	let isMobileNavOpen = $state(false);

	const navItems = [
		{ href: '/', label: '主控版', icon: LayoutDashboard },
		{ href: '/invoices', label: '發票管理', icon: FileText },
		{ href: '/vendors', label: '廠商管理', icon: Building2 }
	];

	function isActive(href: string, pathname: string) {
		if (href === '/invoices') {
			return pathname === '/invoices' || pathname.startsWith('/invoices/');
		}

		return pathname === href;
	}

	function closeMobileNav() {
		isMobileNavOpen = false;
	}
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<div class="dashboard-shell">
	{#if isMobileNavOpen}
		<button aria-label="關閉導覽遮罩" class="dashboard-backdrop" onclick={closeMobileNav} type="button"></button>
	{/if}

	<aside class={`dashboard-sidebar ${isMobileNavOpen ? 'dashboard-sidebar-open' : ''}`}>
		<div class="dashboard-brand">
			<div class="dashboard-brand-mark">L</div>
			<div>
				<div class="dashboard-brand-title">Lynno CMS</div>
			</div>
		</div>

		<nav class="dashboard-nav">
			{#each navItems as item}
				<a
					class={`dashboard-nav-link ${isActive(item.href, page.url.pathname) ? 'dashboard-nav-link-active' : ''}`}
					href={item.href}
					onclick={closeMobileNav}
				>
					<div class="dashboard-nav-icon"><item.icon size={18} strokeWidth={2} /></div>
					<div class="dashboard-nav-copy">
						<div class="dashboard-nav-label">{item.label}</div>
					</div>
				</a>
			{/each}
		</nav>
	</aside>

	<div class="dashboard-main">
		<header class="dashboard-topbar">
			<button
				aria-label="開啟主選單"
				class="dashboard-mobile-toggle"
				onclick={() => {
					isMobileNavOpen = !isMobileNavOpen;
				}}
				type="button"
			>
				<Menu size={18} strokeWidth={2} />
			</button>
		</header>

		<main class="dashboard-canvas">
			{@render children()}
		</main>
	</div>
</div>
