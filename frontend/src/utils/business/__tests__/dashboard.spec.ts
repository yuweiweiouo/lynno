import { describe, expect, it } from "vitest";

import { buildDashboardStats, buildDashboardStatusMessage } from "../dashboard";
import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

const invoices: InvoiceRecord[] = [
  {
    id: "inv-1",
    vendor: "vendor-1",
    invoiceNumber: "INV-001",
    price: 1200,
    invoicedAt: "2026-04-01",
    paidAt: "2026-04-15",
    created: "2026-04-01T08:00:00.000Z"
  },
  {
    id: "inv-2",
    vendor: "vendor-2",
    invoiceNumber: "INV-002",
    price: 300,
    invoicedAt: "2026-04-18",
    paidAt: "2026-04-20",
    created: "2026-04-18T08:00:00.000Z"
  },
  {
    id: "inv-3",
    vendor: "vendor-3",
    invoiceNumber: "INV-003",
    invoicedAt: "2026-03-28",
    paidAt: "2026-03-29",
    created: "2026-03-28T08:00:00.000Z"
  }
];

const vendors: VendorRecord[] = [
  { id: "vendor-1", name: "Acme", isVip: false, created: "2026-03-01T10:00:00.000Z" },
  { id: "vendor-2", name: "Beta Co", isVip: false, created: "2026-03-02T10:00:00.000Z" }
];

describe("dashboard helpers", () => {
  it("counts current month invoices", () => {
    expect(buildDashboardStats(invoices, vendors, "2026-04").currentMonthInvoiceCount).toBe(2);
  });

  it("builds a readable failure status message", () => {
    expect(buildDashboardStatusMessage({ invoicesFailed: true, vendorsFailed: false })).toBe("發票資料暫時無法讀取");
  });
});
