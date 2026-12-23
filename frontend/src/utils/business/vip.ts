import type {
  ChequeListFilters,
  ChequeFormErrors,
  ChequeFormState,
  ChequePayload,
  ChequeRecord,
  ContractFormErrors,
  ContractFormState,
  ContractPayload,
  ContractRecord,
  PaymentType,
  SalesOrderListFilters,
  SalesOrderFormErrors,
  SalesOrderFormState,
  SalesOrderPayload,
  SalesOrderRecord,
  VipBalanceSummary
} from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";

export const PAYMENT_TYPE_OPTIONS: readonly PaymentType[] = ["支票", "匯款", "信用卡"] as const;

export function isPaymentType(value: string): value is PaymentType {
  return PAYMENT_TYPE_OPTIONS.includes(value as PaymentType);
}

export function createDefaultChequeForm(): ChequeFormState {
  return {
    vendor: "",
    vendorId: "",
    type: "",
    chequeNumber: "",
    amount: null,
    postedAt: "",
    registeredAt: "",
    depositedAt: "",
    memo: ""
  };
}

export function createDefaultSalesOrderForm(): SalesOrderFormState {
  return {
    vendor: "",
    vendorId: "",
    salesOrderNumber: "",
    amount: null,
    soldAt: "",
    memo: "",
    invoiceNumber: ""
  };
}

export function createDefaultContractForm(): ContractFormState {
  return {
    vendor: "",
    vendorId: "",
    amount: null,
    startedAt: ""
  };
}

export function createDefaultChequeErrors(): ChequeFormErrors {
  return {
    vendor: "",
    type: "",
    amount: ""
  };
}

export function createDefaultChequeListFilters(): ChequeListFilters {
  return {
    type: "",
    chequeNumber: "",
    postedUntil: "",
    hasPostedAt: "all",
    sortField: "",
    sortOrder: ""
  };
}

export function createDefaultSalesOrderListFilters(): SalesOrderListFilters {
  return {
    salesOrderNumber: "",
    soldDateRange: []
  };
}

export function createDefaultSalesOrderErrors(): SalesOrderFormErrors {
  return {
    vendor: "",
    salesOrderNumber: "",
    amount: ""
  };
}

export function createDefaultContractErrors(): ContractFormErrors {
  return {
    vendor: "",
    amount: ""
  };
}

export function filterVipVendors(vendors: VendorRecord[], contracts: ContractRecord[] = []) {
  const contractVendorIds = new Set(contracts.map((contract) => contract.vendor));

  return vendors.filter((vendor) => vendor.isVip || contractVendorIds.has(vendor.id));
}

export function resolveVendorCheques(cheques: ChequeRecord[], vendorId: string) {
  return cheques.filter((cheque) => cheque.vendor === vendorId);
}

export function resolveVendorContracts(contracts: ContractRecord[], vendorId: string) {
  return contracts.filter((contract) => contract.vendor === vendorId);
}

export function resolveDateValue(value?: string) {
  return value?.slice(0, 10) ?? "";
}

export function resolveChequeAsOfDate(cheque: ChequeRecord) {
  return resolveDateValue(cheque.postedAt);
}

export function filterChequesByAsOfDate(cheques: ChequeRecord[], asOfDate: string) {
  if (!asOfDate) {
    return cheques;
  }

  return cheques.filter((cheque) => {
    const effectiveDate = resolveChequeAsOfDate(cheque);
    return effectiveDate !== "" && effectiveDate <= asOfDate;
  });
}

export function filterSalesOrdersByAsOfDate(salesOrders: SalesOrderRecord[], asOfDate: string) {
  if (!asOfDate) {
    return salesOrders;
  }

  return salesOrders.filter((salesOrder) => {
    const soldAt = resolveDateValue(salesOrder.soldAt);
    return soldAt !== "" && soldAt <= asOfDate;
  });
}

export function resolveCurrentDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function resolveContractStatus(contract: ContractRecord, referenceDate: string) {
  const startedAt = resolveDateValue(contract.startedAt);

  if (startedAt && startedAt > referenceDate) {
    return "pending" as const;
  }

  return "active" as const;
}

function isContractEffective(contract: ContractRecord, referenceDate: string) {
  return resolveContractStatus(contract, referenceDate) === "active";
}

export function filterContractsByAsOfDate(contracts: ContractRecord[], asOfDate: string) {
  if (!asOfDate) {
    return contracts;
  }

  return contracts.filter((contract) => isContractEffective(contract, asOfDate));
}

function compareOptionalDate(a?: string, b?: string, order: "ascending" | "descending" = "ascending") {
  const left = resolveDateValue(a);
  const right = resolveDateValue(b);

  if (!left && !right) {
    return 0;
  }

  if (!left) {
    return 1;
  }

  if (!right) {
    return -1;
  }

  if (left === right) {
    return 0;
  }

  const result = left > right ? 1 : -1;
  return order === "ascending" ? result : -result;
}

export function filterAndSortCheques(cheques: ChequeRecord[], filters: ChequeListFilters) {
  const keyword = filters.chequeNumber.trim().toLowerCase();

  const filtered = cheques.filter((cheque) => {
    const chequeNumber = (cheque.chequeNumber ?? "").toLowerCase();
    const postedAt = resolveDateValue(cheque.postedAt);

    if (filters.type && cheque.type !== filters.type) {
      return false;
    }

    if (keyword && !chequeNumber.includes(keyword)) {
      return false;
    }

    if (filters.postedUntil) {
      if (!postedAt) {
        return false;
      }

      if (postedAt > filters.postedUntil) {
        return false;
      }
    }

    if (filters.hasPostedAt === "yes" && !postedAt) {
      return false;
    }

    if (filters.hasPostedAt === "no" && postedAt) {
      return false;
    }

    return true;
  });

  if (!filters.sortField || !filters.sortOrder) {
    return filtered;
  }

  const sortOrder = filters.sortOrder as "ascending" | "descending";

  return [...filtered].sort((left, right) => {
    if (filters.sortField === "depositedAt") {
      return compareOptionalDate(left.depositedAt, right.depositedAt, sortOrder);
    }

    return compareOptionalDate(left.postedAt, right.postedAt, sortOrder);
  });
}

export function filterSalesOrders(salesOrders: SalesOrderRecord[], filters: SalesOrderListFilters) {
  const keyword = filters.salesOrderNumber.trim().toLowerCase();

  return salesOrders.filter((salesOrder) => {
    const salesOrderNumber = (salesOrder.salesOrderNumber ?? "").toLowerCase();
    const soldAt = resolveDateValue(salesOrder.soldAt);

    if (keyword && !salesOrderNumber.includes(keyword)) {
      return false;
    }

    if (filters.soldDateRange.length === 2) {
      const [startDate, endDate] = filters.soldDateRange;

      if (!soldAt) {
        return false;
      }

      if (startDate && soldAt < startDate) {
        return false;
      }

      if (endDate && soldAt > endDate) {
        return false;
      }
    }

    return true;
  });
}

export function resolveVendorSalesOrders(salesOrders: SalesOrderRecord[], vendorId: string) {
  return salesOrders.filter((salesOrder) => salesOrder.vendor === vendorId);
}

export function calculateVipBalance(
  contracts: ContractRecord[],
  cheques: ChequeRecord[],
  salesOrders: SalesOrderRecord[],
  vendorId: string,
  asOfDate = ""
): VipBalanceSummary {
  const scopedContracts = filterContractsByAsOfDate(resolveVendorContracts(contracts, vendorId), asOfDate);
  const contractTotal = scopedContracts.reduce((total, contract) => total + (contract.amount ?? 0), 0);
  const scopedCheques = filterChequesByAsOfDate(resolveVendorCheques(cheques, vendorId), asOfDate);
  const paidTotal = scopedCheques.reduce((total, cheque) => total + (cheque.amount ?? 0), 0);
  const scopedSalesOrders = filterSalesOrdersByAsOfDate(resolveVendorSalesOrders(salesOrders, vendorId), asOfDate);
  const salesTotal = scopedSalesOrders.reduce(
    (total, salesOrder) => total + (salesOrder.amount ?? 0),
    0
  );

  return {
    contractTotal,
    paidTotal,
    salesTotal,
    balance: paidTotal - salesTotal
  };
}

export function validateChequeForm(form: ChequeFormState): ChequeFormErrors {
  const amount = form.amount ?? Number.NaN;

  return {
    vendor: form.vendorId.trim() ? "" : "廠商為必填",
    type: isPaymentType(form.type) ? "" : "付款方式為必選",
    amount: Number.isFinite(amount) && amount > 0 ? "" : "付款金額需大於 0"
  };
}

export function validateSalesOrderForm(form: SalesOrderFormState): SalesOrderFormErrors {
  const amount = form.amount ?? Number.NaN;

  return {
    vendor: form.vendorId.trim() ? "" : "廠商為必填",
    salesOrderNumber: form.salesOrderNumber.trim() ? "" : "銷貨單號為必填",
    amount: Number.isFinite(amount) ? "" : "銷貨金額為必填"
  };
}

export function validateContractForm(form: ContractFormState): ContractFormErrors {
  const amount = form.amount ?? Number.NaN;

  return {
    vendor: form.vendorId.trim() ? "" : "廠商為必填",
    amount: Number.isFinite(amount) && amount > 0 ? "" : "合約金額需大於 0"
  };
}

export function hasChequeErrors(errors: ChequeFormErrors) {
  return Object.values(errors).some(Boolean);
}

export function hasSalesOrderErrors(errors: SalesOrderFormErrors) {
  return Object.values(errors).some(Boolean);
}

export function hasContractErrors(errors: ContractFormErrors) {
  return Object.values(errors).some(Boolean);
}

export function buildChequePayload(form: ChequeFormState): ChequePayload {
  const payload: ChequePayload = {
    type: form.type as PaymentType,
    amount: form.amount ?? 0,
    vendor: form.vendorId
  };

  if (form.type === "支票") {
    if (form.chequeNumber.trim()) {
      payload.chequeNumber = form.chequeNumber.trim();
    }
  } else {
    payload.chequeNumber = "";
  }

  if (form.postedAt.trim()) {
    payload.postedAt = form.postedAt;
  }

  if (form.registeredAt.trim()) {
    payload.registeredAt = form.registeredAt;
  }

  if (form.depositedAt.trim()) {
    payload.depositedAt = form.depositedAt;
  }

  if (form.memo.trim()) {
    payload.memo = form.memo.trim();
  }

  return payload;
}

export function buildSalesOrderPayload(form: SalesOrderFormState): SalesOrderPayload {
  const payload: SalesOrderPayload = {
    salesOrderNumber: form.salesOrderNumber.trim(),
    amount: form.amount ?? 0,
    vendor: form.vendorId
  };

  if (form.soldAt.trim()) {
    payload.soldAt = form.soldAt;
  }

  if (form.memo.trim()) {
    payload.memo = form.memo.trim();
  }

  if (form.invoiceNumber.trim()) {
    payload.invoiceNumber = form.invoiceNumber.trim();
  }

  return payload;
}

export function buildContractPayload(form: ContractFormState): ContractPayload {
  const payload: ContractPayload = {
    amount: form.amount ?? 0,
    vendor: form.vendorId
  };

  if (form.startedAt.trim()) {
    payload.startedAt = form.startedAt;
  }

  return payload;
}
