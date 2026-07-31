<template>
  <div class="table-box">
    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <InvoiceFilters v-model="filters" :vendor-options="vendors" @reset="resetFilters" />

    <div class="card table-main">
        <div class="table-header">
          <div class="header-button-lf">
          <el-button type="primary" @click="openCreateInvoice">新增發票</el-button>
          <el-button v-if="selectedInvoices.length" type="danger" @click="handleBatchDelete">批次刪除</el-button>
        </div>
        <div class="header-button-ri">
          <el-tooltip content="重整">
            <el-button circle :icon="Refresh" :loading="isLoading" @click="handleRefresh" />
          </el-tooltip>
          <span class="page-toolbar__summary">共 {{ filteredInvoices.length }} 筆結果</span>
        </div>
      </div>

      <el-empty v-if="!isLoading && !filteredInvoices.length" description="目前沒有符合條件的發票資料。" />

      <el-table
        v-else
        ref="tableRef"
        v-loading="isLoading"
        :data="paginatedInvoices"
        row-key="id"
        class="geeker-table"
        :default-sort="{ prop: 'created', order: 'descending' }"
        @selection-change="handleSelectionChange"
        @row-click="toggleRowSelection"
        @sort-change="handleSortChange"
      >
        <el-table-column type="selection" width="54" />
        <el-table-column :label="columnLabel('vendorName')" min-width="160">
          <template #default="{ row }">
            {{ row.vendorName || "-" }}
          </template>
        </el-table-column>
        <el-table-column prop="invoiceNumber" :label="columnLabel('invoiceNumber')" min-width="140" />
        <el-table-column prop="memo" :label="columnLabel('memo')" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.memo || "-" }}
          </template>
        </el-table-column>
        <el-table-column prop="price" :label="columnLabel('price')" min-width="120" sortable="custom">
          <template #default="{ row }">
            {{ formatCurrency(row.price) }}
          </template>
        </el-table-column>
        <el-table-column prop="invoicedAt" :label="columnLabel('invoicedAt')" min-width="140" sortable="custom">
          <template #default="{ row }">
            {{ formatDateOnly(row.invoicedAt) }}
          </template>
        </el-table-column>
        <el-table-column prop="paidAt" :label="columnLabel('paidAt')" min-width="140" sortable="custom">
          <template #default="{ row }">
            {{ formatDateOnly(row.paidAt) }}
          </template>
        </el-table-column>
        <el-table-column prop="created" :label="columnLabel('created')" min-width="160" sortable="custom">
          <template #default="{ row }">
            {{ formatCreatedAt(row.created) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="96" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click.stop="openEditInvoice(row)">編輯</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div v-if="filteredInvoices.length" class="table-footer">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="pageSizeOptions"
          :total="filteredInvoices.length"
          background
          layout="total, sizes, prev, pager, next, jumper"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Refresh } from "@element-plus/icons-vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnCtx, TableInstance } from "element-plus";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { deleteInvoice, listInvoices } from "@/api/modules/invoice";
import { useVendorStore } from "@/stores/vendor";
import type { InvoiceListFilters, InvoiceRecord, InvoiceRow } from "@/typings/business/invoice";
import type { VendorRecord } from "@/typings/business/vendor";
import {
  buildDeleteSummary,
  createDefaultInvoiceFilters,
  filterAndSortInvoices,
  formatCreatedAt,
  formatCurrency,
  formatDateOnly,
  formatRecordErrorMessage
} from "@/utils/business/invoice";
import InvoiceFilters from "./components/InvoiceFilters.vue";
import { invoiceColumns } from "./components/invoiceColumns";

const route = useRoute();
const router = useRouter();
const tableRef = ref<TableInstance | null>(null);
const vendorStore = useVendorStore();

const invoices = ref<InvoiceRecord[]>([]);
const vendors = ref<VendorRecord[]>([]);
const filters = ref<InvoiceListFilters>(createDefaultInvoiceFilters());
const selectedInvoices = ref<InvoiceRow[]>([]);
const currentPage = ref(1);
const pageSize = ref(100);
const pageSizeOptions = [50, 100, 500, 1000];
const isLoading = ref(true);
const errorMessage = ref("");
const statusMessage = ref("");

function readQueryValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function readMonthRange(start: string, end: string): string[] {
  return [start, end].filter(Boolean);
}

function buildInvoiceListQuery(): Record<string, string> {
  const query: Record<string, string> = {
    sortOption: filters.value.sortOption,
    currentPage: String(currentPage.value),
    pageSize: String(pageSize.value)
  };

  if (filters.value.keyword) {
    query.keyword = filters.value.keyword;
  }

  if (filters.value.vendorId) {
    query.vendorId = filters.value.vendorId;
  }

  if (filters.value.invoicedMonthRange[0]) {
    query.invoicedMonthStart = filters.value.invoicedMonthRange[0];
  }

  if (filters.value.invoicedMonthRange[1]) {
    query.invoicedMonthEnd = filters.value.invoicedMonthRange[1];
  }

  if (filters.value.paidMonthRange[0]) {
    query.paidMonthStart = filters.value.paidMonthRange[0];
  }

  if (filters.value.paidMonthRange[1]) {
    query.paidMonthEnd = filters.value.paidMonthRange[1];
  }

  if (filters.value.createdMonthRange[0]) {
    query.createdMonthStart = filters.value.createdMonthRange[0];
  }

  if (filters.value.createdMonthRange[1]) {
    query.createdMonthEnd = filters.value.createdMonthRange[1];
  }

  return query;
}

function initializeStateFromQuery(): boolean {
  const defaultFilters = createDefaultInvoiceFilters();
  const keyword = readQueryValue(route.query.keyword);
  const vendorId = readQueryValue(route.query.vendorId);
  const sortOption = readQueryValue(route.query.sortOption);
  const currentPageQuery = Number.parseInt(readQueryValue(route.query.currentPage), 10);
  const pageSizeQuery = Number.parseInt(readQueryValue(route.query.pageSize), 10);
  const nextFilters: InvoiceListFilters = {
    ...defaultFilters,
    keyword,
    vendorId,
    invoicedMonthRange: readMonthRange(
      readQueryValue(route.query.invoicedMonthStart),
      readQueryValue(route.query.invoicedMonthEnd)
    ),
    paidMonthRange: readMonthRange(readQueryValue(route.query.paidMonthStart), readQueryValue(route.query.paidMonthEnd)),
    createdMonthRange: readMonthRange(
      readQueryValue(route.query.createdMonthStart),
      readQueryValue(route.query.createdMonthEnd)
    ),
    sortOption:
      sortOption === "created-asc" ||
      sortOption === "created-desc" ||
      sortOption === "price-asc" ||
      sortOption === "price-desc" ||
      sortOption === "date-asc" ||
      sortOption === "date-desc" ||
      sortOption === "paid-asc" ||
      sortOption === "paid-desc"
        ? sortOption
        : defaultFilters.sortOption
  };
  const hasPersistedState = Object.keys(route.query).length > 0;

  if (!hasPersistedState) {
    return false;
  }

  filters.value = nextFilters;

  if (Number.isInteger(currentPageQuery) && currentPageQuery > 0) {
    currentPage.value = currentPageQuery;
  }

  if (Number.isInteger(pageSizeQuery) && pageSizeOptions.includes(pageSizeQuery)) {
    pageSize.value = pageSizeQuery;
  }

  return true;
}

function syncQueryState(): void {
  router.replace({ query: buildInvoiceListQuery() });
}

const filteredInvoices = computed(() => filterAndSortInvoices(invoices.value, vendors.value, filters.value));
const paginatedInvoices = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value;
  return filteredInvoices.value.slice(startIndex, startIndex + pageSize.value);
});

function clearTableSelection() {
  selectedInvoices.value = [];
  nextTick(() => {
    tableRef.value?.clearSelection();
  });
}

function columnLabel(key: string) {
  return invoiceColumns.find(column => column.key === key)?.label ?? key;
}

function openCreateInvoice(): void {
  router.push({ path: "/invoices/create", query: buildInvoiceListQuery() });
}

function openEditInvoice(invoice: InvoiceRow): void {
  router.push({ path: `/invoices/${invoice.id}/edit`, query: buildInvoiceListQuery() });
}

async function loadInvoiceList() {
  isLoading.value = true;
  errorMessage.value = "";

  try {
    invoices.value = await listInvoices();
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
  } finally {
    isLoading.value = false;
  }
}

async function loadVendorList() {
  try {
    vendors.value = await vendorStore.fetchVendors("name");
  } catch (error) {
    vendors.value = [];
    errorMessage.value = formatRecordErrorMessage(error);
  }
}

async function handleRefresh() {
  statusMessage.value = "";
  errorMessage.value = "";
  clearTableSelection();
  await Promise.all([loadInvoiceList(), loadVendorList()]);
}

function resetFilters() {
  filters.value = createDefaultInvoiceFilters();
  currentPage.value = 1;
  clearTableSelection();
  nextTick(() => {
    tableRef.value?.sort("created", "descending");
  });
}

function handleSortChange(options: {
  column: TableColumnCtx<InvoiceRow>;
  prop: string;
  order: "ascending" | "descending" | null;
}) {
  if (!options.order) {
    filters.value.sortOption = "created-desc";
    nextTick(() => {
      tableRef.value?.sort("created", "descending");
    });
    return;
  }

  if (options.prop === "price") {
    filters.value.sortOption = options.order === "ascending" ? "price-asc" : "price-desc";
    return;
  }

  if (options.prop === "invoicedAt") {
    filters.value.sortOption = options.order === "ascending" ? "date-asc" : "date-desc";
    return;
  }

  if (options.prop === "paidAt") {
    filters.value.sortOption = options.order === "ascending" ? "paid-asc" : "paid-desc";
    return;
  }

  if (options.prop === "created") {
    filters.value.sortOption = options.order === "ascending" ? "created-asc" : "created-desc";
    return;
  }

  filters.value.sortOption = "created-desc";
}

function handleSelectionChange(selection: InvoiceRow[]) {
  selectedInvoices.value = selection;
}

function toggleRowSelection(row: InvoiceRow) {
  tableRef.value?.toggleRowSelection(row);
}

async function handleBatchDelete() {
  if (!selectedInvoices.value.length) {
    return;
  }

  try {
    await ElMessageBox.confirm(`確定要刪除 ${selectedInvoices.value.length} 筆發票嗎？`, "批次刪除", {
      type: "warning"
    });
  } catch {
    return;
  }

  try {
    await Promise.all(selectedInvoices.value.map(invoice => deleteInvoice(invoice.id)));
    statusMessage.value = buildDeleteSummary(selectedInvoices.value.length);
    clearTableSelection();
    ElMessage.success(statusMessage.value);
    await loadInvoiceList();
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
    ElMessage.error(errorMessage.value);
  }
}

const hasPersistedState = initializeStateFromQuery();

onMounted(async () => {
  await Promise.all([loadInvoiceList(), loadVendorList()]);

  if (hasPersistedState) {
    nextTick(() => {
      if (filters.value.sortOption === "created-asc") {
        tableRef.value?.sort("created", "ascending");
        return;
      }

      if (filters.value.sortOption === "price-desc") {
        tableRef.value?.sort("price", "descending");
        return;
      }

      if (filters.value.sortOption === "price-asc") {
        tableRef.value?.sort("price", "ascending");
        return;
      }

      if (filters.value.sortOption === "date-desc") {
        tableRef.value?.sort("invoicedAt", "descending");
        return;
      }

      if (filters.value.sortOption === "date-asc") {
        tableRef.value?.sort("invoicedAt", "ascending");
        return;
      }

      if (filters.value.sortOption === "paid-desc") {
        tableRef.value?.sort("paidAt", "descending");
        return;
      }

      if (filters.value.sortOption === "paid-asc") {
        tableRef.value?.sort("paidAt", "ascending");
        return;
      }

      tableRef.value?.sort("created", "descending");
    });
  }
});

watch(filteredInvoices, invoicesOnPage => {
  const maxPage = Math.max(1, Math.ceil(invoicesOnPage.length / pageSize.value));

  if (currentPage.value > maxPage) {
    currentPage.value = maxPage;
  }
});

watch(
  filters,
  () => {
    currentPage.value = 1;
    clearTableSelection();
    syncQueryState();
  },
  { deep: true }
);

watch(pageSize, () => {
  currentPage.value = 1;
  clearTableSelection();
  syncQueryState();
});

watch(currentPage, () => {
  clearTableSelection();
  syncQueryState();
});
</script>
