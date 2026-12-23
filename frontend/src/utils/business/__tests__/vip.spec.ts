import { describe, expect, it } from "vitest";

import type { ChequeRecord, ContractRecord, SalesOrderRecord } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import {
  buildContractPayload,
  buildChequePayload,
  buildSalesOrderPayload,
  calculateVipBalance,
  createDefaultChequeListFilters,
  createDefaultSalesOrderListFilters,
  filterChequesByAsOfDate,
  filterContractsByAsOfDate,
  filterAndSortCheques,
  filterSalesOrdersByAsOfDate,
  filterSalesOrders,
  filterVipVendors,
  resolveVendorSalesOrders,
  validateChequeForm,
  validateSalesOrderForm,
  validateContractForm
} from "../vip";

const vendors: VendorRecord[] = [
  { id: "v1", name: "Alpha", isVip: true, created: "2026-04-01 00:00:00.000Z" },
  { id: "v2", name: "Beta", isVip: false, created: "2026-04-01 00:00:00.000Z" }
];

const salesOrders: SalesOrderRecord[] = [
  {
    id: "s1",
    salesOrderNumber: "SO-001",
    amount: 30,
    soldAt: "2026-04-03 00:00:00.000Z",
    vendor: "v1",
    invoiceNumber: "AA12345678",
    created: "2026-04-03 00:00:00.000Z"
  },
  {
    id: "s2",
    salesOrderNumber: "SO-002",
    amount: 20,
    soldAt: "2026-05-03 00:00:00.000Z",
    vendor: "v2",
    invoiceNumber: "BB12345678",
    created: "2026-04-03 00:00:00.000Z"
  }
];

const contracts: ContractRecord[] = [
  {
    id: "ct1",
    amount: 80,
    vendor: "v1",
    startedAt: "2026-04-01 00:00:00.000Z",
    created: "2026-04-01 00:00:00.000Z"
  },
  {
    id: "ct2",
    amount: 50,
    vendor: "v2",
    startedAt: "2026-05-01 00:00:00.000Z",
    created: "2026-04-01 00:00:00.000Z"
  }
];

const cheques: ChequeRecord[] = [
  {
    id: "c1",
    type: "支票",
    chequeNumber: "RA3044621",
    amount: 150000,
    depositedAt: "2024-11-30",
    postedAt: "2024-12-03",
    vendor: "v1",
    created: "2024-11-01 00:00:00.000Z"
  },
  {
    id: "c2",
    type: "支票",
    chequeNumber: "RA3044622",
    amount: 150000,
    depositedAt: "2025-04-30",
    postedAt: "2025-05-02",
    vendor: "v1",
    created: "2024-11-01 00:00:00.000Z"
  },
  {
    id: "c3",
    type: "支票",
    chequeNumber: "RA3044636",
    amount: 150000,
    depositedAt: "2025-08-31",
    postedAt: "2025-09-12",
    vendor: "v1",
    created: "2024-11-01 00:00:00.000Z"
  },
  {
    id: "c4",
    type: "支票",
    chequeNumber: "RA3044637",
    amount: 150000,
    depositedAt: "2026-02-28",
    postedAt: "2026-03-03",
    vendor: "v1",
    created: "2024-11-01 00:00:00.000Z"
  }
];

describe("vip utils", () => {
  it("filters VIP vendors", () => {
    expect(filterVipVendors(vendors, contracts).map((vendor) => vendor.id)).toEqual(["v1", "v2"]);
  });

  it("resolves vendor sales orders by vendor relation", () => {
    expect(resolveVendorSalesOrders(salesOrders, "v1").map((record) => record.id)).toEqual(["s1"]);
  });

  it("calculates VIP balance using payments as of the selected date", () => {
    expect(
      calculateVipBalance(
        [{ id: "ct-600k", amount: 600000, vendor: "v1", startedAt: "2024-11-01", created: "2024-11-01" }],
        cheques,
        [
          { id: "so-1", salesOrderNumber: "BM-1", amount: 270344, soldAt: "2025-11-03", vendor: "v1", created: "2025-11-03" },
          { id: "so-2", salesOrderNumber: "BM-2", amount: 218080, soldAt: "2026-02-02", vendor: "v1", created: "2026-02-02" }
        ],
        "v1",
        "2025-12-31"
      )
    ).toEqual({
      contractTotal: 600000,
      paidTotal: 450000,
      salesTotal: 270344,
      balance: 179656
    });
  });

  it("does not apply as-of filtering when omitted", () => {
    expect(
      calculateVipBalance(
        [
          {
            id: "ct3",
            amount: 100,
            vendor: "v1",
            startedAt: "2026-04-15 00:00:00.000Z",
            created: "2026-04-01 00:00:00.000Z"
          }
        ],
        [
          {
            id: "p3",
            type: "匯款",
            amount: 80,
            postedAt: "2026-04-16 00:00:00.000Z",
            vendor: "v1",
            created: "2026-04-01 00:00:00.000Z"
          }
        ],
        [
          {
            id: "s3",
            salesOrderNumber: "SO-003",
            amount: 40,
            soldAt: "2026-04-16 00:00:00.000Z",
            vendor: "v1",
            created: "2026-04-01 00:00:00.000Z"
          }
        ],
        "v1"
      )
    ).toEqual({
      contractTotal: 100,
      paidTotal: 80,
      salesTotal: 40,
      balance: 40
    });
  });

  it("filters contracts by as-of date", () => {
    expect(filterContractsByAsOfDate(contracts, "2026-04-15").map((record) => record.id)).toEqual(["ct1"]);
    expect(filterContractsByAsOfDate(contracts, "").map((record) => record.id)).toEqual(["ct1", "ct2"]);
  });

  it("builds payloads with trimmed values", () => {
    expect(
      buildContractPayload({
        vendor: "Alpha",
        vendorId: "v1",
        amount: 300,
        startedAt: "2026-04-01"
      })
    ).toEqual({
      amount: 300,
      startedAt: "2026-04-01",
      vendor: "v1"
    });

    expect(
      buildChequePayload({
        vendor: "Alpha",
        vendorId: "v1",
        type: "支票",
        chequeNumber: " CH-1 ",
        amount: 55.5,
        postedAt: "2026-04-01",
        registeredAt: "2026-04-02",
        depositedAt: "",
        memo: " memo "
      })
    ).toEqual({
      type: "支票",
      chequeNumber: "CH-1",
      amount: 55.5,
      postedAt: "2026-04-01",
      registeredAt: "2026-04-02",
      memo: "memo",
      vendor: "v1"
    });

    expect(
      buildChequePayload({
        vendor: "Alpha",
        vendorId: "v1",
        type: "匯款",
        chequeNumber: "CH-OLD",
        amount: 200,
        postedAt: "",
        registeredAt: "",
        depositedAt: "",
        memo: ""
      })
    ).toEqual({
      type: "匯款",
      chequeNumber: "",
      amount: 200,
      vendor: "v1"
    });

    expect(
      buildSalesOrderPayload({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: " SO-9 ",
        amount: 120,
        soldAt: "2026-04-03",
        memo: " note ",
        invoiceNumber: " AA12345678 "
      })
    ).toEqual({
      salesOrderNumber: "SO-9",
      amount: 120,
      soldAt: "2026-04-03",
      memo: "note",
      vendor: "v1",
      invoiceNumber: "AA12345678"
    });
  });

  it("allows sales orders without invoice number", () => {
    expect(
      validateSalesOrderForm({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-10",
        amount: 88,
        soldAt: "2026-04-03",
        memo: "",
        invoiceNumber: ""
      })
    ).toEqual({
      vendor: "",
      salesOrderNumber: "",
      amount: ""
    });

    expect(
      buildSalesOrderPayload({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-10",
        amount: 88,
        soldAt: "",
        memo: "",
        invoiceNumber: ""
      })
    ).toEqual({
      salesOrderNumber: "SO-10",
      amount: 88,
      vendor: "v1"
    });
  });

  it("allows negative sales order amount", () => {
    expect(
      validateSalesOrderForm({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-11",
        amount: -88,
        soldAt: "2026-04-03",
        memo: "",
        invoiceNumber: ""
      })
    ).toEqual({
      vendor: "",
      salesOrderNumber: "",
      amount: ""
    });

    expect(
      buildSalesOrderPayload({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-11",
        amount: -88,
        soldAt: "",
        memo: "",
        invoiceNumber: ""
      })
    ).toEqual({
      salesOrderNumber: "SO-11",
      amount: -88,
      vendor: "v1"
    });
  });

  it("validates contract form amount", () => {
    expect(
      validateContractForm({
        vendor: "Alpha",
        vendorId: "v1",
        amount: 0,
        startedAt: "2026-05-01"
      })
    ).toEqual({
      vendor: "",
      amount: "合約金額需大於 0"
    });
  });

  it("validates payment type as required", () => {
    expect(
      validateChequeForm({
        vendor: "Alpha",
        vendorId: "v1",
        type: "",
        chequeNumber: "",
        amount: 100,
        postedAt: "",
        registeredAt: "",
        depositedAt: "",
        memo: ""
      })
    ).toEqual({
      vendor: "",
      type: "付款方式為必選",
      amount: ""
    });
  });

  it("filters and sorts cheques", () => {
    expect(
      filterAndSortCheques(
        [
          { id: "c1", type: "支票", chequeNumber: "AAA-001", amount: 10, vendor: "v1", depositedAt: "2026-04-10", created: "2026-04-01" },
          { id: "c2", type: "匯款", chequeNumber: "BBB-001", amount: 20, vendor: "v1", postedAt: "2026-04-02", depositedAt: "2026-04-20", created: "2026-04-01" },
          { id: "c3", type: "支票", chequeNumber: "AAA-002", amount: 30, vendor: "v1", postedAt: "2026-04-08", depositedAt: "2026-04-05", created: "2026-04-01" },
          { id: "c4", type: "信用卡", chequeNumber: "AAA-003", amount: 40, vendor: "v1", postedAt: "2026-04-08", depositedAt: "2026-04-05", created: "2026-04-01" }
        ],
        {
          ...createDefaultChequeListFilters(),
          type: "支票",
          chequeNumber: "aaa",
          postedUntil: "2026-04-10",
          hasPostedAt: "yes",
          sortField: "depositedAt",
          sortOrder: "ascending"
        }
      ).map((record) => record.id)
    ).toEqual(["c3"]);
  });

  it("filters sales orders", () => {
    expect(
      filterSalesOrders(
        [
          { id: "s1", salesOrderNumber: "SO-001", amount: 10, soldAt: "2026-04-10", vendor: "v1", created: "2026-04-01" },
          { id: "s2", salesOrderNumber: "AB-002", amount: 20, soldAt: "2026-04-20", vendor: "v1", created: "2026-04-01" },
          { id: "s3", salesOrderNumber: "SO-003", amount: 30, soldAt: "2026-05-01", vendor: "v1", created: "2026-04-01" }
        ],
        {
          ...createDefaultSalesOrderListFilters(),
          salesOrderNumber: "so",
          soldDateRange: ["2026-04-01", "2026-04-30"]
        }
      ).map((record) => record.id)
    ).toEqual(["s1"]);
  });

  it("filters cheque and sales order records by as-of date", () => {
    expect(
      filterChequesByAsOfDate(
        [
          { id: "c1", type: "支票", chequeNumber: "AAA-001", amount: 10, vendor: "v1", postedAt: "2026-04-10", created: "2026-04-01" },
          { id: "c2", type: "匯款", chequeNumber: "BBB-001", amount: 20, vendor: "v1", depositedAt: "2026-04-20", created: "2026-04-01" },
          { id: "c3", type: "信用卡", chequeNumber: "CCC-001", amount: 30, vendor: "v1", depositedAt: "2026-04-05", created: "2026-04-01" }
        ],
        "2026-04-10"
      ).map((record) => record.id)
    ).toEqual(["c1"]);

    expect(
      filterSalesOrdersByAsOfDate(
        [
          { id: "s1", salesOrderNumber: "SO-001", amount: 10, soldAt: "2026-04-10", vendor: "v1", created: "2026-04-01" },
          { id: "s2", salesOrderNumber: "SO-002", amount: 20, soldAt: "2026-04-20", vendor: "v1", created: "2026-04-01" },
          { id: "s3", salesOrderNumber: "SO-003", amount: 30, vendor: "v1", created: "2026-04-01" }
        ],
        "2026-04-10"
      ).map((record) => record.id)
    ).toEqual(["s1"]);
  });

});
