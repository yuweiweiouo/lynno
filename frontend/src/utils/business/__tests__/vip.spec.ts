import { describe, expect, it } from "vitest";

import type { InvoiceRecord } from "@/typings/business/invoice";
import type { ContractRecord, SalesOrderRecord } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import {
  buildContractPayload,
  buildChequePayload,
  buildSalesOrderPayload,
  calculateVipBalance,
  createDefaultChequeListFilters,
  createDefaultSalesOrderListFilters,
  filterChequesByAsOfDate,
  filterAndSortCheques,
  filterSalesOrdersByAsOfDate,
  filterSalesOrders,
  filterVipVendors,
  resolveVendorSalesOrders,
  validateSalesOrderForm,
  validateContractForm
} from "../vip";

const vendors: VendorRecord[] = [
  { id: "v1", name: "Alpha", isVip: true, created: "2026-04-01 00:00:00.000Z" },
  { id: "v2", name: "Beta", isVip: false, created: "2026-04-01 00:00:00.000Z" }
];

const invoices: InvoiceRecord[] = [
  {
    id: "i1",
    vendor: "v1",
    invoiceNumber: "AA12345678",
    invoicedAt: "2026-04-01 00:00:00.000Z",
    paidAt: "2026-04-05 00:00:00.000Z",
    price: 100,
    created: "2026-04-01 00:00:00.000Z",
    memo: ""
  },
  {
    id: "i2",
    vendor: "v2",
    invoiceNumber: "BB12345678",
    invoicedAt: "2026-04-02 00:00:00.000Z",
    paidAt: "2026-04-06 00:00:00.000Z",
    price: 50,
    created: "2026-04-02 00:00:00.000Z",
    memo: ""
  }
];

const salesOrders: SalesOrderRecord[] = [
  {
    id: "s1",
    salesOrderNumber: "SO-001",
    amount: 30,
    soldAt: "2026-04-03 00:00:00.000Z",
    vendor: "v1",
    invoices: ["i1"],
    created: "2026-04-03 00:00:00.000Z"
  },
  {
    id: "s2",
    salesOrderNumber: "SO-002",
    amount: 20,
    soldAt: "2026-05-03 00:00:00.000Z",
    vendor: "v2",
    invoices: ["i2"],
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

describe("vip utils", () => {
  it("filters VIP vendors", () => {
    expect(filterVipVendors(vendors, contracts).map((vendor) => vendor.id)).toEqual(["v1", "v2"]);
  });

  it("resolves vendor sales orders by vendor relation", () => {
    expect(resolveVendorSalesOrders(salesOrders, "v1").map((record) => record.id)).toEqual(["s1"]);
  });

  it("calculates VIP balance", () => {
    expect(
      calculateVipBalance(
        contracts,
        salesOrders,
        "v1",
        "2026-04-15"
      )
    ).toEqual({
      contractTotal: 80,
      salesTotal: 30,
      balance: 50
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
      salesTotal: 40,
      balance: 60
    });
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
        chequeNumber: " CH-1 ",
        amount: 55.5,
        postedAt: "2026-04-01",
        registeredAt: "2026-04-02",
        depositedAt: "",
        memo: " memo "
      })
    ).toEqual({
      chequeNumber: "CH-1",
      amount: 55.5,
      postedAt: "2026-04-01",
      registeredAt: "2026-04-02",
      memo: "memo",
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
        invoiceIds: ["i1"]
      })
    ).toEqual({
      salesOrderNumber: "SO-9",
      amount: 120,
      soldAt: "2026-04-03",
      memo: "note",
      vendor: "v1",
      invoices: ["i1"]
    });
  });

  it("allows sales orders without linked invoices", () => {
    expect(
      validateSalesOrderForm({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-10",
        amount: 88,
        soldAt: "2026-04-03",
        memo: "",
        invoiceIds: []
      })
    ).toEqual({
      vendor: "",
      salesOrderNumber: "",
      amount: "",
      invoiceIds: ""
    });

    expect(
      buildSalesOrderPayload({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-10",
        amount: 88,
        soldAt: "",
        memo: "",
        invoiceIds: []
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
        invoiceIds: []
      })
    ).toEqual({
      vendor: "",
      salesOrderNumber: "",
      amount: "",
      invoiceIds: ""
    });

    expect(
      buildSalesOrderPayload({
        vendor: "Alpha",
        vendorId: "v1",
        salesOrderNumber: "SO-11",
        amount: -88,
        soldAt: "",
        memo: "",
        invoiceIds: []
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

  it("filters and sorts cheques", () => {
    expect(
      filterAndSortCheques(
        [
          { id: "c1", chequeNumber: "AAA-001", amount: 10, vendor: "v1", depositedAt: "2026-04-10", created: "2026-04-01" },
          { id: "c2", chequeNumber: "BBB-001", amount: 20, vendor: "v1", postedAt: "2026-04-02", depositedAt: "2026-04-20", created: "2026-04-01" },
          { id: "c3", chequeNumber: "AAA-002", amount: 30, vendor: "v1", postedAt: "2026-04-08", depositedAt: "2026-04-05", created: "2026-04-01" }
        ],
        {
          ...createDefaultChequeListFilters(),
          chequeNumber: "aaa",
          depositedUntil: "2026-04-10",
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
          { id: "c1", chequeNumber: "AAA-001", amount: 10, vendor: "v1", postedAt: "2026-04-10", created: "2026-04-01" },
          { id: "c2", chequeNumber: "BBB-001", amount: 20, vendor: "v1", depositedAt: "2026-04-20", created: "2026-04-01" },
          { id: "c3", chequeNumber: "CCC-001", amount: 30, vendor: "v1", depositedAt: "2026-04-05", created: "2026-04-01" }
        ],
        "2026-04-10"
      ).map((record) => record.id)
    ).toEqual(["c1", "c3"]);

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
