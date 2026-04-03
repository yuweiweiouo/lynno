export type InvoicePayload = {
	vendor: string;
	vendor_id?: string;
	invoiceNumber: string;
	invoicedAt: string;
	paidAt: string;
	price?: number;
};

export type VendorRecord = {
	id: string;
	name: string;
	created: string;
};

export type InvoiceRecord = InvoicePayload & {
	id: string;
	created: string;
};

export type RecordFieldError = {
	code?: string;
	message?: string;
};

export type RecordErrorResponse = {
	message?: string;
	status?: number;
	data?: Record<string, RecordFieldError>;
	response?: {
		message?: string;
		status?: number;
		data?: Record<string, RecordFieldError>;
	};
};

export const FIELD_LABELS: Record<string, string> = {
	vendor: '廠商',
	invoiceNumber: '發票號碼',
	price: '金額',
	invoicedAt: '開立日期',
	paidAt: '付款日期'
};

export function getCurrentYearMonth() {
	const now = new Date();
	const year = now.getFullYear();
	const month = String(now.getMonth() + 1).padStart(2, '0');

	return `${year}-${month}`;
}

export function getYearMonth(value: string) {
	return value.slice(0, 7);
}

export function formatCreatedAt(value: string) {
	return value.replace('T', ' ').slice(0, 16);
}

export function formatDateOnly(value?: string) {
	return value ? value.slice(0, 10) : '-';
}

export function resolveInvoiceVendorName(invoice: InvoiceRecord, vendors: VendorRecord[]) {
	return vendors.find((option) => option.id === invoice.vendor_id)?.name || invoice.vendor || '';
}

export function formatErrorMessage(error: unknown) {
	if (error && typeof error === 'object') {
		const recordError = error as RecordErrorResponse;
		const responseData =
			recordError.response?.data ??
			(recordError.data && 'invoiceNumber' in recordError.data ? recordError.data : undefined) ??
			recordError.data;
		const responseMessage = recordError.response?.message;

		if (responseData?.invoiceNumber?.code === 'validation_not_unique') {
			return '發票重覆，請勿重複輸入';
		}

		const fieldEntries = Object.entries(responseData ?? {}).filter(([, value]) => value?.message);

		if (fieldEntries.length > 0) {
			return fieldEntries.map(([field, value]) => `${FIELD_LABELS[field] ?? field}: ${value.message}`).join(' | ');
		}

		if (typeof responseMessage === 'string' && responseMessage.trim()) {
			return responseMessage;
		}

		if (typeof recordError.message === 'string' && recordError.message.trim()) {
			return recordError.message;
		}
	}

	if (error instanceof Error && error.message.trim()) {
		return error.message;
	}

	return '操作失敗';
}
