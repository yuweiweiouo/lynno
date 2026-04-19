import { describe, expect, it } from "vitest";

import {
  buildPaymentMonthlyChartOption,
  buildPaymentMonthlyReport,
  createDefaultPaymentMonthlyReportFilters,
  validatePaymentMonthlyReportFilters
} from "../report";
import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

const invoices: InvoiceRecord[] = [
  {
    id: "inv-1",
    vendor: "vendor-1",
    invoiceNumber: "INV-001",
    price: 100,
    invoicedAt: "2026-03-01",
    paidAt: "2026-04-10",
    created: "2026-03-01T10:00:00.000Z"
  },
  {
    id: "inv-2",
    vendor: "vendor-2",
    invoiceNumber: "INV-002",
    price: 250,
    invoicedAt: "2026-03-05",
    paidAt: "2026-05-12",
    created: "2026-03-05T10:00:00.000Z"
  },
  {
    id: "inv-3",
    vendor: "vendor-1",
    invoiceNumber: "INV-003",
    price: 300,
    invoicedAt: "2026-03-08",
    paidAt: "2026-05-20",
    created: "2026-03-08T10:00:00.000Z"
  }
];

const vendors: VendorRecord[] = [
  { id: "vendor-1", name: "Acme", isVip: false, created: "2026-03-01T10:00:00.000Z" },
  { id: "vendor-2", name: "Beta Co", isVip: false, created: "2026-03-02T10:00:00.000Z" }
];

describe("report helpers", () => {
  it("defaults the report filter to the current year from January to December", () => {
    expect(createDefaultPaymentMonthlyReportFilters(new Date("2026-04-03T00:00:00.000Z"))).toEqual({
      paidMonthRange: ["2026-01", "2026-12"],
      vendorId: ""
    });
  });

  it("requires the paid month range", () => {
    expect(validatePaymentMonthlyReportFilters({ paidMonthRange: [], vendorId: "" })).toBe("付款月份區間為必填");
  });

  it("aggregates monthly totals and fills missing months with zero", () => {
    expect(
      buildPaymentMonthlyReport(invoices, {
        paidMonthRange: ["2026-04", "2026-06"],
        vendorId: ""
      })
    ).toEqual([
      { month: "2026-04", totalPrice: 100 },
      { month: "2026-05", totalPrice: 550 },
      { month: "2026-06", totalPrice: 0 }
    ]);
  });

  it("filters by vendor when vendorId is provided", () => {
    expect(
      buildPaymentMonthlyReport(invoices, {
        paidMonthRange: ["2026-04", "2026-05"],
        vendorId: "vendor-1"
      })
    ).toEqual([
      { month: "2026-04", totalPrice: 100 },
      { month: "2026-05", totalPrice: 300 }
    ]);
  });

  it("builds a single-series bar chart when a vendor is selected", () => {
    const option = buildPaymentMonthlyChartOption(
      [
        { month: "2026-04", totalPrice: 100 },
        { month: "2026-05", totalPrice: 300 }
      ],
      invoices,
      vendors,
      { paidMonthRange: ["2026-04", "2026-05"], vendorId: "vendor-1" }
    );

    expect(option.xAxis).toMatchObject({ data: ["2026-04", "2026-05"] });
    expect(option.series).toMatchObject([{ name: "Acme", data: [100, 300] }]);
  });

  it("builds stacked series by vendor when vendor is not selected", () => {
    const option = buildPaymentMonthlyChartOption(
      [
        { month: "2026-04", totalPrice: 100 },
        { month: "2026-05", totalPrice: 550 }
      ],
      invoices,
      vendors,
      { paidMonthRange: ["2026-04", "2026-05"], vendorId: "" }
    );

    expect(option.legend).toMatchObject({ data: ["Acme", "Beta Co"] });
    expect(option.series).toMatchObject([
      { name: "Acme", stack: "payment-total", data: [100, 300] },
      { name: "Beta Co", stack: "payment-total", data: [0, 250] }
    ]);
  });
});
