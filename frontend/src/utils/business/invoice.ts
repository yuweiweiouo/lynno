import type {
  InvoiceFormErrors,
  InvoiceFormSnapshot,
  InvoicePayload,
  InvoiceFormState,
  InvoiceListFilters,
  InvoiceRecord,
  InvoiceRow,
  RecordFieldError,
  RecordErrorResponse
} from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";

export const FIELD_LABELS: Record<string, string> = {
  vendor: "廠商",
  isVip: "VIP 合約廠商",
  invoiceNumber: "發票號碼",
  type: "付款方式",
  chequeNumber: "支票號碼",
  salesOrderNumber: "銷貨單號",
  invoices: "綁定發票",
  price: "金額",
  amount: "金額",
  invoicedAt: "開立日期",
  paidAt: "付款日期",
  depositedAt: "到期日",
  postedAt: "入帳日期",
  soldAt: "銷貨日期",
  startedAt: "生效日",
  memo: "備註"
};

export function createInvoiceFormState(): InvoiceFormSnapshot {
  return {
    form: {
      vendor: "",
      vendorId: "",
      invoiceNumber: "",
      price: "",
      invoicedAt: "",
      paidAt: "",
      memo: ""
    },
    errors: {
      vendor: "",
      invoiceNumber: "",
      invoicedAt: "",
      paidAt: "",
      memo: ""
    }
  };
}

export function resetInvoiceFormState(): InvoiceFormSnapshot {
  return createInvoiceFormState();
}

export function getCurrentYearMonth(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
}

export function getYearMonth(value: string) {
  return value.slice(0, 7);
}

export function formatCreatedAt(value: string) {
  return value.replace("T", " ").slice(0, 16);
}

export function formatDateOnly(value?: string) {
  return value ? value.slice(0, 10) : "-";
}

export function formatCurrency(value?: number) {
  if (value === undefined || value === null) {
    return "-";
  }

  return new Intl.NumberFormat("zh-TW").format(value);
}

export function resolveInvoiceVendorName(invoice: InvoiceRecord, vendors: VendorRecord[]) {
  return vendors.find((vendor) => vendor.id === invoice.vendor)?.name || "";
}

export function filterVendorOptions(vendors: VendorRecord[], keyword: string) {
  const normalizedKeyword = keyword.trim().toLowerCase();

  if (!normalizedKeyword) {
    return vendors;
  }

  return vendors.filter((vendor) => vendor.name.toLowerCase().includes(normalizedKeyword));
}

export function sanitizeInvoiceNumber(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function validateInvoiceForm(state: InvoiceFormState): InvoiceFormErrors {
  return {
    vendor: state.vendorId.trim() ? "" : "廠商為必填",
    invoiceNumber: state.invoiceNumber.trim() ? "" : "發票號碼為必填",
    invoicedAt: state.invoicedAt.trim() ? "" : "開立日期為必填",
    paidAt: state.paidAt.trim() ? "" : "付款日期為必填",
    memo: ""
  };
}

export function hasInvoiceFormErrors(errors: InvoiceFormErrors) {
  return Object.values(errors).some(Boolean);
}

export function buildInvoicePayload(state: InvoiceFormState) {
  const payload: InvoicePayload = {
    vendor: state.vendorId.trim(),
    invoiceNumber: sanitizeInvoiceNumber(state.invoiceNumber.trim()),
    invoicedAt: state.invoicedAt,
    paidAt: state.paidAt
  };

  if (state.price.trim()) {
    payload.price = Number.parseInt(state.price, 10);
  }

  if (state.memo.trim()) {
    payload.memo = state.memo.trim();
  }

  return payload;
}

function resolveRecordErrorData(error: RecordErrorResponse) {
  return error.response?.data ?? error.data;
}

function formatFieldValidationMessage(field: string, value?: Record<string, string | undefined> | RecordFieldError) {
  if (!value) {
    return "";
  }

  const label = FIELD_LABELS[field] ?? field;
  const code = value.code ?? "";
  const message = value.message ?? "";

  if (code === "validation_not_unique") {
    return field === "invoiceNumber" ? "發票重覆，請勿重複輸入" : `${label}已存在`;
  }

  if (code === "validation_required") {
    return `${label}為必填`;
  }

  if (code === "validation_unknown_fetched_id") {
    return `${label}不存在或已失效`;
  }

  if (
    code === "validation_invalid_number" ||
    code === "validation_value_out_of_range" ||
    code === "validation_length_out_of_range"
  ) {
    return `${label}格式錯誤`;
  }

  if (code === "validation_invalid_date" || code === "validation_invalid_format" || message === "Invalid value format.") {
    if (field === "invoicedAt" || field === "paidAt") {
      return `${label}格式錯誤，請重新選擇日期`;
    }

    if (field === "invoiceNumber") {
      return "發票號碼格式錯誤";
    }

    return `${label}格式錯誤`;
  }

  if (typeof message === "string" && message.trim()) {
    if (message === "Invalid value format.") {
      return `${label}格式錯誤`;
    }

    return `${label}: ${message}`;
  }

  return "";
}

export function extractInvoiceFormErrors(error: unknown): Partial<InvoiceFormErrors> {
  if (!error || typeof error !== "object") {
    return {};
  }

  const responseData = resolveRecordErrorData(error as RecordErrorResponse);

  if (!responseData) {
    return {};
  }

  const vendorError = formatFieldValidationMessage("vendor", responseData.vendor as RecordFieldError);

  return {
    vendor: vendorError,
    invoiceNumber: formatFieldValidationMessage("invoiceNumber", responseData.invoiceNumber as RecordFieldError),
    invoicedAt: formatFieldValidationMessage("invoicedAt", responseData.invoicedAt as RecordFieldError),
    paidAt: formatFieldValidationMessage("paidAt", responseData.paidAt as RecordFieldError),
    memo: formatFieldValidationMessage("memo", responseData.memo as RecordFieldError)
  };
}

export function formatRecordErrorMessage(error: unknown) {
  if (error && typeof error === "object") {
    const recordError = error as RecordErrorResponse;
    const responseData = resolveRecordErrorData(recordError);
    const responseMessage = recordError.response?.message;

    const fieldEntries = Object.entries(responseData ?? {}).filter(([, value]) => value?.message || value?.code);

    if (fieldEntries.length > 0) {
      const mappedMessages = fieldEntries
        .map(([field, value]) =>
          formatFieldValidationMessage(field, {
            code: value.code,
            message: value.message
          })
        )
        .filter(Boolean);

      if (mappedMessages.length > 0) {
        return mappedMessages.join(" | ");
      }
    }

    if (typeof responseMessage === "string" && responseMessage.trim()) {
      if (responseMessage === "Failed to load resource." || responseMessage === "Network request failed") {
        return "無法連線到 PocketBase，請確認服務是否已啟動";
      }

      return responseMessage;
    }

    if (typeof recordError.message === "string" && recordError.message.trim()) {
      if (recordError.message === "Failed to fetch") {
        return "無法連線到 PocketBase，請確認服務是否已啟動";
      }

      return recordError.message;
    }

    const status = recordError.response?.status ?? recordError.status;

    if (status === 400) {
      return "資料驗證失敗，請檢查輸入內容";
    }

    if (status === 404) {
      return "資料不存在或已被刪除";
    }

    if (status === 429) {
      return "操作過於頻繁，請稍後再試";
    }

    if (status && status >= 500) {
      return "PocketBase 伺服器發生錯誤，請稍後再試";
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return "操作失敗";
}

function compareDateString(left: string, right: string) {
  return new Date(left).getTime() - new Date(right).getTime();
}

export function createDefaultInvoiceFilters(now = new Date()): InvoiceListFilters {
  return {
    keyword: "",
    vendorId: "",
    invoicedMonthRange: [],
    paidMonthRange: [],
    createdMonthRange: [],
    sortOption: "created-desc"
  };
}

function monthRangeIncludes(value: string, range: string[]) {
  if (!range.length) {
    return true;
  }

  const [start, end] = range;

  if (start && value < start) {
    return false;
  }

  if (end && value > end) {
    return false;
  }

  return true;
}

export function filterAndSortInvoices(
  invoices: InvoiceRecord[],
  vendors: VendorRecord[],
  filters: InvoiceListFilters
) {
  const normalizedKeyword = filters.keyword.trim().toLowerCase();

  return invoices
    .map<InvoiceRow>((invoice) => ({
      ...invoice,
      vendorName: resolveInvoiceVendorName(invoice, vendors)
    }))
    .filter((invoice) => {
      const matchesKeyword =
        !normalizedKeyword ||
        invoice.vendorName.toLowerCase().includes(normalizedKeyword) ||
        invoice.invoiceNumber.toLowerCase().includes(normalizedKeyword) ||
        (invoice.memo ?? "").toLowerCase().includes(normalizedKeyword);

      const matchesVendor = !filters.vendorId || invoice.vendor === filters.vendorId;
      const matchesInvoicedDate = monthRangeIncludes(invoice.invoicedAt.slice(0, 7), filters.invoicedMonthRange);
      const matchesPaidDate = monthRangeIncludes(invoice.paidAt.slice(0, 7), filters.paidMonthRange);
      const matchesCreatedDate = monthRangeIncludes(invoice.created.slice(0, 7), filters.createdMonthRange);

      return matchesKeyword && matchesVendor && matchesInvoicedDate && matchesPaidDate && matchesCreatedDate;
    })
    .sort((left, right) => {
      switch (filters.sortOption) {
        case "created-asc":
          return compareDateString(left.created, right.created);
        case "price-desc":
          return (right.price ?? 0) - (left.price ?? 0);
        case "price-asc":
          return (left.price ?? 0) - (right.price ?? 0);
        case "date-desc":
          return right.invoicedAt.localeCompare(left.invoicedAt);
        case "date-asc":
          return left.invoicedAt.localeCompare(right.invoicedAt);
        case "paid-desc":
          return right.paidAt.localeCompare(left.paidAt);
        case "paid-asc":
          return left.paidAt.localeCompare(right.paidAt);
        case "created-desc":
        default:
          return compareDateString(right.created, left.created);
      }
    });
}

export function buildDeleteSummary(count: number) {
  return `已刪除 ${count} 筆發票`;
}
