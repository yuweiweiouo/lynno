import { describe, expect, it } from "vitest";

import type { VendorRecord } from "@/typings/business/vendor";
import type { ChequeRecord, ContractRecord, SalesOrderRecord } from "@/typings/business/vip";
import {
  buildReceivableBalanceChartOption,
  buildReceivableReportRows,
  createDefaultReceivableReportFilters,
  summarizeReceivableReport
} from "../receivable-report";

const vendors: VendorRecord[] = [
  { id: "v1", name: "張安地診所", isVip: true, created: "2024-11-01" },
  { id: "v2", name: "佳鄰藥局", isVip: false, created: "2024-11-01" },
  { id: "v3", name: "一般廠商", isVip: false, created: "2024-11-01" }
];

const contracts: ContractRecord[] = [
  { id: "ct1", vendor: "v1", amount: 600000, startedAt: "2024-11-01", created: "2024-11-01" },
  { id: "ct2", vendor: "v2", amount: 300000, startedAt: "2024-11-01", created: "2024-11-01" }
];

const cheques: ChequeRecord[] = [
  { id: "c1", vendor: "v1", type: "支票", amount: 450000, postedAt: "2025-09-12", created: "2024-11-01" },
  { id: "c2", vendor: "v1", type: "支票", amount: 150000, postedAt: "2026-03-03", created: "2024-11-01" },
  { id: "c3", vendor: "v2", type: "支票", amount: 300000, postedAt: "2025-01-10", created: "2024-11-01" }
];

const salesOrders: SalesOrderRecord[] = [
  { id: "s1", vendor: "v1", salesOrderNumber: "BM-1", amount: 488424, soldAt: "2025-11-03", created: "2025-11-03" },
  { id: "s2", vendor: "v2", salesOrderNumber: "BM-2", amount: 300000, soldAt: "2025-06-01", created: "2025-06-01" }
];

describe("receivable report utils", () => {
  it("builds receivable rows using payments as of the selected date and sorts by lowest balance first", () => {
    const rows = buildReceivableReportRows(vendors, contracts, cheques, salesOrders, {
      ...createDefaultReceivableReportFilters(),
      asOfDate: "2025-12-31"
    });

    expect(rows).toEqual([
      {
        vendorId: "v1",
        vendorName: "張安地診所",
        isVip: true,
        contractTotal: 600000,
        paidTotal: 450000,
        unpaidContractTotal: 150000,
        salesTotal: 488424,
        balance: -38424,
        status: "insufficient"
      },
      {
        vendorId: "v2",
        vendorName: "佳鄰藥局",
        isVip: false,
        contractTotal: 300000,
        paidTotal: 300000,
        unpaidContractTotal: 0,
        salesTotal: 300000,
        balance: 0,
        status: "zero"
      }
    ]);
  });

  it("filters by vendor status, balance status, and keyword", () => {
    const baseFilters = {
      ...createDefaultReceivableReportFilters(),
      asOfDate: "2025-12-31"
    };

    expect(
      buildReceivableReportRows(vendors, contracts, cheques, salesOrders, {
        ...baseFilters,
        balanceStatus: "insufficient"
      }).map((row) => row.vendorId)
    ).toEqual(["v1"]);

    expect(
      buildReceivableReportRows(vendors, contracts, cheques, salesOrders, {
        ...baseFilters,
        vendorStatus: "terminated"
      }).map((row) => row.vendorId)
    ).toEqual(["v2"]);

    expect(
      buildReceivableReportRows(vendors, contracts, cheques, salesOrders, {
        ...baseFilters,
        keyword: "佳鄰"
      }).map((row) => row.vendorId)
    ).toEqual(["v2"]);
  });

  it("summarizes receivable report rows and builds balance chart option", () => {
    const rows = buildReceivableReportRows(vendors, contracts, cheques, salesOrders, {
      ...createDefaultReceivableReportFilters(),
      asOfDate: "2025-12-31"
    });

    expect(summarizeReceivableReport(rows)).toEqual({
      vendorCount: 2,
      insufficientCount: 1,
      contractTotal: 900000,
      paidTotal: 750000,
      salesTotal: 788424,
      balanceTotal: -38424
    });

    const option = buildReceivableBalanceChartOption(rows);
    expect(option.xAxis).toMatchObject({ data: ["張安地診所", "佳鄰藥局"] });
    expect(option.series).toMatchObject([
      {
        name: "目前餘額",
        data: [
          { value: -38424, itemStyle: { color: "#f56c6c" } },
          { value: 0, itemStyle: { color: "#909399" } }
        ]
      }
    ]);
  });
});
