import { describe, expect, it } from "vitest";

import { buildDeleteSummary, createDefaultInvoiceFilters, filterAndSortInvoices } from "../invoice";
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

describe("invoice list helpers", () => {
  it("defaults to created-desc sorting", () => {
    const filters = createDefaultInvoiceFilters(new Date("2026-03-18T10:00:00.000Z"));

    expect(filters.sortOption).toBe("created-desc");
    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2", "inv-1"]);
  });

  it("matches keyword against vendor name and invoice number", () => {
    const filters = createDefaultInvoiceFilters(new Date("2026-03-18T10:00:00.000Z"));
    filters.keyword = "acme";

    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2"]);
  });

  it("matches keyword against memo", () => {
    const filters = createDefaultInvoiceFilters(new Date("2026-03-18T10:00:00.000Z"));
    filters.keyword = "請款";

    expect(
      filterAndSortInvoices(
        [
          { ...invoices[0]!, memo: "四月請款" },
          { ...invoices[1]!, memo: "五月結清" }
        ],
        vendors,
        filters
      ).map((invoice) => invoice.id)
    ).toEqual(["inv-1"]);
  });

  it("applies vendor and monthrange filters together", () => {
    const filters = createDefaultInvoiceFilters(new Date("2026-03-18T10:00:00.000Z"));
    filters.vendorId = "vendor-1";
    filters.paidMonthRange = ["2026-04", "2026-04"];

    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2"]);
  });

  it("supports created, price, invoice date, and paid date sort options", () => {
    const filters = createDefaultInvoiceFilters(new Date("2026-03-18T10:00:00.000Z"));

    filters.sortOption = "created-desc";
    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2", "inv-1"]);

    filters.sortOption = "price-desc";
    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2", "inv-1"]);

    filters.sortOption = "date-asc";
    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-1", "inv-2"]);

    filters.sortOption = "paid-desc";
    expect(filterAndSortInvoices(invoices, vendors, filters).map((invoice) => invoice.id)).toEqual(["inv-2", "inv-1"]);
  });

  it("builds the delete summary message", () => {
    expect(buildDeleteSummary(2)).toBe("已刪除 2 筆發票");
  });
});
