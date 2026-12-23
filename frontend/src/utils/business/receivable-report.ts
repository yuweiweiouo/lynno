import type { EChartsOption } from "echarts";

import type { VendorRecord } from "@/typings/business/vendor";
import type { ChequeRecord, ContractRecord, SalesOrderRecord } from "@/typings/business/vip";
import { calculateVipBalance, filterVipVendors } from "./vip";

export type ReceivableVendorStatusFilter = "all" | "active" | "terminated";
export type ReceivableBalanceStatusFilter = "all" | "insufficient" | "sufficient";
export type ReceivableBalanceStatus = "insufficient" | "zero" | "sufficient";

export type ReceivableReportFilters = {
  asOfDate: string;
  vendorStatus: ReceivableVendorStatusFilter;
  balanceStatus: ReceivableBalanceStatusFilter;
  keyword: string;
};

export type ReceivableReportRow = {
  vendorId: string;
  vendorName: string;
  isVip: boolean;
  contractTotal: number;
  paidTotal: number;
  unpaidContractTotal: number;
  salesTotal: number;
  balance: number;
  status: ReceivableBalanceStatus;
};

export type ReceivableReportSummary = {
  vendorCount: number;
  insufficientCount: number;
  contractTotal: number;
  paidTotal: number;
  salesTotal: number;
  balanceTotal: number;
};

export function createDefaultReceivableReportFilters(): ReceivableReportFilters {
  return {
    asOfDate: "",
    vendorStatus: "all",
    balanceStatus: "all",
    keyword: ""
  };
}

function resolveBalanceStatus(balance: number): ReceivableBalanceStatus {
  if (balance < 0) {
    return "insufficient";
  }

  if (balance === 0) {
    return "zero";
  }

  return "sufficient";
}

export function buildReceivableReportRows(
  vendors: VendorRecord[],
  contracts: ContractRecord[],
  cheques: ChequeRecord[],
  salesOrders: SalesOrderRecord[],
  filters: ReceivableReportFilters
): ReceivableReportRow[] {
  const keyword = filters.keyword.trim().toLowerCase();

  return filterVipVendors(vendors, contracts)
    .map((vendor) => {
      const summary = calculateVipBalance(contracts, cheques, salesOrders, vendor.id, filters.asOfDate);

      return {
        vendorId: vendor.id,
        vendorName: vendor.name,
        isVip: vendor.isVip,
        contractTotal: summary.contractTotal,
        paidTotal: summary.paidTotal,
        unpaidContractTotal: summary.contractTotal - summary.paidTotal,
        salesTotal: summary.salesTotal,
        balance: summary.balance,
        status: resolveBalanceStatus(summary.balance)
      };
    })
    .filter((row) => {
      if (filters.vendorStatus === "active" && !row.isVip) {
        return false;
      }

      if (filters.vendorStatus === "terminated" && row.isVip) {
        return false;
      }

      if (filters.balanceStatus === "insufficient" && row.balance >= 0) {
        return false;
      }

      if (filters.balanceStatus === "sufficient" && row.balance < 0) {
        return false;
      }

      if (keyword && !row.vendorName.toLowerCase().includes(keyword)) {
        return false;
      }

      return true;
    })
    .sort((left, right) => {
      if (left.balance !== right.balance) {
        return left.balance - right.balance;
      }

      return left.vendorName.localeCompare(right.vendorName, "zh-Hant");
    });
}

export function summarizeReceivableReport(rows: ReceivableReportRow[]): ReceivableReportSummary {
  return rows.reduce<ReceivableReportSummary>(
    (summary, row) => ({
      vendorCount: summary.vendorCount + 1,
      insufficientCount: summary.insufficientCount + (row.balance < 0 ? 1 : 0),
      contractTotal: summary.contractTotal + row.contractTotal,
      paidTotal: summary.paidTotal + row.paidTotal,
      salesTotal: summary.salesTotal + row.salesTotal,
      balanceTotal: summary.balanceTotal + row.balance
    }),
    {
      vendorCount: 0,
      insufficientCount: 0,
      contractTotal: 0,
      paidTotal: 0,
      salesTotal: 0,
      balanceTotal: 0
    }
  );
}

export function buildReceivableBalanceChartOption(rows: ReceivableReportRow[]): EChartsOption {
  return {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      confine: true
    },
    grid: {
      left: "3%",
      right: "4%",
      top: 32,
      bottom: rows.length > 6 ? 72 : 36,
      containLabel: true
    },
    xAxis: {
      type: "category",
      data: rows.map((row) => row.vendorName),
      axisLabel: {
        color: "#909399",
        rotate: rows.length > 6 ? 30 : 0,
        interval: 0
      }
    },
    yAxis: {
      type: "value",
      axisLabel: { color: "#909399" }
    },
    series: [
      {
        name: "目前餘額",
        type: "bar",
        barMaxWidth: 42,
        data: rows.map((row) => ({
          value: row.balance,
          itemStyle: {
            color: row.balance < 0 ? "#f56c6c" : row.balance === 0 ? "#909399" : "#409eff",
            borderRadius: row.balance < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0]
          }
        }))
      }
    ]
  };
}
