import type { VendorRecord } from "./vendor";

export type InvoicePayload = {
  vendor_id: string;
  invoiceNumber: string;
  invoicedAt: string;
  paidAt: string;
  memo?: string;
  price?: number;
};

export type InvoiceRecord = InvoicePayload & {
  id: string;
  created: string;
  updated?: string;
};

export type InvoiceFormState = {
  vendor: string;
  vendorId: string;
  invoiceNumber: string;
  price: string;
  invoicedAt: string;
  paidAt: string;
  memo: string;
};

export type InvoiceFormErrors = {
  vendor: string;
  invoiceNumber: string;
  invoicedAt: string;
  paidAt: string;
  memo: string;
};

export type InvoiceFormSnapshot = {
  form: InvoiceFormState;
  errors: InvoiceFormErrors;
};

export type InvoiceListSortOption =
  | "created-desc"
  | "created-asc"
  | "price-desc"
  | "price-asc"
  | "date-desc"
  | "date-asc"
  | "paid-desc"
  | "paid-asc";

export type InvoiceListFilters = {
  keyword: string;
  vendorId: string;
  invoicedMonthRange: string[];
  paidMonthRange: string[];
  createdMonthRange: string[];
  sortOption: InvoiceListSortOption;
};

export type InvoiceRow = InvoiceRecord & {
  vendorName: string;
};

export type RecordFieldError = {
  code?: string;
  message?: string;
};

export type RecordErrorResponse = {
  message?: string;
  status?: number;
  data?: Record<string, RecordFieldError>;
  response?: {
    message?: string;
    status?: number;
    data?: Record<string, RecordFieldError>;
  };
};

export type InvoiceFilterContext = {
  invoices: InvoiceRecord[];
  vendors: VendorRecord[];
  filters: InvoiceListFilters;
};
