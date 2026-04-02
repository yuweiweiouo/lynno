import type { InvoicePayload } from './shared';

export type CreateFormState = {
	vendor: string;
	vendorId: string;
	invoiceNumber: string;
	price: string;
	invoicedAt: string;
	paidAt: string;
	vendorError: string;
	invoiceNumberError: string;
	invoicedAtError: string;
	paidAtError: string;
	isVendorMenuOpen: boolean;
};

export function validateInvoiceForm(state: CreateFormState) {
	state.vendorError = state.vendor.trim() ? '' : '廠商為必填';
	state.invoiceNumberError = state.invoiceNumber.trim() ? '' : '發票號碼為必填';
	state.invoicedAtError = state.invoicedAt.trim() ? '' : '開立日期為必填';
	state.paidAtError = state.paidAt.trim() ? '' : '付款日期為必填';

	return !state.vendorError && !state.invoiceNumberError && !state.invoicedAtError && !state.paidAtError;
}

export function buildInvoicePayload(state: CreateFormState): InvoicePayload {
	const payload: InvoicePayload = {
		vendor: state.vendor.trim(),
		invoiceNumber: state.invoiceNumber.trim(),
		invoicedAt: state.invoicedAt,
		paidAt: state.paidAt
	};

	if (state.vendorId) {
		payload.vendor_id = state.vendorId;
	}

	if (state.price.trim()) {
		payload.price = Number.parseInt(state.price, 10);
	}

	return payload;
}

export function resetInvoiceForm(state: CreateFormState) {
	state.vendor = '';
	state.vendorId = '';
	state.isVendorMenuOpen = false;
	state.invoiceNumber = '';
	state.price = '';
	state.invoicedAt = '';
	state.paidAt = '';
	state.vendorError = '';
	state.invoiceNumberError = '';
	state.invoicedAtError = '';
	state.paidAtError = '';
}
