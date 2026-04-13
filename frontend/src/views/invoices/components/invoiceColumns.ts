import type { InvoiceListSortOption } from "@/typings/business/invoice";

export const invoiceColumns = [
  { key: "vendorName", label: "廠商" },
  { key: "invoiceNumber", label: "發票號碼" },
  { key: "memo", label: "備註" },
  { key: "price", label: "金額" },
  { key: "invoicedAt", label: "開立日期" },
  { key: "paidAt", label: "付款日期" },
  { key: "created", label: "建立時間" }
] as const;

export const invoiceSortOptions: Array<{ label: string; value: InvoiceListSortOption }> = [
  { label: "建立時間新到舊", value: "created-desc" },
  { label: "建立時間舊到新", value: "created-asc" },
  { label: "金額高到低", value: "price-desc" },
  { label: "金額低到高", value: "price-asc" },
  { label: "開立日期新到舊", value: "date-desc" },
  { label: "開立日期舊到新", value: "date-asc" },
  { label: "付款日期新到舊", value: "paid-desc" },
  { label: "付款日期舊到新", value: "paid-asc" }
];
