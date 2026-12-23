export type PaymentType = "支票" | "匯款" | "信用卡";

export type ChequeRecord = {
  id: string;
  type: PaymentType;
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
  type: PaymentType;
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
  invoiceNumber?: string;
  created: string;
  updated?: string;
};

export type SalesOrderPayload = {
  salesOrderNumber: string;
  amount?: number;
  soldAt?: string;
  memo?: string;
  vendor: string;
  invoiceNumber?: string;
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
  type: PaymentType | "";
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
  invoiceNumber: string;
};

export type ContractFormState = {
  vendor: string;
  vendorId: string;
  amount: number | null;
  startedAt: string;
};

export type ChequeFormErrors = {
  vendor: string;
  type: string;
  amount: string;
};

export type SalesOrderFormErrors = {
  vendor: string;
  salesOrderNumber: string;
  amount: string;
};

export type ContractFormErrors = {
  vendor: string;
  amount: string;
};

export type ChequeListFilters = {
  type: "" | PaymentType;
  chequeNumber: string;
  postedUntil: string;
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
  paidTotal: number;
  salesTotal: number;
  balance: number;
};
