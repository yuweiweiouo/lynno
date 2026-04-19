import { describe, expect, it } from "vitest";

import {
  buildInvoicePayload,
  createDefaultInvoiceFilters,
  extractInvoiceFormErrors,
  filterAndSortInvoices,
  formatRecordErrorMessage,
  validateInvoiceForm
} from "../invoice";
import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

const vendors: VendorRecord[] = [
  { id: "vendor-1", name: "Acme", isVip: false, created: "2026-03-01T10:00:00.000Z" },
  { id: "vendor-2", name: "Beta Co", isVip: false, created: "2026-03-02T10:00:00.000Z" }
];

const invoices: InvoiceRecord[] = [
  {
    id: "inv-1",
    vendor: "vendor-2",
    invoiceNumber: "INV-002",
    price: 300,
    invoicedAt: "2026-03-10",
    paidAt: "2026-03-20",
    created: "2026-03-11T10:00:00.000Z"
  },
  {
    id: "inv-2",
    vendor: "vendor-1",
    invoiceNumber: "INV-001",
    price: 1200,
    invoicedAt: "2026-03-31",
    paidAt: "2026-04-05",
    created: "2026-03-31T10:00:00.000Z"
  }
];

describe("invoice business helpers", () => {
  it("returns required field errors for empty invoice form inputs", () => {
    expect(
      validateInvoiceForm({
        vendor: " ",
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

  it("builds payload with vendor, numeric price, and trimmed memo", () => {
    expect(
      buildInvoicePayload({
        vendor: " Acme ",
        vendorId: "vendor-1",
        invoiceNumber: " INV-001 ",
        price: "500",
        invoicedAt: "2026-04-01",
        paidAt: "2026-04-15",
        memo: "  已對帳  "
      })
    ).toEqual({
      vendor: "vendor-1",
      invoiceNumber: "INV001",
      price: 500,
      invoicedAt: "2026-04-01",
      paidAt: "2026-04-15",
      memo: "已對帳"
    });
  });

  it("maps duplicate invoice errors", () => {
    expect(
      formatRecordErrorMessage({
        response: { data: { invoiceNumber: { code: "validation_not_unique" } } }
      })
    ).toBe("發票重覆，請勿重複輸入");
  });

  it("maps invalid value format errors to readable field messages", () => {
    expect(
      formatRecordErrorMessage({
        response: {
          data: {
            paidAt: {
              code: "validation_invalid_format",
              message: "Invalid value format."
            }
          }
        }
      })
    ).toBe("付款日期格式錯誤，請重新選擇日期");
  });

  it("extracts PocketBase field errors for the invoice form", () => {
    expect(
      extractInvoiceFormErrors({
        response: {
          data: {
            vendor: { code: "validation_unknown_fetched_id", message: "Failed to find relation record." },
            invoiceNumber: { code: "validation_invalid_format", message: "Invalid value format." },
            invoicedAt: { code: "validation_invalid_format", message: "Invalid value format." }
          }
        }
      })
    ).toEqual({
      vendor: "廠商不存在或已失效",
      invoiceNumber: "發票號碼格式錯誤",
      invoicedAt: "開立日期格式錯誤，請重新選擇日期",
      paidAt: "",
      memo: ""
    });
  });

  it("maps PocketBase connectivity errors", () => {
    expect(formatRecordErrorMessage({ message: "Failed to fetch" })).toBe("無法連線到 PocketBase，請確認服務是否已啟動");
  });

  it("filters and sorts invoices by keyword, month range, and sort option", () => {
    const filters = createDefaultInvoiceFilters(new Date("2026-03-18T10:00:00.000Z"));

    filters.keyword = "acme";
    filters.paidMonthRange = ["2026-04", "2026-04"];
    filters.sortOption = "price-desc";

    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2"]);
  });
});
