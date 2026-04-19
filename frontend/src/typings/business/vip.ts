export type ChequeRecord = {
  id: string;
  chequeNumber?: string;
  amount: number;
  depositedAt?: string;
  postedAt?: string;
  registeredAt?: string;
  memo?: string;
  vendor: string;
  created: string;
  updated?: string;
};

export type ChequePayload = {
  chequeNumber?: string;
  amount: number;
  depositedAt?: string;
  postedAt?: string;
  registeredAt?: string;
  memo?: string;
  vendor: string;
};

export type SalesOrderRecord = {
  id: string;
  salesOrderNumber?: string;
  amount?: number;
  soldAt?: string;
  memo?: string;
  vendor: string;
  invoices?: string[];
  created: string;
  updated?: string;
};

export type SalesOrderPayload = {
  salesOrderNumber: string;
  amount?: number;
  soldAt?: string;
  memo?: string;
  vendor: string;
  invoices?: string[];
};

export type ContractRecord = {
  id: string;
  amount?: number;
  startedAt?: string;
  vendor: string;
  created: string;
  updated?: string;
};

export type ContractPayload = {
  amount: number;
  startedAt?: string;
  vendor: string;
};

export type ChequeFormState = {
  vendor: string;
  vendorId: string;
  chequeNumber: string;
  amount: number | null;
  postedAt: string;
  registeredAt: string;
  depositedAt: string;
  memo: string;
};

export type SalesOrderFormState = {
  vendor: string;
  vendorId: string;
  salesOrderNumber: string;
  amount: number | null;
  soldAt: string;
  memo: string;
  invoiceIds: string[];
};

export type ContractFormState = {
  vendor: string;
  vendorId: string;
  amount: number | null;
  startedAt: string;
};

export type ChequeFormErrors = {
  vendor: string;
  amount: string;
};

export type SalesOrderFormErrors = {
  vendor: string;
  salesOrderNumber: string;
  amount: string;
  invoiceIds: string;
};

export type ContractFormErrors = {
  vendor: string;
  amount: string;
};

export type ChequeListFilters = {
  chequeNumber: string;
  depositedUntil: string;
  hasPostedAt: "all" | "yes" | "no";
  sortField: "" | "depositedAt" | "postedAt";
  sortOrder: "" | "ascending" | "descending";
};

export type SalesOrderListFilters = {
  salesOrderNumber: string;
  soldDateRange: string[];
};

export type VipBalanceSummary = {
  contractTotal: number;
  salesTotal: number;
  balance: number;
};
