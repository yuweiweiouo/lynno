import type { InvoiceRecord } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

export type DashboardStats = {
  totalInvoiceCount: number;
  currentMonthInvoiceCount: number;
  totalVendorCount: number;
};

export function buildDashboardStats(
  invoices: InvoiceRecord[],
  vendors: VendorRecord[],
  currentYearMonth: string
): DashboardStats {
  return {
    totalInvoiceCount: invoices.length,
    currentMonthInvoiceCount: invoices.filter((invoice) => invoice.invoicedAt.slice(0, 7) === currentYearMonth).length,
    totalVendorCount: vendors.length
  };
}

export function buildDashboardStatusMessage(options: { invoicesFailed: boolean; vendorsFailed: boolean }) {
  if (options.invoicesFailed && options.vendorsFailed) {
    return "發票資料暫時無法讀取，廠商資料暫時無法讀取";
  }

  if (options.invoicesFailed) {
    return "發票資料暫時無法讀取";
  }

  if (options.vendorsFailed) {
    return "廠商資料暫時無法讀取";
  }

  return "";
}
