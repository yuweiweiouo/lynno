<template>
  <div class="dashboard-page vip-vendors-page">
    <el-alert v-if="statusMessage" :closable="false" type="success" class="status-banner">
      {{ statusMessage }}
    </el-alert>
    <el-alert v-if="errorMessage" :closable="false" type="error" class="status-banner">
      {{ errorMessage }}
    </el-alert>

    <div class="card table-search vip-vendors-page__toolbar-card">
      <el-form class="vip-vendors-page__filter-form">
        <div class="vip-vendors-page__top-filter-row">
          <div class="vip-vendors-page__top-filter-item vip-vendors-page__top-filter-item--vendor">
            <span class="vip-vendors-page__top-filter-label">VIP 合約廠商</span>
            <el-select
              v-model="selectedVendorId"
              filterable
              clearable
              placeholder="全部"
              class="vip-vendors-page__vendor-select"
            >
              <el-option v-for="vendor in vipVendors" :key="vendor.id" :label="vendor.name" :value="vendor.id">
                <div class="vip-vendors-page__vendor-option">
                  <span>{{ vendor.name }}</span>
                  <el-tag v-if="!vendor.isVip" size="small" type="danger" effect="light">已終止合約</el-tag>
                </div>
              </el-option>
            </el-select>
            <el-tag v-if="selectedVendor && !selectedVendor.isVip" size="small" type="danger" effect="light">已終止合約</el-tag>
          </div>

          <div class="vip-vendors-page__top-filter-item vip-vendors-page__top-filter-item--as-of">
            <span class="vip-vendors-page__top-filter-label">統計至</span>
            <el-date-picker
              v-model="asOfDate"
              type="date"
              value-format="YYYY-MM-DD"
              clearable
              placeholder="不限制日期"
              class="vip-vendors-page__as-of-picker"
            />
            <span class="vip-vendors-page__top-filter-hint">
              {{ asOfDate ? `上方總額與下方列表皆統計至 ${asOfDate}` : "目前顯示全部累計" }}
            </span>
          </div>
        </div>
      </el-form>
    </div>

    <el-empty v-if="!isLoading && !vipVendors.length" description="目前沒有 VIP 合約廠商，請先到廠商管理啟用 isVip 或建立 contract。" />

    <template v-else-if="selectedVendor">
      <div class="vip-vendors-page__summary-grid">
        <div class="card content-box vip-vendors-page__summary-card">
          <span class="vip-vendors-page__summary-label">目前餘額</span>
          <strong
            class="vip-vendors-page__summary-value"
            :class="{ 'vip-vendors-page__summary-value--danger': balanceSummary.balance < 0 }"
          >
            {{ formatCurrency(balanceSummary.balance) }}
          </strong>
          <span class="vip-vendors-page__summary-hint">付款總額 - 銷貨單總額</span>
        </div>

        <div class="card content-box vip-vendors-page__summary-card">
          <span class="vip-vendors-page__summary-label">付款總額</span>
          <strong class="vip-vendors-page__summary-value">{{ formatCurrency(balanceSummary.paidTotal) }}</strong>
          <span class="vip-vendors-page__summary-hint">{{ asOfDate ? `截至 ${asOfDate}（入帳日）` : "全部付款累計" }}</span>
        </div>

        <div class="card content-box vip-vendors-page__summary-card">
          <span class="vip-vendors-page__summary-label">銷貨單總額</span>
          <strong class="vip-vendors-page__summary-value">{{ formatCurrency(balanceSummary.salesTotal) }}</strong>
          <span class="vip-vendors-page__summary-hint">{{ asOfDate ? `截至 ${asOfDate}（銷貨日）` : "全部銷貨累計" }}</span>
        </div>

        <div class="card content-box vip-vendors-page__summary-card">
          <span class="vip-vendors-page__summary-label">合約總額</span>
          <strong class="vip-vendors-page__summary-value">{{ formatCurrency(balanceSummary.contractTotal) }}</strong>
          <span class="vip-vendors-page__summary-hint">{{ asOfDate ? `截至 ${asOfDate} 生效合約（參考）` : "全部簽約金額（參考）" }}</span>
        </div>
      </div>

      <div class="card table-main">
        <div class="table-header">
          <div class="header-button-lf">
            <el-button type="primary" :disabled="!selectedVendorId" @click="openCreateContract">新增合約</el-button>
            <el-button type="primary" :disabled="!selectedVendorId" @click="openCreateCheque">新增付款</el-button>
            <el-button type="primary" :disabled="!selectedVendorId" @click="openCreateSalesOrder">新增銷貨單</el-button>
            <el-button v-if="activeTabName === 'contracts' && selectedContracts.length" type="danger" @click="handleContractBatchDelete">
              批次刪除
            </el-button>
            <el-button v-if="activeTabName === 'cheques' && selectedCheques.length" type="danger" @click="handleChequeBatchDelete">
              批次刪除
            </el-button>
            <el-button
              v-if="activeTabName === 'sales-orders' && selectedSalesOrders.length"
              type="danger"
              @click="handleSalesOrderBatchDelete"
            >
              批次刪除
            </el-button>
          </div>
          <div class="header-button-ri">
            <el-tooltip content="重整">
              <el-button circle :icon="Refresh" :loading="isLoading" @click="handleRefresh" />
            </el-tooltip>
          </div>
        </div>

        <el-tabs v-model="activeTabName" class="vip-vendors-page__tabs">
          <el-tab-pane label="合約列表" name="contracts">
            <div class="vip-vendors-page__list-subtotal">
              目前列表共 <strong>{{ scopedVendorContracts.length }}</strong> 筆，合約金額合計：
              <strong>{{ formatCurrency(filteredContractTotal) }}</strong>
            </div>

            <el-table
              ref="contractTableRef"
              :data="scopedVendorContracts"
              row-key="id"
              class="geeker-table"
              empty-text="目前沒有合約資料"
              @selection-change="handleContractSelectionChange"
              @row-click="toggleContractRowSelection"
            >
              <el-table-column type="selection" width="54" />
              <el-table-column label="合約金額" min-width="140">
                <template #default="{ row }">
                  {{ formatCurrency(row.amount) }}
                </template>
              </el-table-column>
              <el-table-column label="生效日" min-width="120">
                <template #default="{ row }">
                  {{ formatDateOnly(row.startedAt) }}
                </template>
              </el-table-column>
              <el-table-column label="建立時間" min-width="160">
                <template #default="{ row }">
                  {{ formatDateOnly(row.created) }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100" fixed="right">
                <template #default="{ row }">
                  <el-button text type="primary" @click.stop="openEditContract(row.id)">編輯</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="付款列表" name="cheques">
            <div class="card table-search vip-vendors-page__list-search">
              <el-form :model="draftChequeFilters" label-position="left" label-width="88px">
                <div class="filter-grid search-grid">
                  <el-form-item label="付款方式">
                    <el-select v-model="draftChequeFilters.type" clearable placeholder="全部">
                      <el-option v-for="option in PAYMENT_TYPE_OPTIONS" :key="option" :label="option" :value="option" />
                    </el-select>
                  </el-form-item>

                  <el-form-item label="支票號碼">
                    <el-input v-model="draftChequeFilters.chequeNumber" clearable placeholder="輸入支票號碼" />
                  </el-form-item>

                  <el-form-item label="入帳日至">
                    <el-date-picker
                      v-model="draftChequeFilters.postedUntil"
                      type="date"
                      value-format="YYYY-MM-DD"
                      placeholder="選擇截止日期"
                    />
                  </el-form-item>

                  <el-form-item label="入帳日">
                    <el-segmented
                      v-model="draftChequeFilters.hasPostedAt"
                      :options="postedAtStatusOptions"
                      class="vip-vendors-page__status-segmented"
                    />
                  </el-form-item>

                  <div class="operation">
                    <el-button type="primary" @click="applyChequeFilters">搜尋</el-button>
                    <el-button @click="resetChequeFilters">重置</el-button>
                  </div>
                </div>
              </el-form>
            </div>

            <div class="vip-vendors-page__list-subtotal">
              目前篩選共 <strong>{{ filteredCheques.length }}</strong> 筆，付款金額合計：
              <strong>{{ formatCurrency(filteredChequeTotal) }}</strong>
            </div>

            <el-table
              ref="chequeTableRef"
              :data="filteredCheques"
              row-key="id"
              class="geeker-table"
              empty-text="目前沒有付款資料"
              @selection-change="handleChequeSelectionChange"
              @row-click="toggleChequeRowSelection"
              @sort-change="handleChequeSortChange"
            >
              <el-table-column type="selection" width="54" />
              <el-table-column label="付款方式" min-width="100">
                <template #default="{ row }">
                  {{ row.type || "-" }}
                </template>
              </el-table-column>
              <el-table-column label="支票號碼" min-width="140">
                <template #default="{ row }">
                  {{ row.chequeNumber || "-" }}
                </template>
              </el-table-column>
              <el-table-column label="金額" min-width="120">
                <template #default="{ row }">
                  {{ formatCurrency(row.amount) }}
                </template>
              </el-table-column>
              <el-table-column prop="depositedAt" label="到期日" min-width="120" sortable="custom">
                <template #default="{ row }">
                  {{ formatDateOnly(row.depositedAt) }}
                </template>
              </el-table-column>
              <el-table-column prop="postedAt" label="入帳日" min-width="120" sortable="custom">
                <template #default="{ row }">
                  {{ formatDateOnly(row.postedAt) }}
                </template>
              </el-table-column>
              <el-table-column prop="memo" label="備註" min-width="180" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ row.memo || "-" }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100" fixed="right">
                <template #default="{ row }">
                  <el-button text type="primary" @click.stop="openEditCheque(row.id)">編輯</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>

          <el-tab-pane label="銷貨單列表" name="sales-orders">
            <div class="card table-search vip-vendors-page__list-search">
              <el-form :model="draftSalesOrderFilters" label-position="left" label-width="88px">
                <div class="filter-grid search-grid">
                  <el-form-item label="銷貨單號">
                    <el-input v-model="draftSalesOrderFilters.salesOrderNumber" clearable placeholder="輸入銷貨單號" />
                  </el-form-item>

                  <el-form-item label="銷貨日起訖">
                    <el-date-picker
                      v-model="draftSalesOrderFilters.soldDateRange"
                      type="daterange"
                      value-format="YYYY-MM-DD"
                      start-placeholder="開始日期"
                      end-placeholder="結束日期"
                    />
                  </el-form-item>

                  <div class="operation">
                    <el-button type="primary" @click="applySalesOrderFilters">搜尋</el-button>
                    <el-button @click="resetSalesOrderFilters">重置</el-button>
                  </div>
                </div>
              </el-form>
            </div>

            <div class="vip-vendors-page__list-subtotal">
              目前篩選共 <strong>{{ filteredSalesOrders.length }}</strong> 筆，銷貨金額合計：
              <strong>{{ formatCurrency(filteredSalesOrderTotal) }}</strong>
            </div>

            <el-table
              ref="salesOrderTableRef"
              :data="filteredSalesOrders"
              row-key="id"
              class="geeker-table"
              empty-text="目前沒有銷貨單資料"
              @selection-change="handleSalesOrderSelectionChange"
              @row-click="toggleSalesOrderRowSelection"
            >
              <el-table-column type="selection" width="54" />
              <el-table-column label="銷貨單號" min-width="140">
                <template #default="{ row }">
                  {{ row.salesOrderNumber || "-" }}
                </template>
              </el-table-column>
              <el-table-column label="金額" min-width="120">
                <template #default="{ row }">
                  {{ formatCurrency(row.amount) }}
                </template>
              </el-table-column>
              <el-table-column label="銷貨日" min-width="120">
                <template #default="{ row }">
                  {{ formatDateOnly(row.soldAt) }}
                </template>
              </el-table-column>
              <el-table-column label="發票號碼" min-width="140" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ row.invoiceNumber || "-" }}
                </template>
              </el-table-column>
              <el-table-column label="備註" min-width="220" show-overflow-tooltip>
                <template #default="{ row }">
                  {{ row.memo || "-" }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="100" fixed="right">
                <template #default="{ row }">
                  <el-button text type="primary" @click.stop="openEditSalesOrder(row.id)">編輯</el-button>
                </template>
              </el-table-column>
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </div>
    </template>

    <el-empty v-else-if="!isLoading" description="請先選擇一個 VIP 合約廠商。" />
  </div>
</template>

<script setup lang="ts">
import { Refresh } from "@element-plus/icons-vue";
import { ElMessage, ElMessageBox } from "element-plus";
import type { TableColumnCtx, TableInstance } from "element-plus";
import { computed, nextTick, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { deleteCheque, deleteContract, deleteSalesOrder, listCheques, listContracts, listSalesOrders } from "@/api/modules/vip";
import { useVendorStore } from "@/stores/vendor";
import type { ChequeListFilters, ChequeRecord, ContractRecord, SalesOrderListFilters, SalesOrderRecord } from "@/typings/business/vip";
import type { VendorRecord } from "@/typings/business/vendor";
import { formatCurrency, formatDateOnly, formatRecordErrorMessage } from "@/utils/business/invoice";
import {
  calculateVipBalance,
  createDefaultChequeListFilters,
  createDefaultSalesOrderListFilters,
  filterChequesByAsOfDate,
  filterContractsByAsOfDate,
  filterAndSortCheques,
  filterSalesOrdersByAsOfDate,
  filterSalesOrders,
  filterVipVendors,
  isPaymentType,
  PAYMENT_TYPE_OPTIONS,
  resolveVendorCheques,
  resolveVendorContracts,
  resolveVendorSalesOrders
} from "@/utils/business/vip";

const route = useRoute();
const router = useRouter();
const vendorStore = useVendorStore();
const contractTableRef = ref<TableInstance | null>(null);
const chequeTableRef = ref<TableInstance | null>(null);
const salesOrderTableRef = ref<TableInstance | null>(null);

const vendors = ref<VendorRecord[]>([]);
const cheques = ref<ChequeRecord[]>([]);
const contracts = ref<ContractRecord[]>([]);
const salesOrders = ref<SalesOrderRecord[]>([]);
const selectedContracts = ref<ContractRecord[]>([]);
const selectedCheques = ref<ChequeRecord[]>([]);
const selectedSalesOrders = ref<SalesOrderRecord[]>([]);
const selectedVendorId = ref("");
const asOfDate = ref("");
const activeTabName = ref<"contracts" | "cheques" | "sales-orders">("contracts");
const chequeFilters = ref<ChequeListFilters>(createDefaultChequeListFilters());
const draftChequeFilters = ref<ChequeListFilters>(createDefaultChequeListFilters());
const salesOrderFilters = ref<SalesOrderListFilters>(createDefaultSalesOrderListFilters());
const draftSalesOrderFilters = ref<SalesOrderListFilters>(createDefaultSalesOrderListFilters());
const isLoading = ref(true);
const statusMessage = ref("");
const errorMessage = ref("");

function readQueryValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function initializeStateFromQuery(): boolean {
  const restoredVendorId = readQueryValue(route.query.selectedVendorId) || readQueryValue(route.query.vendorId);
  const restoredAsOfDate = readQueryValue(route.query.asOfDate);
  const restoredTab = readQueryValue(route.query.tab);
  const restoredPaymentType = readQueryValue(route.query.paymentType);
  const restoredChequeNumber = readQueryValue(route.query.chequeNumber);
  const restoredPostedUntil = readQueryValue(route.query.postedUntil);
  const restoredHasPostedAt = readQueryValue(route.query.hasPostedAt);
  const restoredSalesOrderNumber = readQueryValue(route.query.salesOrderNumber);
  const restoredSoldDateStart = readQueryValue(route.query.soldDateStart);
  const restoredSoldDateEnd = readQueryValue(route.query.soldDateEnd);
  const hasPersistedState = Boolean(
    restoredVendorId ||
      restoredAsOfDate ||
      restoredTab ||
      restoredPaymentType ||
      restoredChequeNumber ||
      restoredPostedUntil ||
      restoredHasPostedAt ||
      restoredSalesOrderNumber ||
      restoredSoldDateStart ||
      restoredSoldDateEnd
  );

  if (!hasPersistedState) {
    return false;
  }

  selectedVendorId.value = restoredVendorId;
  asOfDate.value = restoredAsOfDate;

  if (restoredTab === "contracts" || restoredTab === "cheques" || restoredTab === "sales-orders") {
    activeTabName.value = restoredTab;
  }

  if (restoredPaymentType || restoredChequeNumber || restoredPostedUntil || restoredHasPostedAt) {
    const restoredChequeFilters: ChequeListFilters = {
      ...createDefaultChequeListFilters(),
      type: isPaymentType(restoredPaymentType) ? restoredPaymentType : "",
      chequeNumber: restoredChequeNumber,
      postedUntil: restoredPostedUntil,
      hasPostedAt: restoredHasPostedAt === "yes" || restoredHasPostedAt === "no" ? restoredHasPostedAt : "all"
    };

    chequeFilters.value = restoredChequeFilters;
    draftChequeFilters.value = { ...restoredChequeFilters };
  }

  if (restoredSalesOrderNumber || restoredSoldDateStart || restoredSoldDateEnd) {
    const soldDateRange = [restoredSoldDateStart, restoredSoldDateEnd].filter(Boolean);
    const restoredSalesOrderFilters: SalesOrderListFilters = {
      ...createDefaultSalesOrderListFilters(),
      salesOrderNumber: restoredSalesOrderNumber,
      soldDateRange
    };

    salesOrderFilters.value = restoredSalesOrderFilters;
    draftSalesOrderFilters.value = {
      ...restoredSalesOrderFilters,
      soldDateRange: [...restoredSalesOrderFilters.soldDateRange]
    };
  }

  return true;
}

function buildVipPageQuery(vendorId = selectedVendorId.value): Record<string, string> {
  const query: Record<string, string> = {
    tab: activeTabName.value
  };

  if (vendorId) {
    query.vendorId = vendorId;
  }

  if (selectedVendorId.value) {
    query.selectedVendorId = selectedVendorId.value;
  }

  if (asOfDate.value) {
    query.asOfDate = asOfDate.value;
  }

  if (chequeFilters.value.type) {
    query.paymentType = chequeFilters.value.type;
  }

  if (chequeFilters.value.chequeNumber) {
    query.chequeNumber = chequeFilters.value.chequeNumber;
  }

  if (chequeFilters.value.postedUntil) {
    query.postedUntil = chequeFilters.value.postedUntil;
  }

  if (chequeFilters.value.hasPostedAt !== "all") {
    query.hasPostedAt = chequeFilters.value.hasPostedAt;
  }

  if (salesOrderFilters.value.salesOrderNumber) {
    query.salesOrderNumber = salesOrderFilters.value.salesOrderNumber;
  }

  if (salesOrderFilters.value.soldDateRange[0]) {
    query.soldDateStart = salesOrderFilters.value.soldDateRange[0];
  }

  if (salesOrderFilters.value.soldDateRange[1]) {
    query.soldDateEnd = salesOrderFilters.value.soldDateRange[1];
  }

  return query;
}

const hasPersistedState = initializeStateFromQuery();

const vipVendors = computed(() => filterVipVendors(vendors.value, contracts.value));
const selectedVendor = computed(() => vipVendors.value.find((vendor) => vendor.id === selectedVendorId.value) ?? null);
const scopedVendorContracts = computed(() => {
  const records = selectedVendorId.value ? resolveVendorContracts(contracts.value, selectedVendorId.value) : [];
  const asOfFiltered = filterContractsByAsOfDate(records, asOfDate.value);

  return [...asOfFiltered].sort((left, right) => {
    const leftDate = left.startedAt || left.created;
    const rightDate = right.startedAt || right.created;
    return rightDate.localeCompare(leftDate);
  });
});
const filteredContractTotal = computed(() =>
  scopedVendorContracts.value.reduce((total, contract) => total + (contract.amount ?? 0), 0)
);
const scopedVendorCheques = computed(() => {
  const records = selectedVendorId.value ? resolveVendorCheques(cheques.value, selectedVendorId.value) : [];
  return filterChequesByAsOfDate(records, asOfDate.value);
});
const filteredCheques = computed(() => filterAndSortCheques(scopedVendorCheques.value, chequeFilters.value));
const filteredChequeTotal = computed(() =>
  filteredCheques.value.reduce((total, cheque) => total + (cheque.amount ?? 0), 0)
);
const scopedVendorSalesOrders = computed(() => {
  const records = selectedVendorId.value ? resolveVendorSalesOrders(salesOrders.value, selectedVendorId.value) : [];
  return filterSalesOrdersByAsOfDate(records, asOfDate.value);
});
const filteredSalesOrders = computed(() => filterSalesOrders(scopedVendorSalesOrders.value, salesOrderFilters.value));
const filteredSalesOrderTotal = computed(() =>
  filteredSalesOrders.value.reduce((total, salesOrder) => total + (salesOrder.amount ?? 0), 0)
);
const postedAtStatusOptions = [
  { label: "全部", value: "all" },
  { label: "未入帳", value: "no" },
  { label: "已入帳", value: "yes" }
] as const;
const balanceSummary = computed(() => {
  if (!selectedVendorId.value) {
    return {
      contractTotal: 0,
      paidTotal: 0,
      salesTotal: 0,
      balance: 0
    };
  }

  return calculateVipBalance(contracts.value, cheques.value, salesOrders.value, selectedVendorId.value, asOfDate.value);
});

function clearContractSelection(): void {
  selectedContracts.value = [];
  nextTick(() => {
    contractTableRef.value?.clearSelection();
  });
}

function clearChequeSelection(): void {
  selectedCheques.value = [];
  nextTick(() => {
    chequeTableRef.value?.clearSelection();
  });
}

function clearSalesOrderSelection(): void {
  selectedSalesOrders.value = [];
  nextTick(() => {
    salesOrderTableRef.value?.clearSelection();
  });
}

function clearAllSelections(): void {
  clearContractSelection();
  clearChequeSelection();
  clearSalesOrderSelection();
}

function resetChequeFilters(): void {
  const nextFilters = createDefaultChequeListFilters();
  chequeFilters.value = nextFilters;
  draftChequeFilters.value = { ...nextFilters };
  clearChequeSelection();
  chequeTableRef.value?.clearSort();
}

function applyChequeFilters(): void {
  chequeFilters.value = {
    ...draftChequeFilters.value
  };
  clearChequeSelection();
}

function resetSalesOrderFilters(): void {
  const nextFilters = createDefaultSalesOrderListFilters();
  salesOrderFilters.value = nextFilters;
  draftSalesOrderFilters.value = { ...nextFilters, soldDateRange: [...nextFilters.soldDateRange] };
  clearSalesOrderSelection();
}

function applySalesOrderFilters(): void {
  salesOrderFilters.value = {
    ...draftSalesOrderFilters.value,
    soldDateRange: [...draftSalesOrderFilters.value.soldDateRange]
  };
  clearSalesOrderSelection();
}

function handleChequeSortChange(options: {
  column: TableColumnCtx<ChequeRecord>;
  prop: string;
  order: "ascending" | "descending" | null;
}): void {
  if (!options.order || (options.prop !== "depositedAt" && options.prop !== "postedAt")) {
    chequeFilters.value = {
      ...chequeFilters.value,
      sortField: "",
      sortOrder: ""
    };
    return;
  }

  chequeFilters.value = {
    ...chequeFilters.value,
    sortField: options.prop as "depositedAt" | "postedAt",
    sortOrder: options.order
  };
}

function handleContractSelectionChange(selection: ContractRecord[]): void {
  selectedContracts.value = selection;
}

function handleChequeSelectionChange(selection: ChequeRecord[]): void {
  selectedCheques.value = selection;
}

function handleSalesOrderSelectionChange(selection: SalesOrderRecord[]): void {
  selectedSalesOrders.value = selection;
}

function toggleContractRowSelection(row: ContractRecord): void {
  contractTableRef.value?.toggleRowSelection(row);
}

function toggleChequeRowSelection(row: ChequeRecord): void {
  chequeTableRef.value?.toggleRowSelection(row);
}

function toggleSalesOrderRowSelection(row: SalesOrderRecord): void {
  salesOrderTableRef.value?.toggleRowSelection(row);
}

async function deleteSelectedRecords(options: {
  ids: string[];
  recordLabel: string;
  deleteRecordById: (id: string) => Promise<unknown>;
  clearSelection: () => void;
}): Promise<void> {
  if (!options.ids.length) {
    return;
  }

  try {
    await ElMessageBox.confirm(`確定要刪除 ${options.ids.length} 筆${options.recordLabel}嗎？`, "批次刪除", {
      type: "warning"
    });
  } catch {
    return;
  }

  statusMessage.value = "";
  errorMessage.value = "";

  try {
    await Promise.all(options.ids.map((id) => options.deleteRecordById(id)));
    statusMessage.value = `已刪除 ${options.ids.length} 筆${options.recordLabel}`;
    options.clearSelection();
    ElMessage.success(statusMessage.value);
    await loadData({ resetFilters: false });
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
    ElMessage.error(errorMessage.value);
  }
}

async function handleContractBatchDelete(): Promise<void> {
  await deleteSelectedRecords({
    ids: selectedContracts.value.map((record) => record.id),
    recordLabel: "合約",
    deleteRecordById: deleteContract,
    clearSelection: clearContractSelection
  });
}

async function handleChequeBatchDelete(): Promise<void> {
  await deleteSelectedRecords({
    ids: selectedCheques.value.map((record) => record.id),
    recordLabel: "付款",
    deleteRecordById: deleteCheque,
    clearSelection: clearChequeSelection
  });
}

async function handleSalesOrderBatchDelete(): Promise<void> {
  await deleteSelectedRecords({
    ids: selectedSalesOrders.value.map((record) => record.id),
    recordLabel: "銷貨單",
    deleteRecordById: deleteSalesOrder,
    clearSelection: clearSalesOrderSelection
  });
}

async function loadData(options: { resetFilters?: boolean } = {}): Promise<void> {
  const { resetFilters = true } = options;

  isLoading.value = true;
  errorMessage.value = "";

  try {
    const [vendorList, chequeList, contractList, salesOrderList] = await Promise.all([
      vendorStore.fetchVendors("name", true),
      listCheques(),
      listContracts(),
      listSalesOrders()
    ]);

    vendors.value = vendorList;
    cheques.value = chequeList;
    contracts.value = contractList;
    salesOrders.value = salesOrderList;

    if (!vipVendors.value.some((vendor) => vendor.id === selectedVendorId.value)) {
      selectedVendorId.value = vipVendors.value[0]?.id ?? "";
    }

    if (resetFilters) {
      resetChequeFilters();
      resetSalesOrderFilters();
    }
  } catch (error) {
    errorMessage.value = formatRecordErrorMessage(error);
  } finally {
    isLoading.value = false;
  }
}

async function handleRefresh(): Promise<void> {
  statusMessage.value = "";
  errorMessage.value = "";
  clearAllSelections();
  await loadData();
}

function openCreateContract(): void {
  if (!selectedVendorId.value) {
    return;
  }

  router.push({ path: "/vip-vendors/contracts/create", query: buildVipPageQuery(selectedVendorId.value) });
}

function openEditContract(id: string): void {
  router.push({ path: `/vip-vendors/contracts/${id}/edit`, query: buildVipPageQuery() });
}

function openCreateCheque(): void {
  if (!selectedVendorId.value) {
    return;
  }

  router.push({ path: "/vip-vendors/cheques/create", query: buildVipPageQuery(selectedVendorId.value) });
}

function openCreateSalesOrder(): void {
  if (!selectedVendorId.value) {
    return;
  }

  router.push({ path: "/vip-vendors/sales-orders/create", query: buildVipPageQuery(selectedVendorId.value) });
}

function openEditCheque(id: string): void {
  router.push({ path: `/vip-vendors/cheques/${id}/edit`, query: buildVipPageQuery() });
}

function openEditSalesOrder(id: string): void {
  router.push({ path: `/vip-vendors/sales-orders/${id}/edit`, query: buildVipPageQuery() });
}

watch(selectedVendorId, () => {
  clearAllSelections();
  resetChequeFilters();
  resetSalesOrderFilters();
});

watch(activeTabName, () => {
  clearAllSelections();
});

watch(asOfDate, () => {
  clearAllSelections();
});

onMounted(() => loadData({ resetFilters: !hasPersistedState }));
</script>

<style scoped>
.vip-vendors-page__toolbar-card {
  padding-top: 20px;
  overflow: hidden;
}

.vip-vendors-page__filter-form {
  width: 100%;
}

.vip-vendors-page__top-filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 24px;
  row-gap: 12px;
  width: 100%;
}

.vip-vendors-page__top-filter-item {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.vip-vendors-page__vendor-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.vip-vendors-page__top-filter-label {
  flex: 0 0 auto;
  color: var(--el-text-color-regular);
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

.vip-vendors-page__summary-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}

.vip-vendors-page__summary-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.vip-vendors-page__summary-label {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.vip-vendors-page__summary-value {
  font-size: 28px;
  line-height: 1.2;
}

.vip-vendors-page__summary-value--danger {
  color: var(--el-color-danger, #f56c6c);
}

.vip-vendors-page__summary-hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
}

.vip-vendors-page__top-filter-hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  white-space: nowrap;
}

.vip-vendors-page__list-subtotal {
  margin-bottom: 12px;
  color: var(--el-text-color-regular);
  font-size: 13px;
}

.vip-vendors-page__top-filter-item--vendor {
  flex: 0 1 auto;
}

.vip-vendors-page__top-filter-item--as-of {
  flex: 0 1 auto;
}

.vip-vendors-page__vendor-select,
.vip-vendors-page__vendor-select :deep(.el-select) {
  width: 320px;
  max-width: 100%;
}

.vip-vendors-page__as-of-picker,
.vip-vendors-page__as-of-picker :deep(.el-date-editor) {
  width: 200px;
  max-width: 100%;
}

.vip-vendors-page__list-search {
  margin-bottom: 16px;
}

.vip-vendors-page__status-segmented {
  width: 100%;
}

.vip-vendors-page__tabs :deep(.el-tabs__header) {
  margin-bottom: 16px;
}

@media (max-width: 768px) {
  .vip-vendors-page__top-filter-row,
  .vip-vendors-page__top-filter-item {
    align-items: stretch;
  }

  .vip-vendors-page__top-filter-item {
    flex-direction: column;
    gap: 8px;
  }

  .vip-vendors-page__vendor-select,
  .vip-vendors-page__vendor-select :deep(.el-select),
  .vip-vendors-page__as-of-picker,
  .vip-vendors-page__as-of-picker :deep(.el-date-editor) {
    width: 100%;
  }

  .vip-vendors-page__summary-value {
    font-size: 24px;
  }
}
</style>
