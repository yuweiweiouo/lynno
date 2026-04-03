import type { EChartsOption } from "echarts";

import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

export type PaymentMonthlyReportFilters = {
  paidMonthRange: string[];
  vendorId: string;
};

export type PaymentMonthlyReportRow = {
  month: string;
  totalPrice: number;
};

export function createDefaultPaymentMonthlyReportFilters(now = new Date()): PaymentMonthlyReportFilters {
  const year = String(now.getFullYear());

  return {
    paidMonthRange: [`${year}-01`, `${year}-12`],
    vendorId: ""
  };
}

export function validatePaymentMonthlyReportFilters(filters: PaymentMonthlyReportFilters) {
  return filters.paidMonthRange.length === 2 ? "" : "付款月份區間為必填";
}

function createMonthList(start: string, end: string) {
  const months: string[] = [];
  const [startYearText = "0", startMonthText = "1"] = start.split("-");
  const [endYearText = "0", endMonthText = "1"] = end.split("-");
  const startYear = Number(startYearText);
  const startMonth = Number(startMonthText);
  const endYear = Number(endYearText);
  const endMonth = Number(endMonthText);
  const cursor = new Date(startYear, startMonth - 1, 1);
  const last = new Date(endYear, endMonth - 1, 1);

  while (cursor <= last) {
    months.push(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`);
    cursor.setMonth(cursor.getMonth() + 1);
  }

  return months;
}

export function buildPaymentMonthlyReport(invoices: InvoiceRecord[], filters: PaymentMonthlyReportFilters) {
  const [startMonth, endMonth] = filters.paidMonthRange;

  if (!startMonth || !endMonth) {
    return [];
  }

  const totals = new Map<string, number>();

  createMonthList(startMonth, endMonth).forEach(month => {
    totals.set(month, 0);
  });

  invoices.forEach(invoice => {
    const paidMonth = invoice.paidAt.slice(0, 7);

    if (paidMonth < startMonth || paidMonth > endMonth) {
      return;
    }

    if (filters.vendorId && invoice.vendor_id !== filters.vendorId) {
      return;
    }

    totals.set(paidMonth, (totals.get(paidMonth) ?? 0) + (invoice.price ?? 0));
  });

  return Array.from(totals.entries()).map(([month, totalPrice]) => ({
    month,
    totalPrice
  }));
}

export function buildPaymentMonthlyChartOption(
  rows: PaymentMonthlyReportRow[],
  invoices: InvoiceRecord[],
  vendors: VendorRecord[],
  filters: PaymentMonthlyReportFilters
): EChartsOption {
  if (filters.vendorId) {
    const vendorName = vendors.find(vendor => vendor.id === filters.vendorId)?.name ?? "付款總金額";

    return {
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        confine: true
      },
      grid: {
        left: "3%",
        right: "4%",
        top: 56,
        bottom: "3%",
        containLabel: true
      },
      xAxis: {
        type: "category",
        data: rows.map(row => row.month),
        axisLabel: { color: "#909399" }
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#909399" }
      },
      series: [
        {
          name: vendorName,
          type: "bar",
          barMaxWidth: 42,
          itemStyle: {
            color: "#409eff",
            borderRadius: [4, 4, 0, 0]
          },
          data: rows.map(row => row.totalPrice)
        }
      ]
    };
  }

  const [startMonth = "", endMonth = ""] = filters.paidMonthRange;
  const months = rows.map(row => row.month);
  const vendorIds = Array.from(
    new Set(
      invoices
        .filter(invoice => {
          const paidMonth = invoice.paidAt.slice(0, 7);
          return paidMonth >= startMonth && paidMonth <= endMonth;
        })
        .map(invoice => invoice.vendor_id)
    )
  );

  const series: Array<{
    name: string;
    type: "bar";
    stack: string;
    emphasis: { focus: "series" };
    itemStyle: { color: string };
    data: number[];
  }> = vendorIds.map((vendorId, index) => {
    const vendorName = vendors.find(vendor => vendor.id === vendorId)?.name ?? vendorId;
    const colorPalette = ["#409eff", "#67c23a", "#e6a23c", "#f56c6c", "#909399", "#9b59b6"];

    return {
      name: vendorName,
      type: "bar",
      stack: "payment-total",
      emphasis: { focus: "series" },
      itemStyle: {
        color: colorPalette[index % colorPalette.length] ?? "#409eff"
      },
      data: months.map(month =>
        invoices
          .filter(invoice => invoice.vendor_id === vendorId && invoice.paidAt.slice(0, 7) === month)
          .reduce((total, invoice) => total + (invoice.price ?? 0), 0)
      )
    };
  });

  return {
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      confine: true
    },
    grid: {
      left: "3%",
      right: "4%",
      top: 88,
      bottom: "3%",
      containLabel: true
    },
    legend: {
      type: "scroll",
      top: 8,
      left: 16,
      right: 16,
      itemGap: 16,
      data: series.map(item => item.name as string)
    },
    xAxis: {
      type: "category",
      data: months,
      axisLabel: { color: "#909399" }
    },
    yAxis: {
      type: "value",
      axisLabel: { color: "#909399" }
    },
    series
  };
}
