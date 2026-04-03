<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Toast as FlowbiteToast, ToastContainer } from 'flowbite-svelte';
	import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
	import CircleAlert from '@lucide/svelte/icons/circle-alert';

	type ToastVariant = 'success' | 'error';

	let {
		message,
		variant,
		onClose,
		duration = 5000
	}: {
		message: string;
		variant: ToastVariant;
		onClose: () => void;
		duration?: number;
	} = $props();

	const role = $derived(variant === 'error' ? 'alert' : 'status');
	let timeoutId: ReturnType<typeof setTimeout> | undefined;
	let toastStatus = $state(true);

	function restartTimer() {
		if (timeoutId) {
			clearTimeout(timeoutId);
		}

		timeoutId = setTimeout(() => {
			toastStatus = false;
		}, duration);
	}

	$effect(() => {
		restartTimer();
	});

	$effect(() => {
		if (!toastStatus) {
			onClose();
		}
	});

	onDestroy(() => {
		if (timeoutId) {
			clearTimeout(timeoutId);
		}
	});
</script>

<ToastContainer class="app-toast-host" position="top-right">
	<FlowbiteToast bind:toastStatus class="app-toast-shell" closeAriaLabel="關閉通知" color={variant === 'error' ? 'red' : 'green'} role={role} aria-live={variant === 'error' ? 'assertive' : 'polite'}>
		{#snippet icon()}
			{#if variant === 'error'}
				<CircleAlert size={18} strokeWidth={2} />
			{:else}
				<CheckCircle2 size={18} strokeWidth={2} />
			{/if}
		{/snippet}

		<p class="app-toast-message">{message}</p>
	</FlowbiteToast>
</ToastContainer>
