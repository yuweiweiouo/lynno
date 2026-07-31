import { createRecord, deleteRecord, listRecords, requestJson, updateRecord } from "@/api/client";
import type { InvoicePayload, InvoiceRecord } from "@/typings/business/invoice";

export function listInvoices() {
  return listRecords<InvoiceRecord>("invoice", "-created");
}

export function createInvoice(payload: InvoicePayload) {
  return createRecord<InvoiceRecord>("invoice", payload);
}

export function getInvoice(id: string) {
  return requestJson<InvoiceRecord>(`/api/collections/invoice/records/${id}`);
}

export function updateInvoice(id: string, payload: InvoicePayload) {
  return updateRecord<InvoiceRecord>("invoice", id, payload);
}

export function deleteInvoice(id: string) {
  return deleteRecord("invoice", id);
}
