<script lang="ts">
	import { onDestroy } from 'svelte';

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

	function restartTimer() {
		if (timeoutId) {
			clearTimeout(timeoutId);
		}

		timeoutId = setTimeout(() => {
			onClose();
		}, duration);
	}

	$effect(() => {
		restartTimer();
	});

	onDestroy(() => {
		if (timeoutId) {
			clearTimeout(timeoutId);
		}
	});
</script>

<div class={`toast-shell ${variant === 'error' ? 'toast-error' : 'toast-success'}`} role={role} aria-live={variant === 'error' ? 'assertive' : 'polite'}>
	<div class="toast-content">
		<p class="toast-message">{message}</p>
		<button aria-label="關閉通知" class="toast-close" onclick={onClose} type="button">×</button>
	</div>
</div>
