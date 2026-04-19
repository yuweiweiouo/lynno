import { describe, expect, it } from "vitest";

import { filterVendorOptions, resetInvoiceFormState, sanitizeInvoiceNumber, validateInvoiceForm } from "../invoice";
import type { VendorRecord } from "@/typings/business/vendor";

const vendors: VendorRecord[] = [
  { id: "vendor-1", name: "Acme", isVip: false, created: "2026-03-01T10:00:00.000Z" },
  { id: "vendor-2", name: "Beta Co", isVip: false, created: "2026-03-02T10:00:00.000Z" }
];

describe("invoice form helpers", () => {
  it("filters vendor options by keyword", () => {
    expect(filterVendorOptions(vendors, "be").map((vendor) => vendor.id)).toEqual(["vendor-2"]);
  });

  it("returns required field errors for missing values", () => {
    expect(
      validateInvoiceForm({
        vendor: "",
        vendorId: "",
        invoiceNumber: "",
        price: "",
        invoicedAt: "",
        paidAt: "",
        memo: ""
      })
    ).toEqual({
      vendor: "廠商為必填",
      invoiceNumber: "發票號碼為必填",
      invoicedAt: "開立日期為必填",
      paidAt: "付款日期為必填",
      memo: ""
    });
  });

  it("sanitizes invoice numbers to uppercase alphanumeric characters", () => {
    expect(sanitizeInvoiceNumber(" ab-12_3*cd ")).toBe("AB123CD");
  });

  it("resets form state and errors after a successful create", () => {
    expect(resetInvoiceFormState()).toEqual({
      form: {
        vendor: "",
        vendorId: "",
        invoiceNumber: "",
        price: "",
        invoicedAt: "",
        paidAt: "",
        memo: ""
      },
      errors: {
        vendor: "",
        invoiceNumber: "",
        invoicedAt: "",
        paidAt: "",
        memo: ""
      }
    });
  });
});
