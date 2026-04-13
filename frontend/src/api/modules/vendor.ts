import { createRecord, deleteRecord, listRecords, updateRecord } from "@/api/client";
import type { VendorPayload, VendorRecord } from "@/typings/business/vendor";

export function listVendors(sort = "name") {
  return listRecords<VendorRecord>("vendor", sort);
}

export function createVendor(payload: VendorPayload) {
  return createRecord<VendorRecord>("vendor", payload);
}

export function updateVendor(id: string, payload: VendorPayload) {
  return updateRecord<VendorRecord>("vendor", id, payload);
}

export function deleteVendor(id: string) {
  return deleteRecord("vendor", id);
}
