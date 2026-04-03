import { createRecord, deleteRecord, listRecords } from "@/api/client";
import type { InvoicePayload, InvoiceRecord } from "@/typings/business/invoice";

export function listInvoices() {
  return listRecords<InvoiceRecord>("invoice", "-created");
}

export function createInvoice(payload: InvoicePayload) {
  return createRecord<InvoiceRecord>("invoice", payload);
}

export function deleteInvoice(id: string) {
  return deleteRecord("invoice", id);
}
